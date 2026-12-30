import { z } from 'zod';
import { EstadoAprobacionLocal, TipoServicio } from './enums';

export const Coordenadas = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type Coordenadas = z.infer<typeof Coordenadas>;

export const FotoLocal = z.object({
  id: z.string().uuid(),
  url: z.string().url(),
  orden: z.number().int().nonnegative(),
});
export type FotoLocal = z.infer<typeof FotoLocal>;

/** Datos de contacto opcionales del local (008-paridad-diseno-mockup, US3) — ninguno es parte de
 * la creación mínima, solo editables después vía "Gestión del local". */
export const ContactoLocal = z.object({
  ciudad: z.string().min(1).optional().nullable(),
  whatsappDirecto: z.string().min(1).optional().nullable(),
  correoContacto: z.string().email().optional().nullable(),
  instagram: z.string().min(1).optional().nullable(),
  facebook: z.string().min(1).optional().nullable(),
});
export type ContactoLocal = z.infer<typeof ContactoLocal>;

export const Local = z
  .object({
    id: z.string().uuid(),
    propietarioId: z.string().uuid(),
    nombre: z.string().min(1),
    direccionTexto: z.string().min(1),
    ubicacion: Coordenadas,
    estadoAprobacion: EstadoAprobacionLocal,
    servicios: z.array(TipoServicio),
    fotos: z.array(FotoLocal).default([]),
    createdAt: z.coerce.date(),
  })
  .merge(ContactoLocal);
export type Local = z.infer<typeof Local>;

export const CrearLocalInput = z.object({
  nombre: z.string().min(1),
  direccionTexto: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type CrearLocalInput = z.infer<typeof CrearLocalInput>;

export const ActualizarServiciosInput = z.object({
  servicios: z.array(TipoServicio),
});
export type ActualizarServiciosInput = z.infer<typeof ActualizarServiciosInput>;

export const ActualizarLocalInput = z
  .object({
    nombre: z.string().min(1).optional(),
    direccionTexto: z.string().min(1).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
  })
  .merge(ContactoLocal);
export type ActualizarLocalInput = z.infer<typeof ActualizarLocalInput>;

export const AgregarFotoInput = z.object({
  url: z
    .string()
    .url('La URL no es válida')
    .regex(/^https?:\/\//i, 'La URL debe empezar por http:// o https://'),
});
export type AgregarFotoInput = z.infer<typeof AgregarFotoInput>;

export const ResolverAprobacionInput = z.object({
  estado: z.enum(['aprobado', 'rechazado']),
});
export type ResolverAprobacionInput = z.infer<typeof ResolverAprobacionInput>;

export const Analiticas = z.object({
  totalReservas: z.number().int().nonnegative(),
  localesActivos: z.number().int().nonnegative(),
  localesPendientes: z.number().int().nonnegative(),
});
export type Analiticas = z.infer<typeof Analiticas>;

export const RegistrarVisitaResponse = z.object({
  id: z.string().uuid(),
});
export type RegistrarVisitaResponse = z.infer<typeof RegistrarVisitaResponse>;

export const MetricasEnlace = z.object({
  visitas30d: z.number().int().nonnegative(),
  reservasAtribuidas30d: z.number().int().nonnegative(),
});
export type MetricasEnlace = z.infer<typeof MetricasEnlace>;

export const PropietarioDashboard = z.object({
  reservasHoy: z.number().int().nonnegative(),
  reservasAyer: z.number().int().nonnegative(),
  turnosReservadosHoy: z.number().int().nonnegative(),
  turnosTotalHoy: z.number().int().nonnegative(),
  ingresosEstimadosHoy: z.number().nonnegative(),
  notificacionesEnviadas: z.number().int().nonnegative(),
  notificacionesFallidas: z.number().int().nonnegative(),
});
export type PropietarioDashboard = z.infer<typeof PropietarioDashboard>;
