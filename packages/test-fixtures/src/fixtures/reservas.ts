import { CrearReservaResponse, ReservaPropia, SolicitudCancelacion, SolicitudCancelacionConDetalle } from '@spotbook/shared-types';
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

const RESERVA_BASE = {
  turnoId: 'da000000-0000-0000-0000-000000000001',
  jugadorId: 'b6a1f0d0-1111-4a11-9a11-000000000001',
  createdAt: '2026-09-04T13:00:00.000Z',
  tipoDeporte: 'futbol_5' as const,
  horaInicio: '08:00',
};

/** Una reserva futura cancelable, una ya jugada y una cancelada (009). */
export const MOCK_MIS_RESERVAS_OK = fixture(
  'MOCK_MIS_RESERVAS_OK',
  200,
  ReservaPropia.array().parse([
    {
      ...RESERVA_BASE,
      id: 'ea000000-0000-0000-0000-000000000001',
      estado: 'confirmada',
      localNombre: 'Cancha Futura',
      canchaNombre: 'Sintética #2',
      fecha: '2099-01-15',
      solicitudCancelacion: null,
    },
    {
      ...RESERVA_BASE,
      id: 'ea000000-0000-0000-0000-000000000002',
      estado: 'confirmada',
      localNombre: 'Cancha Jugada',
      canchaNombre: 'Fútbol 5',
      fecha: '2020-01-15',
      solicitudCancelacion: null,
    },
    {
      ...RESERVA_BASE,
      id: 'ea000000-0000-0000-0000-000000000003',
      estado: 'cancelada',
      localNombre: 'Cancha Cancelada',
      canchaNombre: 'Fútbol 5',
      fecha: '2099-01-16',
      solicitudCancelacion: 'aprobada',
    },
  ]),
);

export const MOCK_SOLICITAR_CANCELACION_OK = fixture(
  'MOCK_SOLICITAR_CANCELACION_OK',
  201,
  SolicitudCancelacion.parse({
    id: 'fa000000-0000-0000-0000-000000000001',
    reservaId: 'ea000000-0000-0000-0000-000000000001',
    estado: 'pendiente',
    motivo: 'Lluvia',
    createdAt: '2026-09-04T13:00:00.000Z',
    resueltoAt: null,
  }),
);

export const MOCK_SOLICITAR_CANCELACION_409 = fixture<ErrorResponse>(
  'MOCK_SOLICITAR_CANCELACION_409',
  409,
  { statusCode: 409, message: 'Ya hay una solicitud de cancelación pendiente', error: 'Conflict' },
);

export const MOCK_SOLICITUDES_OK = fixture(
  'MOCK_SOLICITUDES_OK',
  200,
  SolicitudCancelacionConDetalle.array().parse([
    {
      ...MOCK_SOLICITAR_CANCELACION_OK.body,
      localNombre: 'Cancha El Bosque',
      tipoDeporte: 'futbol_5',
      canchaNombre: 'Sintética #2',
      fecha: '2099-01-15',
      horaInicio: '08:00',
      jugadorNombre: 'Camila Torres',
    },
  ]),
);

export const MOCK_RESOLVER_SOLICITUD_409 = fixture<ErrorResponse>('MOCK_RESOLVER_SOLICITUD_409', 409, {
  statusCode: 409,
  message: 'La solicitud ya fue resuelta',
  error: 'Conflict',
});
