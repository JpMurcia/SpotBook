# Quickstart: Enlace Público y Código QR del Local

Valida de punta a punta el flujo descrito en [spec.md](spec.md) (User Story 1, 2 y 3). Requiere
stack levantado y datos sembrados ([quickstart.md de 001](../001-sistema-reservas/quickstart.md)).

## Prerrequisitos

1. Backend levantado con datos sembrados (`docker compose up -d && npm run db:migrate && npm run
   db:seed && npm run dev:backend`).
2. El propietario sembrado (ver
   [docs/usuarios-semilla.txt](../../docs/usuarios-semilla.txt)) es dueño de un local
   **aprobado** con al menos una cancha y turnos disponibles para hoy.

## Paso 1: Abrir la página pública sin sesión (US1, FR-001/002/008)

```bash
LOCAL_ID="<id del local aprobado sembrado>"
curl -s http://localhost:3001/locales/$LOCAL_ID | jq
```

**Esperado**: `200 OK` con `nombre`, `direccionTexto`, `servicios`, `canchas` y
`whatsappContacto` (un enlace `wa.me` válido, FR-009) — sin necesitar `Authorization`. Repetir en
el navegador contra `http://localhost:3000/local/$LOCAL_ID` (con `npm run dev:web`): debe mostrar
la misma información más los turnos disponibles de hoy y el botón de contacto por WhatsApp, en
menos de 3 segundos (SC-001).

## Paso 2: Confirmar que un local no aprobado no se expone (FR-003)

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3001/locales/<id-de-un-local-pendiente>
```

**Esperado**: `404`, tanto por API como abriendo `/local/<ese-id>` en el navegador (SC-003).

## Paso 3: Obtener el enlace y descargar el QR desde el panel (US1/US2, SC-002)

- Iniciar sesión en `apps/web` con el propietario sembrado.
- Abrir "Mis locales" → el local aprobado → "Enlace y QR".

**Esperado**: la página muestra el enlace público (`http://localhost:3000/local/$LOCAL_ID`) con
un botón de copiar, y un código QR generado en el navegador descargable como PNG. Escanear ese QR
(o abrir la imagen descargada con un lector) debe llevar exactamente a la misma URL — todo en
menos de 30 segundos desde que se abre la vista.

## Paso 4: Registrar una visita y verla en las métricas (US3, FR-006/007)

```bash
curl -s -X POST http://localhost:3001/locales/$LOCAL_ID/visitas | jq
```

**Esperado**: `201` con `{ "id": "..." }`. Repetir 2-3 veces para simular varias visitas.

```bash
TOKEN="<accessToken del propietario, ver Paso 1 de quickstart.md de 004>"
curl -s http://localhost:3001/locales/$LOCAL_ID/metricas-enlace -H "Authorization: Bearer $TOKEN" | jq
```

**Esperado**: `visitas30d` refleja exactamente las visitas registradas arriba. `reservasAtribuidas30d`
en `0` si todavía no se probó el Paso 5.

## Paso 5: Reserva atribuida vía deep link (US3, FR-007) — best-effort

```bash
VISITA_ID="<id devuelto en el Paso 4>"
# Reemplaza <TOKEN_JUGADOR> y <TURNO_ID> por un jugador y turno disponible reales
curl -s -X POST http://localhost:3001/reservas \
  -H "Authorization: Bearer <TOKEN_JUGADOR>" \
  -H "Content-Type: application/json" \
  -d "{\"turnoId\":\"<TURNO_ID>\",\"origenVisitaId\":\"$VISITA_ID\"}" | jq
```

Repetir la consulta de métricas del Paso 4.

**Esperado**: `reservasAtribuidas30d` sube en 1. **No verificado en este entorno**: el flujo real
de deep link desde la página pública hacia la app móvil (`apps/mobile`) — este paso simula con
`curl` lo que la app haría al reenviar `origenVisitaId`; la verificación visual del deep link real
requiere un dispositivo/emulador (mismo bloqueo ya declarado en `003-login-movil`).

## Paso 6: Confirmar aislamiento entre propietarios (Principio IV)

- Repetir el Paso 3 con las credenciales de un segundo propietario dueño de un local distinto.

**Esperado**: `403` al llamar `GET /locales/$LOCAL_ID/metricas-enlace` con el token del segundo
propietario sobre el `$LOCAL_ID` del primero.
