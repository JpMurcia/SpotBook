import { PropietarioDashboard } from '@spotbook/shared-types';
import { fixture, type ErrorResponse } from '../types';

export const MOCK_DASHBOARD_OK = fixture(
  'MOCK_DASHBOARD_OK',
  200,
  PropietarioDashboard.parse({
    reservasHoy: 5,
    reservasAyer: 3,
    turnosReservadosHoy: 5,
    turnosTotalHoy: 12,
    ingresosEstimadosHoy: 400000,
    notificacionesEnviadas: 5,
    notificacionesFallidas: 1,
  }),
);

export const MOCK_DASHBOARD_EMPTY = fixture(
  'MOCK_DASHBOARD_EMPTY',
  200,
  PropietarioDashboard.parse({
    reservasHoy: 0,
    reservasAyer: 0,
    turnosReservadosHoy: 0,
    turnosTotalHoy: 0,
    ingresosEstimadosHoy: 0,
    notificacionesEnviadas: 0,
    notificacionesFallidas: 0,
  }),
);

export const MOCK_DASHBOARD_403 = fixture<ErrorResponse>('MOCK_DASHBOARD_403', 403, {
  statusCode: 403,
  message: 'Forbidden resource',
  error: 'Forbidden',
});
