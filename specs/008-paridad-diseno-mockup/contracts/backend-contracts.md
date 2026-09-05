# Contract: Búsqueda de canchas con texto libre (extensión)

Base: `/canchas` · Endpoint público ya existente, sin cambio de autenticación.

| Método | Ruta | Query nueva | Respuesta | Notas |
|---|---|---|---|---|
| GET | `/canchas/search` | `+ q?: string` | `CanchaConDistancia[]` (esquema ya existente) | Si `q` viene, se agrega `AND (nombre ILIKE '%q%' OR direccion_texto ILIKE '%q%')` al filtro geoespacial/deporte ya existente (research.md §4) |

**Errores**: sin cambios respecto al endpoint actual (`400` si `lat`/`lng` faltan o son inválidos).

---

# Contract: Editar un local existente (extensión de campos)

Base: `/locales` · Requiere `Authorization: Bearer <accessToken>` con `rol: 'propietario'`, mismo
guard ya usado en el resto de `apps/backend/src/propietario/*`.

| Método | Ruta | Body | Respuesta | Notas |
|---|---|---|---|---|
| PATCH | `/locales/:id` | `ActualizarLocalInput` **+ ciudad?, whatsappDirecto?, correoContacto?, instagram?, facebook?** (todos opcionales) | `Local` (con los campos nuevos incluidos, `null` si no se definieron) | Endpoint ya existente (`005`/`006`); esta feature solo amplía el body/respuesta aceptados, sin cambiar la ruta ni el guard |

**Errores**: sin cambios — `401` sin token, `403` si `:id` no pertenece al propietario autenticado.

`GET /locales/:id` (página pública, sin auth) también devuelve estos 5 campos cuando tienen valor,
para que `apps/web/src/app/local/[id]/page.tsx` los muestre (US3, FR-013).

---

# Contract: Reservas con contacto del jugador (NUEVO)

Base: `/propietario/reservas` · Requiere `Authorization: Bearer <accessToken>` con
`rol: 'propietario'` (`JwtAuthGuard` + `RolesGuard` + `@Roles('propietario')`).

| Método | Ruta | Query | Respuesta | Notas |
|---|---|---|---|---|
| GET | `/propietario/reservas` | `localId?: string` | `ReservaConContacto[]` (ver data-model.md) | **NUEVO**. Sin `localId`, devuelve las reservas de todos los locales del propietario autenticado; con `localId`, solo las de ese local — `403` si ese local no le pertenece (mismo patrón `assertPropietario` de `LocalesService`) |

**Respuesta 200** (ejemplo):

```json
[
  {
    "id": "····-····-····-············",
    "turnoId": "····-····-····-············",
    "jugadorId": "····-····-····-············",
    "estado": "confirmada",
    "createdAt": "2026-09-05T20:34:55.799Z",
    "localId": "····-····-····-············",
    "localNombre": "Cancha Sintética Los Andes",
    "canchaId": "····-····-····-············",
    "tipoDeporte": "voleibol",
    "fecha": "2026-09-05",
    "horaInicio": "17:00",
    "jugadorNombre": "Camila Torres",
    "jugadorTelefono": "+573001234567"
  }
]
```

**Errores**:
- `401`: sin token.
- `403`: rol distinto de `propietario`, o `localId` no pertenece al propietario autenticado.
- Sin `404` propio: un propietario sin reservas responde `200` con un arreglo vacío, igual que el
  resto de listados de este proyecto (p. ej. `GET /locales/:id/canchas`).
