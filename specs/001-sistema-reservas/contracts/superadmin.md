# Contract: Módulo SuperAdmin

Base: `/admin` · Todos requieren rol `superadmin` autenticado.

| Método | Ruta | Request | Respuesta | FR / Notas |
|---|---|---|---|---|
| GET | `/admin/locales` | query: `estado?` (default `pendiente`) | `[local]` | FR-012 |
| PATCH | `/admin/locales/:id/aprobacion` | `{ estado: 'aprobado'\|'rechazado' }` | `local` | FR-013. Transición válida solo desde `pendiente` (ver data-model.md, máquina de estados). Al aprobar, el local pasa a ser visible en `GET /canchas/search`. |
| GET | `/admin/analiticas` | query: `desde?, hasta?` | `{ totalReservas, localesActivos, localesPendientes }` | FR-014. SC-005 exige que esto refleje actividad con ≤5 min de retraso. |

Ver [data-model.md](../data-model.md#máquinas-de-estado) para la máquina de estados de `locales.estado_aprobacion`.
