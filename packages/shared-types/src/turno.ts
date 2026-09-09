import { z } from 'zod';
import { DuracionTurno, EstadoTurno } from './enums';

export const Turno = z.object({
  id: z.string().uuid(),
  canchaId: z.string().uuid(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'formato YYYY-MM-DD'),
  horaInicio: z.string().regex(/^\d{2}:\d{2}$/, 'formato HH:mm'),
  duracionMinutos: DuracionTurno,
  estado: EstadoTurno,
  motivoBloqueo: z.string().nullable().optional(),
});
export type Turno = z.infer<typeof Turno>;

export const BloquearTurnoInput = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  horaInicio: z.string().regex(/^\d{2}:\d{2}$/),
  duracionMinutos: DuracionTurno,
  motivo: z.string().optional(),
});
export type BloquearTurnoInput = z.infer<typeof BloquearTurnoInput>;

/** Genera turnos "disponible" para un rango horario de un día (ej. 06:00-22:00 cada 60 min),
 * en vez de solo los slots puntuales que crea el seed — agenda más amplia y configurable
 * tanto para el propietario como para el superadmin. Los slots que ya existan se dejan intactos. */
export const GenerarTurnosInput = z
  .object({
    fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'formato YYYY-MM-DD'),
    horaInicio: z.string().regex(/^\d{2}:\d{2}$/, 'formato HH:mm'),
    horaFin: z.string().regex(/^\d{2}:\d{2}$/, 'formato HH:mm'),
    duracionMinutos: DuracionTurno,
  })
  .refine((v) => v.horaFin > v.horaInicio, {
    message: 'horaFin debe ser posterior a horaInicio',
    path: ['horaFin'],
  });
export type GenerarTurnosInput = z.infer<typeof GenerarTurnosInput>;
