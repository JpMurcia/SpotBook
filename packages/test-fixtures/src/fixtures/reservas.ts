import { CrearReservaResponse } from '@spotbook/shared-types';
import { fixture, type ErrorResponse } from '../types';

export const MOCK_CREAR_RESERVA_OK = fixture(
  'MOCK_CREAR_RESERVA_OK',
  201,
  CrearReservaResponse.parse({
    reserva: {
      id: 'ea000000-0000-0000-0000-000000000001',
      turnoId: 'da000000-0000-0000-0000-000000000001',
      jugadorId: 'b6a1f0d0-1111-4a11-9a11-000000000001',
      estado: 'confirmada',
      createdAt: '2026-09-04T13:00:00.000Z',
    },
    whatsappLink: 'https://wa.me/573000000000?text=Hola%2C%20confirm%C3%A9%20mi%20reserva%20en%20SpotBook.',
  }),
);

export const MOCK_CREAR_RESERVA_409 = fixture<ErrorResponse>('MOCK_CREAR_RESERVA_409', 409, {
  statusCode: 409,
  message: 'El turno ya no está disponible',
  error: 'Conflict',
});

export const MOCK_CREAR_RESERVA_401 = fixture<ErrorResponse>('MOCK_CREAR_RESERVA_401', 401, {
  statusCode: 401,
  message: 'Unauthorized',
  error: 'Unauthorized',
});

export const MOCK_CREAR_RESERVA_500 = fixture<ErrorResponse>('MOCK_CREAR_RESERVA_500', 500, {
  statusCode: 500,
  message: 'Internal server error',
  error: 'Internal Server Error',
});
