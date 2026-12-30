import { CanchaConDistancia } from '@spotbook/shared-types';
import { fixture, type ErrorResponse } from '../types';

export const MOCK_BUSCAR_CANCHAS_OK = fixture('MOCK_BUSCAR_CANCHAS_OK', 200, [
  CanchaConDistancia.parse({
    id: 'c1a00000-0000-0000-0000-000000000001',
    localId: '1a000000-0000-0000-0000-000000000001',
    tipoDeporte: 'futbol_5',
    tarifaDiurna: 80000,
    tarifaNocturna: 100000,
    nombre: null,
    superficie: null,
    dimensiones: null,
    canchaNombre: 'Fútbol 5',
    local: {
      id: '1a000000-0000-0000-0000-000000000001',
      nombre: 'Cancha El Bosque',
      direccionTexto: 'Cra 45 # 12-30, Bogotá',
      lat: 4.65,
      lng: -74.05,
    },
    distanciaKm: 1.2,
  }),
]);

export const MOCK_BUSCAR_CANCHAS_EMPTY = fixture(
  'MOCK_BUSCAR_CANCHAS_EMPTY',
  200,
  [] as CanchaConDistancia[],
);

export const MOCK_BUSCAR_CANCHAS_400 = fixture<ErrorResponse>('MOCK_BUSCAR_CANCHAS_400', 400, {
  statusCode: 400,
  message: ['lat: Number must be less than or equal to 90'],
  error: 'Bad Request',
});

const RESULTADO_FUTBOL = MOCK_BUSCAR_CANCHAS_OK.body[0];

/** Dos canchas del mismo local: en el mapa deben ser un solo pin (011). */
export const MOCK_BUSCAR_CANCHAS_DOS = fixture('MOCK_BUSCAR_CANCHAS_DOS', 200, [
  RESULTADO_FUTBOL,
  CanchaConDistancia.parse({
    ...RESULTADO_FUTBOL,
    id: 'c1a00000-0000-0000-0000-000000000002',
    tipoDeporte: 'voleibol',
    tarifaDiurna: 40000,
    tarifaNocturna: 55000,
    canchaNombre: 'Voleibol',
  }),
]);
