import { Turno } from '@spotbook/shared-types';
import { fixture, type ErrorResponse } from '../types';

/**
 * GET /canchas/:id/turnos (apps/backend/src/jugador/turnos.service.ts#listarPorCanchaYFecha) es
 * un proyección parcial de `turnos` (sin canchaId/fecha) — no valida contra el esquema completo
 * `Turno` de packages/shared-types, así que se tipa localmente igual que ese select.
 */
export interface TurnoListado {
  id: string;
  horaInicio: string;
  duracionMinutos: number;
  estado: 'disponible' | 'reservado' | 'bloqueado';
  motivoBloqueo: string | null;
}

const TURNO_DISPONIBLE: TurnoListado = {
  id: 'da000000-0000-0000-0000-000000000001',
  horaInicio: '08:00:00',
  duracionMinutos: 60,
  estado: 'disponible',
  motivoBloqueo: null,
};
const TURNO_RESERVADO: TurnoListado = {
  id: 'da000000-0000-0000-0000-000000000002',
  horaInicio: '09:00:00',
  duracionMinutos: 60,
  estado: 'reservado',
  motivoBloqueo: null,
};
const TURNO_BLOQUEADO: TurnoListado = {
  id: 'da000000-0000-0000-0000-000000000003',
  horaInicio: '10:00:00',
  duracionMinutos: 60,
  estado: 'bloqueado',
  motivoBloqueo: 'Mantenimiento',
};

/**
 * El endpoint es el mismo para la vista jugador/pública y la vista propietario (research.md §1 de
 * 006-bloqueo-turnos-panel) — ambas fixtures representan la misma respuesta real; se mantienen
 * como dos nombres porque cada handler de flujo (jugador/propietario) la sirve por separado
 * (data-model.md, tabla de agrupación), no porque el backend devuelva algo distinto.
 */
/** Vista del jugador/público, que oculta los turnos de hoy que ya pasaron (011): uno a las 23:59
 * (siempre por venir) y otro a las 00:00 (siempre pasado), para que las pruebas no dependan de la
 * hora en que corren. */
export const MOCK_TURNOS_OK = fixture<TurnoListado[]>('MOCK_TURNOS_OK', 200, [
  { ...TURNO_DISPONIBLE, horaInicio: '23:59:00' },
  { ...TURNO_DISPONIBLE, id: 'da000000-0000-0000-0000-000000000004', horaInicio: '00:00:00' },
  TURNO_RESERVADO,
  TURNO_BLOQUEADO,
]);

export const MOCK_TURNOS_PROPIETARIO_OK = fixture<TurnoListado[]>('MOCK_TURNOS_PROPIETARIO_OK', 200, [
  TURNO_DISPONIBLE,
  TURNO_RESERVADO,
  TURNO_BLOQUEADO,
]);

export const MOCK_TURNOS_EMPTY = fixture<TurnoListado[]>('MOCK_TURNOS_EMPTY', 200, []);

export const MOCK_TURNOS_400 = fixture<ErrorResponse>('MOCK_TURNOS_400', 400, {
  statusCode: 400,
  message: ['fecha: formato YYYY-MM-DD'],
  error: 'Bad Request',
});

export const MOCK_BLOQUEAR_OK = fixture(
  'MOCK_BLOQUEAR_OK',
  201,
  Turno.parse({
    id: 'da000000-0000-0000-0000-000000000001',
    canchaId: 'c1a00000-0000-0000-0000-000000000001',
    fecha: '2026-09-04',
    horaInicio: '08:00',
    duracionMinutos: 60,
    estado: 'bloqueado',
    motivoBloqueo: 'Mantenimiento',
  }),
);

export const MOCK_BLOQUEAR_409 = fixture<ErrorResponse>('MOCK_BLOQUEAR_409', 409, {
  statusCode: 409,
  message: 'El turno ya no está disponible',
  error: 'Conflict',
});

export const MOCK_BLOQUEAR_400 = fixture<ErrorResponse>('MOCK_BLOQUEAR_400', 400, {
  statusCode: 400,
  message: ['horaInicio: Invalid'],
  error: 'Bad Request',
});

export const MOCK_LIBERAR_OK = fixture(
  'MOCK_LIBERAR_OK',
  200,
  Turno.parse({
    id: 'da000000-0000-0000-0000-000000000001',
    canchaId: 'c1a00000-0000-0000-0000-000000000001',
    fecha: '2026-09-04',
    horaInicio: '08:00',
    duracionMinutos: 60,
    estado: 'disponible',
    motivoBloqueo: null,
  }),
);

export const MOCK_LIBERAR_409 = fixture<ErrorResponse>('MOCK_LIBERAR_409', 409, {
  statusCode: 409,
  message: 'El turno no está bloqueado',
  error: 'Conflict',
});

export const MOCK_TURNOS_VOLEIBOL_OK = fixture<TurnoListado[]>('MOCK_TURNOS_VOLEIBOL_OK', 200, [
  { ...TURNO_DISPONIBLE, id: 'da000000-0000-0000-0000-000000000005', horaInicio: '23:58:00' },
]);
