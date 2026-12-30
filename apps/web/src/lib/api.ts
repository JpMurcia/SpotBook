import { borrarSesion, getRefreshToken, getToken, setToken } from './sesion';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
export interface DatosCancha {
  nombre?: string | null;
  superficie?: string | null;
  dimensiones?: string | null;
}

let renovacion: Promise<boolean> | null = null;

/** Pide un token nuevo. False si la sesión ya no sirve; lanza si el fallo es del servidor o la red. */
async function renovarToken(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;
  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (res.status === 401 || res.status === 400) return false;
  if (!res.ok) throw new Error(`Error ${res.status}`);
  setToken((await res.json()).accessToken);
  return true;
}

async function request<T>(path: string, options: RequestInit = {}, reintentar = true): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  // El token dura 15 minutos: se renueva una vez y, si ya no se puede, se vuelve al login (012).
  if (res.status === 401 && !path.startsWith('/auth/')) {
    // Varias peticiones a la vez comparten una sola renovación.
    renovacion ??= renovarToken().finally(() => (renovacion = null));
    if (reintentar && (await renovacion)) return request<T>(path, options, false);
    borrarSesion();
    window.location.assign('/login');
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    // Los errores de validación (Zod) no traen `message`, sino los errores por campo.
    const validacion = [...(body.formErrors ?? []), ...Object.values(body.fieldErrors ?? {}).flat()][0];
    const message =
      typeof body.message === 'string'
        ? body.message
        : (body.message?.message ?? validacion ?? `Error ${res.status}`);
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  login: (identificador: string, password: string) =>
    request<{ accessToken: string; refreshToken: string; usuario: { rol: string; nombre: string } }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identificador, password }),
    }),

  /** La web solo crea cuentas de propietario (012, FR-004). */
  registrarPropietario: (input: { nombre: string; telefono: string; email?: string; password: string }) =>
    request<{ accessToken: string; refreshToken: string; usuario: { rol: string; nombre: string } }>(
      '/auth/register',
      { method: 'POST', body: JSON.stringify({ ...input, rol: 'propietario' }) },
    ),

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
      canchas: { id: string; tipoDeporte: string; tarifaDiurna: string; tarifaNocturna: string; canchaNombre: string; nombre: string | null; superficie: string | null; dimensiones: string | null }[];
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
  actualizarCancha: (canchaId: string, input: { tarifaDiurna: number; tarifaNocturna: number }) =>
    request(`/canchas/${canchaId}`, { method: 'PATCH', body: JSON.stringify(input) }),
  serviciosLocal: (localId: string) => request<string[]>(`/locales/${localId}/servicios`),
  fotosLocal: (localId: string) =>
    request<{ id: string; url: string; orden: number }[]>(`/locales/${localId}/fotos`),
  eliminarFoto: (localId: string, fotoId: string) =>
    request<void>(`/locales/${localId}/fotos/${fotoId}`, { method: 'DELETE' }),
  crearCancha: (
    localId: string,
    input: { tipoDeporte: string; tarifaDiurna: number; tarifaNocturna: number } & DatosCancha,
  ) => request(`/locales/${localId}/canchas`, { method: 'POST', body: JSON.stringify(input) }),

  solicitudesCancelacion: (estado?: string) =>
    request<
      {
        id: string;
        reservaId: string;
        estado: string;
        motivo: string | null;
        createdAt: string;
        localNombre: string;
        tipoDeporte: string;
        canchaNombre: string;
        fecha: string;
        horaInicio: string;
        jugadorNombre: string;
      }[]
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
      { id: string; localId: string; tipoDeporte: string; tarifaDiurna: string; tarifaNocturna: string; canchaNombre: string; nombre: string | null; superficie: string | null; dimensiones: string | null }[]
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
        canchaNombre: string;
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
      { id: string; localId: string; tipoDeporte: string; tarifaDiurna: string; tarifaNocturna: string; canchaNombre: string; nombre: string | null; superficie: string | null; dimensiones: string | null }[]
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
        canchaNombre: string;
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
