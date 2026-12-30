import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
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
import { canchaNombreSql, columnasCancha } from '../common/nombre-cancha';
import { DB } from '../common/database.module';
import { turnoYaPaso } from '../common/turno-pasado.util';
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
      if (turnoYaPaso(turno.fecha, turno.horaInicio)) {
        throw new ConflictException('El turno ya pasó');
      }

      const [cancha] = await tx.select(columnasCancha).from(canchas).where(eq(canchas.id, turno.canchaId)).limit(1);
      const [local] = await tx.select().from(locales).where(eq(locales.id, cancha.localId)).limit(1);
      // Mismo 404 que un turno inexistente: un local sin aprobar no es público (001, FR-012).
      if (local.estadoAprobacion !== 'aprobado') {
        throw new NotFoundException('Turno no encontrado');
      }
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
        nombreCancha: `${local.nombre} - ${cancha.canchaNombre}`,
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
        nombreCancha: `${resultado.local.nombre} - ${resultado.cancha.canchaNombre}`,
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
        canchaNombre: canchaNombreSql,
        fecha: turnos.fecha,
        horaInicio: turnos.horaInicio,
      })
      .from(reservas)
      .innerJoin(turnos, eq(reservas.turnoId, turnos.id))
      .innerJoin(canchas, eq(turnos.canchaId, canchas.id))
      .innerJoin(locales, eq(canchas.localId, locales.id))
      .where(eq(reservas.jugadorId, jugadorId))
      .orderBy(turnos.fecha, turnos.horaInicio);

    const solicitudes = await this.db
      .select({
        reservaId: solicitudesCancelacion.reservaId,
        estado: solicitudesCancelacion.estado,
      })
      .from(solicitudesCancelacion)
      .innerJoin(reservas, eq(solicitudesCancelacion.reservaId, reservas.id))
      .where(eq(reservas.jugadorId, jugadorId))
      .orderBy(desc(solicitudesCancelacion.createdAt));
    // Vienen de la más reciente a la más antigua: la primera de cada reserva es la vigente.
    const vigente = new Map<string, (typeof solicitudes)[number]['estado']>();
    for (const s of solicitudes) {
      if (!vigente.has(s.reservaId)) vigente.set(s.reservaId, s.estado);
    }

    return filas.map((fila) => ({
      ...fila,
      horaInicio: fila.horaInicio.slice(0, 5),
      solicitudCancelacion: vigente.get(fila.id) ?? null,
    }));
  }

  async solicitarCancelacion(
    jugadorId: string,
    reservaId: string,
    input: CrearSolicitudCancelacionInput,
  ) {
    return this.db.transaction(async (tx) => {
      // FOR UPDATE: dos solicitudes simultáneas sobre la misma reserva se serializan aquí.
      const [reserva] = await tx
        .select()
        .from(reservas)
        .where(eq(reservas.id, reservaId))
        .limit(1)
        .for('update');
      if (!reserva || reserva.jugadorId !== jugadorId) {
        throw new ForbiddenException('No puedes solicitar la cancelación de esta reserva');
      }
      if (reserva.estado !== 'confirmada') {
        throw new ConflictException('La reserva ya está cancelada');
      }

      const [turno] = await tx.select().from(turnos).where(eq(turnos.id, reserva.turnoId)).limit(1);
      if (turnoYaPaso(turno.fecha, turno.horaInicio)) {
        throw new ConflictException('No se puede cancelar un turno que ya pasó');
      }

      const [pendiente] = await tx
        .select({ id: solicitudesCancelacion.id })
        .from(solicitudesCancelacion)
        .where(
          and(
            eq(solicitudesCancelacion.reservaId, reservaId),
            eq(solicitudesCancelacion.estado, 'pendiente'),
          ),
        )
        .limit(1);
      if (pendiente) {
        throw new ConflictException('Ya hay una solicitud de cancelación pendiente');
      }

      const [solicitud] = await tx
        .insert(solicitudesCancelacion)
        .values({ reservaId, motivo: input.motivo ?? null })
        .returning();
      return solicitud;
    });
  }
}
