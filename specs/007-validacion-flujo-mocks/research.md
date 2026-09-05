# Research: Validación del Flujo Completo de SpotBook con Mocks y Mockups

## 1. Cómo interceptar las llamadas HTTP con datos simulados (spec.md §2)

**Decision**: [MSW (Mock Service Worker)](https://mswjs.io/) 2.x como formato único de handlers
(`http.get(...)`, `http.post(...)`), escritos **una sola vez** en `packages/test-fixtures/src/handlers/*`
y conectados a cada runner con el adaptador que le corresponde: [`playwright-msw`](https://www.npmjs.com/package/playwright-msw)
en `apps/web` (usa `page.route()` de Playwright por debajo — no requiere registrar un Service
Worker real en la página, evitando problemas de instalación/alcance del worker dentro de un test),
y `setupServer` de `msw/node` (interceptor a nivel de `node:http`) en `apps/mobile` vía Jest.

**Rationale**: es la única opción que cubre navegador real y Node/Jest con la misma API de
handlers — evita mantener dos mocking layers distintos (uno por runtime) para el mismo conjunto de
29 mocks de la spec, cumpliendo DRY (Principio VI) y YAGNI (Principio II: no se introduce una
segunda herramienta para resolver el mismo problema dos veces).

**Alternatives considered**:
- *Mockear `fetch` manualmente con `jest.fn()`/stubs ad-hoc por test*: funciona en Jest, pero no
  sirve para Playwright (navegador real, `fetch` corre dentro de la página, no en el proceso de
  Node del test) — habría que reescribir cada mock dos veces con dos técnicas distintas.
- *`setupWorker` de `msw/browser` con un `mockServiceWorker.js` real registrado en la página*: es el
  modo "estándar" de MSW en navegador, pero pensado para apps corriendo en modo dev/demo, no para
  un runner de tests — exige servir el archivo del worker desde `apps/web/public` y sincronizar su
  registro con el ciclo de vida de cada test de Playwright. `playwright-msw` resuelve lo mismo sobre
  `page.route()`, que Playwright ya expone de forma nativa para interceptar requests por test, sin
  ese archivo adicional ni pasos de registro asíncronos.
- *Un backend "fake" real (Express mínimo) levantado en un puerto de test*: agrega un proceso más
  que orquestar y no resuelve el problema del lado mobile (Jest no necesita un servidor HTTP real
  para renderizar `LoginScreen.tsx`, solo interceptar el `fetch`/`XMLHttpRequest` que emite). Se
  descarta por complejidad innecesaria (Principio II).
- *`nock`*: solo cubre Node, no browser — mismo problema que el punto anterior para `apps/web`.

## 2. Cómo ejecutar los escenarios Gherkin de la spec (spec.md §3) contra cada app

**Decision**: dos runners, uno por plataforma, ambos apoyados en el test runner que cada
ecosistema ya usaría de todas formas:
- **Web (flujos B y C)**: [`playwright-bdd`](https://github.com/vitalets/playwright-bdd) genera
  specs de Playwright Test a partir de los `.feature` literales de la spec §3.2/§3.3, corriendo en
  Chromium real. Los tres pasos de instalación (`Given` levanta los mocks vía MSW,
  `When`/`Then` interactúan con el DOM real) quedan en `apps/web/e2e/steps/*.steps.ts`.
- **Mobile (flujo A)**: `jest-cucumber` traduce el `.feature` de §3.1 a bloques `test()` de Jest;
  cada pantalla (`LoginScreen`, `MapaScreen`, `LocalDetalleScreen`, `ConfirmarReservaScreen`) se
  renderiza directamente con `@testing-library/react-native` — no se navega una app completa, se
  monta cada pantalla con sus props (`onLoginExitoso`, `onSeleccionarLocal`, etc.) tal como ya las
  define su propia firma, encadenando el resultado de un paso al siguiente vía las mismas props.

**Rationale**: ninguna de las dos apps tiene tooling de test hoy (`apps/web/package.json` y
`apps/mobile/package.json` no listan ningún framework de testing — verificado directamente). Elegir
el runner más estándar de cada ecosistema (Playwright para Next.js, Jest para Expo/RN) minimiza
fricción futura si el proyecto agrega tests no-Gherkin más adelante. `playwright-bdd` y
`jest-cucumber` son las integraciones Gherkin más usadas sobre esos runners, en vez de una tercera
herramienta genérica (`@cucumber/cucumber` standalone) que exigiría su propio step-runner y su
propia integración con Playwright/RNTL por separado.

**Alternatives considered**:
- *`@cucumber/cucumber` (standalone) + `playwright` como driver manual*: es la ruta "Gherkin puro",
  pero duplica infraestructura que `playwright-bdd` ya resuelve (generación de specs, reporters,
  trace viewer) y no tiene ningún soporte específico para React Native — se habría necesitado igual
  una capa RNTL aparte para mobile. Se descarta por reinventar lo que ya ofrecen los plugins
  específicos de cada runner.
- *Cypress en vez de Playwright*: el proyecto no usa Cypress en ningún lado; Playwright ya es la
  opción usada implícitamente en esta sesión para verificación manual (`mcp__Claude_Browser__*` es
  un wrapper sobre un navegador real) y tiene mejor soporte de `playwright-bdd` que el equivalente
  para Cypress.
- *Detox (E2E real de React Native, con emulador/dispositivo)*: es la herramienta "correcta" para
  E2E mobile de punta a punta, pero requiere un emulador o dispositivo físico — no disponible en
  este entorno (mismo límite ya registrado en la sesión de `005`/`006`, T023 de `005` quedó como
  "no verificado" por esta misma razón). Se descarta para esta feature; queda como una extensión
  futura si se dispone de un entorno con emulador.

## 3. Dónde viven las fixtures compartidas entre `apps/web` y `apps/mobile`

**Decision**: paquete nuevo de workspace `packages/test-fixtures`, con `packages/shared-types` como
única dependencia de producción (para los esquemas Zod) y sin ninguna dependencia de runtime de
`apps/web`/`apps/mobile`. Se publica como `devDependency` en ambas apps.

**Rationale**: la spec exige que **el mismo** conjunto de 29 mocks se use para validar ambos flujos
(p. ej. `MOCK_TURNOS_OK`/`MOCK_TURNOS_PROPIETARIO_OK` son variantes del mismo turno, consumidas por
tres pantallas distintas en dos apps distintas) — duplicarlas en cada app violaría DRY (Principio
VI). Se descartó agregarlas directamente a `packages/shared-types` porque ese paquete se importa
también en el bundle de **producción** de las tres apps (Principio V: es el contrato compartido);
mezclar fixtures de test ahí arriesga que un import mal puesto las incluya en un build real. Un
paquete separado, solo-test, mantiene esa separación de responsabilidades (Principio VI, Single
Responsibility) sin renunciar a reusar los esquemas Zod reales como fuente de verdad de cada
fixture.

**Alternatives considered**:
- *Fixtures duplicadas en `apps/web/e2e/fixtures` y `apps/mobile/e2e/fixtures`*: viola DRY
  directamente y es la primera fuente de "un mock quedó desactualizado en una app pero no en la
  otra" que se quiere evitar.
- *Agregar un export `mocks` dentro de `packages/shared-types`*: técnicamente posible (tree-shaking
  de Next.js/Metro debería eliminarlo de producción si no se importa), pero mezcla intención —
  `shared-types` es el contrato real que consumen `apps/backend` también; añadirle datos de fixture
  le da una segunda responsabilidad no relacionada. Se prefiere el paquete separado por claridad,
  aun a costa de un `package.json` más en el monorepo.

## 4. Cómo evitar que las fixtures se desincronicen del contrato real (spec.md, Principio V)

**Decision**: cada fixture se define como el resultado de `Schema.parse(literalJson)` usando el
esquema Zod real importado de `packages/shared-types` (p. ej.
`export const MOCK_LOCAL_DETALLE_OK = Local.parse({ ... })` — ajustado a la forma exacta que
devuelve cada endpoint, incluyendo los campos ad-hoc que ya expone el controller como
`whatsappContacto` en `GET /locales/:id`, que no son parte de `Local` sino del DTO de detalle).

**Rationale**: si un cambio futuro en `packages/shared-types` invalida la forma de una fixture
(campo renombrado, tipo más estricto), el `parse()` lanza en tiempo de carga del módulo y el suite
completo falla de inmediato con un mensaje claro — en vez de que un mock desactualizado pase
silenciosamente y el suite de mocks quede "verde" mientras el contrato real ya cambió. Es la forma
más directa de aplicar el Principio V también a los datos de test, no solo al código de producción.

**Alternatives considered**:
- *Fixtures como JSON plano sin validar*: más simple de escribir, pero pierde toda garantía de
  sincronía con el contrato real — exactamente el problema que este punto busca evitar.

## 5. Aislar el mocking layer del código de producción

**Decision**: MSW se arranca exclusivamente desde `apps/web/e2e/playwright.config.ts`
(`globalSetup`) y `apps/mobile/e2e/jest.config.js` (`setupFilesAfterEnv`) — ningún
archivo bajo `apps/web/src` ni `apps/mobile/src` importa `packages/test-fixtures` ni `msw`.

**Rationale**: `apps/web/src/lib/api.ts` y `apps/mobile/src/lib/api.ts` ya apuntan a
`NEXT_PUBLIC_API_URL`/`EXPO_PUBLIC_API_URL` (backend real) por defecto — no hace falta ninguna
bandera de entorno ni rama de código condicional en producción para que los mocks funcionen; MSW
intercepta a nivel de red (Service Worker / interceptor de Node) sin que el código de la app sepa
que está siendo mockeado, así que el `fetch` real de cada pantalla no cambia una sola línea.

**Alternatives considered**:
- *Variable de entorno `USE_MOCKS=true` leída dentro de `api.ts` para elegir entre backend real y
  mocks*: introduce una rama de código de producción cuyo único propósito es servir a los tests —
  exactamente la abstracción prematura que el Principio II pide evitar cuando MSW ya resuelve esto
  sin tocar el código de la app.
