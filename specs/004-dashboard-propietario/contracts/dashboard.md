# Contract: Dashboard del Propietario

Base: `/propietario` · Requiere `Authorization: Bearer <accessToken>` con `rol: 'propietario'`
(`JwtAuthGuard` + `RolesGuard` + `@Roles('propietario')`, mismo patrón que el resto de
`apps/backend/src/propietario/*`).

| Método | Ruta | Body | Respuesta | Notas |
|---|---|---|---|---|
| GET | `/propietario/dashboard` | — | `PropietarioDashboard` (ver [data-model.md](../data-model.md)) | Agregado exclusivamente sobre los locales del propietario autenticado (FR-004); nunca de otro. |

**Respuesta 200** (`PropietarioDashboard`, nuevo esquema Zod en `packages/shared-types`):

```json
{
  "reservasHoy": 4,
  "reservasAyer": 3,
  "turnosReservadosHoy": 4,
  "turnosTotalHoy": 9,
  "ingresosEstimadosHoy": 260000,
  "notificacionesEnviadas": 4,
  "notificacionesFallidas": 0
}
```

**Errores comunes**: 401 sin token; 403 si el rol no es `propietario`. Sin 404 — un propietario sin
locales recibe `200` con todos los campos en cero (FR-006), no un error.
