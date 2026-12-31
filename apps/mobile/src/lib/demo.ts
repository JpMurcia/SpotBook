/**
 * Modo demo: responde como el backend, con los datos del seed de Florencia y sin red. Todo vive
 * en memoria, así que cada vez que se abre la app empieza limpia.
 * Ver docs/superpowers/specs/2026-12-30-modo-demo-design.md.
 */
import type {
  AuthResponse,
  CanchaConDistancia,
  CrearReservaResponse,
  RegisterInput,
  ReservaPropia,
  SolicitudCancelacion,
  TipoDeporte,
  Usuario,
} from '@spotbook/shared-types';
import { ApiError } from './apiError';
import { turnoYaPaso } from './horario';

export const MODO_DEMO = process.env.EXPO_PUBLIC_MODO_DEMO === '1';
export const UBICACION_DEMO = { lat: 1.6144, lng: -75.6062 };

interface CanchaDemo {
  id: string;
  tipoDeporte: TipoDeporte;
  canchaNombre: string;
  tarifaDiurna: number;
  tarifaNocturna: number;
  nombre: string | null;
  superficie: 'sintetica' | 'arena' | null;
  dimensiones: string | null;
}

interface LocalDemo {
  id: string;
  nombre: string;
  direccionTexto: string;
  lat: number;
  lng: number;
  servicios: string[];
  canchas: CanchaDemo[];
}

function cancha(
  id: string,
  tipoDeporte: TipoDeporte,
  canchaNombre: string,
  tarifaDiurna: number,
  tarifaNocturna: number,
  extra: Partial<Pick<CanchaDemo, 'nombre' | 'superficie' | 'dimensiones'>> = {},
): CanchaDemo {
  return {
    id,
    tipoDeporte,
    canchaNombre,
    tarifaDiurna,
    tarifaNocturna,
    nombre: null,
    superficie: null,
    dimensiones: null,
    ...extra,
  };
}

// Los cinco primeros copian LOCALES_SEED (packages/database/src/seed.ts); el resto son de ejemplo,
// solo para la demo.
const LOCALES: LocalDemo[] = [
  {
    id: 'local-1',
    nombre: 'Complejo Deportivo Central',
    direccionTexto: 'Cra. 8 #14-20, Centro, Florencia',
    lat: 1.6144,
    lng: -75.6062,
    servicios: ['wifi', 'parqueadero'],
    canchas: [
      cancha('cancha-1', 'futbol_5', 'Sintética #1', 45000, 60000, {
        nombre: 'Sintética #1',
        superficie: 'sintetica',
        dimensiones: '40 x 20 m',
      }),
      cancha('cancha-2', 'voleibol', 'Voleibol', 30000, 40000, {
        superficie: 'arena',
        dimensiones: '18 x 9 m',
      }),
    ],
  },
  {
    id: 'local-2',
    nombre: 'Cancha Sintética El Bosque',
    direccionTexto: 'Cl. 15 #9-45, El Bosque, Florencia',
    lat: 1.6184,
    lng: -75.6042,
    servicios: ['iluminacion_nocturna'],
    canchas: [cancha('cancha-3', 'futbol_7', 'Fútbol 7', 55000, 75000)],
  },
  {
    id: 'local-3',
    nombre: 'Polideportivo Las Palmas',
    direccionTexto: 'Av. Circunvalar #22-10, Las Palmas, Florencia',
    lat: 1.6114,
    lng: -75.6012,
    servicios: ['parqueadero', 'vestidores'],
    canchas: [cancha('cancha-4', 'futbol_11', 'Fútbol 11', 90000, 120000)],
  },
  {
    id: 'local-4',
    nombre: 'Arena Voleibol Río Hacha',
    direccionTexto: 'Cl. 10 #5-30, Ribera del Hacha, Florencia',
    lat: 1.6094,
    lng: -75.6092,
    servicios: ['cafeteria'],
    canchas: [cancha('cancha-5', 'voleibol', 'Voleibol', 28000, 38000)],
  },
  {
    id: 'local-5',
    nombre: 'Cancha La Cascada',
    direccionTexto: 'Vereda La Perdiz, vía La Cascada, Florencia',
    lat: 1.6164,
    lng: -75.6122,
    servicios: ['wifi'],
    canchas: [cancha('cancha-6', 'futbol_5', 'Fútbol 5', 42000, 58000)],
  },
  {
    id: 'local-6',
    nombre: 'Pádel Club Los Andes',
    direccionTexto: 'Cra. 11 #18-35, Los Andes, Florencia',
    lat: 1.6205,
    lng: -75.6085,
    servicios: ['iluminacion_nocturna', 'vestidores', 'cafeteria', 'parqueadero'],
    canchas: [
      cancha('cancha-7', 'padel', 'Pádel · 1', 50000, 70000, { dimensiones: '20 x 10 m' }),
      cancha('cancha-8', 'padel', 'Pádel · 2', 50000, 70000, { dimensiones: '20 x 10 m' }),
    ],
  },
  {
    id: 'local-7',
    nombre: 'Gol 5 Las Malvinas',
    direccionTexto: 'Cl. 3 #6-18, Las Malvinas, Florencia',
    lat: 1.6052,
    lng: -75.6035,
    servicios: ['iluminacion_nocturna', 'cafeteria'],
    canchas: [
      cancha('cancha-9', 'futbol_5', 'Fútbol 5', 40000, 55000, { superficie: 'sintetica' }),
      cancha('cancha-10', 'futbol_7', 'Fútbol 7', 65000, 85000, { superficie: 'sintetica' }),
    ],
  },
  {
    id: 'local-8',
    nombre: 'La Canchita de la 16',
    direccionTexto: 'Cl. 16 #12-04, Siete de Agosto, Florencia',
    lat: 1.6175,
    lng: -75.6118,
    servicios: ['parqueadero'],
    canchas: [cancha('cancha-11', 'futbol_7', 'Fútbol 7', 60000, 80000)],
  },
  {
    id: 'local-9',
    nombre: 'Coliseo La Estrella',
    direccionTexto: 'Cra. 4 #20-11, La Estrella, Florencia',
    lat: 1.6228,
    lng: -75.6012,
    servicios: ['vestidores', 'parqueadero'],
    canchas: [cancha('cancha-12', 'voleibol', 'Voleibol', 32000, 45000, { dimensiones: '18 x 9 m' })],
  },
  {
    id: 'local-10',
    nombre: 'Club Deportivo Amazonía',
    direccionTexto: 'Av. Los Fundadores #30-50, Florencia',
    lat: 1.6255,
    lng: -75.6071,
    servicios: ['wifi', 'cafeteria', 'vestidores'],
    canchas: [
      cancha('cancha-13', 'padel', 'Pádel', 55000, 75000),
      cancha('cancha-14', 'futbol_5', 'Fútbol 5', 48000, 65000),
    ],
  },
  {
    id: 'local-11',
    nombre: 'Estadio El Cunduy',
    direccionTexto: 'Barrio El Cunduy, Florencia',
    lat: 1.6038,
    lng: -75.6108,
    servicios: ['iluminacion_nocturna', 'parqueadero', 'vestidores'],
    canchas: [cancha('cancha-15', 'futbol_11', 'Fútbol 11', 100000, 140000, { superficie: 'sintetica' })],
  },
  {
    id: 'local-12',
    nombre: 'Sintética La Consolata',
    direccionTexto: 'Cra. 14 #8-22, La Consolata, Florencia',
    lat: 1.6101,
    lng: -75.6141,
    servicios: ['wifi', 'iluminacion_nocturna'],
    canchas: [cancha('cancha-16', 'futbol_5', 'Fútbol 5', 38000, 52000, { superficie: 'sintetica' })],
  },
];

const HORAS = Array.from({ length: 16 }, (_, i) => `${String(6 + i).padStart(2, '0')}:00`);

const usuarios: { usuario: Usuario; password: string }[] = [];
const reservas: (ReservaPropia & { jugadorId: string })[] = [];
const ocupados = new Set<string>();
let sesion: Usuario | null = null;
let consecutivo = 0;

const nuevoId = (prefijo: string) => `${prefijo}-${++consecutivo}`;

function fechaEnDias(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return new Intl.DateTimeFormat('en-CA').format(d);
}

function crearUsuario(datos: Omit<Usuario, 'id' | 'createdAt'>, password: string): Usuario {
  const usuario: Usuario = { ...datos, id: nuevoId('usuario'), createdAt: new Date() };
  usuarios.push({ usuario, password });
  return usuario;
}

function buscarCancha(canchaId: string) {
  for (const local of LOCALES) {
    const encontrada = local.canchas.find((c) => c.id === canchaId);
    if (encontrada) return { local, cancha: encontrada };
  }
  throw new ApiError(404, 'Turno no encontrado');
}

/** El id de un turno es `cancha|fecha|hora`: así hay horarios para cualquier día sin generarlos. */
function reservar(turnoId: string, jugadorId: string) {
  const [canchaId, fecha, horaInicio] = turnoId.split('|');
  const { local, cancha: c } = buscarCancha(canchaId);
  if (ocupados.has(turnoId)) throw new ApiError(409, 'El turno ya no está disponible');
  ocupados.add(turnoId);
  const reserva = {
    id: nuevoId('reserva'),
    turnoId,
    jugadorId,
    estado: 'confirmada' as const,
    createdAt: new Date(),
    localNombre: local.nombre,
    tipoDeporte: c.tipoDeporte,
    canchaNombre: c.canchaNombre,
    fecha,
    horaInicio,
    solicitudCancelacion: null,
  };
  reservas.push(reserva);
  return reserva;
}

const jugadorDemo = crearUsuario(
  { rol: 'jugador', nombre: 'Jugador Seed', telefono: '+573000000002', email: 'jugador.seed@example.com' },
  'Test1234!',
);
// Una reserva de mañana para probar "Mis reservas" y la cancelación; un turno ya tomado por otro.
reservar(`cancha-1|${fechaEnDias(1)}|14:00`, jugadorDemo.id);
ocupados.add(`cancha-6|${fechaEnDias(1)}|14:00`);

function abrirSesion(usuario: Usuario): AuthResponse {
  sesion = usuario;
  return { usuario, accessToken: `demo-${usuario.id}`, refreshToken: `demo-${usuario.telefono}` };
}

function exigirSesion(): Usuario {
  if (!sesion) throw new ApiError(401, 'Sesión expirada');
  return sesion;
}

function distanciaKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6371;
}

export const demoApi = {
  async login(identificador: string, password: string): Promise<AuthResponse> {
    const id = identificador.trim();
    const encontrado = usuarios.find((u) => u.usuario.telefono === id || u.usuario.email === id);
    if (!encontrado || encontrado.password !== password) throw new ApiError(401, 'Credenciales inválidas');
    return abrirSesion(encontrado.usuario);
  },

  async register(input: RegisterInput): Promise<AuthResponse> {
    const repetido = usuarios.some(
      (u) => u.usuario.telefono === input.telefono || (!!input.email && u.usuario.email === input.email),
    );
    if (repetido) throw new ApiError(409, 'El teléfono o email ya está registrado');
    const { password, email, ...datos } = input;
    return abrirSesion(crearUsuario({ ...datos, email: email ?? null }, password));
  },

  /** Al reabrir la app solo sobreviven las cuentas de fábrica; las demás vuelven al login. */
  async refresh(token: string): Promise<{ accessToken: string }> {
    const encontrado = usuarios.find((u) => `demo-${u.usuario.telefono}` === token);
    if (!encontrado) throw new ApiError(401, 'Sesión expirada');
    return { accessToken: abrirSesion(encontrado.usuario).accessToken };
  },

  async buscarCanchas(params: {
    lat: number;
    lng: number;
    radiusKm?: number;
    deporte?: string;
    q?: string;
  }): Promise<CanchaConDistancia[]> {
    const texto = params.q?.toLowerCase();
    return LOCALES.filter(
      (l) => !texto || `${l.nombre} ${l.direccionTexto}`.toLowerCase().includes(texto),
    )
      .flatMap(({ canchas, servicios: _servicios, ...local }) =>
        canchas
          .filter((c) => !params.deporte || c.tipoDeporte === params.deporte)
          .map((c) => ({ ...c, localId: local.id, local, distanciaKm: distanciaKm(params, local) })),
      )
      .filter((c) => c.distanciaKm <= (params.radiusKm ?? 5))
      .sort((a, b) => a.distanciaKm - b.distanciaKm);
  },

  async obtenerLocal(id: string) {
    const local = LOCALES.find((l) => l.id === id);
    if (!local) throw new ApiError(404, 'Local no encontrado');
    return {
      ...local,
      canchas: local.canchas.map((c) => ({
        ...c,
        tarifaDiurna: String(c.tarifaDiurna),
        tarifaNocturna: String(c.tarifaNocturna),
      })),
      fotos: [] as { id: string; url: string; orden: number }[],
      instagram: null,
      facebook: null,
      correoContacto: null,
      whatsappContacto: '',
    };
  },

  async listarTurnos(canchaId: string, fecha: string) {
    return HORAS.map((horaInicio) => {
      const id = `${canchaId}|${fecha}|${horaInicio}`;
      return { id, horaInicio, duracionMinutos: 60, estado: ocupados.has(id) ? 'reservado' : 'disponible' };
    });
  },

  async crearReserva(turnoId: string): Promise<CrearReservaResponse> {
    const jugador = exigirSesion();
    const [, fecha, horaInicio] = turnoId.split('|');
    if (turnoYaPaso(fecha, horaInicio)) throw new ApiError(409, 'El turno ya pasó');
    // Sin red no hay WhatsApp: el enlace vacío oculta el botón.
    return { reserva: reservar(turnoId, jugador.id), whatsappLink: '' };
  },

  async reservasMe(): Promise<ReservaPropia[]> {
    const jugador = exigirSesion();
    return reservas
      .filter((r) => r.jugadorId === jugador.id)
      .sort((a, b) => `${a.fecha}${a.horaInicio}`.localeCompare(`${b.fecha}${b.horaInicio}`))
      .map((r) => ({ ...r }));
  },

  async solicitarCancelacion(reservaId: string, motivo?: string): Promise<SolicitudCancelacion> {
    const jugador = exigirSesion();
    const reserva = reservas.find((r) => r.id === reservaId && r.jugadorId === jugador.id);
    if (!reserva) throw new ApiError(403, 'No puedes solicitar la cancelación de esta reserva');
    if (reserva.solicitudCancelacion === 'pendiente') {
      throw new ApiError(409, 'Ya hay una solicitud de cancelación pendiente');
    }
    reserva.solicitudCancelacion = 'pendiente';
    return {
      id: nuevoId('solicitud'),
      reservaId,
      estado: 'pendiente',
      motivo: motivo ?? null,
      createdAt: new Date(),
      resueltoAt: null,
    };
  },
};
