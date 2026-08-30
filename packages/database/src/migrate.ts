import 'dotenv/config';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';

const connectionString =
  process.env.DATABASE_URL ??
  'postgresql://admin_canchas:canchas_secure_password_2026@localhost:5401/canchas_db';

async function main() {
  const client = postgres(connectionString, { max: 1 });
  const db = drizzle(client);

  await client`CREATE EXTENSION IF NOT EXISTS postgis`;
  await migrate(db, { migrationsFolder: './migrations' });

  console.log('Migraciones aplicadas correctamente.');
  await client.end();
}

main().catch((err) => {
  console.error('Error aplicando migraciones:', err);
  process.exit(1);
});
