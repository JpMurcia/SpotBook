---

description: "Task list for 008-paridad-diseno-mockup"
---

# Tasks: Paridad de diseño con el prototipo + datos semilla de Florencia, Caquetá

**Input**: Design documents from `/specs/008-paridad-diseno-mockup/` (spec.md, plan.md,
research.md, data-model.md, contracts/, quickstart.md)

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: No solicitados explícitamente en spec.md — mismo criterio que `001`-`007`. La
verificación real es vía `quickstart.md` (T040), más los 24 tests e2e de backend ya existentes que
deben seguir pasando (T042).

**Organization**: 7 historias de usuario, agrupadas en 3 bloques de prioridad (P1: US1, US2, US5 ·
P2: US3, US4 · P3: US6, US7), en ese orden. FR-004/FR-005 (búsqueda de texto y saludo+tarjetas en
Explorar) y FR-008 (rol en registro) no tenían un Acceptance Scenario propio en spec.md — se
mapearon a US1 (Explorar es la puerta de entrada al flujo de precio) y US2 (registro/sesión)
respectivamente, como indica la regla de "historia más temprana" cuando un requisito es
transversal.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: US1 (precio antes de reservar, P1) · US2 (navegación + Mis reservas, P1) · US5
  (datos semilla Florencia, P1) · US3 (Gestión del local, P2) · US4 (agenda visual del dashboard,
  P2) · US6 (reservas con contacto, P3) · US7 (compartir + QR SVG, P3)

---

## Phase 1: Setup

*Ninguna — no se agregan dependencias nuevas ni configuración de proyecto (research.md, sin
librerías nuevas).*

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: sin esto, ni el saludo de Explorar (US1) ni la pantalla de Perfil (US2) tienen de
dónde leer el nombre/rol del usuario ya autenticado.

- [X] T001 En `apps/mobile/src/lib/session.ts`, extender `Sesion` para incluir `usuario:
      { nombre: string; telefono: string; rol: string }` junto a los tokens; en
      `apps/mobile/App.tsx`, guardar ese `usuario` (ya presente en `AuthResponse` de
      login/registro) en cada `guardarSesion(...)` y exponerlo como estado de la app para que
      cualquier pantalla post-login pueda leerlo (usado por US1 T006 y US2 T012)

**Checkpoint**: el nombre/rol del usuario autenticado está disponible en toda la app mobile sin
volver a pedirlo al backend.

---

## Phase 3: User Story 1 - El jugador ve el precio antes de reservar (Priority: P1) 🎯 MVP

**Goal**: el jugador busca (por deporte o texto libre), ve fotos/precio/fecha en el detalle de un
local, y ve un resumen con el valor total antes de confirmar la reserva.

**Independent Test**: con datos sembrados reales, abrir la app mobile, buscar por texto o deporte,
entrar al detalle de un local y verificar que se ve el precio de cada turno, se puede elegir un día
distinto a hoy, y el checkout muestra un resumen con desglose de valor antes de confirmar.

### Implementation for User Story 1

- [X] T002 [P] [US1] En `packages/shared-types/src/cancha.ts`, agregar `q: z.string().min(1)
      .optional()` a `BuscarCanchasQuery` (FR-004, data-model.md)
- [X] T003 [US1] En `apps/backend/src/jugador/canchas.service.ts`, cuando `q` venga en la query,
      agregar `AND (nombre ILIKE '%q%' OR direccion_texto ILIKE '%q%')` al filtro geoespacial/
      deporte ya existente (research.md §4) (depende de T002)
- [X] T004 [US1] En `apps/backend/src/jugador/canchas.controller.ts`, documentar el nuevo query
      param `q` de `GET /canchas/search` con Swagger (contracts/backend-contracts.md) (depende de
      T003)
- [X] T005 [P] [US1] En `apps/mobile/src/lib/api.ts`, hacer que `buscarCanchas(...)` reenvíe `q`
      cuando se provea (depende de T002)
- [X] T006 [US1] En `apps/mobile/src/screens/MapaScreen.tsx`, agregar: saludo con el nombre del
      usuario (T001) y la ciudad detectada, una barra de búsqueda de texto libre que llama
      `buscarCanchas` con `q` (T005), y un listado de tarjetas de canchas cercanas debajo del mapa
      (foto si existe, deporte, distancia, precio "desde", amenidades) sincronizado con los pines
      ya existentes (FR-004, FR-005)
- [X] T007 [US1] En `apps/mobile/src/screens/LocalDetalleScreen.tsx`, mostrar la galería de fotos
      del local (`local.fotos`, ya devuelto por el backend pero ignorado hoy), el precio
      (`tarifaDiurna`/`tarifaNocturna`, con indicador de recargo nocturno) de cada turno, un
      selector para elegir cualquier día con turnos configurados dentro de los próximos 7 días, y
      los servicios como chips en vez de texto plano (FR-006)
- [X] T008 [US1] En `apps/mobile/App.tsx`, extender el tipo `Ruta` para que el paso a
      `'confirmarReserva'` lleve también los datos de display ya obtenidos en T007 (nombre del
      local, dirección, nombre de la cancha, fecha, hora, tarifa aplicable) en vez de solo
      `turnoId`/`localId`, evitando un refetch (depende de T007)
- [X] T009 [US1] En `apps/mobile/src/screens/ConfirmarReservaScreen.tsx`, mostrar una tarjeta de
      resumen (local, cancha, dirección, fecha, hora) y un desglose de valor (tarifa base, recargo
      nocturno si aplica, total) antes del botón de confirmar, junto con el aviso de que el pago se
      coordina directo con el propietario (FR-007) (depende de T008)

**Checkpoint**: US1 funcional y probable de forma independiente (MVP) — el jugador ve precio y
resumen completos antes de confirmar cualquier reserva.

---

## Phase 4: User Story 2 - El jugador consulta su historial y su perfil (Priority: P1)

**Goal**: navegación por pestañas persistente y una pantalla "Mis reservas" que consume el
`GET /reservas/me` que el backend ya expone.

**Independent Test**: con al menos una reserva confirmada, iniciar sesión como jugador, tocar la
pestaña "Reservas" y verificar que aparece en la lista con local, cancha, fecha, hora y estado.

### Implementation for User Story 2

- [X] T010 [P] [US2] En `apps/mobile/src/lib/api.ts`, agregar `reservasMe()`
      (`GET /reservas/me`, ya existente del lado del backend, nuevo del lado del cliente mobile)
- [X] T011 [P] [US2] Crear `apps/mobile/src/components/TabBar.tsx`: barra de pestañas inferior
      persistente (Inicio/Buscar/Reservas/Perfil) en NativeWind, siguiendo los tokens de color del
      Principio X (FR-001)
- [X] T012 [US2] Crear `apps/mobile/src/screens/PerfilScreen.tsx`: muestra nombre/teléfono/rol del
      usuario (T001) y el botón "Cerrar sesión" (FR-002)
- [X] T013 [US2] Crear `apps/mobile/src/screens/MisReservasScreen.tsx`: lista las reservas propias
      (T010) con local, cancha, fecha, hora y estado (FR-003)
- [X] T014 [US2] En `apps/mobile/src/screens/RegistroScreen.tsx`, agregar un selector para elegir
      rol `jugador`/`propietario` (hoy forzado a `jugador`) (FR-008)
- [X] T015 [US2] En `apps/mobile/App.tsx`, agregar las rutas `'misReservas'`/`'perfil'` y envolver
      las pantallas posteriores al login con el `TabBar` (T011), conectando Perfil (T012) y Mis
      reservas (T013) (depende de T011, T012, T013)

**Checkpoint**: US1 y US2 funcionan de forma independiente — el jugador tiene navegación completa y
puede ver su propio historial sin salir de la app.

---

## Phase 5: User Story 5 - Datos semilla realistas de Florencia, Caquetá (Priority: P1)

**Goal**: `npm run db:seed` sobre una base nueva produce ≥5 locales aprobados en Florencia,
Caquetá, ≥5 canchas, ≥5 turnos por cancha en estados mixtos, y ≥5 jugadores.

**Independent Test**: correr `npm run db:seed` sobre una base nueva y verificar por consulta
directa los mínimos de [data-model.md](data-model.md).

### Implementation for User Story 5

- [X] T016 [US5] Reescribir `packages/database/src/seed.ts`: 2 propietarios, 5 jugadores, 5 locales
      `aprobado` con coordenadas de Florencia, Caquetá (jitter fijo alrededor de
      `1.6144, -75.6062`, separación mínima entre locales — research.md §6), cada local con ≥1
      servicio y ≥1 foto, 5 canchas repartidas entre ellos cubriendo ≥3 tipos de deporte, 5 turnos
      por cancha para la fecha de hoy con mezcla disponible/reservado/bloqueado, y ≥1 reserva
      confirmada sobre uno de los turnos `reservado` (FR-018 a FR-023, data-model.md)
- [X] T017 [P] [US5] Actualizar `docs/usuarios-semilla.txt` con los teléfonos/emails de los 2
      propietarios y 5 jugadores nuevos (mismo formato que el archivo actual) (depende de T016)
- [X] T018 [US5] Ejecutar `npm run db:seed` sobre una base recién migrada y verificar por consulta
      SQL directa los mínimos de la tabla de data-model.md (locales, canchas por deporte, turnos
      por estado) — Paso 0 de [quickstart.md](quickstart.md) (depende de T016)

**Checkpoint**: las tres historias P1 (US1, US2, US5) funcionan de forma independiente y con datos
realistas para probarlas.

---

## Phase 6: User Story 3 - El propietario edita su local ya publicado (Priority: P2)

**Goal**: página "Gestión del local" para editar nombre/dirección/ciudad/contacto de un local ya
aprobado, reutilizando `PATCH /locales/:id`.

**Independent Test**: iniciar sesión como propietario con un local aprobado, entrar a "Gestión del
local", cambiar el nombre y agregar un Instagram, guardar, y verificar que el cambio se refleja en
la página pública del local.

### Implementation for User Story 3

- [X] T019 [P] [US3] En `packages/database/src/schema.ts`, agregar columnas `text` nullable
      `ciudad`, `whatsapp_directo`, `correo_contacto`, `instagram`, `facebook` a `locales`; generar
      y aplicar la migración (`npm run db:generate && npm run db:migrate`) (data-model.md)
- [X] T020 [P] [US3] En `packages/shared-types/src/local.ts`, agregar los 5 campos como
      `.optional().nullable()` en `Local` y `.optional()` en `ActualizarLocalInput`
- [X] T021 [US3] En `apps/backend/src/propietario/locales.service.ts`, extender `actualizar(...)`
      para persistir los 5 campos nuevos cuando vienen en el body (depende de T019, T020)
- [X] T022 [US3] En `apps/backend/src/propietario/locales.controller.ts`, documentar con Swagger
      los campos nuevos del `PATCH /locales/:id` existente (contracts/backend-contracts.md)
      (depende de T021)
- [X] T023 [US3] En el servicio de lectura pública de locales (`apps/backend/src/jugador/
      locales.controller.ts` o el service que arma `GET /locales/:id`), incluir los 5 campos
      nuevos en la respuesta cuando tengan valor (depende de T019, T020)
- [X] T024 [P] [US3] En `apps/web/src/lib/api.ts`, agregar `actualizarLocal(id, input)`
      (`PATCH /locales/:id`) tipado con los campos nuevos (depende de T020)
- [X] T025 [US3] Crear `apps/web/src/app/propietario/locales/[id]/editar/page.tsx`: precarga los
      datos del local vía `misLocales()` filtrando por `:id` (no existe un GET-uno propio, se
      reutiliza el listado ya existente), formulario con nombre/dirección/ciudad/WhatsApp
      directo/correo/Instagram/Facebook, botón "Guardar cambios" (T024) y botón "Vista previa
      pública" hacia `/local/:id` (FR-012, FR-015) (depende de T024)
- [X] T026 [US3] En `apps/web/src/app/propietario/locales/page.tsx`, agregar un link "Editar" por
      local hacia la página de T025 (depende de T025)
- [X] T027 [US3] En `apps/web/src/app/local/[id]/page.tsx`, mostrar ciudad/WhatsApp directo/
      correo/Instagram/Facebook cuando existan (FR-013, SC-006) (depende de T023)

**Checkpoint**: US3 funciona de forma independiente — un propietario puede corregir/enriquecer un
local ya aprobado sin recrearlo.

---

## Phase 7: User Story 4 - El propietario ve su agenda del día de un vistazo (Priority: P2)

**Goal**: el dashboard muestra una agenda visual (canchas × horas) con los 3 estados de turno, y
permite bloquear un turno libre sin salir de esa vista.

**Independent Test**: con 2+ canchas y turnos en distintos estados sembrados (US5), abrir el
dashboard y verificar la grilla con el color correcto por estado, y que tocar una celda libre abre
el mismo modal de bloqueo que ya existe hoy.

### Implementation for User Story 4

- [X] T028 [P] [US4] Crear `apps/web/src/components/Sidebar.tsx`: navegación lateral fija oscura
      con íconos para Dashboard/Mis locales/Reservas/Solicitudes (adapta el sidebar de un solo
      local del mockup al modelo multi-local real — "Gestión del local"/"Canchas"/"Enlace y QR"
      se mantienen como sub-navegación dentro de cada local, igual que hoy) (FR-009, Principio X)
- [X] T029 [US4] En `apps/web/src/app/propietario/layout.tsx`, usar `Sidebar` (T028) en vez de
      `DashboardHeader` (depende de T028)
- [X] T030 [P] [US4] Crear `apps/web/src/components/BloqueoModal.tsx`: extraer a un componente
      compartido el modal "Bloquear horario manualmente" (motivos sugeridos + confirmar) ya
      existente en `.../canchas/[canchaId]/turnos/page.tsx`, para reutilizarlo desde el dashboard
      (Principio VI, DRY)
- [X] T031 [US4] En `apps/web/src/app/propietario/locales/[id]/canchas/[canchaId]/turnos/page.tsx`,
      reemplazar el modal inline por `BloqueoModal` (T030) sin cambiar su comportamiento (depende
      de T030)
- [X] T032 [US4] En `apps/web/src/app/propietario/dashboard/page.tsx`, agregar la grilla de agenda
      (canchas propias del día en columnas, horas en filas) reutilizando `misLocales`+
      `canchasPorLocal`+`turnosPorCancha` ya existentes, coloreada por `estado`
      (Libre/Reservado/Bloqueado); tocar una celda libre abre `BloqueoModal` (T030) y al confirmar
      refresca la grilla (FR-010, FR-011) (depende de T030)

**Checkpoint**: US3 y US4 (P2) funcionan de forma independiente sobre la base de las historias P1.

---

## Phase 8: User Story 6 - El propietario ve quién reservó, sin salir del panel (Priority: P3)

**Goal**: vista de reservas individuales de los locales del propietario, con nombre/teléfono del
jugador.

**Independent Test**: con reservas sembradas (US5), abrir la vista y verificar que cada fila
muestra local, cancha, fecha, hora, nombre y teléfono del jugador correspondiente.

### Implementation for User Story 6

- [X] T033 [P] [US6] En `packages/shared-types/src/reserva.ts`, agregar el tipo
      `ReservaConContacto` (data-model.md)
- [X] T034 [US6] Crear `apps/backend/src/propietario/reservas.service.ts`:
      `listarConContacto(propietarioId, localId?)` — join `reservas`+`turnos`+`canchas`+
      `locales`+`usuarios` filtrado por locales del propietario autenticado, mismo patrón
      `assertPropietario` que `LocalesService` (research.md §3, Principio IV) (depende de T033)
- [X] T035 [US6] Crear `apps/backend/src/propietario/reservas.controller.ts`:
      `GET /propietario/reservas` (`?localId=`), guard `propietario`, documentado con Swagger
      (contracts/backend-contracts.md) (depende de T034)
- [X] T036 [P] [US6] En `apps/web/src/lib/api.ts`, agregar `reservasConContacto(localId?)`
      (depende de T033)
- [X] T037 [US6] Crear `apps/web/src/app/propietario/reservas/page.tsx`: tabla de reservas con
      local/cancha/fecha/hora/nombre/teléfono del jugador, filtrable por local (FR-017) (depende
      de T036)
- [X] T038 [US6] En `apps/web/src/components/Sidebar.tsx` (T028), agregar el link "Reservas" hacia
      la página de T037 (depende de T028, T037)

**Checkpoint**: las 6 primeras historias funcionan de forma independiente.

---

## Phase 9: User Story 7 - El enlace público se comparte con un toque (Priority: P3)

**Goal**: botones de compartir directo y QR descargable también en SVG en "Enlace y QR".

**Independent Test**: abrir "Enlace y QR" de un local y verificar los botones de compartir y ambos
formatos de descarga del QR.

### Implementation for User Story 7

- [X] T039 [US7] En `apps/web/src/app/propietario/locales/[id]/enlace/page.tsx`, agregar botones
      "Compartir por WhatsApp" (`wa.me` con el enlace prellenado) y "Compartir por Instagram"
      (copiar enlace + abrir Instagram, documentando que Instagram no tiene un deep-link de texto
      prellenado estándar), y agregar la descarga del QR en SVG (`QRCode.toString(enlace,
      { type: 'svg' })`, ya disponible en la librería `qrcode` ya usada) junto a la de PNG
      existente (FR-016)

**Checkpoint**: las 7 historias de usuario funcionan de forma independiente.

---

## Phase 10: Polish & Cross-Cutting Concerns

- [X] T040 [P] Ejecutar [quickstart.md](quickstart.md) de punta a punta con el stack real
      (Docker/Postgres + `npm run dev:backend` + navegador real; mobile declarado explícitamente
      no verificado visualmente si no hay simulador/dispositivo disponible en el entorno,
      Principio III)
- [X] T041 [P] Actualizar `README.md` (Roadmap y "Estado actual") reflejando esta feature, mismo
      patrón que `001`-`007`
- [X] T042 Correr `tsc`/`eslint` y los 24 tests e2e de `apps/backend` existentes, confirmando que
      siguen pasando sin regresión tras los cambios de esquema y de los servicios/controllers
      tocados

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: vacía.
- **Foundational (Phase 2)**: bloquea US1 (saludo) y US2 (perfil) — ambas necesitan el `usuario`
  persistido en sesión.
- **US1, US2, US5 (Phases 3-5, P1)**: dependen de Foundational; independientes entre sí (US5 no
  depende de código de US1/US2, solo enriquece los datos con los que se prueban).
- **US3, US4 (Phases 6-7, P2)**: dependen de Foundational; independientes entre sí y de las
  historias P1 (aunque su verificación es más rica si US5 ya corrió).
- **US6 (Phase 8, P3)**: depende de que exista `Sidebar` (T028, US4) solo para el link de
  navegación (T038) — su backend (T033-T035) y su página (T037) son independientes de US4.
- **US7 (Phase 9, P3)**: totalmente independiente de las otras 6 historias.
- **Polish (Phase 10)**: depende de las historias que se quieran incluir en el release.

### Within Each User Story

- Esquema/tipos compartidos antes que el servicio de backend que los usa.
- Backend antes que el cliente (`api.ts`) que lo consume.
- Cliente antes que la pantalla/página que lo usa.

### Parallel Opportunities

- T002 (shared-types) y T005 (mobile api.ts) no compiten entre sí una vez existe T002 en disco.
- T019 (schema/migración) y T020 (shared-types) de US3 son independientes entre sí, ambas bloquean
  a T021 en adelante.
- T028 (Sidebar) y T030 (BloqueoModal) de US4 son archivos distintos, sin dependencia entre sí.
- Los tres bloques de prioridad (P1: Phases 3-5, P2: Phases 6-7, P3: Phases 8-9) pueden asignarse a
  desarrolladores distintos en paralelo una vez completada la Foundational — solo T038 (US6)
  necesita que T028 (US4) ya exista.

---

## Parallel Example: User Story 3

```bash
# Una vez completada la Foundational, lanzar juntas las tareas independientes entre sí de US3:
Task: "Agregar columnas de contacto a locales en packages/database/src/schema.ts + migración"
Task: "Agregar los 5 campos opcionales a Local/ActualizarLocalInput en packages/shared-types/src/local.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Phase 2 (Foundational).
2. Completar Phase 3 (US1).
3. **Detener y validar**: Pasos 0-1 de [quickstart.md](quickstart.md) — precio visible y resumen
   completo antes de confirmar.
4. Demo: el jugador ya decide con la misma información que promete el prototipo.

### Incremental Delivery

1. Foundational → sesión con datos del usuario disponible en toda la app mobile.
2. US1 → validar independientemente → demo (MVP): precio y checkout completos.
3. US2 → validar → demo: navegación por pestañas y "Mis reservas".
4. US5 → validar → demo: datos realistas de Florencia, Caquetá disponibles para todo lo demás.
5. US3 → validar → demo: un local ya aprobado se puede editar y enriquecer.
6. US4 → validar → demo: agenda visual del dashboard con bloqueo directo.
7. US6 → validar → demo: reservas con contacto del jugador.
8. US7 → validar → demo: compartir directo y QR en SVG.
9. Polish → validación end-to-end completa (T040-T042).

### Parallel Team Strategy

Con varios desarrolladores, una vez completada la Foundational:

- Persona A: US1 → US2 (mobile, P1).
- Persona B: US5 (seed, P1) — corta y sin dependencias de código, buena primera tarea.
- Persona C: US3 → US4 (web, P2).
- Persona D: US6 → US7 (web, P3), coordinando con Persona C solo para T038 (link en Sidebar).

---

## Notes

- 42 tareas totales: 0 Setup, 1 Foundational, 8 US1, 6 US2, 3 US5, 9 US3, 5 US4, 6 US6, 1 US7, 3
  Polish.
- `[P]` = archivos distintos, sin dependencias pendientes.
- No se generaron tareas de test por historia (no solicitado en spec.md, mismo criterio que
  `001`-`007`); T040/T042 cubren la validación manual y de regresión.
- Endpoints HTTP nuevos: `GET /propietario/reservas` (T035); extendidos: `GET /canchas/search`
  (T004, `q`) y `PATCH /locales/:id` / `GET /locales/:id` (T022/T023, campos de contacto).
- Única migración de esquema de toda la feature: T019 (5 columnas nullable en `locales`) — ver
  [data-model.md](data-model.md).
