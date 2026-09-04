import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { turnos, type Db } from '@spotbook/database';
import { DB } from '../common/database.module';

@Injectable()
export class TurnosService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async listarPorCanchaYFecha(canchaId: string, fecha: string) {
    return this.db
      .select({
        id: turnos.id,
        horaInicio: turnos.horaInicio,
        duracionMinutos: turnos.duracionMinutos,
        estado: turnos.estado,
        motivoBloqueo: turnos.motivoBloqueo,
      })
      .from(turnos)
      .where(and(eq(turnos.canchaId, canchaId), eq(turnos.fecha, fecha)));
  }
}
