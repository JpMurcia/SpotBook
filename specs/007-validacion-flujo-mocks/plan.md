# Implementation Plan: Validación del Flujo Completo de SpotBook con Mocks y Mockups

**Branch**: `007-validacion-flujo-mocks` | **Date**: 2026-09-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/007-validacion-flujo-mocks/spec.md`

## Summary

La spec ya define, para los 3 flujos end-to-end del MVP (Jugador mobile, Propietario web, público
vía enlace/QR), 12 pantallas con sus 5 estados de interfaz, 29 mocks HTTP (camino feliz + errores
400/401/403/404/409/500) y ~29 escenarios Gherkin. Esta feature es puramente **infraestructura de
testing**: no se toca ninguna pantalla ni endpoint real ya construido en `001`–`006`. Se agrega (a)
un paquete nuevo `packages/test-fixtures` con las fixtures de la spec §2 validadas contra los
esquemas Zod reales de `packages/shared-types` y sus handlers de [MSW](https://mswjs.io/), y (b)
los `.feature` de la spec §3 con sus step definitions: `playwright-bdd` sobre Playwright para los
flujos B/C (`apps/web`) y `jest-cucumber` + React Native Testing Library para el flujo A
(`apps/mobile`), reutilizando un único mismo mocking layer (MSW) en ambos runtimes en vez de dos
herramientas distintas.

## Technical Context

**Language/Version**: TypeScript 5.5, `strict: true` (Principio I)

**Primary Dependencies**: [MSW](https://mswjs.io/) 2.x (formato único de handlers HTTP, reusado
entre navegador y Node/Jest); Playwright + `playwright-bdd` + `playwright-msw` (ejecuta los
`.feature` de B/C como specs de Playwright sobre Chromium real, con los handlers de MSW conectados
vía `page.route()`); Jest + `jest-cucumber` + `@testing-library/react-native` + `msw/node` (ejecuta
el `.feature` de A renderizando las pantallas de `apps/mobile/src/screens` directamente, sin
simulador/dispositivo); Zod (`packages/shared-types`, ya existente — cada fixture se valida contra
el esquema real al importarse)

**Storage**: N/A — sin base de datos; todos los datos son las fixtures estáticas de la spec §2,
servidas en memoria por los handlers de MSW

**Testing**: es la propia feature. Comando único por app: `npm run test:e2e -w apps/web` (Playwright
+ playwright-bdd) y `npm run test -w apps/mobile` (Jest + jest-cucumber)

**Target Platform**: Web — Chromium headless vía Playwright, ejecutable en local o CI sin servicios
externos; Mobile — Node/JSDOM vía Jest + RNTL, **sin** emulador ni dispositivo físico (mismo límite
ya registrado en la sesión de `005`/`006`: no hay simulador disponible en este entorno)

**Project Type**: Web + Mobile app (monorepo existente `apps/web` + `apps/mobile`); esta feature
solo añade tooling de testing, ningún runtime nuevo

**Performance Goals**: el suite completo (3 features, ~29 escenarios) debe correr en minutos, no
en decenas de minutos, para que sea viable como gate de pre-commit/CI; cada mock resuelve en <50ms
salvo los escenarios de latencia simulada de la spec §4, que usan un delay artificial explícito
(2–5s) a propósito para ejercer el estado Loading

**Constraints**: las fixtures/handlers de MSW son código de **solo test** — nunca se importan desde
una página, pantalla o módulo de producción de `apps/web`/`apps/mobile` (arrancan únicamente desde
el `globalSetup` de Playwright y el `setupFilesAfterEnv` de Jest, respectivamente); toda fixture se
valida con `Schema.parse(...)` contra el esquema real de `packages/shared-types` al cargarse, para
que un cambio de contrato real rompa la fixture de inmediato en vez de divergir en silencio
(Principio V aplicado también a los mocks)

**Scale/Scope**: 12 pantallas, 3 `.feature` (uno por flujo), ~29 escenarios Gherkin, ~29 fixtures —
todo ya enumerado en `spec.md` §1–4, sin ampliar su alcance

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. TypeScript en todo el stack**: fixtures, handlers y step definitions nuevos, 100% TypeScript
  estricto. ✅
- **II. YAGNI**: se evaluó y descartó tener dos mocking layers distintos (uno por runtime) — MSW
  cubre navegador y Node con la misma API de handlers, así que las fixtures/handlers se escriben
  **una sola vez** en `packages/test-fixtures` y se reusan desde `apps/web` y `apps/mobile`. Se
  descartó también levantar el backend real con una base de datos de test para esto (ya existe ese
  camino — Jest+Supertest en `apps/backend`, Principio III — esta feature cubre explícitamente el
  caso complementario de UI aislada del backend). Ver research.md §1 y §2 para el resto de
  decisiones de stack evaluadas. ✅ Sin violación.
- **III. Verificación real antes de completar**: **nota explícita, no violación** — esta feature
  valida la UI contra datos *simulados* por diseño; eso no reemplaza la verificación real contra el
  backend levantado que exige este principio para features de negocio (como se hizo en `005`/`006`
  con curl y navegador real). El suite de mocks es una red de seguridad de regresión de UI
  adicional, no un sustituto. Se documenta así para que no se lea como un atajo al principio. ✅
- **IV. Aislamiento multi-tenant y por rol**: N/A — no hay endpoints ni guards nuevos; los mocks
  reflejan (no implementan) las respuestas 403 que el backend real ya garantiza.
- **V. Zod como única fuente de verdad**: cada fixture de `packages/test-fixtures` se construye
  parseándose contra el esquema Zod real (`Local`, `Turno`, `Reserva`, `PropietarioDashboard`, etc.
  de `packages/shared-types`) — ninguna fixture redefine una forma de datos por su cuenta. ✅
- **VI. SOLID/Clean Architecture/DRY**: un paquete nuevo, responsabilidad única (fixtures +
  handlers de mocking), sin lógica de negocio; `apps/web` y `apps/mobile` lo consumen como
  dependencia de test, sin duplicar ninguna fixture entre ambos. ✅
- **VII. Tailwind CSS**: N/A — no se crea ni modifica ninguna pantalla.
- **VIII. Swagger/OpenAPI**: N/A — no se agrega ningún endpoint real a `apps/backend`; los mocks no
  son parte de la API documentada.
- **IX. Notificaciones WhatsApp**: N/A — explícitamente fuera de alcance (instrucción del usuario
  para esta sesión, ya reflejada en `spec.md`).
- **X. Identidad visual**: N/A — no se toca ninguna pantalla ni token de marca.

**Resultado**: ninguna violación que requiera `Complexity Tracking`, salvo la nota de alcance de
Principio III arriba (documentada, no un incumplimiento).

## Project Structure

### Documentation (this feature)

```text
specs/007-validacion-flujo-mocks/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
packages/test-fixtures/            # NUEVO — paquete de workspace, solo devDependency
├── package.json
├── src/
│   ├── fixtures/
│   │   ├── auth.ts                # MOCK_LOGIN_OK / _401 / _400 / _500 (spec.md §2.2)
│   │   ├── canchas.ts             # MOCK_BUSCAR_CANCHAS_* (§2.3)
│   │   ├── locales.ts             # MOCK_LOCAL_DETALLE_* (§2.4), MOCK_MIS_LOCALES_* (§2.8)
│   │   ├── turnos.ts              # MOCK_TURNOS_* (§2.5), MOCK_BLOQUEAR_* (§2.10), MOCK_LIBERAR_* (§2.11)
│   │   ├── reservas.ts            # MOCK_CREAR_RESERVA_* (§2.6)
│   │   ├── dashboard.ts           # MOCK_DASHBOARD_* (§2.7)
│   │   └── enlace.ts              # MOCK_REGISTRAR_VISITA_OK, MOCK_METRICAS_ENLACE_* (§2.12)
│   ├── handlers/
│   │   ├── jugador.handlers.ts    # flujo A — mobile
│   │   ├── propietario.handlers.ts# flujo B — web
│   │   └── publico.handlers.ts    # flujo C — web sin auth
│   └── index.ts                   # exports públicos, ver contracts/test-fixtures-api.md
└── tsconfig.json

apps/web/e2e/                      # NUEVO
├── features/
│   ├── flujo-propietario.feature  # spec.md §3.2, literal
│   └── flujo-publico.feature      # spec.md §3.3, literal
├── steps/
│   ├── flujo-propietario.steps.ts
│   └── flujo-publico.steps.ts
└── playwright.config.ts           # registra playwright-bdd + el globalSetup que arranca MSW

apps/mobile/e2e/                   # NUEVO
├── features/
│   └── flujo-jugador.feature      # spec.md §3.1, literal
├── steps/
│   └── flujo-jugador.steps.ts     # jest-cucumber + RNTL, renderiza LoginScreen/MapaScreen/... directo
└── jest.config.js                 # NUEVO — apps/mobile no tiene Jest configurado hoy

apps/web/package.json              # + devDependencies: @playwright/test, playwright-bdd, @spotbook/test-fixtures
apps/mobile/package.json           # + devDependencies: jest, jest-cucumber, @testing-library/react-native, @spotbook/test-fixtures
package.json                       # + script raíz opcional "test:e2e" que corre ambos suites
```

**Structure Decision**: nuevo paquete de workspace `packages/test-fixtures` (mismo patrón que
`packages/shared-types`/`packages/database`, agregado a los `workspaces` de la raíz) para no
duplicar fixtures entre `apps/web` y `apps/mobile`; dentro de cada app, los `.feature` y sus steps
viven en un directorio `e2e/` nuevo y aislado del código de producción (`src/`), siguiendo la
convención estándar de Playwright/Jest de no mezclar specs con runtime.

## Complexity Tracking

*Sin violaciones — tabla no aplica. Ver la nota de alcance de Principio III en Constitution Check
arriba, que es una aclaración documentada, no un incumplimiento.*
