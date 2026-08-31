---
description: "Task list for 001-sistema-reservas"
---

# Tasks: Sistema de Reservas de Canchas Sintéticas (Fútbol y Voleibol)

**Input**: Design documents from `/specs/001-sistema-reservas/` (spec.md, plan.md, research.md, data-model.md, contracts/, quickstart.md)

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: No solicitados explícitamente en spec.md — no se generan tareas de test por historia; ver T048 para hardening y T047 para validación manual vía quickstart.md.

**Organization**: Tareas agrupadas por historia de usuario (spec.md) para permitir implementación y prueba independiente de cada una.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: US1 (Jugador, P1) · US2 (Propietario, P2) · US3 (SuperAdmin, P3)

---

## Phase 1: Setup (Shared Infrastructure)

- [X] T001 Inicializar repositorio git en la raíz y crear `.gitignore` (`node_modules/`, `dist/`, `.next/`, `.expo/`, `.env`, y `.claude/` según la advertencia de seguridad de `specify init`)
- [X] T002 Commit inicial con el estado actual del proyecto (SpecKit, `docker-compose.yml`, estructura de `apps/`/`packages/`, `specs/001-sistema-reservas/`)
- [X] T003 [P] Scaffold del backend NestJS en `apps/backend` con estructura `src/{auth,jugador,propietario,superadmin,common}`
- [X] T004 [P] Scaffold de Next.js (App Router) en `apps/web`
- [X] T005 [P] Scaffold de Expo en `apps/mobile`
- [X] T006 [P] Inicializar `packages/database` como paquete npm con Drizzle Kit configurado contra `DATABASE_URL`
- [X] T007 [P] Inicializar `packages/shared-types` como paquete npm con dependencia `zod`
- [X] T008 Configurar `tsconfig.json` base en la raíz, extendido por cada app/paquete
- [X] T009 [P] Configurar ESLint + Prettier compartidos en la raíz

**Checkpoint**: monorepo instalable (`npm install` en la raíz resuelve los 5 workspaces).

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: ninguna historia de usuario puede empezar hasta completar esta fase.

- [X] T010 Definir el schema Drizzle completo en `packages/database/src/schema.ts` (tablas de [data-model.md](data-model.md): `usuarios`, `locales`, `fotos_local`, `servicios`, `local_servicios`, `canchas`, `turnos`, `reservas`, `solicitudes_cancelacion`), incluyendo el índice GiST sobre `locales.ubicacion`
- [X] T011 Generar y aplicar la migración inicial en `packages/database/migrations/` (incluye `CREATE EXTENSION IF NOT EXISTS postgis;`)
- [X] T012 [P] Script de seed en `packages/database/src/seed.ts` (propietario, local `aprobado`, cancha `futbol_5`, turnos `disponible` de hoy — usado por [quickstart.md](quickstart.md))
- [X] T013 [P] Esquemas Zod base (un archivo por entidad) en `packages/shared-types/src/`
- [X] T014 Implementar módulo de autenticación (JWT access+refresh, hash `argon2`) en `apps/backend/src/auth/` según [contracts/auth.md](contracts/auth.md)
- [X] T015 [P] Implementar guards de rol (`JugadorGuard`, `PropietarioGuard`, `SuperAdminGuard`) en `apps/backend/src/common/guards/`
- [X] T016 Configurar el provider de Drizzle inyectable hacia `packages/database` en `apps/backend/src/common/database.module.ts`
- [X] T017 [P] Configurar filtro de excepciones HTTP global en `apps/backend/src/common/http-exception.filter.ts`
- [X] T018 Configurar `ConfigModule`/`.env` en `apps/backend` apuntando al `DATABASE_URL` de `docker-compose.yml` (puerto 5401)

**Checkpoint**: fundación lista — las historias de usuario pueden empezar en paralelo.

---

## Phase 3: User Story 1 - Búsqueda y reserva de cancha (Jugador) (Priority: P1) 🎯 MVP

**Goal**: un jugador busca canchas por geolocalización, filtra por deporte, reserva un turno y recibe el enlace de WhatsApp.

**Independent Test**: con los datos sembrados en T012, ejecutar el flujo del paso 5 de [quickstart.md](quickstart.md) sin que el Módulo Propietario esté operativo.

- [X] T019 [P] [US1] Crear `JugadorModule` en `apps/backend/src/jugador/jugador.module.ts`
- [X] T020 [US1] Implementar `GET /canchas/search` (`ST_DWithin`, ver [research.md §5](research.md)) en `apps/backend/src/jugador/canchas.controller.ts` + `canchas.service.ts`
- [X] T021 [US1] Implementar `GET /locales/:id` en `apps/backend/src/jugador/locales.controller.ts`
- [X] T022 [US1] Implementar `GET /canchas/:id/turnos` en `apps/backend/src/jugador/turnos.controller.ts`
- [X] T023 [US1] Implementar `POST /reservas` (transacción apoyada en el `UNIQUE (cancha_id, fecha, hora_inicio)` de data-model.md) en `apps/backend/src/jugador/reservas.controller.ts` + `reservas.service.ts`
- [X] T024 [US1] Implementar `GET /reservas/me` en `apps/backend/src/jugador/reservas.controller.ts`
- [X] T025 [US1] Implementar `POST /reservas/:id/solicitudes-cancelacion` en `apps/backend/src/jugador/solicitudes-cancelacion.controller.ts`
- [X] T026 [P] [US1] Utilidad de generación de enlace `wa.me` en `apps/backend/src/common/whatsapp-link.util.ts`
- [X] T027 [P] [US1] Pantalla de mapa + filtros por deporte (`react-native-maps`, `expo-location`) en `apps/mobile/src/screens/MapaScreen.tsx`
- [X] T028 [P] [US1] Pantalla de detalle de local + selección de turno en `apps/mobile/src/screens/LocalDetalleScreen.tsx`
- [X] T029 [US1] Pantalla de confirmación de reserva + apertura del enlace de WhatsApp en `apps/mobile/src/screens/ConfirmarReservaScreen.tsx`
- [X] T030 [US1] Cliente HTTP hacia `apps/backend` (tipado con `packages/shared-types`) en `apps/mobile/src/lib/api.ts`

**Checkpoint**: US1 funcional y probable de forma independiente (MVP).

**Nota de implementación**: T025 (`solicitudes-cancelacion`) quedó implementado dentro de `reservas.controller.ts`/`reservas.service.ts` en vez de un archivo separado — mismo recurso (`/reservas/:id/solicitudes-cancelacion`), sin justificar un controller propio para un solo endpoint.

---

## Phase 4: User Story 2 - Registro y gestión de locales (Propietario) (Priority: P2)

**Goal**: un propietario registra y administra sus locales/canchas (fotos, servicios, tarifas, bloqueos).

**Independent Test**: crear un local completo vía [contracts/propietario.md](contracts/propietario.md) sin que haya jugadores activos.

- [X] T031 [P] [US2] Crear `PropietarioModule` en `apps/backend/src/propietario/propietario.module.ts`
- [X] T032 [US2] Implementar `POST/PATCH /locales`, `GET /locales/me` (aislamiento multi-tenant, FR-011) en `apps/backend/src/propietario/locales.controller.ts`
- [X] T033 [US2] Implementar `POST /locales/:id/fotos` en `apps/backend/src/propietario/fotos.controller.ts`
- [X] T034 [US2] Implementar `PUT /locales/:id/servicios` en `apps/backend/src/propietario/servicios.controller.ts`
- [X] T035 [US2] Implementar `POST /locales/:id/canchas`, `PATCH /canchas/:id` en `apps/backend/src/propietario/canchas.controller.ts`
- [X] T036 [US2] Implementar `POST /canchas/:id/turnos/bloqueo` en `apps/backend/src/propietario/turnos.controller.ts`
- [X] T037 [US2] Implementar `GET/PATCH /solicitudes-cancelacion` (libera el turno al aprobar, ver data-model.md) en `apps/backend/src/propietario/solicitudes-cancelacion.controller.ts`
- [X] T038 [P] [US2] Panel "Mis locales" en `apps/web/src/app/propietario/locales/page.tsx`
- [X] T039 [P] [US2] Formulario de alta de local (fotos, servicios, tarifas) en `apps/web/src/app/propietario/locales/nuevo/page.tsx`
- [X] T040 [US2] Vista de solicitudes de cancelación pendientes en `apps/web/src/app/propietario/solicitudes/page.tsx`

**Checkpoint**: US1 y US2 funcionan de forma independiente.

---

## Phase 5: User Story 3 - Aprobación de locales y analíticas (SuperAdmin) (Priority: P3)

**Goal**: un SuperAdmin aprueba/rechaza locales pendientes y consulta analíticas agregadas.

**Independent Test**: crear un local pendiente (seed o vía US2) y aprobarlo/rechazarlo sin jugadores activos, ver [contracts/superadmin.md](contracts/superadmin.md).

- [X] T041 [P] [US3] Crear `SuperAdminModule` en `apps/backend/src/superadmin/superadmin.module.ts`
- [X] T042 [US3] Implementar `GET /admin/locales`, `PATCH /admin/locales/:id/aprobacion` en `apps/backend/src/superadmin/locales.controller.ts`
- [X] T043 [US3] Implementar `GET /admin/analiticas` en `apps/backend/src/superadmin/analiticas.controller.ts`
- [X] T044 [P] [US3] Panel de locales pendientes en `apps/web/src/app/admin/locales/page.tsx`
- [X] T045 [P] [US3] Panel de analíticas en `apps/web/src/app/admin/analiticas/page.tsx`

**Checkpoint**: los 3 módulos funcionan de forma independiente.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T046 [P] Landing SEO pública en `apps/web/src/app/page.tsx` (se actualizó el root page existente en vez de crear un route group `(landing)`, que hubiera chocado con la ruta `/` ya usada)
- [X] T047 Ejecutar y validar [quickstart.md](quickstart.md) de punta a punta
- [X] T048 [P] Hardening básico (rate limiting en `/auth`, helmet) en `apps/backend`
- [X] T049 Ejecutar `/speckit-constitution` para fijar los principios del proyecto
- [X] T050 [P] Documentar variables de entorno reales por app (`README.md` en cada `apps/*` y `packages/database`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias — puede iniciar de inmediato.
- **Foundational (Phase 2)**: depende de Setup — bloquea todas las historias.
- **Historias de usuario (Phase 3-5)**: todas dependen de Foundational; luego pueden avanzar en paralelo o en orden de prioridad (P1 → P2 → P3).
- **Polish (Phase 6)**: depende de las historias que se quieran incluir en el release.

### User Story Dependencies

- **US1 (P1)**: sin dependencia de otras historias (usa datos sembrados en T012).
- **US2 (P2)**: sin dependencia funcional de US1, pero en producción es la fuente real de los locales que US1 busca.
- **US3 (P3)**: consume locales creados por US2 (o por el seed) para tener algo que aprobar.

### Within Each User Story

- Modelos/schema (Phase 2) antes que servicios; servicios antes que endpoints; backend antes que la pantalla/página que lo consume.
- Historia completa antes de pasar a la siguiente en un equipo pequeño (secuencial P1 → P2 → P3).

### Parallel Opportunities

- Todas las tareas [P] de Setup y Foundational pueden correr en paralelo entre sí.
- Tras Foundational, US1/US2/US3 pueden trabajarse en paralelo si hay capacidad de equipo.
- Dentro de US1: T019, T026, T027, T028 en paralelo (archivos distintos).

---

## Parallel Example: User Story 1

```bash
# Backend (archivos distintos, sin dependencias entre sí):
Task: "Crear JugadorModule en apps/backend/src/jugador/jugador.module.ts"
Task: "Utilidad de enlace WhatsApp en apps/backend/src/common/whatsapp-link.util.ts"

# Mobile (archivos distintos):
Task: "Pantalla de mapa en apps/mobile/src/screens/MapaScreen.tsx"
Task: "Pantalla de detalle de local en apps/mobile/src/screens/LocalDetalleScreen.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Phase 1 (Setup) y Phase 2 (Foundational).
2. Completar Phase 3 (US1).
3. **Detener y validar**: correr [quickstart.md](quickstart.md) paso 5 de punta a punta.
4. Demo del flujo Jugador con datos sembrados, sin backoffice todavía.

### Incremental Delivery

1. Setup + Foundational → base lista.
2. US1 → validar independientemente → demo (MVP).
3. US2 → ahora los locales los crea un propietario real, no solo el seed.
4. US3 → gobernanza sobre los locales creados por propietarios reales.
5. Polish → landing, hardening, constitución del proyecto.

---

## Notes

- 50 tareas totales: 9 Setup, 9 Foundational, 12 US1, 10 US2, 5 US3, 5 Polish.
- `[P]` = archivos distintos, sin dependencias pendientes.
- No se generaron tareas de test por historia (no solicitado en spec.md); T048 cubre hardening y T047 la validación manual.
- Commitear tras cada tarea o grupo lógico (T001-T002 ya dejan el repo listo para eso).
- **Estado actual**: T001-T050 completas. Las 50 tareas del feature 001-sistema-reservas están implementadas y verificadas end-to-end (curl + navegador real). Constitución del proyecto ratificada en v1.0.0.

## Adenda: Tests automatizados (post-T050, a pedido explícito del usuario)

Research.md §8 había diferido esto ("sin tareas de test automatizado... salvo que se pidan
explícitamente"). El usuario los pidió, así que se implementó lo siguiente:

- `apps/backend/test/`: suite Jest + Supertest (`npm run test:e2e -w apps/backend`) contra
  una base de datos de test real y aislada (`canchas_test_db`, mismo contenedor Docker) —
  no mocks de Drizzle/PostGIS, para que las pruebas validen las mismas consultas espaciales,
  transacciones y constraints que corren en producción (Principio III de la constitución).
- 5 archivos, 24 tests: `auth`, `jugador` (incluye el 409 de doble reserva), `propietario`
  (incluye aislamiento multi-tenant y el 409 de bloquear un turno ya reservado),
  `superadmin` (incluye el 409 de re-aprobar un local), y un `throttler` dedicado que prueba
  el límite real de `/auth/login`.
- `DatabaseModule` ganó un `onModuleDestroy` que cierra la conexión de Postgres — sin esto,
  Jest quedaba colgado tras terminar los tests (necesitaba `--forceExit` como parche).
- Fuera de alcance de esta pasada: tests de `apps/web` y `apps/mobile` (no se pidieron;
  research.md ya documenta Jest+RTL / React Native Testing Library como la elección si se piden después).
