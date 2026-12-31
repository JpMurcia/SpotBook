import type {
  AuthResponse,
  CanchaConDistancia,
  CrearReservaResponse,
  LoginInput,
  RegisterInput,
  ReservaPropia,
  SolicitudCancelacion,
} from '@spotbook/shared-types';
import { ApiError } from './apiError';
import { demoApi, MODO_DEMO } from './demo';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';

export { ApiError };

let accessToken: string | null = null;
let refreshToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}
export function setRefreshToken(token: string | null) {
  refreshToken = token;
}

function refrescarToken(token: string) {
  return request<{ accessToken: string }>('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken: token }),
  });
}

/**
 * En un 401 fuera de /auth/*, intenta renovar el accessToken una sola vez con el
 * refreshToken en memoria antes de reintentar la llamada original (research.md §2 de
 * 003-login-movil). Si la renovación falla, limpia los tokens y propaga un ApiError(401)
 * para que quien llame decida volver a login (ver ConfirmarReservaScreen).
 */
async function request<T>(path: string, options: RequestInit = {}, permitirReintento = true): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...options.headers,
    },
  });

  if (res.status === 401 && permitirReintento && refreshToken && !path.startsWith('/auth/')) {
    try {
      const { accessToken: nuevoAccessToken } = await refrescarToken(refreshToken);
      setAccessToken(nuevoAccessToken);
    } catch {
      setAccessToken(null);
      setRefreshToken(null);
      throw new ApiError(401, 'Sesión expirada');
    }
    return request<T>(path, options, false);
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const mensaje = body.message
      ? typeof body.message === 'string'
        ? body.message
        : JSON.stringify(body.message)
      : `Error ${res.status}`;
    throw new ApiError(res.status, mensaje);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

const apiReal = {
  login: (identificador: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identificador, password } satisfies LoginInput),
    }),
  register: (input: RegisterInput) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  refresh: (token: string) => refrescarToken(token),

  buscarCanchas: (params: {
    lat: number;
    lng: number;
    radiusKm?: number;
    deporte?: string;
    q?: string;
  }) => {
    const query = new URLSearchParams({
      lat: String(params.lat),
      lng: String(params.lng),
      ...(params.radiusKm ? { radiusKm: String(params.radiusKm) } : {}),
      ...(params.deporte ? { deporte: params.deporte } : {}),
      ...(params.q ? { q: params.q } : {}),
    });
    return request<CanchaConDistancia[]>(`/canchas/search?${query.toString()}`);
  },
  reservasMe: () => request<ReservaPropia[]>('/reservas/me'),
  solicitarCancelacion: (reservaId: string, motivo?: string) =>
    request<SolicitudCancelacion>(`/reservas/${reservaId}/solicitudes-cancelacion`, {
      method: 'POST',
      body: JSON.stringify({ motivo }),
    }),
  obtenerLocal: (id: string) =>
    request<{
      id: string;
      nombre: string;
      direccionTexto: string;
      lat: number;
      lng: number;
      instagram: string | null;
      facebook: string | null;
      correoContacto: string | null;
      whatsappContacto: string;
      fotos: { id: string; url: string; orden: number }[];
      servicios: string[];
      canchas: { id: string; tipoDeporte: string; tarifaDiurna: string; tarifaNocturna: string; canchaNombre: string; nombre: string | null; superficie: string | null; dimensiones: string | null }[];
    }>(`/locales/${id}`),
  listarTurnos: (canchaId: string, fecha: string) =>
    request<{ id: string; horaInicio: string; duracionMinutos: number; estado: string }[]>(
      `/canchas/${canchaId}/turnos?fecha=${fecha}`,
    ),
  crearReserva: (turnoId: string) =>
    request<CrearReservaResponse>('/reservas', {
      method: 'POST',
      body: JSON.stringify({ turnoId }),
    }),
};

/** En modo demo la app no usa la red (ver ./demo.ts). */
export const api: typeof apiReal = MODO_DEMO ? demoApi : apiReal;
