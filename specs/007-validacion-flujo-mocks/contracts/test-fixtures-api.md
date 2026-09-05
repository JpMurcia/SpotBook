# Contrato: API pública de `packages/test-fixtures`

Este es el único "contrato de interfaz" que introduce esta feature: la superficie pública que
`packages/test-fixtures` expone para que `apps/web` y `apps/mobile` la consuman en sus tests. Los
contratos HTTP simulados en sí (los 29 mocks) ya están completamente especificados en
[`spec.md` §2](../spec.md#2-mocks-y-contratos-de-datos) — no se duplican aquí, solo se referencian
por nombre.

## Exports de `packages/test-fixtures/src/index.ts`

```ts
// Fixtures individuales — una constante por nombre de spec.md §2, re-exportadas para que un
// escenario pueda referenciarlas directamente en un override puntual (server.use(...)).
export * from './fixtures/auth';
export * from './fixtures/canchas';
export * from './fixtures/locales';
export * from './fixtures/turnos';
export * from './fixtures/reservas';
export * from './fixtures/dashboard';
export * from './fixtures/enlace';

// Arrays de handlers de MSW, uno por flujo (ver data-model.md, tabla de agrupación)
export { jugadorHandlers } from './handlers/jugador.handlers';
export { propietarioHandlers } from './handlers/propietario.handlers';
export { publicoHandlers } from './handlers/publico.handlers';

// Helper para inyectar latencia artificial en un handler puntual (spec.md §4, "Latencia simulada")
export function conDelay<T>(fixture: Fixture<T>, ms: number): Fixture<T>;
```

## Cómo lo consume cada app

**`apps/web/e2e/steps/*.steps.ts`** (Playwright, navegador real → `playwright-msw`):

```ts
import { test } from 'playwright-msw';
import { propietarioHandlers, publicoHandlers } from '@spotbook/test-fixtures';
// El fixture `worker` de playwright-msw se inicializa con
// [...propietarioHandlers, ...publicoHandlers] y cada paso Given hace worker.use(fixtureAlterna)
// para overrides puntuales, interceptando vía page.route() sin Service Worker real.
```

**`apps/mobile/e2e/jest.config.js` / `jest.setup.ts`** (Jest, Node → `setupServer`):

```ts
import { setupServer } from 'msw/node';
import { jugadorHandlers } from '@spotbook/test-fixtures';
// jest.setup.ts arranca setupServer(...jugadorHandlers) con listen()/resetHandlers()/close()
// en los hooks beforeAll/afterEach/afterAll estándar de MSW + Jest.
```

## Regla de contrato

- Un handler **siempre** responde con la fixture "camino feliz" (`_OK`) por defecto.
- Un escenario que necesita un error o un delay lo declara explícitamente en su paso `Given`
  llamando a `server.use(...)`/`worker.use(...)` con la fixture correspondiente (p. ej.
  `MOCK_LOGIN_401`) o envolviéndola en `conDelay(MOCK_LOCAL_DETALLE_OK, 5000)` — nunca se cambia el
  handler por defecto para un solo escenario.
- Ninguna fixture ni handler se importa desde `apps/web/src/**` o `apps/mobile/src/**` (ver
  research.md §5) — solo desde los directorios `e2e/` de cada app.
