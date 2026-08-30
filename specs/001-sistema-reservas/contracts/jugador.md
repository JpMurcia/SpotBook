# Contract: Módulo Jugador

Base: `/` · Todos requieren rol `jugador` autenticado salvo donde se indique.

| Método | Ruta | Auth | Request | Respuesta | FR / Notas |
|---|---|---|---|---|---|
| GET | `/canchas/search` | pública | query: `lat, lng, radiusKm, deporte?` | `[{ cancha, local, distanciaKm }]` | FR-001, FR-002. Solo `locales.estado_aprobacion = 'aprobado'`. Implementa `ST_DWithin` (research.md §5). |
| GET | `/locales/:id` | pública | — | detalle: fotos, servicios, canchas, tarifas | FR-007, FR-008, FR-009 |
| GET | `/canchas/:id/turnos` | pública | query: `fecha` | `[{ turno_id, hora_inicio, duracion_minutos, estado }]` | FR-003. Solo se listan `disponible`/`reservado` (no se exponen bloqueos con motivo interno al jugador). |
| POST | `/reservas` | jugador | `{ turno_id }` | `{ reserva, whatsappLink }` | FR-004 (unicidad a nivel DB), FR-005 (genera `wa.me` link, ver research.md §7), FR-015 (no procesa pago) |
| GET | `/reservas/me` | jugador | — | `[reserva]` historial propio | |
| POST | `/reservas/:id/solicitudes-cancelacion` | jugador (dueño de la reserva) | `{ motivo? }` | `{ solicitud }` estado `pendiente` | FR-017 — la resuelve el propietario, ver [contracts/propietario.md](propietario.md) |

**Errores comunes**: 409 en `POST /reservas` si el turno ya no está `disponible` (carrera ganada por otro jugador — FR-004).
