const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
const TOKEN_KEY = 'spotbook_access_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message =
      typeof body.message === 'string' ? body.message : (body.message?.message ?? `Error ${res.status}`);
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  login: (identificador: string, password: string) =>
    request<{ accessToken: string; usuario: { rol: string; nombre: string } }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identificador, password }),
    }),

  detalleLocalPublico: (id: string) =>
    request<{
      id: string;
      nombre: string;
      direccionTexto: string;
      ciudad: string | null;
      correoContacto: string | null;
      instagram: string | null;
      facebook: string | null;
      fotos: { id: string; url: string; orden: number }[];
      servicios: string[];
      canchas: { id: string; tipoDeporte: string; tarifaDiurna: string; tarifaNocturna: string }[];
      whatsappContacto: string;
    }>(`/locales/${id}`),
  turnosPublicosPorCancha: (canchaId: string, fecha: string) =>
    request<
      { id: string; horaInicio: string; duracionMinutos: number; estado: string }[]
    >(`/canchas/${canchaId}/turnos?fecha=${fecha}`),

  misLocales: () =>
    request<
      {
        id: string;
        nombre: string;
        direccionTexto: string;
        estadoAprobacion: string;
        lat: number;
        lng: number;
        ciudad: string | null;
        whatsappDirecto: string | null;
        correoContacto: string | null;
        instagram: string | null;
        facebook: string | null;
      }[]
    >('/locales/me'),
  crearLocal: (input: { nombre: string; direccionTexto: string; lat: number; lng: number }) =>
    request<{ id: string }>('/locales', { method: 'POST', body: JSON.stringify(input) }),
  actualizarLocal: (
    localId: string,
    input: Partial<{
      nombre: string;
      direccionTexto: string;
      lat: number;
      lng: number;
      ciudad: string;
      whatsappDirecto: string;
      correoContacto: string;
      instagram: string;
      facebook: string;
    }>,
  ) => request(`/locales/${localId}`, { method: 'PATCH', body: JSON.stringify(input) }),
  actualizarServicios: (localId: string, servicios: string[]) =>
    request(`/locales/${localId}/servicios`, { method: 'PUT', body: JSON.stringify({ servicios }) }),
  agregarFoto: (localId: string, url: string) =>
    request(`/locales/${localId}/fotos`, { method: 'POST', body: JSON.stringify({ url }) }),
  crearCancha: (
    localId: string,
    input: { tipoDeporte: string; tarifaDiurna: number; tarifaNocturna: number },
  ) => request(`/locales/${localId}/canchas`, { method: 'POST', body: JSON.stringify(input) }),

  solicitudesCancelacion: (estado?: string) =>
    request<
      { id: string; reservaId: string; estado: string; motivo: string | null; createdAt: string }[]
    >(`/solicitudes-cancelacion${estado ? `?estado=${estado}` : ''}`),
  resolverSolicitud: (id: string, estado: 'aprobada' | 'rechazada') =>
    request(`/solicitudes-cancelacion/${id}`, { method: 'PATCH', body: JSON.stringify({ estado }) }),

  adminLocales: (params?: { estado?: string; propietarioId?: string }) => {
    const q = new URLSearchParams();
    if (params?.estado) q.set('estado', params.estado);
    if (params?.propietarioId) q.set('propietarioId', params.propietarioId);
    const qs = q.toString();
    return request<
      {
        id: string;
        propietarioId: string;
        propietarioNombre: string;
        nombre: string;
        direccionTexto: string;
        estadoAprobacion: string;
        lat: number;
        lng: number;
        createdAt: string;
      }[]
    >(`/admin/locales${qs ? `?${qs}` : ''}`);
  },
  adminResolverAprobacion: (id: string, estado: 'aprobado' | 'rechazado') =>
    request(`/admin/locales/${id}/aprobacion`, { method: 'PATCH', body: JSON.stringify({ estado }) }),
  adminCanchasDeLocal: (localId: string) =>
    request<
      { id: string; localId: string; tipoDeporte: string; tarifaDiurna: string; tarifaNocturna: string }[]
    >(`/admin/locales/${localId}/canchas`),
  adminAnaliticas: () =>
    request<{ totalReservas: number; localesActivos: number; localesPendientes: number }>(
      '/admin/analiticas',
    ),
  adminPropietarios: () =>
    request<
      {
        id: string;
        nombre: string;
        telefono: string;
        email: string | null;
        createdAt: string;
        totalLocales: number;
        totalCanchas: number;
        totalReservas: number;
      }[]
    >('/admin/propietarios'),
  adminReservas: (propietarioId?: string) =>
    request<
      {
        id: string;
        estado: string;
        fecha: string;
        horaInicio: string;
        localId: string;
        localNombre: string;
        tipoDeporte: string;
        jugadorNombre: string;
        jugadorTelefono: string;
        propietarioId: string;
        propietarioNombre: string;
      }[]
    >(`/admin/reservas${propietarioId ? `?propietarioId=${propietarioId}` : ''}`),
  adminGenerarTurnos: (
    canchaId: string,
    input: { fecha: string; horaInicio: string; horaFin: string; duracionMinutos: number },
  ) => request(`/admin/canchas/${canchaId}/turnos/generar`, { method: 'POST', body: JSON.stringify(input) }),
  adminBloquearTurno: (
    canchaId: string,
    input: { fecha: string; horaInicio: string; duracionMinutos: number; motivo?: string },
  ) => request(`/admin/canchas/${canchaId}/turnos/bloqueo`, { method: 'POST', body: JSON.stringify(input) }),
  adminLiberarTurno: (canchaId: string, turnoId: string) =>
    request(`/admin/canchas/${canchaId}/turnos/${turnoId}/bloqueo`, { method: 'DELETE' }),

  canchasPorLocal: (localId: string) =>
    request<
      { id: string; localId: string; tipoDeporte: string; tarifaDiurna: string; tarifaNocturna: string }[]
    >(`/locales/${localId}/canchas`),
  turnosPorCancha: (canchaId: string, fecha: string) =>
    request<
      { id: string; horaInicio: string; duracionMinutos: number; estado: string; motivoBloqueo: string | null }[]
    >(`/canchas/${canchaId}/turnos?fecha=${fecha}`),
  generarTurnos: (
    canchaId: string,
    input: { fecha: string; horaInicio: string; horaFin: string; duracionMinutos: number },
  ) => request(`/canchas/${canchaId}/turnos/generar`, { method: 'POST', body: JSON.stringify(input) }),
  bloquearTurno: (
    canchaId: string,
    input: { fecha: string; horaInicio: string; duracionMinutos: number; motivo?: string },
  ) => request(`/canchas/${canchaId}/turnos/bloqueo`, { method: 'POST', body: JSON.stringify(input) }),
  liberarTurno: (canchaId: string, turnoId: string) =>
    request(`/canchas/${canchaId}/turnos/${turnoId}/bloqueo`, { method: 'DELETE' }),

  reservasConContacto: (localId?: string) =>
    request<
      {
        id: string;
        estado: string;
        fecha: string;
        horaInicio: string;
        localId: string;
        localNombre: string;
        tipoDeporte: string;
        jugadorNombre: string;
        jugadorTelefono: string;
      }[]
    >(`/propietario/reservas${localId ? `?localId=${localId}` : ''}`),

  registrarVisita: (localId: string) =>
    request<{ id: string }>(`/locales/${localId}/visitas`, { method: 'POST' }),
  metricasEnlace: (localId: string) =>
    request<{ visitas30d: number; reservasAtribuidas30d: number }>(
      `/locales/${localId}/metricas-enlace`,
    ),

  propietarioDashboard: () =>
    request<{
      reservasHoy: number;
      reservasAyer: number;
      turnosReservadosHoy: number;
      turnosTotalHoy: number;
      ingresosEstimadosHoy: number;
      notificacionesEnviadas: number;
      notificacionesFallidas: number;
    }>('/propietario/dashboard'),
};
