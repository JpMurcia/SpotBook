# Quickstart: Panel de Métricas del Propietario

Valida de punta a punta el flujo descrito en [spec.md](spec.md) (User Story 1, 2 y 3). Requiere
stack levantado y datos sembrados ([quickstart.md de 001](../001-sistema-reservas/quickstart.md)).

## Prerrequisitos

1. Backend levantado con datos sembrados (`docker compose up -d && npm run db:migrate && npm run
   db:seed && npm run dev:backend`).
2. El propietario sembrado: `+573000000001` / `propietario.seed@example.com` / `Test1234!` (ver
   [docs/usuarios-semilla.txt](../../docs/usuarios-semilla.txt)) — ya es dueño de un local
   aprobado con una cancha y turnos disponibles para hoy.
3. Al menos una reserva confirmada hoy sobre uno de esos turnos (repetir el Paso 2 de
   [quickstart.md de 001](../001-sistema-reservas/quickstart.md) con el jugador sembrado) para que
   `reservasHoy`/`ingresosEstimadosHoy` no den cero.

## Paso 1: Obtener el token del propietario

```bash
curl -s -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"identificador":"+573000000001","password":"Test1234!"}' | jq -r .accessToken
```

Guardar el valor devuelto como `TOKEN` para los pasos siguientes.

## Paso 2: Ver el dashboard del propietario (US1)

```bash
curl -s http://localhost:3001/propietario/dashboard -H "Authorization: Bearer $TOKEN" | jq
```

**Esperado**: `200 OK` con `reservasHoy`, `turnosReservadosHoy`/`turnosTotalHoy` y
`ingresosEstimadosHoy` reflejando exactamente las reservas y canchas de este propietario — no las
de ningún otro (FR-001/FR-002/FR-003, SC-001).

## Paso 3: Confirmar el aislamiento entre propietarios (SC-002)

- Registrar un segundo propietario nuevo (sin locales) vía
  `POST /auth/register` con `rol: "propietario"`.
- Repetir el Paso 1-2 con sus credenciales.

**Esperado**: todos los campos en cero, sin ningún dato del propietario sembrado del Paso 2
(FR-004/FR-006) — cero fugas entre propietarios.

## Paso 4: Ver el estado de las notificaciones de WhatsApp (US2)

```bash
curl -s http://localhost:3001/propietario/dashboard -H "Authorization: Bearer $TOKEN" \
  | jq '{notificacionesEnviadas, notificacionesFallidas}'
```

**Esperado**: si la feature `002-notificaciones-whatsapp` ya generó intentos para las reservas del
Paso de prerrequisitos (con o sin credenciales de Meta configuradas), estos números reflejan
cuántos fueron `enviado` vs. `fallido` en `notificaciones_whatsapp` para este propietario
(SC-003) — verificable cruzando con
`SELECT estado, count(*) FROM notificaciones_whatsapp WHERE propietario_id = '<id>' GROUP BY estado;`.

## Paso 5: Acceder al dashboard desde el panel web (US1/US3)

- Iniciar sesión en `apps/web` (`npm run dev:web`) con el propietario sembrado.
- Abrir la nueva sección "Dashboard" desde la navegación del panel (junto a "Mis locales" y
  "Solicitudes", sin haberlas reemplazado — FR-007).

**Esperado**: la página carga en menos de 2 segundos (SC-004) y muestra los mismos números que el
Paso 2, incluyendo la comparación de `reservasHoy` contra `reservasAyer` (US3).
