import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema';

function buildClient(connectionString: string) {
  // onnotice: silencia los NOTICE de Postgres (p. ej. "truncate cascades to...")
  // que si no, se imprimen en cada query — sobre todo ruidosos en los tests,
  // que truncan todas las tablas entre cada caso.
  return postgres(connectionString, { onnotice: () => {} });
}

export function createDb(connectionString: string) {
  return drizzle(buildClient(connectionString), { schema });
}

/** Variante que también expone el cliente crudo, para poder cerrarlo explícitamente
 * (ver DatabaseModule.onModuleDestroy) — evita conexiones colgadas al apagar la app. */
export function createDbWithClient(connectionString: string) {
  const client = buildClient(connectionString);
  return { db: drizzle(client, { schema }), client };
}

export type Db = ReturnType<typeof createDb>;
