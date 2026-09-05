import { delay, HttpResponse } from 'msw';
import type { Fixture } from './types';

/** Envuelve una fixture con un delay artificial (spec.md §4, "Latencia simulada"). */
export function conDelay<T>(fixture: Fixture<T>, ms: number): Fixture<T> {
  return { ...fixture, delayMs: ms };
}

/** Convierte una fixture en la respuesta de un resolver de MSW, aplicando su delay si tiene. */
export async function respond<T>(fixture: Fixture<T>): Promise<Response> {
  if (fixture.delayMs) await delay(fixture.delayMs);
  return HttpResponse.json(fixture.body as Record<string, unknown> | unknown[], {
    status: fixture.status,
  });
}
