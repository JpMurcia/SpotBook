import { z } from 'zod';
import { TipoDeporte } from './enums';

export const SuperficieCancha = z.enum(['sintetica', 'cesped', 'madera', 'arena']);
export type SuperficieCancha = z.infer<typeof SuperficieCancha>;

export const Cancha = z.object({
  id: z.string().uuid(),
  localId: z.string().uuid(),
  tipoDeporte: TipoDeporte,
  tarifaDiurna: z.number().nonnegative(),
  tarifaNocturna: z.number().nonnegative(),
  nombre: z.string().nullish(),
  superficie: SuperficieCancha.nullish(),
  dimensiones: z.string().nullish(),
});
export type Cancha = z.infer<typeof Cancha>;

/** Como la devuelve la API: `canchaNombre` es el nombre a mostrar, propio o derivado del deporte. */
export const CanchaConNombre = Cancha.extend({ canchaNombre: z.string() });
export type CanchaConNombre = z.infer<typeof CanchaConNombre>;

/** Texto opcional: en blanco se guarda como `null`; si no viene, no se toca. */
const TextoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .nullable()
    .optional()
    .transform((v) => (v === '' ? null : v));

const DATOS_OPCIONALES = {
  nombre: TextoOpcional(60),
  superficie: SuperficieCancha.nullable().optional(),
  dimensiones: TextoOpcional(40),
};

/** Tarifa en pesos: mayor que cero y dentro de lo que admite la columna `numeric(10,2)` (010). */
const Tarifa = z
  .number({ invalid_type_error: 'La tarifa debe ser un número' })
  .positive('La tarifa debe ser mayor que cero')
  .max(99_999_999, 'La tarifa es demasiado alta');

export const CrearCanchaInput = z.object({
  tipoDeporte: TipoDeporte,
  tarifaDiurna: Tarifa,
  tarifaNocturna: Tarifa,
  ...DATOS_OPCIONALES,
});
export type CrearCanchaInput = z.infer<typeof CrearCanchaInput>;

export const ActualizarCanchaInput = z.object({
  tarifaDiurna: Tarifa.optional(),
  tarifaNocturna: Tarifa.optional(),
  ...DATOS_OPCIONALES,
});
export type ActualizarCanchaInput = z.infer<typeof ActualizarCanchaInput>;

export const CanchaConDistancia = CanchaConNombre.extend({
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
