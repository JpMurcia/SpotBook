import { z } from 'zod';
import { TipoDeporte } from './enums';

export const Cancha = z.object({
  id: z.string().uuid(),
  localId: z.string().uuid(),
  tipoDeporte: TipoDeporte,
  tarifaDiurna: z.number().nonnegative(),
  tarifaNocturna: z.number().nonnegative(),
});
export type Cancha = z.infer<typeof Cancha>;

export const CrearCanchaInput = z.object({
  tipoDeporte: TipoDeporte,
  tarifaDiurna: z.number().nonnegative(),
  tarifaNocturna: z.number().nonnegative(),
});
export type CrearCanchaInput = z.infer<typeof CrearCanchaInput>;

export const ActualizarCanchaInput = z.object({
  tarifaDiurna: z.number().nonnegative().optional(),
  tarifaNocturna: z.number().nonnegative().optional(),
});
export type ActualizarCanchaInput = z.infer<typeof ActualizarCanchaInput>;

export const CanchaConDistancia = Cancha.extend({
  local: z.object({
    id: z.string().uuid(),
    nombre: z.string(),
    direccionTexto: z.string(),
    lat: z.number(),
    lng: z.number(),
  }),
  distanciaKm: z.number().nonnegative(),
});
export type CanchaConDistancia = z.infer<typeof CanchaConDistancia>;

export const BuscarCanchasQuery = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().positive().max(100).default(5),
  deporte: TipoDeporte.optional(),
  q: z.string().min(1).optional(),
});
export type BuscarCanchasQuery = z.infer<typeof BuscarCanchasQuery>;
