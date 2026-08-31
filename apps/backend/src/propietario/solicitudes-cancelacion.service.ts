import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import {
  canchas,
  locales,
  reservas,
  solicitudesCancelacion,
  turnos,
  type Db,
} from '@spotbook/database';
import type {
  EstadoSolicitudCancelacion,
  ResolverSolicitudCancelacionInput,
} from '@spotbook/shared-types';
import { DB } from '../common/database.module';

@Injectable()
export class SolicitudesCancelacionService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async listar(propietarioId: string, estado?: EstadoSolicitudCancelacion) {
    const condiciones = [eq(locales.propietarioId, propietarioId)];
    if (estado) condiciones.push(eq(solicitudesCancelacion.estado, estado));

    return this.db
      .select({
        id: solicitudesCancelacion.id,
        reservaId: solicitudesCancelacion.reservaId,
        estado: solicitudesCancelacion.estado,
        motivo: solicitudesCancelacion.motivo,
        createdAt: solicitudesCancelacion.createdAt,
        resueltoAt: solicitudesCancelacion.resueltoAt,
      })
      .from(solicitudesCancelacion)
      .innerJoin(reservas, eq(solicitudesCancelacion.reservaId, reservas.id))
      .innerJoin(turnos, eq(reservas.turnoId, turnos.id))
      .innerJoin(canchas, eq(turnos.canchaId, canchas.id))
      .innerJoin(locales, eq(canchas.localId, locales.id))
      .where(and(...condiciones));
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
        .where(eq(solicitudesCancelacion.id, solicitudId))
        .returning();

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
