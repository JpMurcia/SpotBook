---

description: "Task list for 007-validacion-flujo-mocks"
---

# Tasks: Validación del Flujo Completo de SpotBook con Mocks y Mockups

**Input**: Design documents from `/specs/007-validacion-flujo-mocks/` (spec.md, plan.md,
research.md, data-model.md, contracts/, quickstart.md)

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: a diferencia de `001`-`006`, en esta feature el código de test **es** el entregable —
no hay una "implementación" separada que testear. Cada historia termina con la ejecución real del
suite Gherkin correspondiente como criterio de aceptación (Principio III aplicado a este suite: no
se marca una historia completa solo porque el código compile, sino porque los escenarios corren en
verde de verdad).

**Organization**: las 3 historias de usuario se mapean 1:1 a los 3 flujos de `spec.md` ("Flujos
Cubiertos"), en el mismo orden de prioridad ya implícito ahí — A (Jugador, el flujo central del
MVP) como P1, B (Propietario) como P2, C (Público vía enlace/QR) como P3. `packages/test-fixtures`
(fixtures validadas contra los esquemas Zod reales) es Foundational porque las tres historias
consumen ese mismo conjunto de 29 fixtures (ver data-model.md, tabla de trazabilidad); los
*handlers* de MSW por flujo y los `.feature`/steps sí son específicos de cada historia.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: USA (Flujo A — Jugador mobile, P1) · USB (Flujo B — Propietario web, P2) · USC
  (Flujo C — Público vía enlace/QR, P3)

---

## Phase 1: Setup

**Purpose**: dar de alta el paquete de fixtures y el tooling de test en ambas apps — ninguno de
los dos existe hoy (`apps/web/package.json` y `apps/mobile/package.json` no tienen ningún
framework de testing, verificado en research.md §2).

- [X] T001 Crear `packages/test-fixtures/package.json` (`name: "@spotbook/test-fixtures"`,
      `private: true`, dependencia de producción `@spotbook/shared-types` y `msw`; sin
      dependencias de runtime de `apps/web`/`apps/mobile`) — se suma automáticamente al glob
      `"packages/*"` ya presente en los `workspaces` del `package.json` raíz, sin tocarlo
      (research.md §3)
- [X] T002 [P] Crear `packages/test-fixtures/tsconfig.json` (extiende el tsconfig base del
      monorepo, mismo patrón que `packages/database/tsconfig.json`)
- [X] T003 [P] En `apps/web/package.json`, agregar devDependencies `@playwright/test`,
      `playwright-bdd`, `playwright-msw`, `msw`, `@spotbook/test-fixtures`, y el script
      `"test:e2e": "playwright test -c e2e/playwright.config.ts"` (research.md §1-§2)
- [X] T004 [P] En `apps/mobile/package.json`, agregar devDependencies `jest`, `jest-expo`,
      `jest-cucumber`, `@testing-library/react-native`, `react-test-renderer`, `msw`,
      `@spotbook/test-fixtures`, y el script `"test": "jest -c e2e/jest.config.js"` (research.md §2).
      **Desviación de lo planeado**: se agregó `jest-expo` (preset requerido para que Jest resuelva
      los módulos nativos de Expo/RN — no estaba listado en el plan original) y se quitó
      `@testing-library/jest-native` (innecesario: RNTL ≥12.4 ya incluye sus propios matchers de
      Jest, confirmado con `npm view @testing-library/react-native@12.9.0 dependencies`). Se fijó
      `@testing-library/react-native` en `^12.9.0` (no la última, `14.x`) porque esa exige
      `react >=19`/`react-native >=0.78`, incompatibles con las versiones reales del proyecto
      (`react@18.2.0`, `react-native@0.74.5`); `react-test-renderer` se fijó en `18.2.0` exacto para
      igualar la versión de `react` (regla de React, no opcional)
- [X] T005 Crear `apps/web/e2e/playwright.config.ts`: `defineBddConfig` de `playwright-bdd`
      apuntando a `features: 'apps/web/e2e/features/*.feature'`,
      `steps: 'apps/web/e2e/steps/*.steps.ts'`, proyecto Chromium (contracts/test-fixtures-api.md)
      (depende de T003)
- [X] T006 Crear `apps/mobile/e2e/jest.config.js` (preset `react-native`, `testMatch` sobre
      `e2e/steps/*.steps.ts`) y `apps/mobile/e2e/jest.setup.ts` vacío por ahora — se completa en
      T020 (depende de T004)

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: ninguna historia puede tener sus handlers ni sus steps sin que las 29 fixtures de
`spec.md` §2 existan primero, validadas contra los esquemas reales (Principio V).

- [X] T007 [P] Crear `packages/test-fixtures/src/fixtures/auth.ts`: `MOCK_LOGIN_OK` (vía
      `AuthResponse.parse(...)`), `MOCK_LOGIN_401`, `MOCK_LOGIN_400`, `MOCK_LOGIN_500` (spec.md §2.2).
      **Extensión**: se agregaron `MOCK_LOGIN_OK_PROPIETARIO`/`MOCK_LOGIN_OK_SUPERADMIN` — los
      escenarios de spec.md §3.2 piden explícitamente `usuario.rol = "propietario"` y
      `"superadmin"`, distinto del `rol: "jugador"` de `MOCK_LOGIN_OK` (usado por el Flujo A)
- [X] T008 [P] Crear `packages/test-fixtures/src/fixtures/canchas.ts`: `MOCK_BUSCAR_CANCHAS_OK`
      (vía `CanchaConDistancia.parse(...)`), `MOCK_BUSCAR_CANCHAS_EMPTY`, `MOCK_BUSCAR_CANCHAS_400`
      (spec.md §2.3)
- [X] T009 [P] Crear `packages/test-fixtures/src/fixtures/locales.ts`: `MOCK_LOCAL_DETALLE_OK`,
      `MOCK_LOCAL_DETALLE_404`, `MOCK_LOCAL_DETALLE_500`, `MOCK_MIS_LOCALES_OK`,
      `MOCK_MIS_LOCALES_EMPTY`, `MOCK_CANCHAS_LOCAL_OK` (vía `Cancha.parse(...)`),
      `MOCK_CANCHAS_LOCAL_403` (spec.md §2.4, §2.8, §2.9). **Corrección**: `GET /locales/:id` (jugador)
      y `GET /locales/me` (propietario) no tienen un esquema Zod dedicado en `packages/shared-types`
      — son DTOs ad-hoc de una consulta Drizzle (`apps/backend/src/jugador/locales.service.ts`) — se
      tipan con una interfaz local (`DetalleLocalPublico`/`MiLocal`) en vez de `Schema.parse()`,
      documentado inline en el archivo
- [X] T010 [P] Crear `packages/test-fixtures/src/fixtures/turnos.ts`: `MOCK_TURNOS_OK`,
      `MOCK_TURNOS_PROPIETARIO_OK`, `MOCK_TURNOS_EMPTY`, `MOCK_TURNOS_400`, `MOCK_BLOQUEAR_OK`,
      `MOCK_BLOQUEAR_409`, `MOCK_BLOQUEAR_400`, `MOCK_LIBERAR_OK`, `MOCK_LIBERAR_409` (spec.md §2.5,
      §2.10, §2.11). **Corrección**: `GET /canchas/:id/turnos` es una proyección parcial de `turnos`
      (sin `canchaId`/`fecha`, verificado en `apps/backend/src/jugador/turnos.service.ts`) — no
      valida contra el `Turno` completo, se tipa con la interfaz local `TurnoListado`;
      `MOCK_BLOQUEAR_OK`/`MOCK_LIBERAR_OK` sí usan `Turno.parse(...)` porque esos dos devuelven la
      fila completa de Drizzle (`.returning()`)
- [X] T011 [P] Crear `packages/test-fixtures/src/fixtures/reservas.ts`: `MOCK_CREAR_RESERVA_OK`
      (vía `CrearReservaResponse.parse(...)`), `MOCK_CREAR_RESERVA_409`, `MOCK_CREAR_RESERVA_401`,
      `MOCK_CREAR_RESERVA_500` (spec.md §2.6)
- [X] T012 [P] Crear `packages/test-fixtures/src/fixtures/dashboard.ts`: `MOCK_DASHBOARD_OK` (vía
      `PropietarioDashboard.parse(...)`), `MOCK_DASHBOARD_EMPTY`, `MOCK_DASHBOARD_403` (spec.md §2.7)
- [X] T013 [P] Crear `packages/test-fixtures/src/fixtures/enlace.ts`: `MOCK_REGISTRAR_VISITA_OK`
      (vía `RegistrarVisitaResponse.parse(...)`), `MOCK_METRICAS_ENLACE_OK`,
      `MOCK_METRICAS_ENLACE_EMPTY` (vía `MetricasEnlace.parse(...)`) (spec.md §2.12)
- [X] T014 Crear `packages/test-fixtures/src/conDelay.ts`: `conDelay<T>(fixture, ms)` agrega
      `delayMs` a la fixture; `respond<T>(fixture)` (helper adicional no listado originalmente, pero
      necesario para que los handlers T017/T023/T029 apliquen ese delay con `delay()` de `msw` antes
      de responder) (data-model.md, "RequestHandler")
- [X] T015 Crear `packages/test-fixtures/src/index.ts` re-exportando todas las fixtures de
      T007-T013 y `conDelay`/`respond` de T014 (contracts/test-fixtures-api.md) (depende de T007-T014)
- [X] T016 Ejecutar `npm run build -w packages/test-fixtures` y confirmar que las fixtures parsean
      sin error (quickstart.md, "Verificar que las fixtures no divergen del contrato real")
      (depende de T015)

      **Verificado en esta sesión**: `npm run build` (tsc) pasó, pero eso solo tipa-chequea — no
      ejecuta los `Schema.parse()` de nivel de módulo. Se corrió además
      `node -e "require('./dist/index.js')"` para forzar la ejecución real de los 35
      `Schema.parse(...)` (33 de spec.md §2 + las 2 variantes de rol de T007). **Bug real
      encontrado**: los IDs placeholder de turno/reserva/visita (`t0000000...`, `r0000000...`,
      `v0000000...`) no son UUIDs válidos — `t`, `r`, `v` no son dígitos hexadecimales — y
      `Turno.parse`/`CrearReservaResponse.parse`/`RegistrarVisitaResponse.parse` fallaban en
      runtime con `ZodError: Invalid uuid`, aunque `tsc` los aceptaba sin queja (son literales
      `string`, no se type-checkean como UUID). Corregido reemplazándolos por prefijos hex válidos
      (`da000000`, `ea000000`, `fa000000`) en `turnos.ts`, `reservas.ts` y `enlace.ts`. Tras la
      corrección, los 35 `MOCK_*` cargan sin error.

**Checkpoint**: las fixtures existen y están validadas en runtime — las tres historias pueden
empezar sus handlers/`.feature`/steps en paralelo.

---

## Phase 3: US-A — Flujo Jugador (mobile) (Priority: P1) 🎯 MVP

**Goal**: los 7 escenarios de `spec.md` §3.1 (login, búsqueda por deporte, navegación a detalle,
confirmar reserva con éxito/409/401) corren en verde contra pantallas reales de
`apps/mobile/src/screens` renderizadas con RNTL, sin backend ni emulador.

**Independent Test**: `npm run test -w apps/mobile` — los 7 `Scenario:` de
`apps/mobile/e2e/features/flujo-jugador.feature` en verde.

### Implementation for US-A

- [X] T017 [USA] Crear `packages/test-fixtures/src/handlers/jugador.handlers.ts` agrupando los
      handlers de `POST /auth/login`, `GET /canchas/search`, `GET /locales/:id`,
      `GET /canchas/:id/turnos` (variante pública, sin `motivoBloqueo`), `POST /reservas`, con la
      fixture `_OK` de cada uno como respuesta por defecto (data-model.md, tabla de agrupación)
      (depende de T015). **Extensión encontrada durante T021/T022**: se agregó también
      `POST /auth/refresh` — `apps/mobile/src/lib/api.ts#request()` lo llama automáticamente ante
      cualquier 401 fuera de `/auth/*` con el refreshToken en memoria; sin mockearlo, esa llamada
      se escapaba al `fetch` real (fallaba contra `localhost:3001` sin backend, de forma no
      determinística) en el escenario de sesión expirada. Se agregaron `MOCK_REFRESH_OK`/`_401` a
      `fixtures/auth.ts` (no estaban en spec.md §2 — no era parte del alcance original de mocks,
      pero es necesario para que ese escenario sea reproducible)
- [X] T018 [USA] Actualizar `packages/test-fixtures/src/index.ts` para exportar `jugadorHandlers`
      (depende de T017)
- [X] T019 [USA] Crear `apps/mobile/e2e/features/flujo-jugador.feature` copiando literal los 7
      `Scenario:` de spec.md §3.1
- [X] T020 [USA] Completar `apps/mobile/e2e/jest.setup.ts`: `setupServer(...jugadorHandlers)` de
      `msw/node`, con `listen()`/`resetHandlers()`/`close()` en `beforeAll`/`afterEach`/`afterAll`
      (contracts/test-fixtures-api.md) (depende de T018, T006)
- [X] T021 [USA] Implementar `apps/mobile/e2e/steps/flujo-jugador.steps.ts` con `jest-cucumber`,
      renderizando `<App/>` completo de `apps/mobile/App.tsx` (no cada pantalla aislada — App.tsx
      resultó ser una máquina de estados manual simple, sin `react-navigation`, así que probar la
      app real completa fue más simple y más fiel que recomponer su enrutado a mano) con
      `@testing-library/react-native`, encadenando login → mapa → detalle → confirmar reserva vía
      interacciones reales (`fireEvent.press`/`changeText`) (depende de T019, T020)

      **Desviaciones no anticipadas por el plan, encontradas al implementar/ejecutar** (research.md
      no las cubría porque requieren conocer el árbol de dependencias exacto en runtime):
      - `App.tsx` importa `expo-secure-store`, `expo-location` y `react-native-maps` (módulos
        nativos sin implementación bajo Jest/Node) y `./global.css` (Tailwind crudo, procesado por
        Metro/NativeWind en la app real). Se agregaron mocks en `apps/mobile/e2e/mocks/`
        (`expo-secure-store.ts` en memoria, `expo-location.ts` con posición fija,
        `react-native-maps.tsx` con `Marker` como `Pressable`+`Text`, `style-mock.js` para `.css`)
        registrados vía `moduleNameMapper` en `jest.config.js`.
      - `msw/node` tiene `"react-native": null` en su mapa de `exports` — la clase
        `ReactNativeEnv` de `react-native/jest/react-native-env.js` fija
        `customExportConditions = ['require', 'react-native']` en el test environment, y esa
        condición activa bloquea la resolución normal. Se agregó un `moduleNameMapper` apuntando
        directo al build CJS concreto (`node_modules/msw/lib/node/index.js`).
      - `msw@2.12+` agregó una dependencia (`rettime`) que es ESM-puro (`"type": "module"`, sin
        build CJS) — al ser requerida por el bundle CJS de `msw/node`, rompía bajo el runtime de
        Jest (que no transforma `node_modules` por defecto). Se bajó el pin de `msw` a la versión
        exacta `2.11.0` (última sin esa dependencia) en `packages/test-fixtures`, `apps/web` y
        `apps/mobile` — **corrección real de package.json**, no solo de config de test.
      - `jest-cucumber` → `@cucumber/gherkin` → `@cucumber/messages` trae su propia copia de
        `uuid`, que bajo la misma condición `react-native` activa resuelve a un build ESM
        (`esm-browser`). Se amplió `transformIgnorePatterns` en `jest.config.js` para permitir que
        Babel transforme `@cucumber/*` y `uuid` (el resto de `node_modules` sigue sin transformarse).
- [X] T022 [USA] Ejecutar `npm run test -w apps/mobile` y confirmar los 7 escenarios de
      `flujo-jugador.feature` en verde (quickstart.md) (depende de T021)

      **Verificado en esta sesión**: `npm run test -w apps/mobile` — los 7 escenarios de
      `flujo-jugador.feature` pasan en verde (2.76s), sin advertencias de MSW sobre requests sin
      handler (tras agregar `MOCK_REFRESH_OK`/`_401`, ver nota de T017). Ejecución real contra la
      app real renderizada con RNTL, no contra pantallas aisladas con datos inventados a mano.

**Checkpoint**: Flujo A validado de forma independiente — MVP del suite de mocks, verificado real.

---

## Phase 4: US-B — Flujo Propietario (web) (Priority: P2)

**Goal**: los 9 escenarios de `spec.md` §3.2 (login web/superadmin, estado vacío de Mis Locales,
link condicional de enlace/QR, grilla de turnos, bloquear/liberar con y sin conflicto, generar y
copiar QR) corren en verde contra Chromium real.

**Independent Test**: `npm run test:e2e -w apps/web -- flujo-propietario` — los 9 `Scenario:` de
`apps/web/e2e/features/flujo-propietario.feature` en verde.

### Implementation for US-B

- [X] T023 [USB] Crear `packages/test-fixtures/src/handlers/propietario.handlers.ts` agrupando
      `POST /auth/login` (default `MOCK_LOGIN_OK_PROPIETARIO`), `GET /propietario/dashboard`,
      `GET /locales/me`, `GET /locales/:id/canchas`, `GET /canchas/:id/turnos` (variante
      propietario, con `motivoBloqueo`), `POST /canchas/:id/turnos/bloqueo`,
      `DELETE /canchas/:id/turnos/:turnoId/bloqueo`, `GET /locales/:id/metricas-enlace`
      (data-model.md, tabla de agrupación) (depende de T015)
- [X] T024 [USB] Actualizar `packages/test-fixtures/src/index.ts` para exportar
      `propietarioHandlers` (depende de T023)
- [X] T025 [USB] Crear `apps/web/e2e/features/flujo-propietario.feature` copiando literal los 9
      `Scenario:` de spec.md §3.2
- [X] T026 [USB] Crear `apps/web/e2e/fixtures.ts`: `test` extendido con el fixture `worker` de
      `playwright-msw` (`createWorkerFixture`) usando `[...propietarioHandlers, ...publicoHandlers]`
      como base (contracts/test-fixtures-api.md) (depende de T024, T005)

      **Corrección de diseño vs. lo planeado**: `playwright-bdd@9.2.0` marcó `importTestFrom` como
      deprecado (`bddgen` lo advierte explícitamente) y además exige que el `test` pasado a
      `createBdd()` esté extendido a partir de `test` de **`playwright-bdd`**, no de
      `@playwright/test` directamente (`Error: createBdd() should use 'test' extended from
      "playwright-bdd"`). Se ajustó `fixtures.ts` para extender `import { test } from
      'playwright-bdd'`, y `playwright.config.ts` para incluir `fixtures.ts` dentro del glob
      `steps` de `defineBddConfig` en vez de usar `importTestFrom`.
- [X] T027 [USB] Implementar `apps/web/e2e/steps/flujo-propietario.steps.ts` con `playwright-bdd`
      (`createBdd(test)`): pasos `Given` con `worker.use(fixtureAlterna)`; pasos `When`/`Then` que
      navegan `/login` → `/propietario/locales` → `.../canchas/.../turnos` → `.../enlace`
      interactuando con el DOM real (`page.fill`/`page.click`/`page.getByText`) (depende de T025,
      T026)

      **Corrección de diseño encontrada al generar los tests (`bddgen`)**: Cucumber Expressions
      (el formato que `playwright-bdd` usa por defecto para matchear texto de pasos) interpreta
      `/`, `(`, `)` y `{...}` como sintaxis propia — casi todos los pasos de este flujo los
      contienen literalmente (rutas como `/auth/login`, paréntesis en prosa en español), lo que
      rompía la generación (`CucumberExpressionError: Alternative may not be empty` en el primer
      `/` de cada ruta). Se agregó un helper `exact(texto)` que devuelve una `RegExp` exacta
      escapada, usado en **todos** los `Given/When/Then` de este archivo en vez de pasar el string
      crudo — evita depender de Cucumber Expressions donde no se necesita ninguna captura real (la
      única excepción sería `{string}`, no usada acá porque cada paso ya es literal y único).
- [X] T028 [USB] Ejecutar `npm run test:e2e -w apps/web` y confirmar los 9 escenarios de
      `flujo-propietario.feature` en verde (depende de T027)

      **Verificado en esta sesión**: `npm run test:e2e -w apps/web` — los 9 escenarios pasan en
      verde (8.5s) contra Chromium real, con el dev server de Next.js levantado automáticamente por
      el `webServer` de `playwright.config.ts`. Dos bugs reales de aserción encontrados y
      corregidos durante la ejecución (no del código de producción, del propio test):
      (1) el locator `getByText(nombre).locator('..').locator('..')` para ubicar la tarjeta de un
      local no subía lo suficiente en el DOM real de
      `apps/web/src/app/propietario/locales/page.tsx` — corregido a
      `page.locator('li').filter({ hasText: nombre })`, más robusto que contar niveles `..`;
      (2) tras bloquear el turno de las 08:00, `getByText('Mantenimiento')` violaba el modo
      estricto de Playwright porque el turno de las 10:00 del fixture base *ya* viene bloqueado con
      el mismo motivo — dos elementos legítimos en pantalla — corregido a `.first()` +
      `toHaveCount(2)` en vez de asumir uno solo.

**Checkpoint**: Flujos A y B validados de forma independiente, verificados reales.

---

## Phase 5: US-C — Flujo Público vía Enlace/QR (Priority: P3)

**Goal**: los 4 escenarios de `spec.md` §3.3 (detalle público con horarios de hoy, registro de
visita fire-and-forget, local inexistente, cancha sin turnos hoy) corren en verde sin ningún token
de sesión.

**Independent Test**: `npm run test:e2e -w apps/web -- flujo-publico` — los 4 `Scenario:` de
`apps/web/e2e/features/flujo-publico.feature` en verde.

### Implementation for US-C

- [X] T029 [USC] Crear `packages/test-fixtures/src/handlers/publico.handlers.ts` agrupando
      `GET /locales/:id`, `GET /canchas/:id/turnos` (variante pública),
      `POST /locales/:id/visitas` (data-model.md, tabla de agrupación) (depende de T015)
- [X] T030 [USC] Actualizar `packages/test-fixtures/src/index.ts` para exportar `publicoHandlers`
      (depende de T029)
- [X] T031 [USC] Crear `apps/web/e2e/features/flujo-publico.feature` copiando literal los 4
      `Scenario:` de spec.md §3.3
- [X] T032 [USC] Implementar `apps/web/e2e/steps/flujo-publico.steps.ts` con `playwright-bdd` +
      `publicoHandlers` (mismo patrón de `exact()`/`worker.use` que T026/T027), incluyendo el
      escenario en el que `POST /locales/:id/visitas` responde 500 sin bloquear el render de la
      página (depende de T030, T031, T005)
- [X] T033 [USC] Ejecutar `npm run test:e2e -w apps/web -- flujo-publico` y confirmar los 4
      escenarios en verde (depende de T032)

      **Verificado en esta sesión**: los 4 escenarios de `flujo-publico.feature` pasaron en verde
      en el primer intento (7.5s) — sin correcciones necesarias, gracias a reusar directamente el
      patrón `exact()`/`worker`/`createBdd(test)` ya validado en US-B. También se corrió el suite
      **combinado** (`npm run test:e2e -w apps/web`, sin filtro): las 13 aserciones de ambos
      `.feature` (9 de propietario + 4 de público) pasan juntas en 7.3s, confirmando que
      `propietarioHandlers` y `publicoHandlers` combinados en el mismo `worker` de
      `apps/web/e2e/fixtures.ts` no colisionan entre sí.

**Checkpoint**: las tres historias funcionan de forma independiente, las tres verificadas reales.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: completar la matriz de casos borde de `spec.md` §4 sobre los `.feature` ya creados, y
cerrar la trazabilidad fixture → escenario de data-model.md.

- [X] T034 [P] En `apps/mobile/e2e/features/flujo-jugador.feature`, agregar escenarios de la
      matriz §4 (depende de T022)

      **Alcance real vs. lo planeado**: se agregaron 2 escenarios, no los 4 originalmente listados
      — "sesión expirada" ya estaba cubierto como escenario principal (spec.md §3.1, no era un caso
      borde adicional) y se priorizó cobertura nueva real por sobre volumen:
      1. *Buscar canchas sin conexión* (`GET /canchas/search` → `HttpResponse.error()`, sin
         respuesta HTTP real) — **hallazgo real de UX** encontrado al escribir la aserción:
         `MapaScreen.tsx` no muestra el error "sobre" el mapa como asumía la Sección 4 original de
         `spec.md`, sino que **reemplaza toda la pantalla** (incluidos los chips de filtro) por el
         texto de error — confirma el gap ya señalado en `spec.md` → Assumptions. El texto del
         escenario se corrigió para reflejar el comportamiento real verificado, no el asumido.
      2. *Doble-tap en "Confirmar" durante Loading* — con `conDelay(MOCK_CREAR_RESERVA_OK, 300)` y
         un contador de llamadas en el handler, se confirma que el botón desaparece durante el
         Loading (no hay control disponible para un segundo tap) y que solo se registra 1 llamada
         a `POST /reservas`.
- [X] T035 [P] En `apps/web/e2e/features/flujo-propietario.feature`, agregar escenarios de §4
      (depende de T028)

      **Alcance real vs. lo planeado**: 4 escenarios (no `MOCK_BLOQUEAR_400` ni la condición de
      carrera de fecha con delays — casi idénticos en forma a `MOCK_BLOQUEAR_409`, ya cubierto;
      recortado por YAGNI) + 1 escenario extra no planeado (dashboard, ver abajo):
      1. *Fecha inválida* (`MOCK_TURNOS_400`) — **bug de test encontrado y corregido**: el primer
         intento registraba el `worker.use()` del 400 *después* de que la página ya hubiera
         navegado y hecho el fetch inicial con el handler por defecto (200 OK) — el override no
         aplica retroactivamente a una request ya resuelta. Se reordenaron los pasos del escenario
         (mock primero, navegación después). **Hallazgo real de UX** en el propio código de
         producción: `apps/web/src/lib/api.ts` solo extrae `body.message` cuando es `string` o
         `{message: string}` — como `MOCK_TURNOS_400.body.message` es un array (formato real de
         `ZodValidationPipe`), cae al fallback genérico `Error 400` en vez de mostrar el detalle de
         validación. No se corrigió (fuera de alcance de esta feature, que es solo test/tooling)
         pero queda documentado acá para quien retome `apps/web/src/lib/api.ts`.
      2. *Multi-tenant* (`MOCK_CANCHAS_LOCAL_403` en `GET /locales/:id/canchas`).
      3. *Concurrencia* (`MOCK_LIBERAR_409` — liberar un turno que otra pestaña ya liberó).
      4. *Dashboard con métricas* (`MOCK_DASHBOARD_OK`) — **agregado no planeado**: ningún
         escenario de US-B visitaba `/propietario/dashboard` (todos los logins redirigen a
         `/propietario/locales`), así que `MOCK_DASHBOARD_OK`/`_EMPTY`/`_403` quedaban registrados
         en `propietario.handlers.ts` sin que ninguna aserción los ejercitara nunca — un hueco real
         de cobertura detectado en el cruce de T037, cerrado agregando este escenario antes de
         completar T037.
- [X] T036 [P] En `apps/web/e2e/features/flujo-publico.feature`, agregar el escenario de §4 de
      "Errores 5xx" para `GET /locales/:id` e implementar su step en `flujo-publico.steps.ts`
      (depende de T033)

      **Hallazgo real de UX**: `apps/web/src/app/local/[id]/page.tsx` captura *cualquier* falla de
      `detalleLocalPublico` (incluido un 500) con `.catch(() => setNoEncontrado(true))` — un error
      de servidor real se ve, en pantalla, idéntico a un 404 ("Local no encontrado"), sin
      distinguir el caso. Documentado como comportamiento real verificado, no corregido (mismo
      criterio que T035: fuera de alcance de una feature de solo-test).
- [X] T037 Ejecutar `npm run test -w apps/mobile` y `npm run test:e2e -w apps/web` completos, y
      cruzar el resultado contra la tabla "Escenario Gherkin → Fixture" de data-model.md (depende
      de T034, T035, T036)

      **Verificado en esta sesión**: **27 escenarios en verde** (9 `apps/mobile` + 18 `apps/web`,
      ejecutados juntos sin fallos). Cruce contra las 35 fixtures de `packages/test-fixtures`: 21
      ejercitadas por un escenario explícito con override puntual; 6 ejercitadas implícitamente
      como default de handler en al menos un escenario que sí corre (`MOCK_LOGIN_OK`,
      `MOCK_LOGIN_OK_PROPIETARIO`, `MOCK_REFRESH_OK`, `MOCK_CANCHAS_LOCAL_OK`, `MOCK_TURNOS_OK`,
      `MOCK_DASHBOARD_OK`, `MOCK_REGISTRAR_VISITA_OK`); **8 quedan registradas pero sin ningún
      escenario que las dispare** — variantes 4xx/5xx/empty casi idénticas en forma a una hermana ya
      cubierta (`MOCK_LOGIN_400`/`_500`, `MOCK_BUSCAR_CANCHAS_EMPTY`/`_400`, `MOCK_BLOQUEAR_400`,
      `MOCK_CREAR_RESERVA_500`, `MOCK_DASHBOARD_EMPTY`/`_403`, `MOCK_METRICAS_ENLACE_EMPTY`) —
      recorte consciente por YAGNI (Principio II) documentado acá en vez de inflar el suite con
      escenarios que no agregan una forma de fallo genuinamente nueva sobre la ya probada.
- [X] T038 Agregar a `README.md` una sección breve indicando que existe este suite de
      mocks/Gherkin (`packages/test-fixtures` + `apps/web/e2e` + `apps/mobile/e2e`) y cómo correrlo
      (enlazando quickstart.md), mismo nivel de detalle que las secciones ya existentes de cómo
      levantar el proyecto (depende de T037)

**Checkpoint**: suite de mocks completo (27 escenarios verificados en verde), con trazabilidad
documentada contra `spec.md` §2-§4 y dos hallazgos reales de UX en código de producción anotados
para una futura sesión (no corregidos, fuera de alcance de esta feature de solo-test).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias — puede arrancar de inmediato.
- **Foundational (Phase 2)**: depende de Setup; bloquea las tres historias — ninguna fixture existe
  todavía para que un handler la use.
- **US-A (Phase 3)**: depende de Foundational. Sin dependencia de US-B/US-C.
- **US-B (Phase 4)**: depende de Foundational. Sin dependencia de US-A/US-C.
- **US-C (Phase 5)**: depende de Foundational. Sin dependencia de US-A/US-B.
- **Polish (Phase 6)**: depende de las historias que se quieran incluir (T034 depende solo de
  US-A, T035 solo de US-B, T036 solo de US-C — T037/T038 sí esperan a las tres).

### Within Each User Story

- Handlers de MSW (packages/test-fixtures) antes que el `.feature`/steps que los consumen.
- El `.feature` (copiado literal de spec.md) antes que su archivo de steps.
- El wiring del worker/servidor de MSW (T020/T026) antes de los steps que asumen que ya intercepta
  requests (T021/T027).

### Parallel Opportunities

- T002-T004 (Setup) pueden avanzar en paralelo entre sí una vez creado T001.
- T007-T013 (las 7 familias de fixtures, Foundational) son archivos distintos sin dependencias
  entre sí — totalmente paralelizables.
- Una vez cerrado el Checkpoint de Phase 2, **las tres historias completas (Phase 3, 4, 5) pueden
  avanzar en paralelo** — no comparten ningún archivo entre sí (cada una tiene su propio
  `handlers/*.ts`, su propio `.feature` y su propio `steps.ts`), solo compiten por escribir en
  `packages/test-fixtures/src/index.ts` (T018/T024/T030), que son 3 líneas de export independientes
  y fáciles de resolver si se tocan casi a la vez.
- T034, T035, T036 (Polish, casos borde) son igual de independientes entre sí una vez que su
  historia respectiva está cerrada.

---

## Parallel Example: Foundational

```bash
# Lanzar juntas las 7 familias de fixtures una vez creado packages/test-fixtures/package.json (T001):
Task: "Crear packages/test-fixtures/src/fixtures/auth.ts"
Task: "Crear packages/test-fixtures/src/fixtures/canchas.ts"
Task: "Crear packages/test-fixtures/src/fixtures/locales.ts"
Task: "Crear packages/test-fixtures/src/fixtures/turnos.ts"
Task: "Crear packages/test-fixtures/src/fixtures/reservas.ts"
Task: "Crear packages/test-fixtures/src/fixtures/dashboard.ts"
Task: "Crear packages/test-fixtures/src/fixtures/enlace.ts"
```

---

## Implementation Strategy

### MVP First (US-A)

1. Completar Phase 1 (Setup) + Phase 2 (Foundational).
2. Completar Phase 3 (US-A).
3. **Detener y validar**: `npm run test -w apps/mobile` con los 7 escenarios de
   `flujo-jugador.feature` en verde.
4. Demo: el flujo central del MVP (buscar → ver detalle → reservar) queda cubierto por un suite de
   regresión de UI que corre sin backend ni emulador.

### Incremental Delivery

1. Setup + Foundational → 29 fixtures listas y validadas contra `packages/shared-types`.
2. US-A → validar independientemente → demo (MVP): flujo Jugador cubierto.
3. US-B → validar independientemente → demo: flujo Propietario (gestión de turnos) cubierto.
4. US-C → validar independientemente → demo: flujo Público (enlace/QR) cubierto.
5. Polish → matriz de casos borde de spec.md §4 completa, trazabilidad cerrada, README actualizado.

### Parallel Team Strategy

Con más de una persona: completar Setup + Foundational juntos: a partir del Checkpoint de Phase 2,
una persona toma US-A (mobile), otra US-B (web/propietario) y otra US-C (web/público) — no
comparten archivos de implementación entre sí.

---

## Notes

- 38 tareas totales, las 38 completadas y verificadas: 6 Setup, 10 Foundational, 6 US-A, 6 US-B,
  5 US-C, 5 Polish.
- **27 escenarios Gherkin en verde** al cierre (9 `apps/mobile` + 18 `apps/web`, contando los 3
  escenarios agregados en Polish más allá de los 27 originales de spec.md §3), corridos juntos sin
  fallos en la última verificación de esta sesión.
- `[P]` = archivos distintos, sin dependencias pendientes.
- Todas las tareas de este `tasks.md` son de test/tooling — no se toca ningún archivo de
  `apps/*/src` de producción (research.md §5, plan.md Constraints). Sí se tocaron
  `package.json`/`.gitignore` de la raíz y de `apps/web`/`apps/mobile` (dependencias nuevas +
  patrones de artefactos de test) y `CLAUDE.md` (pointer de SpecKit).
- Paquete de workspace nuevo: `packages/test-fixtures` (T001) — sin cambios en
  `packages/database` ni `packages/shared-types`.
- Dos hallazgos reales de UX en código de producción quedaron documentados sin corregir (fuera de
  alcance de esta feature de solo-test) — ver notas de T035/T036: manejo de `message` como array
  en `apps/web/src/lib/api.ts`, y `apps/web/src/app/local/[id]/page.tsx` no distingue 404 de 5xx.
