---
description: "Task list for 003-login-movil"
---

# Tasks: Autenticación en la App Móvil (Jugador)

**Input**: Design documents from `/specs/003-login-movil/` (spec.md, plan.md, research.md, data-model.md, quickstart.md)

**Prerequisites**: plan.md, spec.md, research.md

**Tests**: No solicitados explícitamente en spec.md — no se generan tareas de test por historia,
mismo criterio que `001-sistema-reservas/tasks.md` y `002-notificaciones-whatsapp/tasks.md`. La
verificación real es vía `quickstart.md` (T013).

**Organization**: Tareas agrupadas por historia de usuario (spec.md) para permitir implementación
y prueba independiente de cada una.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: US1 (Iniciar sesión, P1) · US2 (Crear cuenta, P2) · US3 (Sesión persistente, P3)

---

## Phase 1: Setup

- [X] T001 Agregar `expo-secure-store` a `apps/mobile/package.json` (única dependencia nueva de
      esta feature, ver [research.md §1](research.md)) e instalar
      (`npm install --workspace apps/mobile`)

**Checkpoint**: dependencia nueva instalada, sin bloquear nada más.

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: ninguna historia de usuario puede empezar hasta completar esta fase.

- [X] T002 [P] Crear `apps/mobile/src/lib/session.ts`: `guardarSesion({ accessToken,
      refreshToken })`, `leerSesion()` y `borrarSesion()` sobre `expo-secure-store`
      (`SecureStore.setItemAsync`/`getItemAsync`/`deleteItemAsync`) — ver
      [research.md §1](research.md) (depende de T001)
- [X] T003 [P] Extender `apps/mobile/src/lib/api.ts`: agregar `login(identificador, password)`,
      `register(input)` y `refresh(refreshToken)` sobre `/auth/login`, `/auth/register`,
      `/auth/refresh` (mismo contrato que
      [001-sistema-reservas/contracts/auth.md](../001-sistema-reservas/contracts/auth.md),
      tipos `LoginInput`/`RegisterInput`/`AuthResponse` de `@spotbook/shared-types`); agregar
      `setRefreshToken()` junto al `setAccessToken()` ya existente (ambos en memoria, mismo
      patrón actual); hacer que `request()` capture una respuesta 401, intente `refresh()` una
      vez con el `refreshToken` en memoria, reintente la llamada original, y solo entonces
      propague el error si vuelve a fallar (ver [research.md §2](research.md)) (depende de T001)
- [X] T004 Extender `apps/mobile/App.tsx`: agregar `'login'` y `'registro'` al `type Ruta`; al
      montar el componente, leer la sesión persistida (`session.leerSesion()` de T002) e
      hidratar `api.setAccessToken`/`setRefreshToken` (T003); si no hay `accessToken` válido (ni
      el `refreshToken` logra renovarlo), fijar la ruta inicial en `'login'` en vez de `'mapa'`
      (FR-001; ver [research.md §3](research.md)) (depende de T002, T003)

**Checkpoint**: infraestructura de sesión lista — las historias de usuario pueden empezar.

---

## Phase 3: User Story 1 - Iniciar sesión antes de reservar (Priority: P1) 🎯 MVP

**Goal**: un jugador con cuenta existente inicia sesión desde la app y llega hasta la
confirmación de una reserva; sin sesión, no puede llegar ahí.

**Independent Test**: con el jugador sembrado
([docs/usuarios-semilla.txt](../../docs/usuarios-semilla.txt)), abrir la app, iniciar sesión, y
verificar que se llega a la exploración de canchas y de ahí hasta la confirmación de reserva sin
que se vuelvan a pedir credenciales.

- [X] T005 [P] [US1] Crear `apps/mobile/src/screens/LoginScreen.tsx`: formulario de
      identificador (teléfono o correo) + contraseña, con NativeWind y los tokens de marca del
      prototipo (fondo `#0f172a`, acento `#22c55e` — Principio VII/X, mismo estilo que la
      pantalla "Login" de `docs/SpotBook_ Prototipo interactivo/SpotBook.dc.html`); al enviar,
      llama `api.login` (T003); en éxito, guarda la sesión (`session.guardarSesion` de T002 +
      `api.setAccessToken`/`setRefreshToken`) e invoca el callback de navegación recibido por
      props; en error 401 muestra un mensaje genérico sin distinguir si el identificador existe
      (FR-005) (depende de T002, T003)
- [X] T006 [US1] Conectar `LoginScreen` en `App.tsx` para la ruta `'login'`, pasándole un
      callback que cambie `ruta` a `{ nombre: 'mapa' }` tras un login exitoso (FR-001) (depende
      de T004, T005)
- [X] T007 [US1] En el flujo de `crearReserva` (`apps/mobile/src/lib/api.ts` /
      `ConfirmarReservaScreen.tsx`): si la llamada sigue devolviendo 401 después del reintento de
      refresh de T003 (el `refreshToken` también expiró o es inválido), propagar una señal que
      `App.tsx` traduzca en volver a la ruta `'login'` en vez de dejar un error genérico en
      pantalla (FR-006) (depende de T003, T004)

**Checkpoint**: US1 funcional y probable de forma independiente (MVP) — un jugador sembrado
puede iniciar sesión y llegar hasta el checkout.

---

## Phase 4: User Story 2 - Crear una cuenta nueva desde el móvil (Priority: P2)

**Goal**: una persona sin cuenta se registra desde la app y queda con sesión activa de
inmediato, siempre con rol jugador.

**Independent Test**: desde la pantalla de login, abrir el registro, completarlo con un
teléfono nuevo, y verificar que la cuenta queda creada (`rol = 'jugador'`) y con sesión activa
sin pedir login por separado.

- [X] T008 [P] [US2] Crear `apps/mobile/src/screens/RegistroScreen.tsx`: formulario de nombre,
      teléfono, correo (opcional) y contraseña; al enviar, llama `api.register` con
      `rol: 'jugador'` fijo en el código — sin ningún selector de rol en la UI (FR-007); en
      éxito, guarda la sesión igual que T005 e invoca el callback de navegación a `mapa`
      (FR-002) (depende de T002, T003)
- [X] T009 [US2] Agregar un enlace/botón en `LoginScreen` que navegue a la ruta `'registro'`, y
      conectar `RegistroScreen` en `App.tsx` para esa ruta (depende de T004, T005, T008)
- [X] T010 [US2] En `RegistroScreen`, manejar la respuesta 409 de `api.register`
      (teléfono/correo ya registrado) mostrando un mensaje claro, sin crear una cuenta duplicada
      ni perder los datos ya escritos en el formulario (depende de T008)

**Checkpoint**: US1 y US2 funcionan de forma independiente — un jugador nuevo puede registrarse
y uno existente puede iniciar sesión.

---

## Phase 5: User Story 3 - La sesión persiste entre aperturas (Priority: P3)

**Goal**: un jugador que ya inició sesión no tiene que volver a autenticarse cada vez que abre
la app, y puede cerrar sesión explícitamente cuando quiera.

**Independent Test**: iniciar sesión, cerrar la app por completo, reabrirla, y verificar que se
llega directo al mapa sin pedir credenciales; luego cerrar sesión y verificar que la siguiente
apertura sí las pide.

- [X] T011 [US3] Agregar un control de "Cerrar sesión" en
      `apps/mobile/src/screens/MapaScreen.tsx` (junto al indicador de usuario que ya sugiere el
      prototipo en la pantalla "Explorar") que llame `session.borrarSesion()` (T002), limpie
      `api.setAccessToken(null)`/`setRefreshToken(null)` (T003), y devuelva `ruta` a `'login'`
      (FR-004) (depende de T002, T003, T004)

**Checkpoint**: las 3 historias de usuario funcionan de forma independiente.

**Nota de implementación**: la rehidratación de sesión al abrir la app (el corazón de US3, FR-003)
se construyó en el Foundational (T004), porque decidir la ruta inicial de la app es, por
definición, un requisito compartido desde el primer momento — no tendría sentido que US1/US2
existieran sin él. El único trabajo específico y nuevo de esta fase es el cierre de sesión
explícito (T011); su prueba independiente ("cerrar y reabrir la app") ejercita tanto T004 como
T011, igual que la nota equivalente en `002-notificaciones-whatsapp/tasks.md` para su Phase 3/4.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T012 [P] Documentar en `apps/mobile/README.md` la dependencia nueva (`expo-secure-store`)
      y el flujo de sesión (dónde se guardan los tokens, cómo se renuevan) — mismo criterio que
      `apps/backend/README.md` en 002
- [X] T013 Ejecutar y validar [quickstart.md](quickstart.md) de punta a punta (Principio III) —
      si el entorno no tiene simulador/dispositivo Expo disponible, declarar explícitamente qué
      pasos (2-5) no se pudieron verificar, sin asumir que funcionan solo porque el código
      compila

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias — puede iniciar de inmediato.
- **Foundational (Phase 2)**: depende de Setup — bloquea las tres historias de usuario.
- **US1 (Phase 3)**: depende de Foundational.
- **US2 (Phase 4)**: depende de Foundational; independiente de US1 en los datos, pero T009
  agrega el enlace de navegación desde `LoginScreen` (T005), así que en la práctica conviene
  hacerla después de US1 en un equipo pequeño.
- **US3 (Phase 5)**: depende de Foundational; su implementación (T011) es independiente de
  US1/US2, aunque su prueba de punta a punta usa el login de US1 para tener una sesión que cerrar.
- **Polish (Phase 6)**: depende de las historias que se quieran incluir en el release (T013
  cubre las tres).

### Within Each User Story

- Pantalla nueva (T005/T008) antes que su conexión de ruta en `App.tsx` (T006/T009).
- Foundational (T002-T004) siempre antes que cualquier tarea de historia.

### Parallel Opportunities

- T002 (session.ts) y T003 (api.ts) — archivos distintos, ambos solo dependen de T001.
- T005 (LoginScreen) y T008 (RegistroScreen) — archivos distintos, ambos solo dependen de T002 y
  T003 (no necesitan esperar a T004 para poder escribirse, solo para conectarse).
- T012 (README) puede correr en paralelo con cualquier tarea de una historia de usuario.

---

## Parallel Example: Foundational

```bash
# Lanzar juntas las dos tareas foundational independientes entre sí:
Task: "Crear apps/mobile/src/lib/session.ts (guardar/leer/borrar tokens)"
Task: "Extender apps/mobile/src/lib/api.ts (login/register/refresh + retry en 401)"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Phase 1 (Setup) y Phase 2 (Foundational).
2. Completar Phase 3 (US1).
3. **Detener y validar**: iniciar sesión con el jugador sembrado y llegar hasta el checkout
   ([quickstart.md](quickstart.md) Pasos 1-2).
4. Demo: un jugador con cuenta existente ya no puede saltarse el login.

### Incremental Delivery

1. Setup + Foundational → infraestructura de sesión lista.
2. US1 → validar independientemente → demo (MVP): login funcionando.
3. US2 → registrar un jugador nuevo → validar que queda con sesión activa.
4. US3 → cerrar y reabrir la app → validar que no vuelve a pedir credenciales; cerrar sesión →
   validar que sí las vuelve a pedir.
5. Polish → documentación y validación end-to-end completa.

---

## Notes

- 13 tareas totales: 1 Setup, 3 Foundational, 3 US1, 3 US2, 1 US3, 2 Polish.
- `[P]` = archivos distintos, sin dependencias pendientes.
- No se generaron tareas de test por historia (no solicitado en spec.md, mismo criterio que
  001/002); T013 cubre la validación manual.
- Commitear tras cada tarea o grupo lógico pequeño.
- Sin cambios en `apps/backend` ni `packages/database` en esta feature — las 13 tareas son
  enteramente de `apps/mobile` (ver [research.md §4](research.md)).
