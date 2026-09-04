import { z } from 'zod';
import { EstadoReserva, EstadoSolicitudCancelacion } from './enums';

export const Reserva = z.object({
  id: z.string().uuid(),
  turnoId: z.string().uuid(),
  jugadorId: z.string().uuid(),
  estado: EstadoReserva,
  createdAt: z.coerce.date(),
});
export type Reserva = z.infer<typeof Reserva>;

export const CrearReservaInput = z.object({
  turnoId: z.string().uuid(),
  origenVisitaId: z.string().uuid().optional(),
});
export type CrearReservaInput = z.infer<typeof CrearReservaInput>;

export const CrearReservaResponse = z.object({
  reserva: Reserva,
  whatsappLink: z.string().url(),
});
export type CrearReservaResponse = z.infer<typeof CrearReservaResponse>;

export const SolicitudCancelacion = z.object({
  id: z.string().uuid(),
  reservaId: z.string().uuid(),
  estado: EstadoSolicitudCancelacion,
  motivo: z.string().nullable(),
  createdAt: z.coerce.date(),
  resueltoAt: z.coerce.date().nullable(),
});
export type SolicitudCancelacion = z.infer<typeof SolicitudCancelacion>;

export const CrearSolicitudCancelacionInput = z.object({
  motivo: z.string().optional(),
});
export type CrearSolicitudCancelacionInput = z.infer<typeof CrearSolicitudCancelacionInput>;

export const ResolverSolicitudCancelacionInput = z.object({
  estado: z.enum(['aprobada', 'rechazada']),
});
export type ResolverSolicitudCancelacionInput = z.infer<typeof ResolverSolicitudCancelacionInput>;
