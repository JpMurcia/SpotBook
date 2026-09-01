# Data Model: Panel de Métricas del Propietario

Sin tablas ni columnas nuevas — todas las métricas se calculan en vivo a partir de entidades ya
existentes ([001-sistema-reservas/data-model.md](../001-sistema-reservas/data-model.md):
`reservas`, `turnos`, `canchas`, `locales`; y
[002-notificaciones-whatsapp](../002-notificaciones-whatsapp/data-model.md): `notificaciones_whatsapp`).
Ver [research.md](research.md) para cómo se unen y agregan.

## Forma de la respuesta (`PropietarioDashboard`, nuevo esquema Zod en `packages/shared-types`)

No es una tabla de base de datos — es el contrato de salida del endpoint nuevo
(ver [contracts/dashboard.md](contracts/dashboard.md)), documentado aquí porque es la única
estructura de datos nueva que introduce esta feature:

| Campo | Tipo | Origen (FR) |
|---|---|---|
| `reservasHoy` | entero ≥ 0 | FR-001 |
| `reservasAyer` | entero ≥ 0 | FR-001 + US3 (comparación) |
| `turnosReservadosHoy` | entero ≥ 0 | FR-002 (numerador de ocupación) |
| `turnosTotalHoy` | entero ≥ 0 | FR-002 (denominador de ocupación) |
| `ingresosEstimadosHoy` | número ≥ 0 | FR-003 |
| `notificacionesEnviadas` | entero ≥ 0 | FR-005 |
| `notificacionesFallidas` | entero ≥ 0 | FR-005 |

Todos los campos son cero por defecto cuando el propietario no tiene locales aprobados o
reservas todavía (FR-006) — no hay un estado "sin datos" separado del cero.

## Reglas de cálculo (resumen, detalle en research.md)

- **Alcance**: agregado sobre *todos* los locales del propietario autenticado, nunca de otro
  (FR-004) — cada query filtra por `locales.propietario_id`.
- **Período**: "hoy"/"ayer" en zona horaria `America/Bogota` (research.md §5).
- **Ocupación**: `turnosReservadosHoy / turnosTotalHoy` se calcula en el cliente que consuma el
  endpoint (el backend expone ambos números crudos, no un porcentaje ya redondeado, para que quien
  lo muestre decida el formato).
- **Ingresos**: suma de `tarifaNocturna` para turnos con `hora_inicio >= 18:00`, `tarifaDiurna`
  para el resto, solo sobre turnos con una reserva `confirmada` (research.md §3).
