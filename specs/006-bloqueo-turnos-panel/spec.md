# Feature Specification: Bloqueo Manual de Turnos desde el Panel de Propietario

**Feature Branch**: `006-bloqueo-turnos-panel`

**Created**: 2026-08-31

**Status**: Draft

**Input**: User description: "Bloqueo manual de horarios para el rol Propietario: el mockup interactivo (modal \"Bloquear horario manualmente\" del modo Panel Web) permite bloquear un turno por mantenimiento, evento privado u otra razón. El backend ya soporta esto (`POST /canchas/:id/turnos/bloqueo`, estado `bloqueado` ya modelado en `turnos`), pero `apps/web` no tiene ninguna pantalla que lo use — no hay calendario ni acción de bloqueo visible para el propietario. Falta la interfaz para que un propietario realmente pueda bloquear (y revertir) turnos de sus canchas."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver el estado de los turnos de una cancha y bloquear uno (Priority: P1)

Un propietario elige una de sus canchas y una fecha, ve el estado de cada turno del día
(disponible, reservado o bloqueado), y bloquea uno que está disponible indicando un motivo —por
ejemplo, porque la cancha estará en mantenimiento o porque ya tiene una reserva presencial pactada
fuera de la plataforma.

**Why this priority**: es el valor central de la feature — hoy el propietario no tiene ninguna
forma de impedir que un jugador reserve un turno que en la realidad no está disponible, salvo
contactando soporte o dejando que se reserve por error.

**Independent Test**: con una cancha y turnos ya sembrados, el propietario elige un turno
disponible, lo bloquea indicando un motivo, y se verifica que ese turno deja de aparecer como
disponible para los jugadores inmediatamente.

**Acceptance Scenarios**:

1. **Given** una cancha del propietario con turnos del día en distintos estados, **When** el
   propietario abre la vista de esa cancha para una fecha, **Then** ve claramente cuáles turnos
   están disponibles, cuáles reservados y cuáles ya bloqueados.
2. **Given** un turno disponible de una cancha propia, **When** el propietario lo bloquea
   indicando un motivo, **Then** el turno pasa a estado bloqueado y deja de ofrecerse a los
   jugadores de inmediato.
3. **Given** un turno que ya fue reservado por un jugador, **When** el propietario intenta
   bloquearlo, **Then** el sistema se lo impide y explica que ya está reservado.

---

### User Story 2 - Distinguir reservas de jugadores de bloqueos propios (Priority: P2)

Al ver el estado de los turnos de una cancha, el propietario distingue visualmente, sin
ambigüedad, cuáles turnos ocupados corresponden a una reserva real de un jugador y cuáles son
bloqueos que él mismo creó.

**Why this priority**: sin esta distinción, un propietario podría confundir una reserva paga de un
jugador con su propio bloqueo de mantenimiento, con riesgo de cancelar una reserva real por error.

**Independent Test**: con una cancha que tiene tanto turnos reservados por jugadores como turnos
bloqueados manualmente, verificar que la vista los presenta de forma claramente diferenciada.

**Acceptance Scenarios**:

1. **Given** una cancha con turnos reservados por jugadores y turnos bloqueados por el propietario,
   **When** el propietario ve la vista de esa cancha, **Then** puede identificar cuáles son cuáles
   sin necesidad de abrir cada turno individualmente.

---

### User Story 3 - Revertir un bloqueo hecho por error (Priority: P3)

El propietario libera un turno que había bloqueado manualmente, si todavía nadie más lo tomó,
dejándolo disponible de nuevo para los jugadores.

**Why this priority**: cubre un caso de corrección de errores; la feature ya entrega su valor
principal (P1/P2) sin esta capacidad, aunque un bloqueo hecho por error quedaría fijo hasta
resolverse manualmente.

**Independent Test**: bloquear un turno y luego revertir ese bloqueo desde la misma vista,
verificando que el turno vuelve a estado disponible para los jugadores.

**Acceptance Scenarios**:

1. **Given** un turno que el propietario bloqueó manualmente y que nadie más tomó después, **When**
   el propietario decide liberarlo, **Then** el turno vuelve a estar disponible para los jugadores.

---

### Edge Cases

- ¿Qué pasa si dos acciones sobre el mismo turno ocurren casi al mismo tiempo (un jugador
  reservando mientras el propietario intenta bloquear)? Gana la primera que se procese; la otra ve
  un mensaje claro de que el turno ya no está disponible en ese estado.
- ¿Qué pasa si el propietario intenta bloquear un turno de una cancha que no le pertenece? El
  sistema lo impide, igual que cualquier otra acción sobre recursos de otro propietario.
- ¿Qué pasa si el propietario no indica un motivo al bloquear? El sistema permite el bloqueo igual;
  el motivo es una ayuda para el propio propietario, no un dato obligatorio.
- ¿Qué pasa si un turno bloqueado nunca se libera? Permanece bloqueado indefinidamente hasta que el
  propietario decida liberarlo — no existe una expiración automática en esta iteración.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE mostrar al propietario, para una cancha y fecha elegidas, el estado
  de cada turno del día: disponible, reservado o bloqueado.
- **FR-002**: El sistema DEBE permitir al propietario bloquear manualmente un turno disponible de
  una cancha propia, indicando opcionalmente un motivo.
- **FR-003**: El sistema DEBE ofrecer motivos sugeridos comunes (por ejemplo, mantenimiento,
  reserva presencial, uso personal) al bloquear un turno, sin impedir que el propietario escriba un
  motivo distinto.
- **FR-004**: El sistema NO DEBE permitir bloquear un turno que ya esté reservado por un jugador o
  que ya esté bloqueado.
- **FR-005**: Un turno recién bloqueado DEBE dejar de estar disponible para los jugadores de forma
  inmediata.
- **FR-006**: El sistema DEBE mostrar de forma visualmente diferenciada, para el propietario, los
  turnos reservados por jugadores frente a los turnos bloqueados manualmente.
- **FR-007**: El sistema DEBE limitar esta funcionalidad exclusivamente a canchas que pertenecen al
  propietario autenticado.
- **FR-008**: El sistema DEBE permitir al propietario liberar (revertir) un turno que él mismo
  bloqueó manualmente, mientras siga sin ser tomado por nadie más, devolviéndolo a estado
  disponible.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un propietario puede bloquear un turno específico de una de sus canchas en menos de
  30 segundos desde que abre la vista de esa cancha.
- **SC-002**: El 0% de los turnos bloqueados queda visible como disponible para los jugadores
  después del bloqueo.
- **SC-003**: El propietario distingue correctamente, en el 100% de los casos observados, cuáles
  turnos ocupados son reservas de jugadores y cuáles son bloqueos propios.
- **SC-004**: Un propietario puede revertir un bloqueo propio hecho por error en menos de 30
  segundos, siempre que el turno siga libre de otras reservas.

## Assumptions

- Reutiliza el estado `bloqueado` ya modelado en `turnos` y el endpoint de bloqueo ya existente
  (`POST /canchas/:id/turnos/bloqueo`) — esta feature es principalmente de interfaz.
- Revertir un bloqueo (FR-008/US3) puede requerir una capacidad de backend nueva, ya que hoy solo
  existe la acción de bloquear, no la de liberar un turno bloqueado; se documenta como parte de
  esta especificación y se resuelve como una extensión técnica menor durante la planificación.
- Los motivos sugeridos (mantenimiento, reserva presencial, uso personal) son solo ayuda de
  interfaz; el campo de motivo sigue siendo texto libre y opcional, sin cambiar el contrato ya
  existente.
- No se incluye bloqueo recurrente o masivo (por ejemplo, "bloquear todos los martes a esta hora")
  en esta iteración — solo turnos individuales, uno a la vez.
- No se incluye una notificación al jugador cuando un turno se bloquea, porque un turno bloqueado
  nunca llegó a tener una reserva de jugador asociada (ver FR-004).
