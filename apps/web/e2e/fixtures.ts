import { test as base } from 'playwright-bdd';
import { expect } from '@playwright/test';
import { createWorkerFixture, type MockServiceWorker } from 'playwright-msw';
import { propietarioHandlers, publicoHandlers } from '@spotbook/test-fixtures';

/**
 * worker: fixture de playwright-msw, con los handlers de los Flujos B (propietario) y C
 * (público) combinados como base — cada paso Given sobreescribe puntualmente con worker.use(...)
 * (contracts/test-fixtures-api.md).
 */
export const test = base.extend<{ worker: MockServiceWorker }>({
  worker: createWorkerFixture([...propietarioHandlers, ...publicoHandlers]),
});

export { expect };
