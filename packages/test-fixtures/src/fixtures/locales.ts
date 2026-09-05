import { Cancha } from '@spotbook/shared-types';
import { fixture, type ErrorResponse } from '../types';

/**
 * GET /locales/:id (jugador.locales.controller.ts) no tiene un esquema Zod dedicado en
 * packages/shared-types — su forma se infiere ad-hoc de una consulta Drizzle
 * (apps/backend/src/jugador/locales.service.ts#obtenerDetalle). Se tipa acá igual que ya lo hace
 * apps/web/src/lib/api.ts#detalleLocalPublico, sin Schema.parse() por no existir ese esquema.
 */
export interface DetalleLocalPublico {
  id: string;
  nombre: string;
  direccionTexto: string;
  fotos: { id: string; url: string; orden: number }[];
  servicios: string[];
  canchas: { id: string; tipoDeporte: string; tarifaDiurna: string; tarifaNocturna: string }[];
  whatsappContacto: string;
}

export const MOCK_LOCAL_DETALLE_OK = fixture<DetalleLocalPublico>('MOCK_LOCAL_DETALLE_OK', 200, {
  id: '1a000000-0000-0000-0000-000000000001',
  nombre: 'Cancha El Bosque',
  direccionTexto: 'Cra 45 # 12-30, Bogotá',
  fotos: [
    {
      id: 'f1000000-0000-0000-0000-000000000001',
      url: 'https://picsum.photos/seed/bosque1/480/320',
      orden: 0,
    },
  ],
  servicios: ['iluminacion_nocturna', 'parqueadero'],
  canchas: [
    { id: 'c1a00000-0000-0000-0000-000000000001', tipoDeporte: 'futbol_5', tarifaDiurna: '80000', tarifaNocturna: '100000' },
  ],
  whatsappContacto:
    'https://wa.me/573000000000?text=Hola%2C%20vi%20tu%20local%20Cancha%20El%20Bosque%20en%20SpotBook%20y%20quiero%20consultar%20disponibilidad.',
});

export const MOCK_LOCAL_DETALLE_404 = fixture<ErrorResponse>('MOCK_LOCAL_DETALLE_404', 404, {
  statusCode: 404,
  message: 'Local no encontrado',
  error: 'Not Found',
});

export const MOCK_LOCAL_DETALLE_500 = fixture<ErrorResponse>('MOCK_LOCAL_DETALLE_500', 500, {
  statusCode: 500,
  message: 'Internal server error',
  error: 'Internal Server Error',
});

/**
 * GET /locales/me (propietario.locales.controller.ts) — mismo caso: DTO ad-hoc sin esquema Zod
 * dedicado, tipado igual que apps/web/src/lib/api.ts#misLocales.
 */
export interface MiLocal {
  id: string;
  nombre: string;
  direccionTexto: string;
  estadoAprobacion: 'pendiente' | 'aprobado' | 'rechazado';
  lat: number;
  lng: number;
}

export const MOCK_MIS_LOCALES_OK = fixture<MiLocal[]>('MOCK_MIS_LOCALES_OK', 200, [
  {
    id: '1a000000-0000-0000-0000-000000000001',
    nombre: 'Cancha El Bosque',
    direccionTexto: 'Cra 45 # 12-30, Bogotá',
    estadoAprobacion: 'aprobado',
    lat: 4.65,
    lng: -74.05,
  },
  {
    id: '1a000000-0000-0000-0000-000000000002',
    nombre: 'Polideportivo Norte',
    direccionTexto: 'Calle 170 # 20-10, Bogotá',
    estadoAprobacion: 'pendiente',
    lat: 4.75,
    lng: -74.04,
  },
]);

export const MOCK_MIS_LOCALES_EMPTY = fixture<MiLocal[]>('MOCK_MIS_LOCALES_EMPTY', 200, []);

export const MOCK_CANCHAS_LOCAL_OK = fixture('MOCK_CANCHAS_LOCAL_OK', 200, [
  Cancha.parse({
    id: 'c1a00000-0000-0000-0000-000000000001',
    localId: '1a000000-0000-0000-0000-000000000001',
    tipoDeporte: 'futbol_5',
    tarifaDiurna: 80000,
    tarifaNocturna: 100000,
  }),
]);

export const MOCK_CANCHAS_LOCAL_403 = fixture<ErrorResponse>('MOCK_CANCHAS_LOCAL_403', 403, {
  statusCode: 403,
  message: 'Forbidden resource',
  error: 'Forbidden',
});
