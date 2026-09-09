import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { canchas, turnos, type Db } from '@spotbook/database';
import type { BloquearTurnoInput, GenerarTurnosInput } from '@spotbook/shared-types';
import { DB } from '../common/database.module';
import { generarSlotsTurnos } from '../common/generar-turnos.util';

/** Mismas operaciones de agenda que el propietario (`propietario/turnos.service.ts`), pero sin
 * el chequeo de dueño — el SuperAdmin controla la agenda de cualquier cancha de cualquier
 * propietario, no solo la propia. */
@Injectable()
export class TurnosService {
  constructor(@Inject(DB) private readonly db: Db) {}

  private async validarCancha(canchaId: string) {
    const [cancha] = await this.db.select().from(canchas).where(eq(canchas.id, canchaId)).limit(1);
    if (!cancha) throw new NotFoundException('Cancha no encontrada');
    return cancha;
  }

  async generar(canchaId: string, input: GenerarTurnosInput) {
    await this.validarCancha(canchaId);
    return generarSlotsTurnos(this.db, canchaId, input);
  }

  async bloquear(canchaId: string, input: BloquearTurnoInput) {
    await this.validarCancha(canchaId);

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

  async liberar(canchaId: string, turnoId: string) {
    await this.validarCancha(canchaId);

    const [turno] = await this.db
      .select()
      .from(turnos)
      .where(and(eq(turnos.id, turnoId), eq(turnos.canchaId, canchaId)))
      .limit(1);
    if (!turno) throw new NotFoundException('Turno no encontrado');
    if (turno.estado !== 'bloqueado') {
      throw new ConflictException('El turno ya no está bloqueado');
    }

    const [actualizado] = await this.db
      .update(turnos)
      .set({ estado: 'disponible', motivoBloqueo: null })
      .where(eq(turnos.id, turnoId))
      .returning();
    return actualizado;
  }
}
