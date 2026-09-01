# Feature Specification: Panel de Métricas del Propietario

**Feature Branch**: `004-dashboard-propietario`

**Created**: 2026-08-31

**Status**: Draft

**Input**: User description: "Dashboard propio para el rol Propietario: el mockup interactivo (pantalla \"Dashboard\" del modo Panel Web) muestra reservas de hoy, ocupación de canchas, ingresos estimados y reservas vía WhatsApp, todo filtrado al propietario que inició sesión. Hoy `apps/web` no tiene ninguna pantalla así para Propietario — el único panel de métricas existente (`admin/analiticas`) es agregado de toda la plataforma y solo lo ve SuperAdmin. Falta que cada propietario vea el desempeño de sus propios locales al entrar a su panel."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver el desempeño de mis locales de un vistazo (Priority: P1)

Al entrar a su panel, un propietario ve cuántas reservas tiene para hoy, qué tan ocupadas están sus
canchas y un estimado de los ingresos generados por sus locales — sin tener que abrir cada local
por separado ni pedirle los números a nadie más.

**Why this priority**: es el valor central de la feature; sin esto, un propietario con varios
locales no tiene ninguna forma de saber cómo le está yendo sin revisar manualmente cada reserva.

**Independent Test**: con un propietario sembrado que tiene reservas confirmadas para hoy, entrar a
su panel y verificar que las métricas mostradas (reservas de hoy, ocupación, ingresos estimados)
corresponden exactamente a sus locales y ninguna cifra de otro propietario aparece mezclada.

**Acceptance Scenarios**:

1. **Given** un propietario con locales aprobados y reservas confirmadas para hoy, **When** entra a
   su panel, **Then** ve el número de reservas de hoy, el porcentaje de ocupación de sus canchas y
   un estimado de ingresos, todo calculado solo sobre sus propios locales.
2. **Given** un propietario recién aprobado sin reservas todavía, **When** entra a su panel,
   **Then** ve sus métricas en cero de forma clara, no un error ni una pantalla vacía sin
   explicación.
3. **Given** dos propietarios distintos con locales distintos, **When** cada uno entra a su propio
   panel, **Then** ninguno ve cifras que correspondan a los locales del otro.

---

### User Story 2 - Saber si una notificación automática falló (Priority: P2)

El propietario ve cuántas de sus reservas confirmadas generaron una notificación automática de
WhatsApp exitosa y cuántas fallaron, para saber si necesita revisar manualmente alguna reserva
reciente que no le haya llegado por WhatsApp.

**Why this priority**: complementa la feature de notificaciones automáticas ya existente
(`specs/002-notificaciones-whatsapp/`): sin visibilidad, un propietario no tiene forma de saber que
una notificación falló salvo notando que "no le llegó nada" por su cuenta.

**Independent Test**: con reservas que incluyan al menos un intento de notificación fallido
(registro existente en la tabla de notificaciones), verificar que el panel distingue
cuántas se enviaron correctamente y cuántas no.

**Acceptance Scenarios**:

1. **Given** reservas confirmadas con notificaciones de WhatsApp enviadas y otras fallidas,
   **When** el propietario ve su panel, **Then** puede distinguir cuántas fueron exitosas y cuántas
   fallaron.
2. **Given** un propietario sin ningún intento de notificación fallido, **When** ve su panel,
   **Then** el indicador de fallos se muestra en cero, sin alarmarlo innecesariamente.

---

### User Story 3 - Comparar contra el período anterior (Priority: P3)

El propietario ve, junto a cada métrica principal, una comparación simple contra el período
anterior (por ejemplo, más o menos reservas que ayer), para notar tendencias sin tener que llevar
la cuenta manualmente.

**Why this priority**: es una mejora de contexto sobre la funcionalidad ya entregada en P1; el
panel ya es útil sin ella.

**Independent Test**: con datos de dos días distintos ya sembrados, verificar que la comparación
mostrada junto a "reservas de hoy" refleja correctamente la diferencia contra el día anterior.

**Acceptance Scenarios**:

1. **Given** un propietario con reservas registradas hoy y ayer, **When** ve su panel, **Then** la
   métrica de reservas de hoy muestra también la variación respecto a ayer.

---

### Edge Cases

- ¿Qué pasa si el propietario tiene locales en distintos estados de aprobación? Solo los locales
  aprobados cuentan para las métricas de ocupación e ingresos; un local pendiente no aporta cifras
  todavía.
- ¿Qué pasa si el propietario tiene más de un local? Las métricas se muestran agregadas entre
  todos sus locales en esta iteración (sin filtro por local individual).
- ¿Qué pasa si una reserva fue cancelada después de confirmarse? No debe contarse como reserva
  activa del período mostrado, siguiendo el mismo criterio que ya usan las solicitudes de
  cancelación existentes.
- ¿Qué pasa si el propietario no tiene ningún local aprobado todavía? El panel indica claramente
  que no hay datos que mostrar, en vez de un error.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE mostrar al propietario, al entrar a su panel, el número de reservas
  confirmadas para el día actual en sus locales.
- **FR-002**: El sistema DEBE mostrar el porcentaje u ocupación de las canchas del propietario
  (turnos reservados frente a turnos totales) para el período mostrado.
- **FR-003**: El sistema DEBE mostrar un estimado de ingresos generados por las reservas de sus
  locales en el período mostrado, calculado a partir de las tarifas ya registradas de cada cancha.
- **FR-004**: El sistema DEBE limitar todas las métricas del panel exclusivamente a los locales que
  pertenecen al propietario autenticado, sin excepción.
- **FR-005**: El sistema DEBE mostrar cuántas de las reservas confirmadas del propietario tuvieron
  una notificación automática de WhatsApp exitosa y cuántas fallaron.
- **FR-006**: El sistema DEBE mostrar un estado en cero, claramente explicado, cuando el
  propietario todavía no tiene locales aprobados o reservas.
- **FR-007**: El sistema DEBE ofrecer este panel de métricas como una sección accesible desde la
  navegación existente del panel de Propietario, sin eliminar el acceso actual a "Mis locales" y
  "Solicitudes".
- **FR-008**: El sistema DEBE excluir del conteo de reservas activas cualquier reserva que haya
  sido cancelada.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un propietario puede ver sus métricas clave del día (reservas, ocupación, ingresos)
  en una sola pantalla, sin abrir cada local individualmente.
- **SC-002**: El 100% de las métricas mostradas corresponden únicamente a locales del propietario
  autenticado — cero casos de datos de otro propietario visibles.
- **SC-003**: Un propietario puede identificar cuántas notificaciones automáticas de sus reservas
  fallaron sin necesitar ayuda técnica ni acceso directo a la base de datos.
- **SC-004**: El panel de métricas carga en menos de 2 segundos en condiciones normales de red.

## Assumptions

- Las métricas se agregan sobre todos los locales del propietario en esta primera iteración; un
  filtro por local individual queda fuera de alcance y puede agregarse después si se necesita.
- El período mostrado por defecto es el día actual para conteos (reservas, ocupación) y una
  ventana reciente (p. ej. últimos 30 días) para comparativos; una selección de rango de fechas
  personalizado queda fuera de alcance.
- Los ingresos mostrados son un estimado basado en tarifas registradas por cancha, no un registro
  contable real — coherente con que el pago se coordina fuera de la plataforma (alcance ya
  establecido en `specs/001-sistema-reservas/`).
- Reutiliza el rol y las reglas de aislamiento de Propietario ya existentes (Principio IV de la
  constitución); no introduce ningún permiso nuevo.
