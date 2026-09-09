import { and, eq } from 'drizzle-orm';
import { turnos, type Db } from '@spotbook/database';
import type { GenerarTurnosInput } from '@spotbook/shared-types';

function sumarMinutos(hora: string, minutos: number): string {
  const [h, m] = hora.split(':').map(Number);
  const total = h * 60 + m + minutos;
  const hh = String(Math.floor(total / 60) % 24).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/** Inserta los turnos "disponible" que falten en el rango [horaInicio, horaFin) de un día,
 * cada `duracionMinutos` — usado tanto por el propietario como por el superadmin para ampliar
 * la agenda más allá de los slots puntuales del seed. Los turnos ya existentes (disponibles,
 * reservados o bloqueados) para ese cancha/fecha/hora no se tocan, gracias al unique constraint. */
export async function generarSlotsTurnos(db: Db, canchaId: string, input: GenerarTurnosInput) {
  const slots: string[] = [];
  for (let cursor = input.horaInicio; cursor < input.horaFin; cursor = sumarMinutos(cursor, input.duracionMinutos)) {
    slots.push(cursor);
  }

  if (slots.length > 0) {
    await db
      .insert(turnos)
      .values(
        slots.map((horaInicio) => ({
          canchaId,
          fecha: input.fecha,
          horaInicio,
          duracionMinutos: input.duracionMinutos,
          estado: 'disponible' as const,
        })),
      )
      .onConflictDoNothing();
  }

  return db
    .select()
    .from(turnos)
    .where(and(eq(turnos.canchaId, canchaId), eq(turnos.fecha, input.fecha)))
    .orderBy(turnos.horaInicio);
}
