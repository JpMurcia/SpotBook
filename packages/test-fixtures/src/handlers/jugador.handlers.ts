import { http } from 'msw';
import { respond } from '../conDelay';
import { MOCK_LOGIN_OK, MOCK_REFRESH_OK } from '../fixtures/auth';
import { MOCK_BUSCAR_CANCHAS_OK } from '../fixtures/canchas';
import { MOCK_LOCAL_DETALLE_OK } from '../fixtures/locales';
import { MOCK_TURNOS_OK } from '../fixtures/turnos';
import {
  MOCK_CREAR_RESERVA_OK,
  MOCK_MIS_RESERVAS_OK,
  MOCK_SOLICITAR_CANCELACION_OK,
} from '../fixtures/reservas';

/** Debe coincidir con el default de EXPO_PUBLIC_API_URL en apps/mobile/src/lib/api.ts. */
const API_URL = 'http://localhost:3001';

/**
 * Handlers del Flujo A (Jugador, mobile) — spec.md §3.1. Cada uno responde con la fixture
 * "camino feliz" por defecto; un paso Given de un escenario la sobreescribe puntualmente con
 * server.use(...) (ver contracts/test-fixtures-api.md).
 */
export const jugadorHandlers = [
  http.post(`${API_URL}/auth/login`, () => respond(MOCK_LOGIN_OK)),
  // apps/mobile/src/lib/api.ts reintenta automáticamente cualquier 401 fuera de /auth/* llamando
  // a este endpoint con el refreshToken en memoria — sin un handler, MSW deja pasar la request al
  // fetch real (falla contra localhost, pero de forma no determinística). Éxito por defecto; la
  // fixtures/reservas.ts + esta rota se sobreescriben juntas en el escenario de sesión expirada.
  http.post(`${API_URL}/auth/refresh`, () => respond(MOCK_REFRESH_OK)),
  http.get(`${API_URL}/canchas/search`, () => respond(MOCK_BUSCAR_CANCHAS_OK)),
  http.get(`${API_URL}/locales/:id`, () => respond(MOCK_LOCAL_DETALLE_OK)),
  http.get(`${API_URL}/canchas/:id/turnos`, () => respond(MOCK_TURNOS_OK)),
  http.post(`${API_URL}/reservas`, () => respond(MOCK_CREAR_RESERVA_OK)),
  http.get(`${API_URL}/reservas/me`, () => respond(MOCK_MIS_RESERVAS_OK)),
  http.post(`${API_URL}/reservas/:id/solicitudes-cancelacion`, () =>
    respond(MOCK_SOLICITAR_CANCELACION_OK),
  ),
];
