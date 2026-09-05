import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import {
  canchas,
  locales,
  reservas,
  solicitudesCancelacion,
  turnos,
  usuarios,
  visitasEnlacePublico,
  type Db,
} from '@spotbook/database';
import type {
  CrearReservaInput,
  CrearReservaResponse,
  CrearSolicitudCancelacionInput,
} from '@spotbook/shared-types';
import { DB } from '../common/database.module';
import { buildWhatsappLink } from '../common/whatsapp-link.util';
import { WhatsappNotificacionesService } from '../common/whatsapp/whatsapp-notificaciones.service';

@Injectable()
export class ReservasService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly whatsappNotificaciones: WhatsappNotificacionesService,
  ) {}

  async crear(jugadorId: string, input: CrearReservaInput): Promise<CrearReservaResponse> {
    const resultado = await this.db.transaction(async (tx) => {
      const [turno] = await tx.select().from(turnos).where(eq(turnos.id, input.turnoId)).limit(1);
      if (!turno) throw new NotFoundException('Turno no encontrado');
      if (turno.estado !== 'disponible') {
        throw new ConflictException('El turno ya no está disponible');
      }

      const [cancha] = await tx.select().from(canchas).where(eq(canchas.id, turno.canchaId)).limit(1);
      const [local] = await tx.select().from(locales).where(eq(locales.id, cancha.localId)).limit(1);
      const [propietario] = await tx
        .select()
        .from(usuarios)
        .where(eq(usuarios.id, local.propietarioId))
        .limit(1);

      // Compare-and-swap: solo gana la primera transacción que vea estado='disponible'.
      // Esto es lo que realmente impide el doble booking bajo concurrencia (FR-004),
      // el chequeo de arriba es solo un fail-fast optimista.
      const actualizados = await tx
        .update(turnos)
        .set({ estado: 'reservado' })
        .where(and(eq(turnos.id, turno.id), eq(turnos.estado, 'disponible')))
        .returning();
      if (actualizados.length === 0) {
        throw new ConflictException('El turno ya no está disponible');
      }

      // Atribución de mejor esfuerzo (FR-007 de 005-enlace-publico-qr): un origenVisitaId
      // inválido o inexistente nunca debe romper la creación de la reserva, solo se ignora.
      let origenVisitaId: string | undefined;
      if (input.origenVisitaId) {
        const [visita] = await tx
          .select({ id: visitasEnlacePublico.id })
          .from(visitasEnlacePublico)
          .where(eq(visitasEnlacePublico.id, input.origenVisitaId))
          .limit(1);
        origenVisitaId = visita?.id;
      }

      const [reserva] = await tx
        .insert(reservas)
        .values({ turnoId: turno.id, jugadorId, estado: 'confirmada', origenVisitaId })
        .returning();

      const whatsappLink = buildWhatsappLink({
        telefonoPropietario: propietario.telefono,
        nombreCancha: `${local.nombre} - ${cancha.tipoDeporte}`,
        fecha: turno.fecha,
        horaInicio: turno.horaInicio,
      });

      return { reserva, whatsappLink, turno, cancha, local, propietario };
    });

    // Fire-and-forget a propósito: la reserva ya quedó commiteada, y un fallo al
    // notificar al propietario no debe demorar ni romper la respuesta al jugador.
    this.whatsappNotificaciones
      .notificarConfirmacion({
        reservaId: resultado.reserva.id,
        propietarioId: resultado.propietario.id,
        telefonoPropietario: resultado.propietario.telefono,
        nombreCancha: `${resultado.local.nombre} - ${resultado.cancha.tipoDeporte}`,
        fecha: resultado.turno.fecha,
        horaInicio: resultado.turno.horaInicio,
      })
      .catch(() => {});

    return { reserva: resultado.reserva, whatsappLink: resultado.whatsappLink };
  }

  async misReservas(jugadorId: string) {
    const filas = await this.db
      .select({
        id: reservas.id,
        turnoId: reservas.turnoId,
        jugadorId: reservas.jugadorId,
        estado: reservas.estado,
        createdAt: reservas.createdAt,
        localNombre: locales.nombre,
        tipoDeporte: canchas.tipoDeporte,
        fecha: turnos.fecha,
        horaInicio: turnos.horaInicio,
      })
      .from(reservas)
      .innerJoin(turnos, eq(reservas.turnoId, turnos.id))
      .innerJoin(canchas, eq(turnos.canchaId, canchas.id))
      .innerJoin(locales, eq(canchas.localId, locales.id))
      .where(eq(reservas.jugadorId, jugadorId))
      .orderBy(turnos.fecha, turnos.horaInicio);

    return filas.map((fila) => ({ ...fila, horaInicio: fila.horaInicio.slice(0, 5) }));
  }

  async solicitarCancelacion(
    jugadorId: string,
    reservaId: string,
    input: CrearSolicitudCancelacionInput,
  ) {
    const [reserva] = await this.db.select().from(reservas).where(eq(reservas.id, reservaId)).limit(1);
    if (!reserva || reserva.jugadorId !== jugadorId) {
      throw new ForbiddenException('No puedes solicitar la cancelación de esta reserva');
    }

    const [solicitud] = await this.db
      .insert(solicitudesCancelacion)
      .values({ reservaId, motivo: input.motivo ?? null })
      .returning();
    return solicitud;
  }
}
