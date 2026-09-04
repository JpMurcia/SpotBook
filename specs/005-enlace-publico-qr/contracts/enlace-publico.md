# Contract: Página Pública del Local y Registro de Visitas

Base: `/locales` · **Sin autenticación** (mismo criterio que `GET /locales/:id` ya existente en
`apps/backend/src/jugador/locales.controller.ts`).

| Método | Ruta | Body | Respuesta | Notas |
|---|---|---|---|---|
| GET | `/locales/:id` | — | detalle del local + `whatsappContacto` (**campo nuevo**, ver abajo) | 404 si no existe o no está `aprobado` (FR-003, ya implementado) |
| GET | `/canchas/:id/turnos?fecha=YYYY-MM-DD` | — | `Turno[]` (ya existente, sin cambios) | Una llamada por cada cancha del local, para la fecha de hoy (research.md §2) |
| POST | `/locales/:id/visitas` | — | `RegistrarVisitaResponse` (nuevo, `packages/shared-types`) | 404 si el local no existe o no está `aprobado` (mismo guard que el detalle); fire-and-forget desde el cliente |

**Respuesta 201** (`POST /locales/:id/visitas`):

```json
{ "id": "b6e2b9b0-....-....-............" }
```

`id` es el identificador de la visita, usado únicamente para el mecanismo de atribución opcional
descrito abajo — el cliente no necesita persistirlo salvo para embeberlo en el deep link de
"Abrir en la app".

**Errores comunes**: 404 si `:id` no corresponde a un local aprobado (idéntico a `GET /locales/:id`,
para no filtrar por un canal distinto si el otro ya lo oculta).

**Campo nuevo en `GET /locales/:id`** (FR-009, research.md §6):

```json
{
  "id": "····-····-····-············",
  "nombre": "Cancha El Golazo",
  "direccionTexto": "Cra 45 #10-20",
  "fotos": [],
  "servicios": ["parqueadero"],
  "canchas": [],
  "whatsappContacto": "https://wa.me/57300....?text=Hola%2C%20vi%20tu%20local..."
}
```

El teléfono del propietario nunca se expone en crudo — solo envuelto en este enlace, con el mismo
criterio que `whatsappLink` en `CrearReservaResponse`.

---

# Contract: Atribución en la Creación de Reserva

Base: `/reservas` · Requiere sesión de jugador (sin cambios de autenticación — extensión de un
endpoint ya existente).

| Método | Ruta | Body | Respuesta | Notas |
|---|---|---|---|---|
| POST | `/reservas` | `CrearReservaInput` (+ `origenVisitaId?`) | `CrearReservaResponse` (sin cambios) | `origenVisitaId` es opcional; si se envía y es válido, la reserva creada queda asociada a esa visita (research.md §5) |

**Body** (`CrearReservaInput` extendido):

```json
{
  "turnoId": "····-····-····-············",
  "origenVisitaId": "····-····-····-············"
}
```

`origenVisitaId` se omite por completo en el flujo normal de reserva (búsqueda en el mapa); solo
la app móvil lo incluye cuando el flujo de reserva se originó en el deep link del enlace público.
Un valor inválido o inexistente se ignora silenciosamente (se guarda `NULL`), nunca produce un
error de validación.

---

# Contract: Métricas del Enlace Público (Propietario)

Base: `/locales` · Requiere `Authorization: Bearer <accessToken>` con `rol: 'propietario'`
(`JwtAuthGuard` + `RolesGuard` + `@Roles('propietario')`, mismo patrón que el resto de
`apps/backend/src/propietario/*`).

| Método | Ruta | Body | Respuesta | Notas |
|---|---|---|---|---|
| GET | `/locales/:id/metricas-enlace` | — | `MetricasEnlace` (nuevo, `packages/shared-types`) | 403 si `:id` no pertenece al propietario autenticado (`LocalesService.assertPropietario`, FR-007/Principio IV) |

**Respuesta 200** (`MetricasEnlace`):

```json
{
  "visitas30d": 42,
  "reservasAtribuidas30d": 3
}
```

**Errores comunes**: 401 sin token; 403 si el rol no es `propietario` o el local es de otro
propietario. Sin 404 propio — un local propio sin visitas responde `200` con ambos campos en cero
(mismo criterio de estado vacío que `004-dashboard-propietario`, no un error).
