# Contract: Módulo Propietario

Base: `/` · Todos requieren rol `propietario` autenticado. Todas las rutas que reciben `:id` de un local/cancha/turno DEBEN validar que pertenece al `propietario_id` autenticado (FR-011, aislamiento multi-tenant) — 403 en caso contrario.

| Método | Ruta | Request | Respuesta | FR / Notas |
|---|---|---|---|---|
| GET | `/locales/me` | — | `[local]` (solo los del propietario autenticado) | FR-011 |
| POST | `/locales` | `{ nombre, direccion_texto, lat, lng }` | `local` (estado_aprobacion=`pendiente`) | FR-006, FR-012 |
| PATCH | `/locales/:id` | campos parciales | `local` | |
| POST | `/locales/:id/fotos` | multipart `file` | `foto` | FR-007 |
| PUT | `/locales/:id/servicios` | `{ servicios: [nombre] }` | `[servicio]` | FR-008. Reemplaza el set completo (idempotente). |
| POST | `/locales/:id/canchas` | `{ tipo_deporte, tarifa_diurna, tarifa_nocturna }` | `cancha` | FR-009 |
| PATCH | `/canchas/:id` | `{ tarifa_diurna?, tarifa_nocturna? }` | `cancha` | FR-009 |
| POST | `/canchas/:id/turnos/bloqueo` | `{ fecha, hora_inicio, duracion_minutos, motivo? }` | `turno` (estado=`bloqueado`) | FR-010. 409 si el turno ya existe y está `reservado`. |
| GET | `/solicitudes-cancelacion` | query: `estado?` | `[solicitud]` (solo de sus locales) | FR-017 |
| PATCH | `/solicitudes-cancelacion/:id` | `{ estado: 'aprobada'\|'rechazada' }` | `solicitud` | FR-017. Al aprobar, el turno asociado vuelve a `disponible` (ver data-model.md, máquina de estados). |

Ver [data-model.md](../data-model.md) para las entidades `locales`, `canchas`, `turnos`, `servicios`.
