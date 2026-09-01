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
| `WHATSAPP_META_ACCESS_TOKEN` | Sí (para notificaciones automáticas) | ninguno — sin ella, cada intento falla y queda registrado en `notificaciones_whatsapp` | Token de acceso de WhatsApp Cloud API (Meta for Developers). Token temporal de 24h durante desarrollo con el test number; token permanente (System User) en producción. |
| `WHATSAPP_META_PHONE_NUMBER_ID` | Sí (ídem) | ninguno | ID del número emisor en Meta Cloud API — el test number gratuito en desarrollo, el número dedicado en producción (ver `specs/002-notificaciones-whatsapp/`). |
| `WHATSAPP_META_TEMPLATE_NAME` | Sí (ídem) | ninguno | Nombre de la plantilla de mensaje aprobada por Meta que se usa para notificar al propietario. |
| `WHATSAPP_META_TEMPLATE_LANG` | No | `es` | Código de idioma de esa plantilla. |

Todas tienen un default de desarrollo embebido en el código para poder levantar el proyecto sin crear un `.env` — en producción, definir `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET` reales es obligatorio. Las 4 variables `WHATSAPP_META_*` no tienen default: sin ellas, el envío automático de WhatsApp falla de forma controlada (la reserva se confirma igual, ver [spec.md](../../specs/002-notificaciones-whatsapp/spec.md)).

## Notificaciones WhatsApp — obtener el test number de Meta (desarrollo)

Ver [specs/002-notificaciones-whatsapp/](../../specs/002-notificaciones-whatsapp/) para el
diseño completo. Para desarrollar/probar sin un número de negocio real:

1. Crear una app en [Meta for Developers](https://developers.facebook.com/) (cuenta personal de
   Facebook alcanza — no requiere verificación de negocio para el test number).
2. En el dashboard de la app, agregar el producto **WhatsApp**. Meta crea automáticamente una
   WhatsApp Business Account (WABA) de prueba y un número de prueba gratuito.
3. En **WhatsApp → API Setup** quedan visibles `WHATSAPP_META_PHONE_NUMBER_ID` (campo
   "Phone number ID") y un token de acceso temporal de 24h (campo "Temporary access token") —
   ese es `WHATSAPP_META_ACCESS_TOKEN` mientras se desarrolla (hay que regenerarlo manualmente
   cada vez que expira).
4. En la misma pantalla, sección "To", agregar como destinatario verificado el número de
   WhatsApp real del propietario de prueba (máximo 5 destinatarios permitidos con el test
   number).
5. Crear una plantilla en **WhatsApp → Message Templates** con las 3 variables (cancha, fecha,
   hora) — el nombre que le pongas es `WHATSAPP_META_TEMPLATE_NAME`. Debe quedar "Approved" antes
   de poder enviarse (puede tardar de horas a ~2 días).
6. Exportar las 4 variables antes de `npm run dev -w apps/backend` (o en un `.env` local, no
   commiteado).

Sin estas variables, cada intento de notificación falla de forma controlada y queda registrado
en `notificaciones_whatsapp` — la reserva del jugador se confirma igual (ver
[research.md §6](../../specs/002-notificaciones-whatsapp/research.md)).

## Desarrollo

```bash
npm run dev -w apps/backend
```
