import { z } from 'zod';
import { EstadoReserva, EstadoSolicitudCancelacion, TipoDeporte } from './enums';

export const Reserva = z.object({
  id: z.string().uuid(),
  turnoId: z.string().uuid(),
  jugadorId: z.string().uuid(),
  estado: EstadoReserva,
  createdAt: z.coerce.date(),
});
export type Reserva = z.infer<typeof Reserva>;

/** Reserva propia (vista del jugador) con los datos de local/cancha/turno ya resueltos, para no
 * forzar un segundo viaje al backend por cada fila de "Mis reservas" (008, US2). */
export const ReservaConDetalle = Reserva.extend({
  localNombre: z.string(),
  tipoDeporte: TipoDeporte,
  canchaNombre: z.string(),
  fecha: z.string(),
  horaInicio: z.string(),
});
export type ReservaConDetalle = z.infer<typeof ReservaConDetalle>;

/** Lo que devuelve `GET /reservas/me`: además, el estado de la solicitud de cancelación más
 * reciente de la reserva, o `null` si nunca se pidió (009, FR-005). */
export const ReservaPropia = ReservaConDetalle.extend({
  solicitudCancelacion: EstadoSolicitudCancelacion.nullable(),
});
export type ReservaPropia = z.infer<typeof ReservaPropia>;

/** Reserva de un local propio (vista del propietario) con el contacto del jugador que la hizo —
 * mismos datos que ya recibe hoy por WhatsApp al confirmarse (008, US6). */
export const ReservaConContacto = ReservaConDetalle.extend({
  localId: z.string().uuid(),
  canchaId: z.string().uuid(),
  jugadorNombre: z.string(),
  jugadorTelefono: z.string(),
});
export type ReservaConContacto = z.infer<typeof ReservaConContacto>;

/** Reserva con contacto, más el propietario dueño del local — vista global del SuperAdmin
 * sobre las reservas de todos los propietarios. */
export const ReservaConPropietario = ReservaConContacto.extend({
  propietarioId: z.string().uuid(),
  propietarioNombre: z.string(),
});
export type ReservaConPropietario = z.infer<typeof ReservaConPropietario>;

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

/** Solicitud con lo que el propietario necesita para decidir (009, FR-007). */
export const SolicitudCancelacionConDetalle = SolicitudCancelacion.extend({
  localNombre: z.string(),
  tipoDeporte: TipoDeporte,
  canchaNombre: z.string(),
  fecha: z.string(),
  horaInicio: z.string(),
  jugadorNombre: z.string(),
});
export type SolicitudCancelacionConDetalle = z.infer<typeof SolicitudCancelacionConDetalle>;

export const CrearSolicitudCancelacionInput = z.object({
  motivo: z.string().optional(),
});
export type CrearSolicitudCancelacionInput = z.infer<typeof CrearSolicitudCancelacionInput>;

export const ResolverSolicitudCancelacionInput = z.object({
  estado: z.enum(['aprobada', 'rechazada']),
});
export type ResolverSolicitudCancelacionInput = z.infer<typeof ResolverSolicitudCancelacionInput>;
