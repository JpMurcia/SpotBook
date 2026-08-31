import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { turnos, type Db } from '@spotbook/database';
import type { BloquearTurnoInput } from '@spotbook/shared-types';
import { DB } from '../common/database.module';
import { CanchasService } from './canchas.service';

@Injectable()
export class TurnosService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly canchasService: CanchasService,
  ) {}

  async bloquear(propietarioId: string, canchaId: string, input: BloquearTurnoInput) {
    await this.canchasService.obtenerYValidar(canchaId, propietarioId);

    const [existente] = await this.db
      .select()
      .from(turnos)
      .where(
        and(
          eq(turnos.canchaId, canchaId),
          eq(turnos.fecha, input.fecha),
          eq(turnos.horaInicio, input.horaInicio),
        ),
      )
      .limit(1);

    if (existente?.estado === 'reservado') {
      throw new ConflictException('El turno ya tiene una reserva confirmada, no se puede bloquear');
    }

    if (existente) {
      const [actualizado] = await this.db
        .update(turnos)
        .set({ estado: 'bloqueado', motivoBloqueo: input.motivo ?? null })
        .where(eq(turnos.id, existente.id))
        .returning();
      return actualizado;
    }

    const [creado] = await this.db
      .insert(turnos)
      .values({
        canchaId,
        fecha: input.fecha,
        horaInicio: input.horaInicio,
        duracionMinutos: input.duracionMinutos,
        estado: 'bloqueado',
        motivoBloqueo: input.motivo ?? null,
      })
      .returning();
    return creado;
  }
}
