# Feature Specification: Validación del Flujo Completo de SpotBook con Mocks y Mockups

**Feature Branch**: `007-validacion-flujo-mocks`

**Created**: 2026-09-04

**Status**: Draft

**Input**: User description: "Genera una especificación detallada en formato Markdown (spec.md) para validar el
flujo completo de la aplicación utilizando mocks y mockups: definición de vistas y mockups por pantalla con sus
estados de interfaz (Default/Loading/Empty/Error/Success), mocks y contratos de datos (JSON de respuesta simulada
por endpoint, camino feliz y errores 400/401/500), escenarios de validación en Gherkin (Given-When-Then) para
transición entre pantallas y reactividad ante los datos de los mocks, y una matriz de cobertura de casos borde
(desconexión/latencia, formularios inválidos, manejo de sesión/almacenamiento local)."

## Resumen y Alcance

SpotBook ya tiene su backend real implementado (NestJS + Drizzle + PostgreSQL) y sus tres frontends (mobile
Jugador, web Propietario/SuperAdmin, página pública sin login) consumiéndolo. Esta especificación no describe una
feature de negocio nueva: describe cómo **validar el comportamiento de la interfaz de forma aislada del backend
real**, sustituyendo cada llamada HTTP por una respuesta simulada (mock) determinística. Esto permite:

- Verificar cada pantalla en sus cinco estados de interfaz sin depender de datos sembrados en una base de datos.
- Ejecutar escenarios Gherkin de forma repetible en CI, sin Postgres ni Docker.
- Detectar regresiones de UI (transiciones entre pantallas, manejo de error, textos vacíos) antes de tocar el
  backend real.

**Dentro de alcance**: los tres flujos end-to-end del MVP ya implementados — Jugador (mobile), Propietario (web) y
visitante público vía enlace/QR (web, sin login) — cubiertos en las secciones 1 a 4 de este documento.

**Fuera de alcance** (ver también `Assumptions`):

- Flujo de SuperAdmin (aprobación de locales, analíticas) — pantallas ya existentes en `apps/web/src/app/admin/*`
  pero no priorizadas para esta primera pasada de validación por mocks.
- Alta de local nuevo y edición de servicios/fotos por el propietario (`/propietario/locales/nuevo`), y flujo de
  solicitudes de cancelación (`/propietario/solicitudes`) — mismo motivo.
- Verificación de envío real de notificaciones WhatsApp (Principio IX) — deliberadamente fuera de alcance por
  instrucción explícita del usuario en esta sesión.
- Pruebas de carga o performance real; la sección de latencia simulada valida solo el comportamiento de la UI
  (loading state), no tiempos de respuesta del backend real.

## Flujos Cubiertos

| Flujo | App | Rol / Sesión | Pantallas (en orden) |
|---|---|---|---|
| **A — Reservar una cancha** | Mobile (Expo/React Native) | Jugador, con y sin sesión previa | Login → Registro (rama alterna) → Mapa/Búsqueda → Detalle de Local → Confirmar Reserva |
| **B — Gestionar canchas y turnos** | Web (Next.js) | Propietario autenticado | Login (web) → Dashboard → Mis Locales → Canchas del Local → Turnos de la Cancha (bloquear/liberar) → Enlace y QR |
| **C — Descubrir un local vía enlace/QR** | Web (Next.js) | Visitante público, sin sesión | Página pública de Local (`/local/:id`) |

## 1. Definición de Vistas y Mockups

### 1.1 Mapa de pantallas y componentes visuales

| # | Pantalla | Flujo | Ruta / Componente | Componentes visuales principales |
|---|---|---|---|---|
| A1 | Login (mobile) | A | `apps/mobile/src/screens/LoginScreen.tsx` | Logo + claim "Tu cancha, a un toque"; input teléfono/email; input password (oculto); mensaje de error; botón "Iniciar sesión" (o spinner mientras carga); link "¿No tienes cuenta? Regístrate" |
| A2 | Registro (mobile) | A | `apps/mobile/src/screens/RegistroScreen.tsx` | Formulario nombre/teléfono/email opcional/password; selector de rol jugador/propietario; botón enviar; mensaje de error |
| A3 | Mapa / Búsqueda (mobile) | A | `apps/mobile/src/screens/MapaScreen.tsx` | Barra de chips de filtro por deporte ("Todos", futbol_5, futbol_7, futbol_11, voleibol); `MapView` con `Marker` por cancha encontrada (color verde); overlay de carga; mensaje "No hay canchas disponibles con este filtro"; link "Cerrar sesión" |
| A4 | Detalle de Local (mobile) | A | `apps/mobile/src/screens/LocalDetalleScreen.tsx` | Link "← Volver al mapa"; nombre y dirección del local; línea de servicios; lista de turnos disponibles de hoy (`FlatList`, uno por fila, tocable) |
| A5 | Confirmar Reserva (mobile) | A | `apps/mobile/src/screens/ConfirmarReservaScreen.tsx` | Título "Confirmar reserva"; botón "Confirmar" (o spinner); botón "Cancelar"; tras éxito: mensaje "¡Reserva confirmada!" + botón "Contactar al local por WhatsApp" + link "Volver al mapa" |
| B1 | Login (web) | B | `apps/web/src/app/login/page.tsx` | Card centrada; input teléfono/email; input password; mensaje de error; botón "Ingresar" (deshabilitado + texto "Ingresando..." mientras carga) |
| B2 | Dashboard (web) | B | `apps/web/src/app/propietario/dashboard/page.tsx` | 3 tarjetas `Stat` (Reservas hoy con comparación vs. ayer, Ocupación hoy `x/y`, Ingresos estimados hoy en COP); panel de notificaciones WhatsApp (enviadas/fallidas) |
| B3 | Mis Locales (web) | B | `apps/web/src/app/propietario/locales/page.tsx` | Botón "+ Nuevo local"; lista de tarjetas por local con nombre, dirección, badge de estado de aprobación (pendiente/aprobado/rechazado); links "Canchas →" y "Enlace y QR →" (este último solo si `estadoAprobacion === 'aprobado'`) |
| B4 | Canchas del Local (web) | B | `apps/web/src/app/propietario/locales/[id]/canchas/page.tsx` | Lista de tarjetas por cancha con tipo de deporte y link "Ver turnos →" |
| B5 | Turnos de la Cancha (web) | B | `apps/web/src/app/propietario/locales/[id]/canchas/[canchaId]/turnos/page.tsx` | Selector de fecha (`input type=date`); grilla de turnos con 3 estilos visuales (disponible/reservado/bloqueado); modal "Bloquear horario manualmente" con chips de motivo sugerido + input libre + botones Cancelar/Bloquear; botón "Liberar" sobre turnos bloqueados |
| B6 | Enlace y QR (web) | B | `apps/web/src/app/propietario/locales/[id]/enlace/page.tsx` | Input readonly con el enlace público + botón "Copiar"/"Copiado"; `<canvas>` con QR generado client-side + botón "Descargar QR"; panel "Desempeño (últimos 30 días)" con visitas y reservas atribuidas |
| C1 | Página pública de Local | C | `apps/web/src/app/local/[id]/page.tsx` | Header "SpotBook"; nombre y dirección; carrusel de fotos; chips de servicios; botón "Contactar por WhatsApp"; por cancha, lista de horarios disponibles de hoy o "Sin horarios disponibles hoy" |

### 1.2 Matriz de estados de interfaz por pantalla

Convención: **Default** = primer render antes de cualquier dato remoto; **Loading** = esperando respuesta de red;
**Empty** = respuesta exitosa pero sin datos relevantes; **Error** = respuesta no-2xx o excepción de red;
**Success** = respuesta exitosa con datos, camino feliz.

| Pantalla | Default | Loading | Empty | Error | Success |
|---|---|---|---|---|---|
| A1 Login | Formulario vacío, botón habilitado solo si ambos campos tienen valor | `ActivityIndicator` reemplaza el botón | N/A (no aplica) | Texto rojo "No pudimos iniciar sesión. Verifica tus datos e intenta de nuevo." bajo el formulario | Navega a A3 (Mapa) con tokens guardados en sesión |
| A2 Registro | Formulario vacío | Botón en estado de envío | N/A | Mensaje de error bajo el formulario (p. ej. teléfono duplicado) | Navega a A1 o A3 según flujo, sesión iniciada |
| A3 Mapa | Placeholder mientras se obtiene ubicación GPS ("Obteniendo ubicación...") | `ActivityIndicator` sobre el mapa mientras se buscan canchas | Texto flotante "No hay canchas disponibles con este filtro." sin markers | Pantalla centrada con mensaje (p. ej. "Se necesita permiso de ubicación para buscar canchas cercanas.") | Mapa con un `Marker` por cancha encontrada, tocable |
| A4 Detalle de Local | N/A (carga inmediata al entrar) | `ActivityIndicator` centrado | `FlatList` con `ListEmptyComponent` "No hay turnos disponibles hoy." | Mensaje de error + link "Volver al mapa" (incluye 404 "Local no encontrado") | Nombre, dirección, servicios y lista de turnos disponibles tocables |
| A5 Confirmar Reserva | Título + botones "Confirmar"/"Cancelar" | `ActivityIndicator` reemplaza el botón "Confirmar" | N/A | Texto rojo con el mensaje de error bajo el título; si es 401, se fuerza `onSesionExpirada()` (vuelta a A1) sin mostrar mensaje | Mensaje "¡Reserva confirmada!" + botón WhatsApp + link volver |
| B1 Login (web) | Formulario vacío | Botón deshabilitado con texto "Ingresando..." | N/A | Texto rojo bajo el formulario con el mensaje de error | Redirige a B3 (o `/admin/locales` si `usuario.rol === 'superadmin'`) |
| B2 Dashboard | N/A (fetch inmediato) | "Cargando..." | "Todavía no hay reservas ni turnos hoy para tus locales." (cuando las 6 métricas dan 0) | Texto rojo con el mensaje de error, sin tarjetas | 3 tarjetas + panel de notificaciones con datos |
| B3 Mis Locales | N/A (fetch inmediato) | "Cargando..." | "Todavía no tienes locales registrados." | Texto rojo con el mensaje de error | Lista de tarjetas de local con badges y links |
| B4 Canchas del Local | N/A (fetch inmediato) | "Cargando..." | "Este local todavía no tiene canchas registradas." | Texto rojo con el mensaje de error | Lista de tarjetas de cancha con link "Ver turnos →" |
| B5 Turnos de la Cancha | Fecha = hoy (America/Bogota) preseleccionada | "Cargando..." | "No hay turnos configurados para esta fecha." | Texto rojo con el mensaje de error (p. ej. al fallar el bloqueo/liberación, sin cerrar el modal) | Grilla de turnos coloreada por estado; modal funcional |
| B6 Enlace y QR | Input de enlace vacío hasta computar la URL; canvas vacío | "Cargando..." solo en el panel de métricas | "Todavía no hay visitas registradas para este enlace." (métricas en 0) | Métricas caen a `{visitas30d: 0, reservasAtribuidas30d: 0}` silenciosamente ante error (no hay estado de error visible) | Enlace copiable + QR renderizado + métricas con datos |
| C1 Público de Local | N/A (fetch inmediato) | "Cargando..." centrado | "Sin horarios disponibles hoy." por cancha; o "Este local todavía no tiene canchas registradas." | "Local no encontrado" + texto explicativo (incluye 404) | Detalle completo + CTA de WhatsApp + horarios de hoy por cancha |

## 2. Mocks y Contratos de Datos

### 2.1 Convenciones

- Base URL simulada: `http://localhost:3001` (mismo valor que `NEXT_PUBLIC_API_URL` / `EXPO_PUBLIC_API_URL` por
  defecto).
- Todas las respuestas de error siguen el formato por defecto de NestJS:
  `{ "statusCode": number, "message": string | string[], "error": string }`. El campo `message` es un array
  cuando proviene de `ZodValidationPipe` (uno o más errores de validación).
- Los endpoints protegidos requieren `Authorization: Bearer <accessToken>`; su ausencia o expiración produce
  `401`. Un rol incorrecto (p. ej. jugador llamando un endpoint de propietario, o propietario accediendo a un
  recurso de otro propietario) produce `403`.
- Cada mock se identifica con un nombre en `MAYÚSCULAS_CON_GUION_BAJO` para referenciarlo desde los escenarios
  Gherkin de la sección 3.

### 2.2 `POST /auth/login`

```json
// MOCK_LOGIN_OK (200) — usado en A1 y B1
{
  "usuario": {
    "id": "b6a1f0d0-1111-4a11-9a11-000000000001",
    "rol": "jugador",
    "nombre": "Camila Ríos",
    "telefono": "+573000000001",
    "email": "camila@example.com",
    "createdAt": "2026-01-15T10:00:00.000Z"
  },
  "accessToken": "mock.access.token.jugador",
  "refreshToken": "mock.refresh.token.jugador"
}
```

```json
// MOCK_LOGIN_401 (401) — credenciales inválidas
{
  "statusCode": 401,
  "message": "Credenciales inválidas",
  "error": "Unauthorized"
}
```

```json
// MOCK_LOGIN_400 (400) — payload inválido (p. ej. identificador vacío)
{
  "statusCode": 400,
  "message": ["identificador: String must contain at least 1 character(s)"],
  "error": "Bad Request"
}
```

```json
// MOCK_LOGIN_500 (500) — falla inesperada del servidor
{
  "statusCode": 500,
  "message": "Internal server error",
  "error": "Internal Server Error"
}
```

### 2.3 `GET /canchas/search` (Mapa, A3)

```json
// MOCK_BUSCAR_CANCHAS_OK (200)
[
  {
    "id": "c1a00000-0000-0000-0000-000000000001",
    "localId": "1a000000-0000-0000-0000-000000000001",
    "tipoDeporte": "futbol_5",
    "tarifaDiurna": 80000,
    "tarifaNocturna": 100000,
    "local": {
      "id": "1a000000-0000-0000-0000-000000000001",
      "nombre": "Cancha El Bosque",
      "direccionTexto": "Cra 45 # 12-30, Bogotá",
      "lat": 4.65,
      "lng": -74.05
    },
    "distanciaKm": 1.2
  }
]
```

```json
// MOCK_BUSCAR_CANCHAS_EMPTY (200) — sin resultados en el radio/filtro elegido
[]
```

```json
// MOCK_BUSCAR_CANCHAS_400 (400) — coordenadas fuera de rango
{
  "statusCode": 400,
  "message": ["lat: Number must be less than or equal to 90"],
  "error": "Bad Request"
}
```

### 2.4 `GET /locales/:id` (Detalle de Local — jugador A4 y público C1)

```json
// MOCK_LOCAL_DETALLE_OK (200)
{
  "id": "1a000000-0000-0000-0000-000000000001",
  "nombre": "Cancha El Bosque",
  "direccionTexto": "Cra 45 # 12-30, Bogotá",
  "fotos": [
    { "id": "f1000000-0000-0000-0000-000000000001", "url": "https://picsum.photos/seed/bosque1/480/320", "orden": 0 }
  ],
  "servicios": ["iluminacion_nocturna", "parqueadero"],
  "canchas": [
    { "id": "c1a00000-0000-0000-0000-000000000001", "tipoDeporte": "futbol_5", "tarifaDiurna": "80000", "tarifaNocturna": "100000" }
  ],
  "whatsappContacto": "https://wa.me/573000000000?text=Hola%2C%20vi%20tu%20local%20Cancha%20El%20Bosque%20en%20SpotBook%20y%20quiero%20consultar%20disponibilidad."
}
```

```json
// MOCK_LOCAL_DETALLE_404 (404) — local no existe o no está aprobado
{
  "statusCode": 404,
  "message": "Local no encontrado",
  "error": "Not Found"
}
```

```json
// MOCK_LOCAL_DETALLE_500 (500)
{
  "statusCode": 500,
  "message": "Internal server error",
  "error": "Internal Server Error"
}
```

### 2.5 `GET /canchas/:id/turnos?fecha=YYYY-MM-DD` (turnos por cancha, reusado en A4, B5, C1)

```json
// MOCK_TURNOS_OK (200) — vista jugador/público (sin motivoBloqueo)
[
  { "id": "t0000000-0000-0000-0000-000000000001", "horaInicio": "08:00:00", "duracionMinutos": 60, "estado": "disponible" },
  { "id": "t0000000-0000-0000-0000-000000000002", "horaInicio": "09:00:00", "duracionMinutos": 60, "estado": "reservado" },
  { "id": "t0000000-0000-0000-0000-000000000003", "horaInicio": "10:00:00", "duracionMinutos": 60, "estado": "bloqueado" }
]
```

```json
// MOCK_TURNOS_PROPIETARIO_OK (200) — vista propietario (incluye motivoBloqueo)
[
  { "id": "t0000000-0000-0000-0000-000000000001", "horaInicio": "08:00:00", "duracionMinutos": 60, "estado": "disponible", "motivoBloqueo": null },
  { "id": "t0000000-0000-0000-0000-000000000002", "horaInicio": "09:00:00", "duracionMinutos": 60, "estado": "reservado", "motivoBloqueo": null },
  { "id": "t0000000-0000-0000-0000-000000000003", "horaInicio": "10:00:00", "duracionMinutos": 60, "estado": "bloqueado", "motivoBloqueo": "Mantenimiento" }
]
```

```json
// MOCK_TURNOS_EMPTY (200) — sin turnos configurados para esa fecha
[]
```

```json
// MOCK_TURNOS_400 (400) — fecha con formato inválido
{
  "statusCode": 400,
  "message": ["fecha: formato YYYY-MM-DD"],
  "error": "Bad Request"
}
```

### 2.6 `POST /reservas` (Confirmar Reserva, A5)

```json
// MOCK_CREAR_RESERVA_OK (201)
{
  "reserva": {
    "id": "r0000000-0000-0000-0000-000000000001",
    "turnoId": "t0000000-0000-0000-0000-000000000001",
    "jugadorId": "b6a1f0d0-1111-4a11-9a11-000000000001",
    "estado": "confirmada",
    "createdAt": "2026-09-04T13:00:00.000Z"
  },
  "whatsappLink": "https://wa.me/573000000000?text=Hola%2C%20confirm%C3%A9%20mi%20reserva%20en%20SpotBook."
}
```

```json
// MOCK_CREAR_RESERVA_409 (409) — el turno ya no está disponible (carrera con otro jugador o con un bloqueo)
{
  "statusCode": 409,
  "message": "El turno ya no está disponible",
  "error": "Conflict"
}
```

```json
// MOCK_CREAR_RESERVA_401 (401) — accessToken expirado y refreshToken también expirado
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

```json
// MOCK_CREAR_RESERVA_500 (500)
{
  "statusCode": 500,
  "message": "Internal server error",
  "error": "Internal Server Error"
}
```

### 2.7 `GET /propietario/dashboard` (Dashboard, B2)

```json
// MOCK_DASHBOARD_OK (200)
{
  "reservasHoy": 5,
  "reservasAyer": 3,
  "turnosReservadosHoy": 5,
  "turnosTotalHoy": 12,
  "ingresosEstimadosHoy": 400000,
  "notificacionesEnviadas": 5,
  "notificacionesFallidas": 1
}
```

```json
// MOCK_DASHBOARD_EMPTY (200) — todas las métricas en 0, dispara el estado Empty de B2
{
  "reservasHoy": 0,
  "reservasAyer": 0,
  "turnosReservadosHoy": 0,
  "turnosTotalHoy": 0,
  "ingresosEstimadosHoy": 0,
  "notificacionesEnviadas": 0,
  "notificacionesFallidas": 0
}
```

```json
// MOCK_DASHBOARD_403 (403) — rol distinto de propietario
{
  "statusCode": 403,
  "message": "Forbidden resource",
  "error": "Forbidden"
}
```

### 2.8 `GET /locales/me` (Mis Locales, B3)

```json
// MOCK_MIS_LOCALES_OK (200)
[
  {
    "id": "1a000000-0000-0000-0000-000000000001",
    "nombre": "Cancha El Bosque",
    "direccionTexto": "Cra 45 # 12-30, Bogotá",
    "estadoAprobacion": "aprobado",
    "lat": 4.65,
    "lng": -74.05
  },
  {
    "id": "1a000000-0000-0000-0000-000000000002",
    "nombre": "Polideportivo Norte",
    "direccionTexto": "Calle 170 # 20-10, Bogotá",
    "estadoAprobacion": "pendiente",
    "lat": 4.75,
    "lng": -74.04
  }
]
```

```json
// MOCK_MIS_LOCALES_EMPTY (200)
[]
```

### 2.9 `GET /locales/:id/canchas` (Canchas del Local, B4)

```json
// MOCK_CANCHAS_LOCAL_OK (200)
[
  { "id": "c1a00000-0000-0000-0000-000000000001", "localId": "1a000000-0000-0000-0000-000000000001", "tipoDeporte": "futbol_5", "tarifaDiurna": "80000", "tarifaNocturna": "100000" }
]
```

```json
// MOCK_CANCHAS_LOCAL_403 (403) — local pertenece a otro propietario
{
  "statusCode": 403,
  "message": "Forbidden resource",
  "error": "Forbidden"
}
```

### 2.10 `POST /canchas/:id/turnos/bloqueo` (Bloquear turno, B5)

```json
// MOCK_BLOQUEAR_OK (201)
{
  "id": "t0000000-0000-0000-0000-000000000001",
  "canchaId": "c1a00000-0000-0000-0000-000000000001",
  "fecha": "2026-09-04",
  "horaInicio": "08:00",
  "duracionMinutos": 60,
  "estado": "bloqueado",
  "motivoBloqueo": "Mantenimiento"
}
```

```json
// MOCK_BLOQUEAR_409 (409) — el turno ya está reservado o ya bloqueado
{
  "statusCode": 409,
  "message": "El turno ya no está disponible",
  "error": "Conflict"
}
```

```json
// MOCK_BLOQUEAR_400 (400) — horaInicio con formato inválido (regresión del bug corregido en 006, ver research.md)
{
  "statusCode": 400,
  "message": ["horaInicio: Invalid"],
  "error": "Bad Request"
}
```

### 2.11 `DELETE /canchas/:id/turnos/:turnoId/bloqueo` (Liberar turno, B5)

```json
// MOCK_LIBERAR_OK (200)
{
  "id": "t0000000-0000-0000-0000-000000000001",
  "canchaId": "c1a00000-0000-0000-0000-000000000001",
  "fecha": "2026-09-04",
  "horaInicio": "08:00",
  "duracionMinutos": 60,
  "estado": "disponible",
  "motivoBloqueo": null
}
```

```json
// MOCK_LIBERAR_409 (409) — el turno ya no está bloqueado (liberado o tomado por otra acción concurrente)
{
  "statusCode": 409,
  "message": "El turno no está bloqueado",
  "error": "Conflict"
}
```

### 2.12 `POST /locales/:id/visitas` y `GET /locales/:id/metricas-enlace` (C1 y B6)

```json
// MOCK_REGISTRAR_VISITA_OK (201)
{ "id": "v0000000-0000-0000-0000-000000000001" }
```

```json
// MOCK_METRICAS_ENLACE_OK (200)
{ "visitas30d": 42, "reservasAtribuidas30d": 7 }
```

```json
// MOCK_METRICAS_ENLACE_EMPTY (200)
{ "visitas30d": 0, "reservasAtribuidas30d": 0 }
```

## 3. Escenarios de Validación (Gherkin)

### 3.1 Flujo A — Jugador (mobile)

```gherkin
Feature: Login y búsqueda de canchas (mobile)

  Background:
    Given la app mobile arranca sin sesión guardada
    And se muestra la pantalla A1 Login

  Scenario: Login exitoso navega al mapa
    Given el endpoint POST /auth/login responde MOCK_LOGIN_OK
    When la jugadora completa teléfono y contraseña y toca "Iniciar sesión"
    Then se muestra el estado Loading de A1 (ActivityIndicator en lugar del botón)
    And al resolver la promesa se navega a la pantalla A3 Mapa
    And el accessToken y refreshToken de MOCK_LOGIN_OK quedan guardados en el almacenamiento de sesión del dispositivo

  Scenario: Login con credenciales inválidas permanece en la pantalla
    Given el endpoint POST /auth/login responde MOCK_LOGIN_401
    When la jugadora completa teléfono y contraseña y toca "Iniciar sesión"
    Then se muestra el texto "No pudimos iniciar sesión. Verifica tus datos e intenta de nuevo."
    And la pantalla sigue siendo A1 Login
    And no se guarda ningún token en el almacenamiento de sesión

  Scenario: Buscar canchas por deporte filtra los resultados en el mapa
    Given la jugadora está en A3 Mapa con MOCK_BUSCAR_CANCHAS_OK
    And ya se ve un Marker para "Cancha El Bosque"
    When la jugadora toca el chip "futbol_5"
    Then se dispara una nueva llamada a GET /canchas/search con deporte=futbol_5
    And mientras la respuesta está pendiente se muestra el overlay de Loading sobre el mapa
    And al resolver, el mapa muestra un Marker por cada cancha de MOCK_BUSCAR_CANCHAS_OK

  Scenario: Tocar un marker navega al detalle del local
    Given la jugadora está en A3 Mapa con al menos un Marker visible
    And GET /locales/:id responde MOCK_LOCAL_DETALLE_OK para ese local
    And GET /canchas/:id/turnos responde MOCK_TURNOS_OK para su primera cancha
    When la jugadora toca el Marker de "Cancha El Bosque"
    Then se navega a la pantalla A4 Detalle de Local
    And se muestran los turnos con estado "disponible" de MOCK_TURNOS_OK como filas tocables

  Scenario: Confirmar una reserva exitosamente
    Given la jugadora está en A4 Detalle de Local viendo un turno disponible
    And POST /reservas responde MOCK_CREAR_RESERVA_OK
    When la jugadora toca ese turno y luego toca "Confirmar" en A5
    Then se muestra el estado Loading (ActivityIndicator en lugar del botón "Confirmar")
    And al resolver se muestra el mensaje "¡Reserva confirmada!" con el botón "Contactar al local por WhatsApp"
    And el link de ese botón coincide con whatsappLink de MOCK_CREAR_RESERVA_OK

  Scenario: Confirmar una reserva sobre un turno que ya no está disponible
    Given la jugadora está en A5 Confirmar Reserva
    And POST /reservas responde MOCK_CREAR_RESERVA_409
    When la jugadora toca "Confirmar"
    Then se muestra el mensaje de error de MOCK_CREAR_RESERVA_409 bajo el título
    And la pantalla permanece en A5, sin navegar

  Scenario: Sesión expirada durante la confirmación de reserva fuerza logout
    Given la jugadora está en A5 Confirmar Reserva
    And POST /reservas responde MOCK_CREAR_RESERVA_401
    When la jugadora toca "Confirmar"
    Then no se muestra ningún mensaje de error genérico
    And se navega directamente a A1 Login (onSesionExpirada)
```

### 3.2 Flujo B — Propietario (web)

```gherkin
Feature: Gestión de canchas y bloqueo de turnos (web propietario)

  Background:
    Given el navegador no tiene un accessToken guardado en localStorage
    And se visita "/login"

  Scenario: Login exitoso redirige a Mis Locales
    Given POST /auth/login responde MOCK_LOGIN_OK con usuario.rol = "propietario"
    When el propietario completa el formulario y envía
    Then el botón muestra el texto "Ingresando..." y queda deshabilitado
    And al resolver, el navegador redirige a "/propietario/locales"
    And accessToken queda guardado en localStorage bajo la clave "spotbook_access_token"

  Scenario: Login de un superadmin redirige al panel de administración
    Given POST /auth/login responde MOCK_LOGIN_OK con usuario.rol = "superadmin"
    When el usuario completa el formulario y envía
    Then el navegador redirige a "/admin/locales" en lugar de "/propietario/locales"

  Scenario: Mis Locales muestra el estado vacío cuando el propietario no tiene locales
    Given una sesión de propietario válida
    And GET /locales/me responde MOCK_MIS_LOCALES_EMPTY
    When se visita "/propietario/locales"
    Then se muestra el texto "Todavía no tienes locales registrados."
    And el link "Enlace y QR →" no se muestra para ningún local (no hay ninguno)

  Scenario: El link "Enlace y QR" solo aparece para locales aprobados
    Given GET /locales/me responde MOCK_MIS_LOCALES_OK (un local "aprobado" y otro "pendiente")
    When se visita "/propietario/locales"
    Then la tarjeta del local "aprobado" muestra el link "Enlace y QR →"
    And la tarjeta del local "pendiente" no muestra ese link

  Scenario: Ver la grilla de turnos de una cancha para hoy
    Given una sesión de propietario válida en "/propietario/locales/:id/canchas/:canchaId/turnos"
    And GET /canchas/:canchaId/turnos responde MOCK_TURNOS_PROPIETARIO_OK
    When la página termina de cargar
    Then se muestran 3 turnos con sus 3 estilos distintos (disponible/reservado/bloqueado)
    And el turno bloqueado muestra el texto "Mantenimiento" como motivoBloqueo
    And solo el turno bloqueado muestra el botón "Liberar"

  Scenario: Bloquear un turno disponible con un motivo sugerido
    Given la grilla de turnos muestra un turno "disponible" a las 08:00
    And POST /canchas/:id/turnos/bloqueo responde MOCK_BLOQUEAR_OK
    When el propietario toca el turno de las 08:00
    Then se abre el modal "Bloquear horario manualmente" con la fecha y hora del turno
    When el propietario toca el chip "Mantenimiento" y luego el botón "Bloquear"
    Then el modal se cierra
    And se vuelve a pedir GET /canchas/:id/turnos, ahora reflejando el turno como bloqueado

  Scenario: Intentar bloquear un turno que ya fue tomado (carrera con un jugador)
    Given el modal "Bloquear horario manualmente" está abierto para un turno
    And POST /canchas/:id/turnos/bloqueo responde MOCK_BLOQUEAR_409
    When el propietario toca "Bloquear"
    Then se muestra el mensaje de error de MOCK_BLOQUEAR_409 bajo el selector de fecha
    And el modal permanece abierto, sin perder el motivo ya escrito

  Scenario: Liberar un turno bloqueado
    Given la grilla muestra un turno "bloqueado"
    And DELETE /canchas/:id/turnos/:turnoId/bloqueo responde MOCK_LIBERAR_OK
    When el propietario toca "Liberar" sobre ese turno
    Then se vuelve a pedir GET /canchas/:id/turnos
    And el turno pasa a mostrarse con el estilo de "disponible"

  Scenario: Generar y descargar el QR del enlace público
    Given una sesión de propietario válida en "/propietario/locales/:id/enlace"
    And GET /locales/:id/metricas-enlace responde MOCK_METRICAS_ENLACE_OK
    When la página termina de cargar
    Then el input de enlace muestra "http://localhost:3000/local/:id"
    And el <canvas> contiene un QR generado a partir de ese mismo enlace (sin llamada de red adicional)
    And el panel de desempeño muestra "42" visitas y "7" reservas atribuidas
    When el propietario toca "Copiar"
    Then el texto del botón cambia temporalmente a "Copiado"
```

### 3.3 Flujo C — Visitante público (enlace/QR)

```gherkin
Feature: Página pública de un local vía enlace o QR

  Scenario: Un visitante sin sesión ve el detalle del local y sus horarios de hoy
    Given GET /locales/:id responde MOCK_LOCAL_DETALLE_OK
    And GET /canchas/:id/turnos responde MOCK_TURNOS_OK para cada cancha del local
    When se visita "/local/:id" sin ningún token en localStorage
    Then se muestra el nombre, dirección, fotos y chips de servicios del local
    And se muestra el botón "Contactar por WhatsApp" enlazando a whatsappContacto
    And se muestra el horario "08:00" como disponible para la cancha correspondiente

  Scenario: Registro de visita es "fire-and-forget" y no bloquea el render
    Given GET /locales/:id responde MOCK_LOCAL_DETALLE_OK
    And POST /locales/:id/visitas responde con un error 500 simulado
    When se visita "/local/:id"
    Then la página igual termina de renderizar el detalle del local con éxito
    And no se muestra ningún mensaje de error relacionado con el registro de la visita

  Scenario: Enlace a un local inexistente muestra la pantalla de no encontrado
    Given GET /locales/:id responde MOCK_LOCAL_DETALLE_404
    When se visita "/local/:id-invalido"
    Then se muestra el título "Local no encontrado"
    And se muestra el texto "Este enlace no corresponde a un local disponible en SpotBook."

  Scenario: Una cancha sin turnos disponibles hoy lo comunica explícitamente
    Given GET /locales/:id responde MOCK_LOCAL_DETALLE_OK con una única cancha
    And GET /canchas/:id/turnos para esa cancha responde con un array vacío (todos ocupados o sin configurar)
    When se visita "/local/:id"
    Then bajo el nombre de esa cancha se muestra "Sin horarios disponibles hoy."
```

## 4. Matriz de Cobertura de Casos Borde

| Categoría | Escenario | Comportamiento esperado | Mock / estado relacionado |
|---|---|---|---|
| Desconexión | El dispositivo pierde conectividad justo antes de tocar "Iniciar sesión" (A1) | `fetch` rechaza con `TypeError: Network request failed`; se muestra el mismo texto de error que MOCK_LOGIN_401 (la UI no distingue error de red de credenciales inválidas) | Simular rechazo de la promesa de `fetch`, sin respuesta HTTP |
| Desconexión | Se pierde conexión mientras se está en A3 Mapa buscando canchas | Se limpia el overlay de Loading; no se muestra ningún Marker; no hay mensaje de error visible en pantalla (gap de UX a documentar, ver Assumptions) | Simular rechazo de `api.buscarCanchas` |
| Latencia simulada | GET /locales/:id tarda 5s en responder (A4 / C1) | El estado Loading (`ActivityIndicator` / "Cargando...") permanece visible todo ese tiempo, sin timeout ni mensaje intermedio | MOCK_LOCAL_DETALLE_OK con delay artificial de 5000ms |
| Latencia simulada | POST /reservas tarda en responder mientras el jugador re-toca "Confirmar" varias veces (A5) | El botón "Confirmar" debe quedar oculto/deshabilitado durante el Loading para evitar una doble reserva del mismo turno | MOCK_CREAR_RESERVA_OK con delay; verificar que solo se emite una request |
| Formulario inválido | Login con teléfono/email vacío (A1, B1) | El botón permanece deshabilitado (mobile) o el `required` del input bloquea el submit (web); no se llega a llamar POST /auth/login | Sin mock necesario — validación puramente de cliente |
| Formulario inválido | Bloquear un turno con un motivo de más de la longitud permitida por el backend | El backend simulado responde MOCK_BLOQUEAR_400; el modal muestra el mensaje de error y permanece abierto con el texto ya escrito | MOCK_BLOQUEAR_400 |
| Formulario inválido | Fecha manualmente editada a un formato fuera de rango en el selector de B5 | GET /canchas/:id/turnos responde MOCK_TURNOS_400; se muestra el mensaje de error en lugar de la grilla | MOCK_TURNOS_400 |
| Sesión / storage | accessToken expira entre pantallas del flujo B (web) | La siguiente llamada protegida responde 401; `request()` de `apps/web/src/lib/api.ts` lanza `Error` con el mensaje del backend; la pantalla debe interceptarlo y redirigir a "/login" (gap a verificar durante la implementación de mocks, ver Assumptions) | Respuesta 401 genérica en cualquier endpoint de B |
| Sesión / storage | refreshToken también expiró durante una reserva en curso (A5, mobile) | Se navega a A1 Login sin mostrar mensaje de error, según el manejo ya implementado en `ConfirmarReservaScreen.tsx` | MOCK_CREAR_RESERVA_401 |
| Sesión / storage | El propietario recarga "/propietario/dashboard" con localStorage limpiado manualmente | `getToken()` devuelve `null`; la request sale sin header `Authorization`; el backend simulado responde 401; debe redirigir a "/login" (mismo gap que el punto anterior) | Ausencia de token + 401 |
| Multi-tenant | Un propietario intenta ver canchas de un local que no le pertenece (B4) editando la URL manualmente | GET /locales/:id/canchas responde 403; se muestra el mensaje de error genérico en lugar de la lista de canchas | MOCK_CANCHAS_LOCAL_403 |
| Concurrencia | Un jugador reserva un turno justo cuando el propietario intenta bloquearlo (B5) | POST /canchas/:id/turnos/bloqueo responde 409; el modal muestra el error sin cerrarse, permitiendo elegir otro turno | MOCK_BLOQUEAR_409 |
| Concurrencia | Se intenta liberar un turno que otra pestaña ya liberó (B5) | DELETE .../bloqueo responde 409; se muestra el mensaje de error; tras refrescar, el turno ya aparece como disponible | MOCK_LIBERAR_409 |
| Reactividad ante mocks | Cambiar el filtro de deporte en A3 dos veces seguidas antes de que la primera respuesta llegue | Solo el resultado de la última request filtrada debe reflejarse en el mapa (evitar condición de carrera "respuesta vieja llega después") | Dos mocks de MOCK_BUSCAR_CANCHAS_OK con distinto contenido y distinto delay |
| Reactividad ante mocks | Cambiar la fecha en B5 mientras la grilla anterior seguía cargando | La grilla debe reflejar los turnos de la fecha finalmente seleccionada, no una mezcla de ambas respuestas | Dos mocks de MOCK_TURNOS_PROPIETARIO_OK con distinto delay |
| Errores 5xx | Cualquier GET del flujo B devuelve 500 | Se muestra el texto de error genérico ("Error 500" o el `message` del body) en lugar del contenido esperado, sin romper el layout de la página | Respuesta 500 genérica |

## Assumptions

- Los mocks descritos en la sección 2 son fixtures estáticas (no requieren un servidor mock real); pueden
  implementarse con la librería de testing ya elegida en `apps/web` y `apps/mobile` durante la planificación
  técnica (`/speckit-plan`), sin necesidad de definirla aquí.
- El campo `estado` de `PropietarioDashboard` (B2) considera "Empty" cuando las 6 métricas numéricas dan 0
  simultáneamente, replicando exactamente la condición `sinDatos` ya implementada en
  `apps/web/src/app/propietario/dashboard/page.tsx`.
- Dos comportamientos de manejo de sesión quedan señalados como **gaps de UX a confirmar durante la
  implementación** (no bugs de esta especificación, sino preguntas abiertas que los escenarios de la sección 4
  deben responder empíricamente): (1) qué pasa en el flujo web cuando una request protegida recibe 401 fuera del
  login — hoy no hay un interceptor global que redirija a `/login`; (2) qué mensaje ve el jugador en A3 Mapa si
  `buscarCanchas` falla por desconexión, ya que hoy solo se setea `error` a partir del mensaje de la excepción,
  sin un texto dedicado a "sin conexión".
- No se incluyen mocks para los endpoints de `admin/*`, alta/edición de local, servicios, fotos o solicitudes de
  cancelación por estar fuera de alcance (ver `Fuera de alcance`); pueden agregarse como una extensión de esta
  misma especificación si se decide ampliar la cobertura.
- Los valores de fecha/hora en los mocks usan la zona horaria `America/Bogota`, consistente con
  `fechaHoyBogota()` usado en `apps/web/src/app/propietario/locales/[id]/canchas/[canchaId]/turnos/page.tsx` y
  `apps/web/src/app/local/[id]/page.tsx`.
