# Data Model: Notificaciones Automáticas por WhatsApp

**Feature**: 002-notificaciones-whatsapp | **Date**: 2026-08-31

## `notificaciones_whatsapp` (tabla nueva)

Un registro por intento de envío de notificación automática (FR-007 de spec.md). No reemplaza ni
modifica `reservas` ni ninguna tabla existente de 001 — esta feature es puramente aditiva.

| Columna | Tipo | Restricciones | Notas |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | mismo patrón de PK que el resto del schema |
| `reserva_id` | `uuid` | FK → `reservas.id`, NOT NULL | una reserva puede tener más de un intento (deja la puerta abierta a reintento manual futuro sin rediseñar la tabla) |
| `propietario_id` | `uuid` | FK → `usuarios.id`, NOT NULL | denormalizado a propósito: evita un join hacia `canchas`→`locales` solo para auditar quién debía recibir el mensaje |
| `estado` | `pg_enum` (`estado_notificacion_whatsapp`) | NOT NULL | valores `'enviado'` \| `'fallido'` — mismo patrón que `estadoReservaEnum`/`estadoSolicitudEnum` ya existentes en `schema.ts`, ver [research.md §3](research.md) |
| `proveedor_message_id` | `text` | NULL | `messages[0].id` que devuelve Meta en un envío exitoso (ver [contracts/meta-cloud-api.md](contracts/meta-cloud-api.md)); permite correlacionar con el dashboard de Meta Business Manager |
| `error_detalle` | `text` | NULL | status HTTP + mensaje de error de Meta, o error de red, cuando `estado = 'fallido'` |
| `creado_en` | `timestamptz` | NOT NULL, default `now()` | |

**Índices**: `reserva_id` (auditoría "¿se notificó esta reserva?"), `estado` (listar fallos
pendientes de revisión manual).

**Relaciones**:
- `notificaciones_whatsapp.reserva_id` → `reservas.id` (N:1 — una reserva, N intentos)
- `notificaciones_whatsapp.propietario_id` → `usuarios.id` (N:1)

**Ciclo de vida**: se inserta una fila inmediatamente después de cada intento de envío (éxito o
fallo) hecho por `WhatsappNotificacionesService`, de forma no bloqueante respecto a la respuesta de
`POST /reservas` (ver [research.md §2](research.md)). No se actualiza ni se borra — cada intento es
un registro inmutable.

**Sin cambios** a `usuarios`, `reservas`, `canchas`, `locales`, `turnos` ni ninguna otra tabla de
[data-model.md de 001](../001-sistema-reservas/data-model.md).
