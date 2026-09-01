# Feature Specification: Autenticación en la App Móvil (Jugador)

**Feature Branch**: `003-login-movil`

**Created**: 2026-08-31

**Status**: Draft

**Input**: User description: "Login móvil para el rol Jugador: la app móvil (apps/mobile) arranca hoy directo en el mapa sin ninguna pantalla de autenticación. El mockup interactivo (docs/SpotBook_ Prototipo interactivo/SpotBook.dc.html, pantalla \"Login\") sí la define: correo/contraseña, login social decorativo (Google/WhatsApp), y enlace a \"Registra tu local\". Falta que el jugador pueda iniciar sesión (y idealmente registrarse) desde el móvil antes de reservar, usando el mismo backend de auth JWT que ya usa apps/web (apps/backend/src/auth)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Iniciar sesión antes de reservar (Priority: P1)

Un jugador que ya tiene cuenta abre la app móvil, ingresa su teléfono o correo y su contraseña, y
queda con una sesión activa que le permite completar una reserva. Hoy la app no pide ninguna
credencial: cualquiera que la abra puede navegar el mapa y llegar hasta el checkout sin que el
sistema sepa quién es.

**Why this priority**: sin esto, ninguna reserva puede asociarse de forma confiable a un jugador
real — es la base sobre la que depende cualquier otra funcionalidad de la app Jugador.

**Independent Test**: con un jugador ya sembrado (seed), abrir la app, iniciar sesión con sus
credenciales, y verificar que puede llegar hasta la pantalla de confirmación de reserva sin que el
sistema vuelva a pedir credenciales durante esa sesión.

**Acceptance Scenarios**:

1. **Given** un jugador con cuenta existente y la app recién abierta, **When** ingresa un teléfono
   o correo y contraseña válidos, **Then** accede a la exploración de canchas con su sesión
   activa.
2. **Given** un jugador sin sesión activa, **When** intenta llegar a la pantalla de confirmación de
   reserva, **Then** el sistema lo dirige primero a iniciar sesión.
3. **Given** un jugador que ingresa credenciales incorrectas, **When** confirma el intento de
   inicio de sesión, **Then** ve un mensaje de error claro y puede volver a intentarlo.

---

### User Story 2 - Crear una cuenta nueva desde el móvil (Priority: P2)

Un jugador nuevo, sin cuenta previa, se registra directamente desde la app móvil con su nombre,
teléfono, correo opcional y una contraseña, sin depender de la web ni de otro canal.

**Why this priority**: hoy el registro solo es alcanzable si el sistema tiene otro punto de
entrada; la mayoría de los jugadores reales entrarán primero por la app móvil, no por la web.

**Independent Test**: desde la pantalla de login, abrir el formulario de registro, completarlo con
datos nuevos, y verificar que la cuenta queda creada y con sesión iniciada de inmediato.

**Acceptance Scenarios**:

1. **Given** una persona sin cuenta, **When** completa el formulario de registro con un teléfono no
   usado antes, **Then** su cuenta queda creada con rol jugador y queda con sesión activa.
2. **Given** una persona que intenta registrarse con un teléfono o correo ya usado, **When** envía
   el formulario, **Then** ve un mensaje indicando que ese dato ya está registrado, sin crear una
   cuenta duplicada.

---

### User Story 3 - La sesión persiste entre aperturas de la app (Priority: P3)

Un jugador que ya inició sesión cierra la app y la vuelve a abrir más tarde, y sigue con su sesión
activa sin tener que volver a escribir sus credenciales, hasta que decida cerrar sesión
explícitamente.

**Why this priority**: es la expectativa estándar de cualquier app móvil; sin esto, cada apertura
sería fricción innecesaria, pero la app ya es funcional (aunque incómoda) sin esta mejora.

**Independent Test**: iniciar sesión, cerrar la app por completo, volver a abrirla, y verificar que
se llega directo a la exploración de canchas sin pedir credenciales de nuevo.

**Acceptance Scenarios**:

1. **Given** un jugador con sesión iniciada previamente, **When** vuelve a abrir la app, **Then**
   no se le pide iniciar sesión de nuevo mientras su sesión siga vigente.
2. **Given** un jugador con sesión activa, **When** elige cerrar sesión explícitamente, **Then** la
   próxima vez que abra la app se le pide iniciar sesión de nuevo.

---

### Edge Cases

- ¿Qué pasa si el jugador pierde conectividad justo al enviar sus credenciales? El sistema muestra
  un error de conexión claro, sin dejar la pantalla en un estado de carga indefinido.
- ¿Qué pasa si un jugador intenta reservar sin haber iniciado sesión (p. ej. llega directo al
  checkout por algún atajo)? El sistema bloquea ese paso y lo redirige a iniciar sesión primero.
- ¿Qué pasa si alguien intenta registrarse eligiendo un rol distinto de jugador desde la app móvil?
  No es una opción disponible: todo registro hecho desde la app móvil crea una cuenta de jugador.
- ¿Qué pasa tras varios intentos fallidos seguidos de inicio de sesión? Se aplica el mismo límite de
  intentos por minuto que ya protege este mismo flujo en la web, sin necesitar una regla nueva.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE mostrar una pantalla de inicio de sesión (identificador: teléfono o
  correo, y contraseña) antes de permitir que un jugador llegue a la confirmación de una reserva.
- **FR-002**: El sistema DEBE permitir que una persona nueva cree una cuenta de jugador desde la
  app móvil, capturando como mínimo nombre, teléfono y contraseña (correo opcional).
- **FR-003**: El sistema DEBE mantener la sesión de un jugador activa entre aperturas de la app,
  sin exigir que vuelva a ingresar sus credenciales mientras la sesión siga vigente.
- **FR-004**: El sistema DEBE permitir a un jugador cerrar sesión explícitamente desde la app.
- **FR-005**: El sistema DEBE mostrar un mensaje de error genérico y claro cuando las credenciales
  de inicio de sesión son inválidas, sin revelar si el teléfono o correo existe en el sistema.
- **FR-006**: El sistema DEBE impedir que un jugador sin sesión activa complete la confirmación de
  una reserva.
- **FR-007**: El registro realizado desde la app móvil DEBE crear siempre una cuenta con rol
  jugador, sin exponer la posibilidad de elegir otro rol.
- **FR-008**: El sistema DEBE reutilizar la misma cuenta e identidad del jugador sin importar desde
  qué canal inició sesión o se registró (una cuenta creada en la app sirve igual en cualquier otro
  canal que exista o se agregue después).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un jugador con cuenta existente puede iniciar sesión y llegar a la exploración de
  canchas en menos de 15 segundos en condiciones normales de red.
- **SC-002**: Una persona nueva puede crear su cuenta y quedar con sesión activa en menos de 1
  minuto desde que abre el formulario de registro.
- **SC-003**: El 100% de los intentos de llegar al checkout de reserva sin sesión activa son
  interceptados y redirigidos a iniciar sesión.
- **SC-004**: Un jugador que cierra y reabre la app dentro del período de sesión vigente no
  necesita volver a escribir sus credenciales en ningún caso.

## Assumptions

- **Backend reutilizado sin cambios**: esta feature es de interfaz móvil; se apoya en los
  endpoints de autenticación JWT que `apps/backend/src/auth` ya expone y que `apps/web` ya
  consume (registro, login, renovación de sesión) — no se espera lógica de autenticación nueva en
  el backend.
- **Login social decorativo fuera de alcance**: el mockup muestra botones de "Google" y
  "WhatsApp" en la pantalla de login, pero el propio mockup los marca como decorativos (sin lógica
  real). Implementar inicio de sesión federado (OAuth real) queda fuera de esta iteración.
- **"Registra tu local" fuera de alcance**: el enlace del mockup para que un propietario registre
  su negocio no aplica aquí — esta feature es específicamente para el rol jugador en el móvil; el
  alta de propietarios sigue por sus canales actuales.
- **Recuperación de contraseña fuera de alcance**: igual que el login web actual (que tampoco la
  ofrece), esta iteración no incluye un flujo de "olvidé mi contraseña"; queda como una feature
  futura independiente.
- **Sin selector de rol en el registro**: dado que el registro desde el móvil siempre crea un
  jugador, no se expone ningún control para elegir rol en el formulario.
