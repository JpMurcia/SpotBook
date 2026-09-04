# Quickstart: Bloqueo Manual de Turnos desde el Panel de Propietario

Valida de punta a punta el flujo descrito en [spec.md](spec.md) (User Story 1, 2 y 3). Requiere
stack levantado y datos sembrados ([quickstart.md de 001](../001-sistema-reservas/quickstart.md)).

## Prerrequisitos

1. Backend levantado con datos sembrados (`docker compose up -d && npm run db:migrate && npm run
   db:seed && npm run dev:backend`).
2. El propietario sembrado (ver
   [docs/usuarios-semilla.txt](../../docs/usuarios-semilla.txt)) es dueño de un local con una
   cancha y turnos de hoy en distintos estados (al menos uno `disponible`).
3. Token del propietario (ver Paso 1 de
   [quickstart.md de 004](../004-dashboard-propietario/quickstart.md)), guardado como `TOKEN`.

## Paso 1: Listar las canchas del local propio (US1, FR-001) — endpoint nuevo

```bash
LOCAL_ID="<id del local sembrado>"
curl -s http://localhost:3001/locales/$LOCAL_ID/canchas -H "Authorization: Bearer $TOKEN" | jq
```

**Esperado**: `200 OK` con la(s) cancha(s) del local. Guardar el `id` de una como `CANCHA_ID` para
los pasos siguientes.

## Paso 2: Ver el estado de los turnos del día (US1, FR-001)

```bash
CANCHA_ID="<id tomado del Paso 1>"
HOY=$(date +%F)
curl -s "http://localhost:3001/canchas/$CANCHA_ID/turnos?fecha=$HOY" | jq
```

**Esperado**: `200 OK` con un turno por cada horario del día, cada uno con `estado`
(`disponible`/`reservado`/`bloqueado`) y `motivoBloqueo`.

## Paso 3: Bloquear un turno disponible (US1, FR-002/003)

```bash
curl -s -X POST http://localhost:3001/canchas/$CANCHA_ID/turnos/bloqueo \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"fecha\":\"$HOY\",\"horaInicio\":\"20:00\",\"duracionMinutos\":60,\"motivo\":\"Mantenimiento\"}" | jq
```

**Esperado**: `201` con `estado: "bloqueado"` y `motivoBloqueo: "Mantenimiento"`. Repetir el
Paso 2: ese turno ya no debe figurar como `disponible` (SC-002).

## Paso 4: Intentar bloquear un turno ya reservado (FR-004)

```bash
# Usar un horaInicio de un turno que ya tenga una reserva confirmada (Paso 2 de quickstart de 001)
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:3001/canchas/$CANCHA_ID/turnos/bloqueo \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"fecha\":\"$HOY\",\"horaInicio\":\"<hora-de-turno-reservado>\",\"duracionMinutos\":60}"
```

**Esperado**: `409`.

## Paso 5: Liberar el bloqueo (US3, FR-008) — endpoint nuevo

```bash
TURNO_ID="<id del turno bloqueado en el Paso 3, tomado de la respuesta del Paso 2>"
curl -s -X DELETE http://localhost:3001/canchas/$CANCHA_ID/turnos/$TURNO_ID/bloqueo \
  -H "Authorization: Bearer $TOKEN" | jq
```

**Esperado**: `200` con `estado: "disponible"` y `motivoBloqueo: null`. Repetir el Paso 2: el
turno vuelve a aparecer como `disponible` para los jugadores (SC-004).

## Paso 6: Intentar liberar un turno que ya no está bloqueado (Edge Case de condición de carrera)

```bash
curl -s -o /dev/null -w "%{http_code}\n" -X DELETE http://localhost:3001/canchas/$CANCHA_ID/turnos/$TURNO_ID/bloqueo \
  -H "Authorization: Bearer $TOKEN"
```

**Esperado**: `409` (ya no está `bloqueado`, se liberó en el Paso 5).

## Paso 7: Confirmar aislamiento entre propietarios (FR-007, Principio IV)

- Repetir el Paso 1, el Paso 3 y el Paso 5 con el token de un segundo propietario dueño de un
  local/cancha distinto, apuntando a `$LOCAL_ID`/`$CANCHA_ID` del primero.

**Esperado**: `403` en los tres casos.

## Paso 8: Verificar en el panel web (US1/US2, SC-001/SC-003)

- Iniciar sesión en `apps/web` con el propietario sembrado.
- Abrir "Mis locales" → el local → "Canchas" → una cancha → elegir la fecha de hoy.

**Esperado**: la grilla de turnos distingue visualmente disponible/reservado/bloqueado sin
ambigüedad (US2); bloquear un turno disponible y luego liberarlo toma menos de 30 segundos cada
uno desde que se abre la vista (SC-001/SC-004).
