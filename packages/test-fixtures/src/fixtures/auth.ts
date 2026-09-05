import { AuthResponse } from '@spotbook/shared-types';
import { fixture, type ErrorResponse } from '../types';

export const MOCK_LOGIN_OK = fixture(
  'MOCK_LOGIN_OK',
  200,
  AuthResponse.parse({
    usuario: {
      id: 'b6a1f0d0-1111-4a11-9a11-000000000001',
      rol: 'jugador',
      nombre: 'Camila Ríos',
      telefono: '+573000000001',
      email: 'camila@example.com',
      createdAt: '2026-01-15T10:00:00.000Z',
    },
    accessToken: 'mock.access.token.jugador',
    refreshToken: 'mock.refresh.token.jugador',
  }),
);

export const MOCK_LOGIN_OK_PROPIETARIO = fixture(
  'MOCK_LOGIN_OK_PROPIETARIO',
  200,
  AuthResponse.parse({
    usuario: {
      id: 'b6a1f0d0-2222-4a11-9a11-000000000002',
      rol: 'propietario',
      nombre: 'Andrés Gómez',
      telefono: '+573000000002',
      email: 'andres@example.com',
      createdAt: '2026-01-10T10:00:00.000Z',
    },
    accessToken: 'mock.access.token.propietario',
    refreshToken: 'mock.refresh.token.propietario',
  }),
);

export const MOCK_LOGIN_OK_SUPERADMIN = fixture(
  'MOCK_LOGIN_OK_SUPERADMIN',
  200,
  AuthResponse.parse({
    usuario: {
      id: 'b6a1f0d0-3333-4a11-9a11-000000000003',
      rol: 'superadmin',
      nombre: 'Admin SpotBook',
      telefono: '+573000000003',
      email: 'admin@example.com',
      createdAt: '2026-01-01T10:00:00.000Z',
    },
    accessToken: 'mock.access.token.superadmin',
    refreshToken: 'mock.refresh.token.superadmin',
  }),
);

/**
 * POST /auth/refresh no está en spec.md §2 (no era parte del alcance original), pero
 * apps/mobile/src/lib/api.ts lo llama automáticamente en cualquier 401 fuera de /auth/* — sin un
 * mock determinístico acá, esa llamada se escapa al fetch real. Necesario para que el escenario
 * "Sesión expirada durante la confirmación de reserva" (spec.md §3.1) sea reproducible.
 */
export const MOCK_REFRESH_OK = fixture('MOCK_REFRESH_OK', 200, {
  accessToken: 'mock.access.token.jugador.refrescado',
});

export const MOCK_REFRESH_401 = fixture<ErrorResponse>('MOCK_REFRESH_401', 401, {
  statusCode: 401,
  message: 'Refresh token inválido o expirado',
  error: 'Unauthorized',
});

export const MOCK_LOGIN_401 = fixture<ErrorResponse>('MOCK_LOGIN_401', 401, {
  statusCode: 401,
  message: 'Credenciales inválidas',
  error: 'Unauthorized',
});

export const MOCK_LOGIN_400 = fixture<ErrorResponse>('MOCK_LOGIN_400', 400, {
  statusCode: 400,
  message: ['identificador: String must contain at least 1 character(s)'],
  error: 'Bad Request',
});

export const MOCK_LOGIN_500 = fixture<ErrorResponse>('MOCK_LOGIN_500', 500, {
  statusCode: 500,
  message: 'Internal server error',
  error: 'Internal Server Error',
});
