import 'dotenv/config';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as argon2 from 'argon2';
import {
  usuarios,
  locales,
  canchas,
  turnos,
  servicios,
  localServicios,
} from './schema';

const connectionString =
  process.env.DATABASE_URL ??
  'postgresql://admin_canchas:canchas_secure_password_2026@localhost:5401/canchas_db';

// Coordenadas de ejemplo: Bogotá. Cambiar si se prueba desde otra ciudad.
const SEED_LAT = 4.6097;
const SEED_LNG = -74.0817;

async function main() {
  const client = postgres(connectionString);
  const db = drizzle(client);

  const passwordHash = await argon2.hash('Test1234!');

  const [propietario] = await db
    .insert(usuarios)
    .values({
      rol: 'propietario',
      nombre: 'Propietario Seed',
      telefono: '+573000000001',
      email: 'propietario.seed@example.com',
      passwordHash,
    })
    .returning();

  const [jugador] = await db
    .insert(usuarios)
    .values({
      rol: 'jugador',
      nombre: 'Jugador Seed',
      telefono: '+573000000002',
      email: 'jugador.seed@example.com',
      passwordHash,
    })
    .returning();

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

  const [servicioWifi] = await db
    .insert(servicios)
    .values({ nombre: 'wifi' })
    .onConflictDoNothing()
    .returning();
  const [servicioParqueadero] = await db
    .insert(servicios)
    .values({ nombre: 'parqueadero' })
    .onConflictDoNothing()
    .returning();

  const [local] = await db
    .insert(locales)
    .values({
      propietarioId: propietario.id,
      nombre: 'Complejo Deportivo Seed',
      direccionTexto: 'Calle Falsa 123, Bogotá',
      ubicacion: `POINT(${SEED_LNG} ${SEED_LAT})`,
      estadoAprobacion: 'aprobado',
    })
    .returning();

  if (servicioWifi) {
    await db.insert(localServicios).values({ localId: local.id, servicioId: servicioWifi.id });
  }
  if (servicioParqueadero) {
    await db
      .insert(localServicios)
      .values({ localId: local.id, servicioId: servicioParqueadero.id });
  }

  const [cancha] = await db
    .insert(canchas)
    .values({
      localId: local.id,
      tipoDeporte: 'futbol_5',
      tarifaDiurna: '60000',
      tarifaNocturna: '80000',
    })
    .returning();

  // Fecha local de Colombia (no UTC): toISOString() da la fecha UTC, que ya es
  // "mañana" durante la noche en UTC-5 — desalinea el seed con quienes prueban
  // el quickstart en horario local.
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
  await db.insert(turnos).values([
    { canchaId: cancha.id, fecha: hoy, horaInicio: '18:00', duracionMinutos: 60, estado: 'disponible' },
    { canchaId: cancha.id, fecha: hoy, horaInicio: '19:00', duracionMinutos: 60, estado: 'disponible' },
    { canchaId: cancha.id, fecha: hoy, horaInicio: '20:00', duracionMinutos: 90, estado: 'disponible' },
  ]);

  console.log('Seed completado:');
  console.log(`  propietario: ${propietario.telefono} / ${propietario.email} / Test1234!`);
  console.log(`  jugador: ${jugador.telefono} / ${jugador.email} / Test1234!`);
  console.log(`  superadmin: ${superadmin.telefono} / ${superadmin.email} / Test1234!`);
  console.log(`  local: ${local.id} (${local.nombre}) - lat=${SEED_LAT} lng=${SEED_LNG}`);
  console.log(`  cancha: ${cancha.id} (futbol_5)`);
  console.log('  3 turnos disponibles creados para hoy.');

  await client.end();
}

main().catch((err) => {
  console.error('Error en seed:', err);
  process.exit(1);
});
