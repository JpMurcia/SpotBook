import { sql } from 'drizzle-orm';
import {
  pgTable,
  pgEnum,
  uuid,
  text,
  varchar,
  integer,
  numeric,
  date,
  time,
  timestamp,
  serial,
  primaryKey,
  unique,
  uniqueIndex,
  index,
  customType,
} from 'drizzle-orm/pg-core';

export const rolUsuarioEnum = pgEnum('rol_usuario', ['jugador', 'propietario', 'superadmin']);
export const estadoAprobacionEnum = pgEnum('estado_aprobacion_local', [
  'pendiente',
  'aprobado',
  'rechazado',
]);
export const tipoServicioEnum = pgEnum('tipo_servicio', [
  'iluminacion_nocturna',
  'parqueadero',
  'vestidores',
  'cafeteria',
  'wifi',
]);
export const tipoDeporteEnum = pgEnum('tipo_deporte', [
  'futbol_5',
  'futbol_7',
  'futbol_11',
  'voleibol',
  'padel',
]);
export const estadoTurnoEnum = pgEnum('estado_turno', ['disponible', 'reservado', 'bloqueado']);
export const estadoReservaEnum = pgEnum('estado_reserva', ['confirmada', 'cancelada']);
export const estadoSolicitudEnum = pgEnum('estado_solicitud_cancelacion', [
  'pendiente',
  'aprobada',
  'rechazada',
]);
export const estadoNotificacionWhatsappEnum = pgEnum('estado_notificacion_whatsapp', [
  'enviado',
  'fallido',
]);

/**
 * Drizzle no tiene un tipo `geography` nativo. Se guarda/lee como texto WKT
 * ("POINT(lng lat)") — el cast a `geography(Point,4326)` y las consultas
 * espaciales (ST_DWithin, ST_X/ST_Y) se hacen con fragmentos `sql` en las
 * queries que lo necesitan (ver apps/backend/src/jugador/canchas.service.ts).
 *
 * drizzle-kit envuelve el `dataType()` entre comillas dobles al generar el
 * CREATE TABLE (lo trata como un identificador), lo cual rompe un nombre de
 * tipo compuesto como este. Cada vez que se regenere una migración que toque
 * la columna `ubicacion`, hay que editar el .sql generado a mano y quitar las
 * comillas: `"ubicacion" "geography(Point,4326)"` → `"ubicacion" geography(Point,4326)`.
 */
const geography = customType<{ data: string }>({
  dataType() {
    return 'geography(Point,4326)';
  },
});

export const usuarios = pgTable('usuarios', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  rol: rolUsuarioEnum('rol').notNull(),
  nombre: text('nombre').notNull(),
  telefono: text('telefono').notNull().unique(),
  email: text('email').unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const locales = pgTable(
  'locales',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    propietarioId: uuid('propietario_id')
      .notNull()
      .references(() => usuarios.id),
    nombre: text('nombre').notNull(),
    direccionTexto: text('direccion_texto').notNull(),
    ubicacion: geography('ubicacion').notNull(),
    estadoAprobacion: estadoAprobacionEnum('estado_aprobacion').notNull().default('pendiente'),
    // Campos de contacto opcionales (008-paridad-diseno-mockup, US3) — ninguno es parte de la
    // creación mínima del local, solo editables después vía "Gestión del local".
    ciudad: text('ciudad'),
    whatsappDirecto: text('whatsapp_directo'),
    correoContacto: text('correo_contacto'),
    instagram: text('instagram'),
    facebook: text('facebook'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    ubicacionIdx: index('idx_locales_ubicacion').using('gist', t.ubicacion),
  }),
);

export const fotosLocal = pgTable('fotos_local', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  localId: uuid('local_id')
    .notNull()
    .references(() => locales.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  orden: integer('orden').notNull().default(0),
});

export const servicios = pgTable('servicios', {
  id: serial('id').primaryKey(),
  nombre: tipoServicioEnum('nombre').notNull().unique(),
});

export const localServicios = pgTable(
  'local_servicios',
  {
    localId: uuid('local_id')
      .notNull()
      .references(() => locales.id, { onDelete: 'cascade' }),
    servicioId: integer('servicio_id')
      .notNull()
      .references(() => servicios.id),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.localId, t.servicioId] }),
  }),
);

export const superficieCanchaEnum = pgEnum('superficie_cancha', [
  'sintetica',
  'cesped',
  'madera',
  'arena',
]);

export const canchas = pgTable('canchas', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  localId: uuid('local_id')
    .notNull()
    .references(() => locales.id, { onDelete: 'cascade' }),
  tipoDeporte: tipoDeporteEnum('tipo_deporte').notNull(),
  tarifaDiurna: numeric('tarifa_diurna', { precision: 10, scale: 2 }).notNull(),
  tarifaNocturna: numeric('tarifa_nocturna', { precision: 10, scale: 2 }).notNull(),
  nombre: varchar('nombre', { length: 60 }),
  superficie: superficieCanchaEnum('superficie'),
  dimensiones: varchar('dimensiones', { length: 40 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const turnos = pgTable(
  'turnos',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    canchaId: uuid('cancha_id')
      .notNull()
      .references(() => canchas.id, { onDelete: 'cascade' }),
    fecha: date('fecha').notNull(),
    horaInicio: time('hora_inicio').notNull(),
    duracionMinutos: integer('duracion_minutos').notNull(),
    estado: estadoTurnoEnum('estado').notNull().default('disponible'),
    motivoBloqueo: text('motivo_bloqueo'),
  },
  (t) => ({
    canchaFechaHoraUnique: unique().on(t.canchaId, t.fecha, t.horaInicio),
  }),
);

export const visitasEnlacePublico = pgTable(
  'visitas_enlace_publico',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    localId: uuid('local_id')
      .notNull()
      .references(() => locales.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    localIdx: index('idx_visitas_enlace_publico_local_id').on(t.localId),
  }),
);

export const reservas = pgTable(
  'reservas',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    turnoId: uuid('turno_id')
      .notNull()
      .references(() => turnos.id),
    jugadorId: uuid('jugador_id')
      .notNull()
      .references(() => usuarios.id),
    estado: estadoReservaEnum('estado').notNull().default('confirmada'),
    /** Visita del enlace público que originó esta reserva, si la hubo (atribución de mejor esfuerzo, ver specs/005-enlace-publico-qr/research.md §5). */
    origenVisitaId: uuid('origen_visita_id').references(() => visitasEnlacePublico.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    // Un turno liberado por cancelación se puede volver a reservar: la unicidad solo aplica a
    // la reserva vigente, las canceladas se conservan como historial (009, FR-001).
    turnoConfirmadaUnica: uniqueIndex('reservas_turno_confirmada_unica')
      .on(t.turnoId)
      .where(sql`${t.estado} = 'confirmada'`),
  }),
);

export const solicitudesCancelacion = pgTable('solicitudes_cancelacion', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  reservaId: uuid('reserva_id')
    .notNull()
    .references(() => reservas.id),
  estado: estadoSolicitudEnum('estado').notNull().default('pendiente'),
  motivo: text('motivo'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  resueltoAt: timestamp('resuelto_at', { withTimezone: true }),
});

export const notificacionesWhatsapp = pgTable(
  'notificaciones_whatsapp',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    reservaId: uuid('reserva_id')
      .notNull()
      .references(() => reservas.id),
    propietarioId: uuid('propietario_id')
      .notNull()
      .references(() => usuarios.id),
    estado: estadoNotificacionWhatsappEnum('estado').notNull(),
    proveedorMessageId: text('proveedor_message_id'),
    errorDetalle: text('error_detalle'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    reservaIdx: index('idx_notificaciones_whatsapp_reserva').on(t.reservaId),
    estadoIdx: index('idx_notificaciones_whatsapp_estado').on(t.estado),
  }),
);
