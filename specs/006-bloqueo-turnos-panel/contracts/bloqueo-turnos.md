# Contract: Listar Canchas de un Local Propio

Base: `/locales` · Requiere `Authorization: Bearer <accessToken>` con `rol: 'propietario'`
(`JwtAuthGuard` + `RolesGuard` + `@Roles('propietario')`, mismo patrón que el resto de
`apps/backend/src/propietario/*`).

| Método | Ruta | Body | Respuesta | Notas |
|---|---|---|---|---|
| GET | `/locales/:id/canchas` | — | `Cancha[]` (esquema ya existente en `packages/shared-types`) | **NUEVO**. 403 si `:id` no pertenece al propietario autenticado (research.md §2) |

**Errores**: `401` sin token; `403` rol distinto o local de otro propietario. Sin `404` propio —
un local propio sin canchas responde `200` con un arreglo vacío.

---

# Contract: Ver, Bloquear y Liberar Turnos (Propietario)

Base: `/canchas` · Los dos endpoints de escritura requieren
`Authorization: Bearer <accessToken>` con `rol: 'propietario'` (`JwtAuthGuard` + `RolesGuard` +
`@Roles('propietario')`, mismo patrón que el resto de `apps/backend/src/propietario/*`). El de
lectura es el endpoint público ya existente, sin cambios.

| Método | Ruta | Body | Respuesta | Notas |
|---|---|---|---|---|
| GET | `/canchas/:id/turnos?fecha=YYYY-MM-DD` | — | `Turno[]` (ya existente, sin cambios) | Reutilizado tal cual del módulo `jugador` (research.md §1); incluye `estado` y `motivoBloqueo` |
| POST | `/canchas/:id/turnos/bloqueo` | `BloquearTurnoInput` (ya existente, sin cambios) | `Turno` | Ya implementado; 409 si el turno ya está `reservado` (FR-004) |
| DELETE | `/canchas/:id/turnos/:turnoId/bloqueo` | — | `Turno` (nuevo uso de este endpoint) | **NUEVO**. 403 si la cancha no es del propietario autenticado (FR-007); 409 si el turno no está `bloqueado` |

**Respuesta 200** (`DELETE /canchas/:id/turnos/:turnoId/bloqueo`):

```json
{
  "id": "····-····-····-············",
  "canchaId": "····-····-····-············",
  "fecha": "2026-09-10",
  "horaInicio": "18:00",
  "duracionMinutos": 60,
  "estado": "disponible",
  "motivoBloqueo": null
}
```

**Errores**:
- `401`: sin token.
- `403`: rol distinto de `propietario`, o la cancha (`:id`) no pertenece al propietario
  autenticado.
- `404`: `:turnoId` no existe.
- `409`: el turno existe pero su `estado` no es `bloqueado` en el momento de la solicitud (ya
  liberado, o tomado por una reserva en el ínterin) — mensaje explícito, no genérico.
