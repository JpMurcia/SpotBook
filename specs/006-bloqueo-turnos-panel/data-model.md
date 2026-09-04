# Data Model: Bloqueo Manual de Turnos desde el Panel de Propietario

**Sin cambios de esquema.** Esta feature reutiliza por completo el modelo de datos ya existente
desde `001-sistema-reservas` (`packages/database/src/schema.ts`):

## Entidad reutilizada: `turnos`

| Columna          | Tipo                                      | Rol en esta feature |
|-------------------|---------------------------------------------|----------------------|
| `estado`          | `estado_turno` enum (`disponible` \| `reservado` \| `bloqueado`) | Transición central de la feature (ver abajo) |
| `motivo_bloqueo`  | `text`, nullable                             | Se escribe al bloquear (ya existente), se limpia (`NULL`) al liberar |

## Transición de estado (nueva: `bloqueado → disponible`)

```text
disponible ──bloquear (propietario)──> bloqueado ──liberar (propietario, NUEVO)──> disponible
disponible ──reservar (jugador)──────> reservado                [sin cambios]
```

**Reglas** (ya vigentes para `bloquear`, nuevas para `liberar`):
- `bloquear`: solo permitido si el turno no existe todavía o su `estado` es `disponible` o ya
  `bloqueado` (re-bloquear con otro motivo); **prohibido** si `estado = 'reservado'` (FR-004, ya
  implementado, `ConflictException`).
- `liberar` (nuevo): solo permitido si el turno existe y su `estado` es `bloqueado`; cualquier
  otro caso (no existe, ya `disponible`, o pasó a `reservado` por una condición de carrera) es un
  `409 Conflict` explícito — nunca se libera "a ciegas" un turno que ya no está en el estado
  esperado (Edge Case de la spec sobre condiciones de carrera).

## Por qué no hace falta una tabla de auditoría nueva

La spec no pide un historial de bloqueos/liberaciones (no está en Functional Requirements ni en
Success Criteria) — solo el estado actual visible (FR-001) y la reversibilidad (FR-008). Agregar
una tabla de auditoría sería una abstracción sin un requisito real detrás (Principio II, YAGNI).
