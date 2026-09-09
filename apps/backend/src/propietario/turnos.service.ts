import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { turnos, type Db } from '@spotbook/database';
import type { BloquearTurnoInput, GenerarTurnosInput } from '@spotbook/shared-types';
import { DB } from '../common/database.module';
import { generarSlotsTurnos } from '../common/generar-turnos.util';
import { CanchasService } from './canchas.service';

@Injectable()
export class TurnosService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly canchasService: CanchasService,
  ) {}

  /** Amplía la agenda de una cancha propia generando los turnos "disponible" que falten en un
   * rango horario (ej. 06:00-22:00 cada 60 min) — sin esto, la única agenda posible es la que
   * dejó el seed inicial. */
  async generar(propietarioId: string, canchaId: string, input: GenerarTurnosInput) {
    await this.canchasService.obtenerYValidar(canchaId, propietarioId);
    return generarSlotsTurnos(this.db, canchaId, input);
  }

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

  /** Revierte un bloqueo manual, devolviendo el turno a disponible (FR-008). */
  async liberar(propietarioId: string, canchaId: string, turnoId: string) {
    await this.canchasService.obtenerYValidar(canchaId, propietarioId);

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
