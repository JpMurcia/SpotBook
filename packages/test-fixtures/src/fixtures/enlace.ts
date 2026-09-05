import { RegistrarVisitaResponse, MetricasEnlace } from '@spotbook/shared-types';
import { fixture } from '../types';

export const MOCK_REGISTRAR_VISITA_OK = fixture(
  'MOCK_REGISTRAR_VISITA_OK',
  201,
  RegistrarVisitaResponse.parse({ id: 'fa000000-0000-0000-0000-000000000001' }),
);

export const MOCK_METRICAS_ENLACE_OK = fixture(
  'MOCK_METRICAS_ENLACE_OK',
  200,
  MetricasEnlace.parse({ visitas30d: 42, reservasAtribuidas30d: 7 }),
);

export const MOCK_METRICAS_ENLACE_EMPTY = fixture(
  'MOCK_METRICAS_ENLACE_EMPTY',
  200,
  MetricasEnlace.parse({ visitas30d: 0, reservasAtribuidas30d: 0 }),
);
