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
