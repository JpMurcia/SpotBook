import 'dotenv/config';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { eq } from 'drizzle-orm';
import * as argon2 from 'argon2';
import {
  usuarios,
  locales,
  canchas,
  turnos,
  servicios,
  localServicios,
  fotosLocal,
  reservas,
} from './schema';

const connectionString =
  process.env.DATABASE_URL ??
  'postgresql://admin_canchas:canchas_secure_password_2026@localhost:5401/canchas_db';

// Florencia, Caquetá — misma coordenada que usa el prototipo interactivo
// (docs/SpotBook_ Prototipo interactivo/SpotBook.dc.html, vista "Ubicación GPS" del propietario).
// Puntos fijos (no generados en cada corrida) con separación mínima de ~300m entre sí, para que el
// seed sea reproducible entre sesiones (008-paridad-diseno-mockup, research.md §6).
const COORDENADAS_LOCALES = [
  { lat: 1.6144, lng: -75.6062 },
  { lat: 1.6184, lng: -75.6042 },
  { lat: 1.6114, lng: -75.6012 },
  { lat: 1.6094, lng: -75.6092 },
  { lat: 1.6164, lng: -75.6122 },
];

type TipoDeporte = 'futbol_5' | 'futbol_7' | 'futbol_11' | 'voleibol' | 'padel';
type TipoServicio = 'iluminacion_nocturna' | 'parqueadero' | 'vestidores' | 'cafeteria' | 'wifi';

interface LocalSeed {
  nombre: string;
  direccionTexto: string;
  coordenadas: { lat: number; lng: number };
  propietarioIndex: number;
  serviciosNombres: TipoServicio[];
  fotoUrl: string;
  canchas: {
    tipoDeporte: TipoDeporte;
    tarifaDiurna: number;
    tarifaNocturna: number;
    nombre?: string;
    superficie?: 'sintetica' | 'cesped' | 'madera' | 'arena';
    dimensiones?: string;
  }[];
}

const LOCALES_SEED: LocalSeed[] = [
  {
    nombre: 'Complejo Deportivo Central',
    direccionTexto: 'Cra. 8 #14-20, Centro, Florencia',
    coordenadas: COORDENADAS_LOCALES[0],
    propietarioIndex: 0,
    serviciosNombres: ['wifi', 'parqueadero'],
    fotoUrl: 'https://picsum.photos/seed/spotbook-central/800/600',
    canchas: [
      { tipoDeporte: 'futbol_5', tarifaDiurna: 45000, tarifaNocturna: 60000, nombre: 'Sintética #1', superficie: 'sintetica', dimensiones: '40 x 20 m' },
      { tipoDeporte: 'voleibol', tarifaDiurna: 30000, tarifaNocturna: 40000, superficie: 'arena', dimensiones: '18 x 9 m' },
    ],
  },
  {
    nombre: 'Cancha Sintética El Bosque',
    direccionTexto: 'Cl. 15 #9-45, El Bosque, Florencia',
    coordenadas: COORDENADAS_LOCALES[1],
    propietarioIndex: 0,
    serviciosNombres: ['iluminacion_nocturna'],
    fotoUrl: 'https://picsum.photos/seed/spotbook-elbosque/800/600',
    canchas: [{ tipoDeporte: 'futbol_7', tarifaDiurna: 55000, tarifaNocturna: 75000 }],
  },
  {
    nombre: 'Polideportivo Las Palmas',
    direccionTexto: 'Av. Circunvalar #22-10, Las Palmas, Florencia',
    coordenadas: COORDENADAS_LOCALES[2],
    propietarioIndex: 0,
    serviciosNombres: ['parqueadero', 'vestidores'],
    fotoUrl: 'https://picsum.photos/seed/spotbook-laspalmas/800/600',
    canchas: [{ tipoDeporte: 'futbol_11', tarifaDiurna: 90000, tarifaNocturna: 120000 }],
  },
  {
    nombre: 'Arena Voleibol Río Hacha',
    direccionTexto: 'Cl. 10 #5-30, Ribera del Hacha, Florencia',
    coordenadas: COORDENADAS_LOCALES[3],
    propietarioIndex: 1,
    serviciosNombres: ['cafeteria'],
    fotoUrl: 'https://picsum.photos/seed/spotbook-riohacha/800/600',
    canchas: [{ tipoDeporte: 'voleibol', tarifaDiurna: 28000, tarifaNocturna: 38000 }],
  },
  {
    nombre: 'Cancha La Cascada',
    direccionTexto: 'Vereda La Perdiz, vía La Cascada, Florencia',
    coordenadas: COORDENADAS_LOCALES[4],
    propietarioIndex: 1,
    serviciosNombres: ['wifi'],
    fotoUrl: 'https://picsum.photos/seed/spotbook-cascada/800/600',
    canchas: [{ tipoDeporte: 'futbol_5', tarifaDiurna: 42000, tarifaNocturna: 58000 }],
  },
];

// Agenda amplia (06:00-22:00 cada hora) en vez de solo 5 slots puntuales del día — la misma
// franja que ahora también se puede generar bajo demanda vía `POST .../turnos/generar`
// (propietario y superadmin), para que el seed refleje una jornada real de un local.
const HORAS_TURNO = Array.from({ length: 16 }, (_, i) => ({
  horaInicio: `${String(6 + i).padStart(2, '0')}:00`,
  duracionMinutos: 60 as const,
}));

async function main() {
  const client = postgres(connectionString);
  const db = drizzle(client);

  const passwordHash = await argon2.hash('Test1234!');

  // --- Usuarios: 2 propietarios, 5 jugadores, 1 superadmin (008, FR-019/FR-022) ---
  const [propietario1] = await db
    .insert(usuarios)
    .values({
      rol: 'propietario',
      nombre: 'Propietario Seed',
      telefono: '+573000000001',
      email: 'propietario.seed@example.com',
      passwordHash,
    })
    .returning();

  const [propietario2] = await db
    .insert(usuarios)
    .values({
      rol: 'propietario',
      nombre: 'Marcela Vargas',
      telefono: '+573000000010',
      email: 'marcela.vargas@example.com',
      passwordHash,
    })
    .returning();

  const propietarios = [propietario1, propietario2];

  const jugadoresData = [
    { nombre: 'Jugador Seed', telefono: '+573000000002', email: 'jugador.seed@example.com' },
    { nombre: 'Camila Torres', telefono: '+573000000004', email: 'camila.torres@example.com' },
    { nombre: 'Julián Perdomo', telefono: '+573000000005', email: 'julian.perdomo@example.com' },
    { nombre: 'Laura Muñoz', telefono: '+573000000006', email: 'laura.munoz@example.com' },
    { nombre: 'Esteban Rojas', telefono: '+573000000007', email: 'esteban.rojas@example.com' },
  ];
  const jugadores = [];
  for (const j of jugadoresData) {
    const [jugador] = await db.insert(usuarios).values({ rol: 'jugador', passwordHash, ...j }).returning();
    jugadores.push(jugador);
  }

  const [superadmin] = await db
    .insert(usuarios)
    .values({
      rol: 'superadmin',
      nombre: 'SuperAdmin Seed',
      telefono: '+573000000003',
      email: 'superadmin.seed@example.com',
      passwordHash,
    })
    .returning();

  // --- Catálogo de servicios (idempotente, ya existía) ---
  const NOMBRES_SERVICIO = ['wifi', 'parqueadero', 'iluminacion_nocturna', 'vestidores', 'cafeteria'] as const;
  for (const nombre of NOMBRES_SERVICIO) {
    await db.insert(servicios).values({ nombre }).onConflictDoNothing();
  }
  const serviciosPorNombre = new Map(
    (await db.select().from(servicios)).map((s) => [s.nombre, s.id] as const),
  );

  // --- Locales, servicios, fotos y canchas (008, FR-018/FR-019/FR-020/FR-024) ---
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
  const canchasCreadas: { id: string; localNombre: string }[] = [];

  for (const localSeed of LOCALES_SEED) {
    const [local] = await db
      .insert(locales)
      .values({
        propietarioId: propietarios[localSeed.propietarioIndex].id,
        nombre: localSeed.nombre,
        direccionTexto: localSeed.direccionTexto,
        ubicacion: `POINT(${localSeed.coordenadas.lng} ${localSeed.coordenadas.lat})`,
        estadoAprobacion: 'aprobado',
      })
      .returning();

    for (const nombreServicio of localSeed.serviciosNombres) {
      const servicioId = serviciosPorNombre.get(nombreServicio);
      if (servicioId) await db.insert(localServicios).values({ localId: local.id, servicioId });
    }

    await db.insert(fotosLocal).values({ localId: local.id, url: localSeed.fotoUrl, orden: 0 });

    for (const canchaSeed of localSeed.canchas) {
      const [cancha] = await db
        .insert(canchas)
        .values({
          localId: local.id,
          tipoDeporte: canchaSeed.tipoDeporte,
          tarifaDiurna: String(canchaSeed.tarifaDiurna),
          tarifaNocturna: String(canchaSeed.tarifaNocturna),
          nombre: canchaSeed.nombre,
          superficie: canchaSeed.superficie,
          dimensiones: canchaSeed.dimensiones,
        })
        .returning();

      await db.insert(turnos).values(
        HORAS_TURNO.map((h) => ({
          canchaId: cancha.id,
          fecha: hoy,
          horaInicio: h.horaInicio,
          duracionMinutos: h.duracionMinutos,
          estado: 'disponible' as const,
        })),
      );

      canchasCreadas.push({ id: cancha.id, localNombre: local.nombre });
    }
  }

  // Mezcla de estados en el conjunto total de turnos (Edge Case de spec.md): la primera cancha
  // creada queda con un turno `reservado` (+ reserva real de un jugador), la segunda con uno
  // `bloqueado`, y la última (del segundo propietario) con otro `reservado` (+ reserva de otro
  // jugador) — el resto queda `disponible`. El conjunto completo cubre los 3 estados sin que cada
  // cancha individual los necesite todos (data-model.md), y ambos propietarios quedan con datos
  // reales para seguir probando el aislamiento multi-tenant (Principio IV).
  async function buscarTurno(canchaId: string, horaInicio: string) {
    const filas = await db.select().from(turnos).where(eq(turnos.canchaId, canchaId));
    return filas.find((f) => f.horaInicio.startsWith(horaInicio));
  }

  async function reservarTurno(canchaId: string, horaInicio: string, jugadorId: string) {
    const objetivo = await buscarTurno(canchaId, horaInicio);
    if (!objetivo) return;
    await db.update(turnos).set({ estado: 'reservado' }).where(eq(turnos.id, objetivo.id));
    await db.insert(reservas).values({ turnoId: objetivo.id, jugadorId, estado: 'confirmada' });
  }

  async function bloquearTurno(canchaId: string, horaInicio: string, motivo: string) {
    const objetivo = await buscarTurno(canchaId, horaInicio);
    if (!objetivo) return;
    await db.update(turnos).set({ estado: 'bloqueado', motivoBloqueo: motivo }).where(eq(turnos.id, objetivo.id));
  }

  const primeraCancha = canchasCreadas[0];
  const segundaCancha = canchasCreadas[1];
  const ultimaCancha = canchasCreadas[canchasCreadas.length - 1];

  await reservarTurno(primeraCancha.id, '14:00', jugadores[0].id);
  await bloquearTurno(segundaCancha.id, '17:00', 'Mantenimiento');
  await reservarTurno(ultimaCancha.id, '14:00', jugadores[1].id);

  console.log('Seed completado (Florencia, Caquetá):');
  console.log(`  propietarios: ${propietarios.map((p) => p.telefono).join(', ')}`);
  console.log(`  jugadores: ${jugadores.map((j) => j.telefono).join(', ')}`);
  console.log(`  superadmin: ${superadmin.telefono}`);
  console.log(
    `  ${LOCALES_SEED.length} locales aprobados, ${canchasCreadas.length} canchas, ${canchasCreadas.length * HORAS_TURNO.length} turnos, 2 reservas confirmadas`,
  );
  console.log('  Contraseña de todos los usuarios: Test1234!');

  await client.end();
}

main().catch((err) => {
  console.error('Error en seed:', err);
  process.exit(1);
});
