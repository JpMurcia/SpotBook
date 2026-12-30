import { http, HttpResponse } from 'msw';
import { respond } from '../conDelay';
import { MOCK_LOGIN_OK_PROPIETARIO } from '../fixtures/auth';
import { MOCK_DASHBOARD_OK } from '../fixtures/dashboard';
import {
  MOCK_MIS_LOCALES_OK,
  MOCK_CANCHAS_LOCAL_OK,
  MOCK_SERVICIOS_LOCAL_OK,
  MOCK_FOTOS_LOCAL_OK,
} from '../fixtures/locales';
import { MOCK_TURNOS_PROPIETARIO_OK, MOCK_BLOQUEAR_OK, MOCK_LIBERAR_OK } from '../fixtures/turnos';
import { MOCK_METRICAS_ENLACE_OK } from '../fixtures/enlace';
import { MOCK_SOLICITUDES_OK } from '../fixtures/reservas';

/** Debe coincidir con el default de NEXT_PUBLIC_API_URL en apps/web/src/lib/api.ts. */
const API_URL = 'http://localhost:3001';

/**
 * Handlers del Flujo B (Propietario, web) — spec.md §3.2. El login por defecto responde con rol
 * "propietario"; el escenario de superadmin lo sobreescribe puntualmente con
 * MOCK_LOGIN_OK_SUPERADMIN (ver fixtures/auth.ts).
 */
export const propietarioHandlers = [
  http.post(`${API_URL}/auth/login`, () => respond(MOCK_LOGIN_OK_PROPIETARIO)),
  http.get(`${API_URL}/propietario/dashboard`, () => respond(MOCK_DASHBOARD_OK)),
  http.get(`${API_URL}/locales/me`, () => respond(MOCK_MIS_LOCALES_OK)),
  http.get(`${API_URL}/locales/:id/canchas`, () => respond(MOCK_CANCHAS_LOCAL_OK)),
  http.get(`${API_URL}/canchas/:id/turnos`, () => respond(MOCK_TURNOS_PROPIETARIO_OK)),
  http.post(`${API_URL}/canchas/:id/turnos/bloqueo`, () => respond(MOCK_BLOQUEAR_OK)),
  http.delete(`${API_URL}/canchas/:id/turnos/:turnoId/bloqueo`, () => respond(MOCK_LIBERAR_OK)),
  http.get(`${API_URL}/locales/:id/servicios`, () => respond(MOCK_SERVICIOS_LOCAL_OK)),
  http.put(`${API_URL}/locales/:id/servicios`, () => respond(MOCK_SERVICIOS_LOCAL_OK)),
  http.get(`${API_URL}/locales/:id/fotos`, () => respond(MOCK_FOTOS_LOCAL_OK)),
  http.post(`${API_URL}/locales/:id/fotos`, () => HttpResponse.json({}, { status: 201 })),
  http.delete(`${API_URL}/locales/:id/fotos/:fotoId`, () => new HttpResponse(null, { status: 204 })),
  http.patch(`${API_URL}/locales/:id`, () => HttpResponse.json({})),
  http.post(`${API_URL}/locales/:id/canchas`, () => HttpResponse.json({}, { status: 201 })),
  http.patch(`${API_URL}/canchas/:id`, () => HttpResponse.json({})),
  http.get(`${API_URL}/solicitudes-cancelacion`, () => respond(MOCK_SOLICITUDES_OK)),
  http.get(`${API_URL}/locales/:id/metricas-enlace`, () => respond(MOCK_METRICAS_ENLACE_OK)),
];
