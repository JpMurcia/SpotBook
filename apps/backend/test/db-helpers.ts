import { sql } from 'drizzle-orm';
import type { Db } from '@spotbook/database';

const TABLAS = [
  'notificaciones_whatsapp',
  'solicitudes_cancelacion',
  'reservas',
  'turnos',
  'canchas',
  'local_servicios',
  'fotos_local',
  'locales',
  'servicios',
  'usuarios',
] as const;

/** Vacía todas las tablas de negocio entre tests (test:e2e corre con --runInBand). */
export async function limpiarBaseDeDatos(db: Db) {
  for (const tabla of TABLAS) {
    await db.execute(sql.raw(`TRUNCATE TABLE "${tabla}" RESTART IDENTITY CASCADE`));
  }
}
