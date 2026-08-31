# Quickstart: Validación del Sistema de Reservas

**Feature**: `001-sistema-reservas` — guía para validar manualmente el flujo P1 (Jugador: buscar y reservar) de punta a punta una vez implementado. No sustituye a los tests automatizados de `tasks.md`.

## Prerrequisitos

- Docker Desktop corriendo (`docker info` debe responder sin error).
- Node.js 24.x, npm.
- `apps/backend` implementado y con las migraciones de `packages/database` aplicadas (ver [data-model.md](data-model.md)).

## 1. Levantar la base de datos

```bash
docker compose up -d
docker compose ps   # "canchas_postgres" debe estar healthy en 0.0.0.0:5401->5432
```

## 2. Preparar variables de entorno

Copiar `.env.example` a `.env` en `apps/backend` (y en `packages/database` si sus migraciones lo requieren) con el `DATABASE_URL` ya apuntando al puerto 5401.

## 3. Migraciones + datos de prueba (seed)

```bash
npm run db:migrate --workspace packages/database
npm run db:seed --workspace packages/database
```

El seed debe crear al menos: un `usuario` propietario, un `local` con `estado_aprobacion = 'aprobado'`, una `cancha` de tipo `futbol_5`, y 2-3 `turnos` en estado `disponible` para hoy — sin esto, la Historia de Usuario 1 (P1) no es probable de forma aislada (ver [spec.md](spec.md), Independent Test de la Historia 1).

## 4. Levantar el backend

```bash
npm run dev --workspace apps/backend
```

## 5. Validar el flujo P1 por API (antes de probar la UI)

```bash
# 1. Registrar un jugador
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{"nombre":"Jugador Test","telefono":"+573000000000","password":"Test1234!","rol":"jugador"}'
# Guardar el accessToken de la respuesta

# 2. Buscar canchas cerca de la ubicación sembrada (ajustar lat/lng al seed)
curl "http://localhost:3001/canchas/search?lat=4.6097&lng=-74.0817&radiusKm=5&deporte=futbol_5"
# Debe devolver la cancha sembrada en el paso 3 con su distancia en km

# 3. Listar turnos disponibles de esa cancha (fecha de HOY, hora local Colombia —
#    el seed usa America/Bogota, no UTC; en la noche esos dos difieren)
curl "http://localhost:3001/canchas/{cancha_id}/turnos?fecha=$(date +%Y-%m-%d)"

# 4. Confirmar una reserva (el body usa camelCase, como todos los DTOs de packages/shared-types)
curl -X POST http://localhost:3001/reservas \
  -H "Authorization: Bearer {accessToken}" -H "Content-Type: application/json" \
  -d '{"turnoId":"{turno_id}"}'
# Respuesta esperada: { reserva: {...}, whatsappLink: "https://wa.me/..." }
```

**Resultado esperado** (Success Criteria SC-001 y SC-003, ver spec.md): la reserva queda `confirmada`, el turno pasa a `reservado`, el link de WhatsApp trae precargados cancha/fecha/hora, y un segundo intento de `POST /reservas` sobre el mismo `turnoId` responde 409 (no se permite doble reserva).

## 6. Levantar los clientes

```bash
npm run dev --workspace apps/web      # Dashboard admin / landing (Next.js)
npx expo start                        # desde apps/mobile — app Jugador
```

Repetir el flujo del paso 5 desde la UI de `apps/mobile`: abrir mapa → filtrar "Fútbol 5" → ver el pin sembrado → seleccionar turno de 60 min → confirmar → verificar que se abre WhatsApp con el mensaje precargado.

## Fuera de alcance de este quickstart

- Flujo completo del Módulo Propietario y SuperAdmin (registro de local, aprobación) — se valida por separado con los contratos en [contracts/propietario.md](contracts/propietario.md) y [contracts/superadmin.md](contracts/superadmin.md).
- Tests automatizados — ver `tasks.md` (generado por `/speckit-tasks`).
