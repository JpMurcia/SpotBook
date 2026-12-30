import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import {
  canchas,
  locales,
  reservas,
  solicitudesCancelacion,
  turnos,
  usuarios,
  type Db,
} from '@spotbook/database';
import type {
  EstadoSolicitudCancelacion,
  ResolverSolicitudCancelacionInput,
} from '@spotbook/shared-types';
import { canchaNombreSql } from '../common/nombre-cancha';
import { DB } from '../common/database.module';

@Injectable()
export class SolicitudesCancelacionService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async listar(propietarioId: string, estado?: EstadoSolicitudCancelacion) {
    const condiciones = [eq(locales.propietarioId, propietarioId)];
    if (estado) condiciones.push(eq(solicitudesCancelacion.estado, estado));

    const filas = await this.db
      .select({
        id: solicitudesCancelacion.id,
        reservaId: solicitudesCancelacion.reservaId,
        estado: solicitudesCancelacion.estado,
        motivo: solicitudesCancelacion.motivo,
        createdAt: solicitudesCancelacion.createdAt,
        resueltoAt: solicitudesCancelacion.resueltoAt,
        localNombre: locales.nombre,
        tipoDeporte: canchas.tipoDeporte,
        canchaNombre: canchaNombreSql,
        fecha: turnos.fecha,
        horaInicio: turnos.horaInicio,
        jugadorNombre: usuarios.nombre,
      })
      .from(solicitudesCancelacion)
      .innerJoin(reservas, eq(solicitudesCancelacion.reservaId, reservas.id))
      .innerJoin(turnos, eq(reservas.turnoId, turnos.id))
      .innerJoin(canchas, eq(turnos.canchaId, canchas.id))
      .innerJoin(locales, eq(canchas.localId, locales.id))
      .innerJoin(usuarios, eq(reservas.jugadorId, usuarios.id))
      .where(and(...condiciones))
      .orderBy(turnos.fecha, turnos.horaInicio);

    return filas.map((fila) => ({ ...fila, horaInicio: fila.horaInicio.slice(0, 5) }));
  }

  async resolver(propietarioId: string, solicitudId: string, input: ResolverSolicitudCancelacionInput) {
    const [fila] = await this.db
      .select({
        solicitud: solicitudesCancelacion,
        reserva: reservas,
        propietarioId: locales.propietarioId,
      })
      .from(solicitudesCancelacion)
      .innerJoin(reservas, eq(solicitudesCancelacion.reservaId, reservas.id))
      .innerJoin(turnos, eq(reservas.turnoId, turnos.id))
      .innerJoin(canchas, eq(turnos.canchaId, canchas.id))
      .innerJoin(locales, eq(canchas.localId, locales.id))
      .where(eq(solicitudesCancelacion.id, solicitudId))
      .limit(1);

    if (!fila) throw new NotFoundException('Solicitud no encontrada');
    if (fila.propietarioId !== propietarioId) {
      throw new ForbiddenException('No tienes acceso a esta solicitud');
    }

    return this.db.transaction(async (tx) => {
      const [solicitud] = await tx
        .update(solicitudesCancelacion)
        .set({ estado: input.estado, resueltoAt: new Date() })
        // La condición sobre 'pendiente' impide resolver dos veces, también en paralelo.
        .where(
          and(
            eq(solicitudesCancelacion.id, solicitudId),
            eq(solicitudesCancelacion.estado, 'pendiente'),
          ),
        )
        .returning();
      if (!solicitud) throw new ConflictException('La solicitud ya fue resuelta');

      if (input.estado === 'aprobada') {
        await tx
          .update(reservas)
          .set({ estado: 'cancelada' })
          .where(eq(reservas.id, fila.reserva.id));
        await tx
          .update(turnos)
          .set({ estado: 'disponible' })
          .where(eq(turnos.id, fila.reserva.turnoId));
      }

      return solicitud;
    });
  }
}
