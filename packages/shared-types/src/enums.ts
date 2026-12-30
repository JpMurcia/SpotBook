import { z } from 'zod';

export const RolUsuario = z.enum(['jugador', 'propietario', 'superadmin']);
export type RolUsuario = z.infer<typeof RolUsuario>;

export const EstadoAprobacionLocal = z.enum(['pendiente', 'aprobado', 'rechazado']);
export type EstadoAprobacionLocal = z.infer<typeof EstadoAprobacionLocal>;

export const TipoServicio = z.enum([
  'iluminacion_nocturna',
  'parqueadero',
  'vestidores',
  'cafeteria',
  'wifi',
]);
export type TipoServicio = z.infer<typeof TipoServicio>;

export const TipoDeporte = z.enum(['futbol_5', 'futbol_7', 'futbol_11', 'voleibol', 'padel']);
export type TipoDeporte = z.infer<typeof TipoDeporte>;

export const DuracionTurno = z.union([z.literal(60), z.literal(90)]);
export type DuracionTurno = z.infer<typeof DuracionTurno>;

export const EstadoTurno = z.enum(['disponible', 'reservado', 'bloqueado']);
export type EstadoTurno = z.infer<typeof EstadoTurno>;

export const EstadoReserva = z.enum(['confirmada', 'cancelada']);
export type EstadoReserva = z.infer<typeof EstadoReserva>;

export const EstadoSolicitudCancelacion = z.enum(['pendiente', 'aprobada', 'rechazada']);
export type EstadoSolicitudCancelacion = z.infer<typeof EstadoSolicitudCancelacion>;
