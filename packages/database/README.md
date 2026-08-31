# database

Schemas de Drizzle y migraciones.

## Variables de entorno

| Variable | Requerida | Default si falta | Descripción |
|---|---|---|---|
| `DATABASE_URL` | No | `postgresql://admin_canchas:canchas_secure_password_2026@localhost:5401/canchas_db` | Usada por `drizzle.config.ts`, `src/migrate.ts` y `src/seed.ts`. **No** incluir `?schema=public`: el driver `postgres.js` lo interpreta como un parámetro de sesión inválido y la conexión falla (`unrecognized configuration parameter "schema"`) — esa sintaxis es exclusiva de Prisma. |

## Scripts

```bash
npm run db:generate -w packages/database   # genera una migración a partir de src/schema.ts
npm run db:migrate -w packages/database    # aplica migraciones pendientes (+ CREATE EXTENSION postgis)
npm run db:seed -w packages/database       # crea datos de prueba (propietario, local aprobado, cancha, turnos)
```

Nota sobre la columna `ubicacion` (`geography(Point,4326)`): `drizzle-kit` entrecomilla mal este tipo compuesto al generar SQL nuevo — cualquier migración generada que la toque necesita edición manual (ver comentario en `src/schema.ts`).
