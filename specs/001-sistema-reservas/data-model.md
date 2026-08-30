# Data Model: Sistema de Reservas de Canchas Sintéticas

**Feature**: `001-sistema-reservas` | **Date**: 2026-08-30 | **Spec**: [spec.md](spec.md)

Modelo relacional para PostgreSQL 16 + PostGIS. Los nombres de tabla están en snake_case (convención SQL); el ORM (Drizzle, ver [research.md](research.md)) mapea esto a los tipos TypeScript de `packages/shared-types`.

## Entidades

### `usuarios`

Identidad única para los tres roles (Jugador, Propietario, SuperAdmin) — corresponde a FR-016 (cuenta obligatoria) y a la necesidad de aislar datos por propietario (FR-011).

| Campo | Tipo | Notas |
|---|---|---|
| id | uuid, PK | |
| rol | enum(`jugador`, `propietario`, `superadmin`) | |
| nombre | text | |
| telefono | text, unique | usado también para prellenar el enlace de WhatsApp (FR-005) |
| email | text, unique, nullable | |
| password_hash | text | argon2 (ver research.md §4) |
| created_at | timestamptz | |

### `locales`

Corresponde al Módulo Propietario (FR-006 a FR-011). Un propietario puede tener N locales (multi-tenant).

| Campo | Tipo | Notas |
|---|---|---|
| id | uuid, PK | |
| propietario_id | uuid, FK → usuarios.id | |
| nombre | text | |
| direccion_texto | text | dirección legible para mostrar en UI |
| ubicacion | `geography(Point, 4326)` | lat/lng; índice **GiST** para búsquedas `ST_DWithin` (FR-001) |
| estado_aprobacion | enum(`pendiente`, `aprobado`, `rechazado`) | ver máquina de estados abajo — gate de FR-012 |
| created_at | timestamptz | |

**Índice**: `CREATE INDEX idx_locales_ubicacion ON locales USING GIST (ubicacion);`

### `fotos_local`

Galería de fotos por local (FR-007).

| Campo | Tipo | Notas |
|---|---|---|
| id | uuid, PK | |
| local_id | uuid, FK → locales.id | |
| url | text | |
| orden | integer | orden de visualización en la galería |

### `servicios` (catálogo)

Catálogo de servicios disponibles (FR-008). Tabla catálogo en vez de columnas booleanas para permitir agregar nuevos servicios sin migraciones futuras.

| Campo | Tipo | Notas |
|---|---|---|
| id | serial, PK | |
| nombre | enum(`iluminacion_nocturna`, `parqueadero`, `vestidores`, `cafeteria`, `wifi`) | seed inicial con estos 5 valores |

### `local_servicios` (join)

| Campo | Tipo | Notas |
|---|---|---|
| local_id | uuid, FK → locales.id | PK compuesta (local_id, servicio_id) |
| servicio_id | integer, FK → servicios.id | |

### `canchas`

Unidad reservable dentro de un local (una cancha = un tipo de deporte + sus tarifas).

| Campo | Tipo | Notas |
|---|---|---|
| id | uuid, PK | |
| local_id | uuid, FK → locales.id | |
| tipo_deporte | enum(`futbol_5`, `futbol_7`, `futbol_11`, `voleibol`) | filtro de búsqueda (FR-002) |
| tarifa_diurna | numeric(10,2) | FR-009 |
| tarifa_nocturna | numeric(10,2) | FR-009 |
| created_at | timestamptz | |

### `turnos`

Bloque de tiempo reservable de una cancha. Cubre tanto un turno normal como un "Bloqueo Manual" del spec: un bloqueo manual **es** un turno con `estado = 'bloqueado'` — se modela como una sola tabla para no duplicar el concepto de "franja horaria de una cancha".

| Campo | Tipo | Notas |
|---|---|---|
| id | uuid, PK | |
| cancha_id | uuid, FK → canchas.id | |
| fecha | date | |
| hora_inicio | time | |
| hora_fin | time | derivable de hora_inicio + duracion_minutos, se guarda igual para simplificar queries |
| duracion_minutos | enum(`60`, `90`) | FR-003 |
| estado | enum(`disponible`, `reservado`, `bloqueado`) | ver máquina de estados abajo |
| motivo_bloqueo | text, nullable | solo aplica cuando estado = 'bloqueado' (FR-010) |

**Constraint clave**: `UNIQUE (cancha_id, fecha, hora_inicio)` — es la garantía a nivel de base de datos de FR-004 (impedir doble reserva del mismo turno); la transacción que confirma una reserva debe apoyarse en esta unicidad, no solo en lógica de aplicación.

### `reservas`

| Campo | Tipo | Notas |
|---|---|---|
| id | uuid, PK | |
| turno_id | uuid, FK → turnos.id, **unique** | 1:1 con turno — un turno reservado tiene exactamente una reserva |
| jugador_id | uuid, FK → usuarios.id | |
| estado | enum(`confirmada`, `cancelada`) | |
| created_at | timestamptz | |

Nota: el pago **no** se modela aquí — FR-015 estableció que se paga presencialmente en el local, fuera de la plataforma.

### `solicitudes_cancelacion`

Cubre FR-017 (cancelación a discreción del propietario).

| Campo | Tipo | Notas |
|---|---|---|
| id | uuid, PK | |
| reserva_id | uuid, FK → reservas.id | |
| estado | enum(`pendiente`, `aprobada`, `rechazada`) | |
| motivo | text, nullable | motivo indicado por el jugador al solicitar |
| created_at | timestamptz | |
| resuelto_at | timestamptz, nullable | cuándo el propietario decidió |

## Relaciones (resumen)

```text
usuarios (1) ──< (N) locales            [propietario_id]
locales  (1) ──< (N) fotos_local
locales  (N) ──< (N) servicios          [via local_servicios]
locales  (1) ──< (N) canchas
canchas  (1) ──< (N) turnos
turnos   (1) ──── (1) reservas          [turno_id unique]
reservas (1) ──< (N) solicitudes_cancelacion
usuarios (1) ──< (N) reservas           [jugador_id]
```

## Máquinas de estado

**`locales.estado_aprobacion`**: `pendiente → aprobado` | `pendiente → rechazado` (transición ejecutada únicamente por un usuario con rol `superadmin`, FR-012/FR-013). Un local `rechazado` no vuelve a `pendiente` automáticamente (requeriría un nuevo registro o una acción explícita fuera de alcance de este spec).

**`turnos.estado`**: `disponible → reservado` (al crear una `reserva`, dentro de una transacción que respeta el `UNIQUE (cancha_id, fecha, hora_inicio)`) · `disponible → bloqueado` (acción del propietario, FR-010) · `reservado → disponible` (cuando una `solicitud_cancelacion` pasa a `aprobada`).

**`solicitudes_cancelacion.estado`**: `pendiente → aprobada` (libera el turno) | `pendiente → rechazada` (la reserva se mantiene `confirmada`). Solo el propietario del local dueño de la cancha puede resolver la solicitud.

## Validación (derivada de los Functional Requirements)

- `usuarios.telefono` y `email` únicos — necesarios para identificar al jugador en el enlace de WhatsApp (FR-005) y evitar cuentas duplicadas (FR-016).
- `turnos.duracion_minutos` restringido a {60, 90} — FR-003.
- `canchas.tipo_deporte` restringido a {futbol_5, futbol_7, futbol_11, voleibol} — FR-002.
- Un local con `estado_aprobacion != 'aprobado'` nunca debe aparecer en los resultados de búsqueda del Módulo Jugador (filtro obligatorio en la query de FR-001/FR-002) — FR-012.
