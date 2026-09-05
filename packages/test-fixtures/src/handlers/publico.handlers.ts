import { http } from 'msw';
import { respond } from '../conDelay';
import { MOCK_LOCAL_DETALLE_OK } from '../fixtures/locales';
import { MOCK_TURNOS_OK } from '../fixtures/turnos';
import { MOCK_REGISTRAR_VISITA_OK } from '../fixtures/enlace';

/** Debe coincidir con el default de NEXT_PUBLIC_API_URL en apps/web/src/lib/api.ts. */
const API_URL = 'http://localhost:3001';

/** Handlers del Flujo C (Público vía enlace/QR, web sin auth) — spec.md §3.3. */
export const publicoHandlers = [
  http.get(`${API_URL}/locales/:id`, () => respond(MOCK_LOCAL_DETALLE_OK)),
  http.get(`${API_URL}/canchas/:id/turnos`, () => respond(MOCK_TURNOS_OK)),
  http.post(`${API_URL}/locales/:id/visitas`, () => respond(MOCK_REGISTRAR_VISITA_OK)),
];
