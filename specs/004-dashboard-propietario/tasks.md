---
description: "Task list for 004-dashboard-propietario"
---

# Tasks: Panel de Métricas del Propietario

**Input**: Design documents from `/specs/004-dashboard-propietario/` (spec.md, plan.md,
research.md, data-model.md, contracts/, quickstart.md)

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: No solicitados explícitamente en spec.md — no se generan tareas de test por historia,
mismo criterio que `001-sistema-reservas/tasks.md`, `002-notificaciones-whatsapp/tasks.md` y
`003-login-movil/tasks.md`. La verificación real es vía `quickstart.md` (T015).

**Organization**: Tareas agrupadas por historia de usuario (spec.md) para permitir implementación
y prueba independiente de cada una. Las tres historias comparten un mismo endpoint/respuesta
(`GET /propietario/dashboard`); cada una agrega el cálculo de sus propios campos al mismo
`DashboardService` creado en el Foundational, en vez de agregar endpoints nuevos.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: US1 (Ver desempeño de un vistazo, P1) · US2 (Notificaciones fallidas, P2) · US3
  (Comparar contra ayer, P3)

---

## Phase 1: Setup

- [X] T001 Crear el esquema Zod `PropietarioDashboard` en `packages/shared-types/src/local.ts`
      (junto al `Analiticas` ya existente) con los 7 campos definidos en
      [data-model.md](data-model.md): `reservasHoy`, `reservasAyer`, `turnosReservadosHoy`,
      `turnosTotalHoy`, `ingresosEstimadosHoy`, `notificacionesEnviadas`,
      `notificacionesFallidas` (todos enteros/números ≥ 0)

**Checkpoint**: contrato de datos compartido listo — backend y web pueden tipar contra él.

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: ninguna historia de usuario puede empezar hasta completar esta fase.

- [X] T002 Crear `apps/backend/src/propietario/dashboard.service.ts` con
      `DashboardService.obtener(propietarioId)`: resuelve las fechas de "hoy" y "ayer" en
      `America/Bogota` (mismo criterio que `packages/database/src/seed.ts`, ver
      [research.md §5](research.md)) y devuelve un `PropietarioDashboard` con los 7 campos en
      cero (FR-006) — cada historia posterior reemplaza sus campos por el cálculo real (depende
      de T001)
- [X] T003 Crear `apps/backend/src/propietario/dashboard.controller.ts`: `GET
      /propietario/dashboard` con `JwtAuthGuard` + `RolesGuard` + `@Roles('propietario')`,
      documentado con `@ApiTags`/`@ApiOperation`/`@ApiResponse` (incluyendo 401/403) igual que el
      resto de `apps/backend/src/propietario/*` — ver
      [contracts/dashboard.md](contracts/dashboard.md); delega en
      `DashboardService.obtener(req.user.sub)`, nunca en un `propietarioId` de query/param
      (FR-004) (depende de T002)
- [X] T004 Registrar `DashboardController` y `DashboardService` en
      `apps/backend/src/propietario/propietario.module.ts` (depende de T002, T003)
- [X] T005 [P] Agregar `propietarioDashboard()` en `apps/web/src/lib/api.ts` —
      `GET /propietario/dashboard`, tipado con `PropietarioDashboard` (depende de T001)

**Checkpoint**: el endpoint responde `200` con ceros para cualquier propietario autenticado,
correctamente aislado — las historias de usuario pueden empezar a llenar los cálculos reales.

---

## Phase 3: User Story 1 - Ver el desempeño de mis locales de un vistazo (Priority: P1) 🎯 MVP

**Goal**: al entrar a su panel, un propietario ve reservas de hoy, ocupación e ingresos
estimados de sus propios locales, sin mezclarse con datos de otro propietario.

**Independent Test**: con el propietario sembrado y al menos una reserva confirmada hoy
([quickstart.md](quickstart.md) prerrequisitos), pedir `GET /propietario/dashboard` y verificar
que `reservasHoy`/`turnosReservadosHoy`/`ingresosEstimadosHoy` reflejan exactamente sus datos; con
un segundo propietario sin locales, verificar que todo da cero.

- [X] T006 [US1] En `dashboard.service.ts`, implementar `reservasHoy`: `count(*)` de `reservas`
      con `estado = 'confirmada'`, unida a `turnos` → `canchas` → `locales`, filtrando
      `locales.propietarioId = :propietarioId` y `turnos.fecha = hoy` (FR-001; FR-008 ya cubierto
      por el filtro `estado = 'confirmada'`) (depende de T002)
- [X] T007 [US1] En `dashboard.service.ts`, implementar `turnosReservadosHoy`/`turnosTotalHoy`:
      mismos joins que T006 pero contando `turnos` por `estado` para las canchas del propietario
      en la fecha de hoy, sin filtrar por reserva (FR-002) (depende de T002)
- [X] T008 [US1] En `dashboard.service.ts`, implementar `ingresosEstimadosHoy`: suma de
      `canchas.tarifaNocturna` para turnos con `horaInicio >= 18:00` o `canchas.tarifaDiurna`
      para el resto, solo sobre turnos de hoy con una reserva `confirmada` (FR-003,
      [research.md §3](research.md)) (depende de T002)
- [X] T009 [P] [US1] Crear `apps/web/src/app/propietario/dashboard/page.tsx`: consume
      `api.propietarioDashboard()` (T005) y muestra reservas de hoy, ocupación e ingresos
      estimados con las mismas clases Tailwind/tokens de marca que el resto del panel
      Propietario; si los 7 campos son cero, muestra un estado vacío explícito, no un error
      (FR-006) (depende de T005)
- [X] T010 [US1] Agregar el link "Dashboard" a la navegación de
      `apps/web/src/app/propietario/layout.tsx`, junto a "Mis locales" y "Solicitudes", sin
      quitar ninguno de los dos existentes (FR-007) (depende de T009)

**Checkpoint**: US1 funcional y probable de forma independiente (MVP) — un propietario ve sus
métricas reales, aisladas de cualquier otro propietario.

---

## Phase 4: User Story 2 - Saber si una notificación automática falló (Priority: P2)

**Goal**: el propietario ve cuántas de sus reservas confirmadas notificaron exitosamente por
WhatsApp y cuántas fallaron.

**Independent Test**: con reservas que generaron intentos de notificación éxito y fallo (ver
`002-notificaciones-whatsapp`), pedir `GET /propietario/dashboard` y verificar que
`notificacionesEnviadas`/`notificacionesFallidas` coinciden con
`SELECT estado, count(*) FROM notificaciones_whatsapp WHERE propietario_id = :id GROUP BY estado`.

- [X] T011 [US2] En `dashboard.service.ts`, implementar `notificacionesEnviadas` y
      `notificacionesFallidas`: `SELECT estado, count(*) FROM notificaciones_whatsapp WHERE
      propietario_id = :propietarioId GROUP BY estado` (FR-005,
      [research.md §4](research.md)) (depende de T002)
- [X] T012 [US2] En `apps/web/src/app/propietario/dashboard/page.tsx`, mostrar
      `notificacionesEnviadas`/`notificacionesFallidas` junto a las métricas de US1, resaltando
      visualmente cuando `notificacionesFallidas > 0` (depende de T009, T011)

**Checkpoint**: US1 y US2 funcionan de forma independiente — el propietario ve además cuántas
notificaciones de WhatsApp fallaron.

---

## Phase 5: User Story 3 - Comparar contra el período anterior (Priority: P3)

**Goal**: el propietario ve, junto a "reservas de hoy", la variación respecto a ayer.

**Independent Test**: con reservas confirmadas tanto hoy como ayer, pedir
`GET /propietario/dashboard` y verificar que `reservasAyer` refleja correctamente el conteo del
día anterior.

- [X] T013 [US3] En `dashboard.service.ts`, implementar `reservasAyer`: misma query que
      `reservasHoy` (T006), parametrizada con la fecha de ayer en `America/Bogota`
      ([research.md §5](research.md)) (depende de T006)
- [X] T014 [US3] En `apps/web/src/app/propietario/dashboard/page.tsx`, mostrar la variación de
      `reservasHoy` contra `reservasAyer` junto a esa métrica (depende de T009, T013)

**Checkpoint**: las 3 historias de usuario funcionan de forma independiente.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T015 Ejecutar y validar [quickstart.md](quickstart.md) de punta a punta (Principio III),
      incluyendo el Paso 3 de aislamiento entre dos propietarios distintos — declarar
      explícitamente cualquier paso no verificable en el entorno disponible

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias — puede iniciar de inmediato.
- **Foundational (Phase 2)**: depende de Setup — bloquea las tres historias de usuario.
- **US1 (Phase 3)**: depende de Foundational.
- **US2 (Phase 4)**: depende de Foundational; en la práctica añade campos al mismo
  `dashboard.service.ts`/`page.tsx` que crea US1, así que conviene hacerla después en un equipo
  pequeño, aunque no depende de ningún cálculo de US1.
- **US3 (Phase 5)**: depende de Foundational y reutiliza directamente la query de T006 (US1) —
  es la única historia con una dependencia real sobre otra historia (T013 depende de T006).
- **Polish (Phase 6)**: depende de las historias que se quieran incluir en el release.

### Within Each User Story

- Cálculo en `dashboard.service.ts` antes que su presentación en `page.tsx`.
- Foundational (T001-T005) siempre antes que cualquier tarea de historia.

### Parallel Opportunities

- T005 (api.ts) puede correr en paralelo con T002-T004 (backend) — son archivos distintos, ambos
  solo dependen de T001.
- T006, T007 y T008 (los 3 cálculos de US1 en `dashboard.service.ts`) tocan el mismo archivo, así
  que no son estrictamente paralelos entre sí pese a ser lógicamente independientes.
- T009 (page.tsx) puede empezar en paralelo con T006-T008 una vez existe T005 — se conecta a los
  campos reales recién al terminar esas tareas.

---

## Parallel Example: Foundational

```bash
# Lanzar juntas las tareas foundational independientes entre sí:
Task: "Crear dashboard.controller.ts + dashboard.service.ts en apps/backend/src/propietario/"
Task: "Agregar propietarioDashboard() en apps/web/src/lib/api.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Phase 1 (Setup) y Phase 2 (Foundational).
2. Completar Phase 3 (US1).
3. **Detener y validar**: `GET /propietario/dashboard` con dos propietarios distintos
   ([quickstart.md](quickstart.md) Pasos 1-3).
4. Demo: el propietario ve sus métricas reales, sin fugas de otro propietario.

### Incremental Delivery

1. Setup + Foundational → contrato y endpoint listos, todo en cero.
2. US1 → validar independientemente → demo (MVP): reservas/ocupación/ingresos reales.
3. US2 → forzar un fallo de notificación (o reutilizar uno ya registrado) → validar el conteo.
4. US3 → validar la comparación contra ayer.
5. Polish → validación end-to-end completa.

---

## Notes

- 15 tareas totales: 1 Setup, 4 Foundational, 5 US1, 2 US2, 2 US3, 1 Polish.
- `[P]` = archivos distintos, sin dependencias pendientes.
- No se generaron tareas de test por historia (no solicitado en spec.md, mismo criterio que
  001/002/003); T015 cubre la validación manual.
- Commitear tras cada tarea o grupo lógico pequeño.
- Único endpoint HTTP nuevo de esta feature: `GET /propietario/dashboard` (Swagger vía T003,
  Constitution Check de plan.md) — sin cambios en `packages/database` (sin tablas nuevas, ver
  [data-model.md](data-model.md)).
