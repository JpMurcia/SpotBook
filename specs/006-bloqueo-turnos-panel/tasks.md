---

description: "Task list for 006-bloqueo-turnos-panel"
---

# Tasks: Bloqueo Manual de Turnos desde el Panel de Propietario

**Input**: Design documents from `/specs/006-bloqueo-turnos-panel/` (spec.md, plan.md,
research.md, data-model.md, contracts/, quickstart.md)

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: No solicitados explícitamente en spec.md — mismo criterio que `001`-`005`. La
verificación real es vía `quickstart.md` (T012).

**Organization**: Tareas agrupadas por historia de usuario. Sin cambios de esquema (ver
data-model.md) — todo el trabajo es backend liviano (dos endpoints pequeños) + una vista nueva en
`apps/web`. El listado de canchas (Foundational) bloquea a las tres historias porque todas
dependen de poder llegar a la vista de una cancha concreta.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: US1 (Ver y bloquear, P1) · US2 (Distinguir reservado de bloqueado, P2) · US3
  (Revertir un bloqueo, P3)

---

## Phase 1: Setup

*Ninguna — no se agregan dependencias nuevas ni configuración de proyecto.*

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: ninguna historia de usuario puede probarse en el panel sin poder llegar antes a
la vista de una cancha concreta.

- [X] T001 En `apps/backend/src/propietario/canchas.service.ts`, agregar
      `listarPorLocal(propietarioId, localId)`: valida propiedad vía
      `LocalesService.assertPropietario` y devuelve las canchas del local (research.md §2)
- [X] T002 En `apps/backend/src/propietario/canchas.controller.ts`, agregar
      `GET /locales/:id/canchas` (mismos guards que el resto del controller), documentado con
      Swagger, delegando en T001 (contracts/bloqueo-turnos.md) (depende de T001)
- [X] T003 [P] En `apps/web/src/lib/api.ts`, agregar `canchasPorLocal(localId)` (`GET
      /locales/:id/canchas`, autenticado) y `turnosPorCancha(canchaId, fecha)` (`GET
      /canchas/:id/turnos?fecha=`, ya existente del lado del backend, nuevo del lado del cliente)
      (depende de T002)
- [X] T004 Crear `apps/web/src/app/propietario/locales/[id]/canchas/page.tsx`: lista las canchas
      del local (T003) con un link "Ver turnos" hacia
      `/propietario/locales/[id]/canchas/[canchaId]/turnos` por cada una; si el local no tiene
      canchas, muestra un estado vacío explícito (depende de T003)
- [X] T005 En `apps/web/src/app/propietario/locales/page.tsx`, agregar por cada local un link
      "Canchas" hacia `/propietario/locales/[id]/canchas` (T004) (depende de T004)

**Checkpoint**: el propietario puede navegar desde "Mis locales" hasta la lista de canchas de un
local propio — las historias de usuario pueden empezar a construir la vista de turnos en sí.

---

## Phase 3: User Story 1 - Ver el estado de los turnos de una cancha y bloquear uno (Priority: P1) 🎯 MVP

**Goal**: el propietario elige una cancha y una fecha, ve el estado de cada turno del día, y
bloquea uno disponible indicando un motivo.

**Independent Test**: con una cancha y turnos ya sembrados, el propietario elige un turno
disponible, lo bloquea indicando un motivo, y se verifica que ese turno deja de aparecer como
disponible para los jugadores inmediatamente.

### Implementation for User Story 1

- [X] T006 [P] [US1] En `apps/web/src/lib/api.ts`, agregar `bloquearTurno(canchaId, input)`
      (`POST /canchas/:id/turnos/bloqueo`, ya existente del lado del backend) tipado con
      `BloquearTurnoInput`/`Turno` de `packages/shared-types` (depende de T003)
- [X] T007 [US1] Crear
      `apps/web/src/app/propietario/locales/[id]/canchas/[canchaId]/turnos/page.tsx`: selector de
      fecha (default hoy) que llama `turnosPorCancha` (T003) y renderiza una grilla de los turnos
      del día con su `estado` (FR-001) (depende de T003)
- [X] T008 [US1] En la misma página, agregar un modal "Bloquear horario manualmente" que se abre
      al elegir un turno `disponible`: campo de motivo (texto libre, opcional) y confirmación que
      llama `bloquearTurno` (T006); si el backend responde 409 (turno ya reservado, FR-004),
      mostrar el mensaje de error tal cual devuelto por la API, no un genérico (depende de T006,
      T007)
- [X] T009 [US1] En la misma página, tras un bloqueo exitoso, refrescar la grilla (re-llamar
      `turnosPorCancha`) para que el turno recién bloqueado se vea de inmediato como tal (SC-002)
      (depende de T008)

**Checkpoint**: US1 funcional y probable de forma independiente (MVP) — el propietario ve y
bloquea turnos de una cancha propia.

---

## Phase 4: User Story 2 - Distinguir reservas de jugadores de bloqueos propios (Priority: P2)

**Goal**: al ver el estado de los turnos, el propietario distingue sin ambigüedad cuáles son
reservas reales de jugadores y cuáles son sus propios bloqueos.

**Independent Test**: con una cancha que tiene tanto turnos reservados como bloqueados, verificar
que la vista los presenta de forma claramente diferenciada.

### Implementation for User Story 2

- [X] T010 [US2] En
      `apps/web/src/app/propietario/locales/[id]/canchas/[canchaId]/turnos/page.tsx` (T007),
      aplicar tres estilos Tailwind claramente distintos por `estado` (disponible: acento verde de
      marca; reservado: tono neutro "ocupado"; bloqueado: tono de advertencia) y mostrar
      `motivoBloqueo` como subtítulo/tooltip en los turnos bloqueados (FR-006, research.md §4)
      (depende de T007)

**Checkpoint**: US1 y US2 funcionan de forma independiente — la grilla ya es inequívoca sin abrir
cada turno.

---

## Phase 5: User Story 3 - Revertir un bloqueo hecho por error (Priority: P3)

**Goal**: el propietario libera un turno que había bloqueado manualmente, si nadie más lo tomó,
dejándolo disponible de nuevo.

**Independent Test**: bloquear un turno y luego revertir ese bloqueo desde la misma vista,
verificando que el turno vuelve a estado disponible para los jugadores.

### Implementation for User Story 3

- [X] T011 [US3] En `apps/backend/src/propietario/turnos.service.ts`, agregar
      `liberar(propietarioId, canchaId, turnoId)`: valida propiedad vía
      `CanchasService.obtenerYValidar` (mismo patrón que `bloquear`), verifica que el turno exista
      y su `estado` sea `bloqueado` (si no, `409 Conflict` explícito), y lo actualiza a
      `estado: 'disponible'`, `motivoBloqueo: null` (FR-008, data-model.md "Transición de estado")
- [X] T012 [US3] En `apps/backend/src/propietario/turnos.controller.ts`, agregar
      `DELETE /canchas/:id/turnos/:turnoId/bloqueo` (mismos guards que `bloquear`), documentado
      con Swagger incluyendo la respuesta 409, delegando en T011
      (contracts/bloqueo-turnos.md) (depende de T011)
- [X] T013 [P] [US3] En `apps/web/src/lib/api.ts`, agregar `liberarTurno(canchaId, turnoId)`
      (`DELETE /canchas/:id/turnos/:turnoId/bloqueo`) (depende de T012)
- [X] T014 [US3] En
      `apps/web/src/app/propietario/locales/[id]/canchas/[canchaId]/turnos/page.tsx` (T007),
      agregar un botón "Liberar" visible solo en turnos `bloqueado`, que llama `liberarTurno`
      (T013) y refresca la grilla (mismo patrón que T009); si el backend responde 409 (ya no
      estaba bloqueado — condición de carrera), mostrar el mensaje de error devuelto por la API
      (depende de T013)

**Checkpoint**: las tres historias de usuario funcionan de forma independiente.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T015 Ejecutar y validar [quickstart.md](quickstart.md) de punta a punta (Principio III),
      incluyendo el Paso 6 (condición de carrera al liberar) y el Paso 7 de aislamiento entre dos
      propietarios distintos

      **Verificado en esta sesión**: todos los pasos con datos reales (backend + Postgres real).
      `GET /locales/:id/canchas` (endpoint nuevo) devuelve la cancha propia; bloquear un turno
      `reservado` da `409`; bloquear uno `disponible` lo pasa a `bloqueado` con el motivo; liberar
      lo devuelve a `disponible`; liberar una segunda vez el mismo turno da `409` (condición de
      carrera); un segundo propietario recibe `403` al listar canchas, bloquear o liberar sobre
      recursos ajenos. Los 24 tests e2e existentes siguen pasando. **Verificado también en el
      navegador real** (`npm run dev:web`, login con el propietario sembrado): "Mis locales" →
      "Canchas" → "Ver turnos" → clic en el turno disponible (20:00) → modal "Bloquear horario
      manualmente" con motivos sugeridos → al confirmar, el turno pasa a "Bloqueado" con
      "Mantenimiento" visible y aparece el botón "Liberar" → al liberar, vuelve a "Disponible" de
      inmediato — todo el flujo end-to-end de US1/US2/US3 sin recargar la página.

      **Corrección encontrada durante esta verificación** (no en la planificación): la hora de los
      turnos llega del backend como `HH:mm:ss` (tipo `time` de Postgres), pero
      `BloquearTurnoInput` exige `HH:mm` exacto — sin el `.slice(0, 5)` agregado al enviar
      `horaInicio` a `bloquearTurno`, el bloqueo desde la UI habría fallado con 400 en todo turno
      ya existente. Corregido en
      `apps/web/src/app/propietario/locales/[id]/canchas/[canchaId]/turnos/page.tsx` antes de
      completar esta tarea.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: vacía.
- **Foundational (Phase 2)**: bloquea las tres historias — sin poder listar canchas y llegar a la
  vista de una, ninguna historia se puede probar en el panel.
- **US1 (Phase 3)**: depende de Foundational.
- **US2 (Phase 4)**: depende de Foundational y de que exista la grilla de US1 (T007) — es
  puramente de estilos sobre la misma página.
- **US3 (Phase 5)**: depende de Foundational; su parte de backend (T011-T012) es independiente de
  US1/US2, pero su botón de UI (T014) se inserta en la página creada por US1 (T007).
- **Polish (Phase 6)**: depende de las historias que se quieran incluir en el release.

### Within Each User Story

- Backend (`api.ts`) antes que la página que lo consume.
- La grilla base (T007, US1) antes que sus estilos diferenciados (T010, US2) y antes que el botón
  de liberar (T014, US3).

### Parallel Opportunities

- T003 (api.ts) puede avanzar en paralelo con T002 una vez lista T001.
- T006 (api.ts de bloqueo) y T013 (api.ts de liberar) tocan el mismo archivo `apps/web/src/lib/api.ts`
  pero son funciones independientes — se pueden escribir en cualquier orden, no son estrictamente
  paralelas por archivo compartido.
- T011-T012 (backend de liberar, US3) pueden avanzar en paralelo con T007-T009 (frontend de US1) —
  son archivos distintos sin dependencia entre sí hasta T014.

---

## Parallel Example: Foundational

```bash
# Lanzar juntas las tareas foundational independientes entre sí una vez lista T002:
Task: "Agregar canchasPorLocal/turnosPorCancha en apps/web/src/lib/api.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Phase 2 (Foundational).
2. Completar Phase 3 (US1).
3. **Detener y validar**: bloquear un turno disponible desde el panel y confirmar el 409 al
   intentar bloquear uno reservado ([quickstart.md](quickstart.md) Pasos 1-4).
4. Demo: el propietario ya puede impedir que se reserve un turno que en la realidad no está
   disponible.

### Incremental Delivery

1. Foundational → navegación hasta la vista de una cancha lista.
2. US1 → validar independientemente → demo (MVP): ver y bloquear turnos.
3. US2 → validar que la distinción visual es inequívoca con datos mixtos.
4. US3 → validar que liberar un turno lo regresa a disponible, y que una condición de carrera da
   409 en vez de un estado inconsistente.
5. Polish → validación end-to-end completa.

---

## Notes

- 15 tareas totales: 0 Setup, 5 Foundational, 4 US1, 1 US2, 4 US3, 1 Polish.
- `[P]` = archivos distintos, sin dependencias pendientes.
- No se generaron tareas de test por historia (no solicitado en spec.md, mismo criterio que
  001-005); T015 cubre la validación manual.
- Endpoints HTTP nuevos: `GET /locales/:id/canchas` (T002) y
  `DELETE /canchas/:id/turnos/:turnoId/bloqueo` (T012) — sin cambios en `packages/database` (ver
  [data-model.md](data-model.md)).
