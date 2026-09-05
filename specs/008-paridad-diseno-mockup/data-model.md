# Data Model: Paridad de diseño con el prototipo + datos semilla de Florencia, Caquetá

## Entidad extendida: `locales`

5 columnas nuevas, todas `text` **nullable** (research.md §1) — sin migración de datos requerida,
los locales existentes quedan con estos campos en `NULL`:

| Columna              | Tipo   | Obligatoria | Rol |
|-----------------------|--------|-------------|-----|
| `ciudad`              | `text` | No | Mostrada en el saludo del jugador (US2 de spec.md) y en "Gestión del local" (US3) |
| `whatsapp_directo`    | `text` | No | Distinto del teléfono de la cuenta del propietario; si está vacío, la página pública sigue usando `whatsappContacto` derivado del teléfono de la cuenta (comportamiento actual, sin cambios) |
| `correo_contacto`     | `text` | No | Mostrado en la página pública si existe |
| `instagram`           | `text` | No | Handle o URL, mostrado en la página pública si existe |
| `facebook`            | `text` | No | Handle o URL, mostrado en la página pública si existe |

**Esquema Zod** (`packages/shared-types/src/local.ts`): se agregan como
`.optional().nullable()` en `Local`, y como `.optional()` en `CrearLocalInput`/
`ActualizarLocalInput` (siguen sin ser parte de la creación mínima del local — la spec no lo pide,
Edge Cases confirman que deben poder quedar vacíos).

## Entidad de solo lectura nueva: `ReservaConContacto`

No es una tabla — es la forma de respuesta del nuevo `GET /propietario/reservas`
(`packages/shared-types/src/reserva.ts`), resultado de unir `reservas` + `turnos` + `canchas` +
`locales` + `usuarios` ya existentes:

```
ReservaConContacto = Reserva
  & { localId, localNombre, canchaId, tipoDeporte, fecha, horaInicio
      jugadorNombre, jugadorTelefono }
```

Reutiliza exactamente los mismos campos que `WhatsappNotificacionesService` ya arma hoy para el
mensaje automático al propietario (`002-notificaciones-whatsapp`) — no expone ningún dato del
jugador que el propietario no reciba ya por WhatsApp al confirmarse la reserva (Assumptions de
spec.md).

## `BuscarCanchasQuery` extendido

Un campo opcional nuevo:

| Campo | Tipo | Rol |
|---|---|---|
| `q` | `z.string().min(1).optional()` | Texto libre; si viene, se aplica `ILIKE '%q%'` sobre `locales.nombre` OR `locales.direccion_texto`, combinado con `AND` al filtro geoespacial (`ST_DWithin`) y de `deporte` ya existentes |

## Datos semilla (`packages/database/src/seed.ts`) — mínimos por entidad (US5, FR-018 a FR-023)

| Entidad | Mínimo | Detalle |
|---|---|---|
| Propietarios | 2 | Los locales se reparten entre ambos (Assumptions de spec.md — sigue probando Principio IV) |
| Jugadores | 5 | Usuarios de rol `jugador`, con teléfono/email únicos |
| SuperAdmin | 1 | Sin cambios respecto al seed actual |
| Locales | 5 | Todos `estado_aprobacion = 'aprobado'`, coordenadas dentro de Florencia, Caquetá (research.md §6), cada uno con ≥1 servicio y ≥1 foto |
| Canchas | 5 | Repartidas entre los 5 locales (mínimo 1 cada uno), cubriendo ≥3 de los 4 `tipo_deporte` |
| Turnos | 5 por cancha | Para la fecha de hoy (calculada en tiempo de ejecución, igual que el seed actual), con una mezcla de `disponible`/`reservado`/`bloqueado` en el conjunto total — no las 5 canchas necesitan las 3 estados cada una, pero el conjunto completo de turnos sembrados sí debe incluir al menos un turno de cada estado |
| Reservas | ≥1 | Sobre alguno de los turnos ya marcados `reservado`, para que el dashboard y la vista de reservas con contacto (US6) tengan datos reales que mostrar sin pasos manuales |

**Coordenadas base** (research.md §6) — 5 puntos fijos con jitter ya aplicado alrededor de
`1.6144, -75.6062` (Florencia, Caquetá), con separación mínima entre sí de ~300 m para que se vean
como pines distintos en el mapa (Edge Case de spec.md).

**Compatibilidad**: el seed sigue sin `onConflictDoNothing` en los `insert` de `usuarios` — sobre
una base que ya tiene los teléfonos de una corrida anterior, `npm run db:seed` seguirá fallando por
duplicado, exactamente igual que hoy (Edge Case de spec.md; no es un comportamiento nuevo de esta
feature).
