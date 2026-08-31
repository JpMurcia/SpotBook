# backend

API REST Node.js (NestJS) + Express/NestJS.

## Variables de entorno

| Variable | Requerida | Default si falta | Descripción |
|---|---|---|---|
| `DATABASE_URL` | No | `postgresql://admin_canchas:canchas_secure_password_2026@localhost:5401/canchas_db` | Conexión a Postgres/PostGIS. **No** incluir `?schema=public` (es una convención de Prisma; con Drizzle rompe la conexión — ver `packages/database/README.md`). |
| `JWT_ACCESS_SECRET` | Recomendada en producción | `dev-access-secret-change-me` | Firma del access token (expira en 15 min). |
| `JWT_REFRESH_SECRET` | Recomendada en producción | `dev-refresh-secret-change-me` | Firma del refresh token (expira en 30 días). |
| `PORT` | No | `3001` | Puerto HTTP del servidor. |
| `THROTTLE_AUTH_LIMIT` | No | `5` | Máximo de intentos por minuto en `/auth/register` y `/auth/login` (ver `src/common/throttler.config.ts`). |

Todas tienen un default de desarrollo embebido en el código para poder levantar el proyecto sin crear un `.env` — en producción, definir `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET` reales es obligatorio.

## Desarrollo

```bash
npm run dev -w apps/backend
```
