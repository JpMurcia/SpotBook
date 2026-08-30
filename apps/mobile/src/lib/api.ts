import type { CanchaConDistancia, CrearReservaResponse } from '@spotbook/shared-types';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';

let accessToken: string | null = null;
export function setAccessToken(token: string | null) {
  accessToken = token;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ? JSON.stringify(body.message) : `Error ${res.status}`);
  }
  return res.json();
}

export const api = {
  buscarCanchas: (params: { lat: number; lng: number; radiusKm?: number; deporte?: string }) => {
    const query = new URLSearchParams({
      lat: String(params.lat),
      lng: String(params.lng),
      ...(params.radiusKm ? { radiusKm: String(params.radiusKm) } : {}),
      ...(params.deporte ? { deporte: params.deporte } : {}),
    });
    return request<CanchaConDistancia[]>(`/canchas/search?${query.toString()}`);
  },
  obtenerLocal: (id: string) =>
    request<{
      id: string;
      nombre: string;
      direccionTexto: string;
      fotos: { id: string; url: string; orden: number }[];
      servicios: string[];
      canchas: { id: string; tipoDeporte: string; tarifaDiurna: string; tarifaNocturna: string }[];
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
