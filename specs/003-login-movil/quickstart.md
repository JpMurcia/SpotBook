# Quickstart: Autenticación en la App Móvil (Jugador)

Valida de punta a punta el flujo descrito en [spec.md](spec.md) (User Story 1, 2 y 3). Requiere
haber completado antes el [quickstart.md de 001](../001-sistema-reservas/quickstart.md) (stack
levantado, datos sembrados) — o, más rápido, los usuarios ya sembrados en
[docs/usuarios-semilla.txt](../../docs/usuarios-semilla.txt).

## Prerrequisitos

1. Backend levantado con datos sembrados (`docker compose up -d && npm run db:migrate && npm run
   db:seed && npm run dev:backend`).
2. Un jugador sembrado disponible para probar login (US1): `+573000000002` /
   `jugador.seed@example.com` / `Test1234!` (ver
   [docs/usuarios-semilla.txt](../../docs/usuarios-semilla.txt)).
3. Expo Go (dispositivo físico o simulador iOS/Android) o el simulador que provea el entorno —
   ver nota de verificación al final de este documento si no hay ninguno disponible.

## Paso 1: Validar el contrato de auth contra el backend real (sin UI)

Antes de tocar la app, confirmar que el backend responde como este plan asume (sin cambios,
[contracts/auth.md](../001-sistema-reservas/contracts/auth.md)):

```bash
curl -i -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"identificador":"+573000000002","password":"Test1234!"}'
```

**Esperado**: `200 OK` con `{ usuario: { rol: "jugador", ... }, accessToken, refreshToken }` —
ambos tokens presentes en el body (FR-003 depende de que el cliente reciba el `refreshToken`, ya
lo hace hoy).

## Paso 2: Iniciar sesión desde la app (US1)

```bash
npm run dev:mobile   # Expo Go
```

- Abrir la app: debe mostrar la pantalla de login, no el mapa (FR-001).
- Ingresar `+573000000002` / `Test1234!` y confirmar.

**Esperado**: la app navega a la exploración de canchas (mapa) con la sesión activa; SC-001 —
esto ocurre en menos de 15 segundos en condiciones normales de red.

## Paso 3: Registrar un jugador nuevo desde la app (US2)

- Desde la pantalla de login, abrir el formulario de registro.
- Completar con un teléfono no usado antes (p. ej. `+573000000099`), nombre y contraseña.

**Esperado**: la cuenta queda creada con `rol: 'jugador'` (verificable con
`SELECT rol FROM usuarios WHERE telefono = '+573000000099';` → `jugador`) y la app queda con
sesión activa de inmediato (SC-002), sin pedir login por separado.

- Repetir el registro con el mismo teléfono.

**Esperado**: la app muestra un mensaje de "ya registrado" (409 del backend), sin crear una cuenta
duplicada.

## Paso 4: Confirmar que la sesión persiste entre aperturas (US3)

- Con sesión iniciada (Paso 2 o 3), cerrar la app por completo (no solo verla en segundo plano).
- Volver a abrirla.

**Esperado**: la app llega directo al mapa, sin pedir login de nuevo (SC-004) — internamente,
renovó el `accessToken` con el `refreshToken` guardado en `expo-secure-store`
([research.md §1-2](research.md)).

## Paso 5: Confirmar que el checkout exige sesión (FR-006)

- Cerrar sesión explícitamente desde la app (FR-004).
- Intentar llegar a la confirmación de una reserva.

**Esperado**: la app redirige a login antes de permitir confirmar la reserva — 0 casos de
checkout accesible sin sesión (SC-003 del spec).

## Nota de verificación (Principio III)

Los Pasos 2-5 requieren una UI móvil real (Expo Go o simulador). Si el entorno donde se ejecuta
esta validación no tiene ninguno disponible, el Paso 1 (contrato HTTP) sigue siendo verificable
por su cuenta, pero los pasos restantes deben declararse explícitamente como **no verificados** en
esa sesión — no asumirse como funcionales solo porque el código compila (mismo criterio ya
aplicado a `apps/mobile` en `README.md` de 001).
