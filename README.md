# SpotBook

Plataforma multi-tenant de reserva de canchas sintéticas (fútbol y voleibol) con tres
módulos: **Jugador** (búsqueda geoespacial y reserva de turnos), **Propietario** (alta y
administración de locales/canchas) y **SuperAdmin** (aprobación de locales y analíticas).
El pago se coordina directamente entre jugador y propietario (efectivo o transferencia);
la confirmación de la reserva se comparte hoy por un enlace de WhatsApp pre-llenado.

Este archivo es el centro de comando del proyecto: qué es, con qué está hecho, qué falta y
en qué estado está cada pieza ahora mismo. Para el diseño técnico ver
[ARCHITECTURE.md](ARCHITECTURE.md); para las reglas de desarrollo obligatorias ver
[.specify/memory/constitution.md](.specify/memory/constitution.md).

> **Estado en una línea**: MVP (Jugador/Propietario/SuperAdmin) + Tailwind/NativeWind +
> Swagger + Docker dev/prod + notificaciones automáticas por WhatsApp (Meta Cloud API) +
> login móvil con sesión persistente + dashboard de métricas del Propietario + enlace
> público/QR por local + bloqueo manual de turnos desde el panel + suite de validación de UI con
> mocks/Gherkin (27 escenarios, `specs/007-validacion-flujo-mocks/`) + paridad de diseño con el
> prototipo interactivo (precio/checkout en mobile, sidebar y agenda visual en el panel
> Propietario, datos semilla de Florencia, Caquetá — `specs/008-paridad-diseno-mockup/`) +
> panel SuperAdmin con paridad de menú frente al de Propietario (Propietarios/Locales/Reservas,
> control de la agenda de cualquier propietario) y agenda ampliada y configurable (rango horario
> generable bajo demanda, ya no solo los 5 turnos puntuales del seed inicial), todo
> implementado — salvo cuatro verificaciones manuales pendientes: el envío real a un WhatsApp
> (credenciales de Meta, ver
> [Próxima sesión](#próxima-sesión-verificar-el-envío-real-de-whatsapp)), el render de la UI
> móvil en un dispositivo real (ver
> [Próxima sesión](#próxima-sesión-verificar-el-login-móvil-con-expo-go)), el hilo real de
> atribución del enlace público vía deep link a la app móvil (ver
> [Próxima sesión](#próxima-sesión-verificar-la-atribución-del-enlace-público-vía-deep-link)), y
> la verificación visual de las pantallas mobile nuevas/editadas de `008` (mismo bloqueo de
> entorno: sin simulador/dispositivo Expo disponible).

## Tecnologías

- **Mobile (Jugador)**: Expo + React Native, `react-native-maps`, `expo-location`,
  `expo-secure-store` (sesión persistente)
- **Web (Propietario / SuperAdmin / Landing)**: Next.js 14 (App Router)
- **API**: NestJS + Drizzle ORM
- **Base de datos**: PostgreSQL 16 + PostGIS 3.4 (Docker)
- **Tipos y validación compartidos**: Zod (`packages/shared-types`)
- **Auth**: JWT (access + refresh) + `argon2`
- **Estilos**: Tailwind CSS (web) y NativeWind (mobile) — paleta de marca (Principio X)
- **Documentación de API**: Swagger/OpenAPI vía `@nestjs/swagger`, en `/api/docs`
- **Notificaciones**: enlace `wa.me` (manual, sigue activo) + envío automático por WhatsApp
  Business Platform vía Meta Cloud API (`specs/002-notificaciones-whatsapp/`) — implementado
  y verificado, salvo el envío real a un número de WhatsApp (*pendiente de credenciales*)

Detalle y justificación de cada elección en [ARCHITECTURE.md](ARCHITECTURE.md) y
[research.md](specs/001-sistema-reservas/research.md).

## Quickstart

```bash
npm install
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev:backend   # http://localhost:3001
npm run dev:web       # http://localhost:3000
npm run dev:mobile    # Expo Go
```

Walkthrough completo end-to-end (con datos sembrados) en
[quickstart.md](specs/001-sistema-reservas/quickstart.md).

## Docker

Dos stacks Compose independientes (proyectos Compose distintos — no interfieren entre sí
aunque corran a la vez), en rangos de puerto distintos:

| | Web | Backend | Postgres | Comando |
|---|---|---|---|---|
| Desarrollo | 3000 | 3001 | 5401 | `docker compose --profile full up -d` |
| Producción | 4000 | 4001 | 5402 | `docker compose -f docker-compose.prod.yml up -d --build` |

`docker compose up -d` (sin `--profile full`) sigue levantando **solo Postgres**, igual que
antes — backend/web dev sin ese profile activo se corren nativos (`npm run dev:*`); usa uno
u otro, no ambos a la vez sobre el mismo puerto. Producción requiere un `.env` junto a
`docker-compose.prod.yml` con `POSTGRES_PASSWORD`, `JWT_ACCESS_SECRET` y
`JWT_REFRESH_SECRET` reales (no se commitea; el archivo falla explícitamente si faltan).
Detalle en [ARCHITECTURE.md](ARCHITECTURE.md).

## Roadmap

### Diseño
- [x] Documento técnico y plan de desarrollo (`docs/`)
- [x] Prototipo interactivo web/mobile (`docs/SpotBook_ Prototipo interactivo/`)
- [x] Constitución del proyecto ratificada (v1.1.0)
- [x] Tokens de diseño del prototipo aplicados vía Tailwind (Principio X)

### Backend y API
- [x] Monorepo npm workspaces, TypeScript estricto
- [x] PostgreSQL 16 + PostGIS 3.4 (Docker) y schema Drizzle completo
- [x] Auth JWT (access + refresh) con `argon2`
- [x] Guards de rol y aislamiento multi-tenant por recurso
- [x] Endpoints Jugador (búsqueda geoespacial, turnos, reservas, cancelaciones)
- [x] Endpoints Propietario (locales, fotos, servicios, canchas, bloqueos, cancelaciones)
- [x] Endpoints SuperAdmin (aprobación de locales, analíticas)
- [x] Rate limiting (`@nestjs/throttler`) + `helmet`
- [x] Documentación Swagger/OpenAPI en todos los endpoints (26 endpoints, `/api/docs`)
- [x] Enlace público del local (`GET /locales/:id` con `whatsappContacto`), registro de visitas
      y métricas del enlace, atribución opcional de reservas (`specs/005-enlace-publico-qr/`)
- [x] Listar canchas de un local propio y revertir un bloqueo manual de turno
      (`specs/006-bloqueo-turnos-panel/`)
- [x] Búsqueda de canchas por texto libre (`q` en `GET /canchas/search`), campos de contacto de
      un local (ciudad, WhatsApp directo, correo, Instagram, Facebook) editables vía
      `PATCH /locales/:id` y visibles en el enlace público, y reservas propias con contacto del
      jugador (`GET /reservas/me` y `GET /propietario/reservas`, nuevo) —
      `specs/008-paridad-diseno-mockup/`
- [x] Agenda ampliada y configurable: `POST /canchas/:id/turnos/generar` (propietario) genera los
      turnos "disponible" que falten en un rango horario de un día (ej. 06:00-22:00 cada 60 min),
      en vez de depender solo de los slots puntuales que deja el seed
- [x] Endpoints SuperAdmin nuevos, con paridad y más control que el panel Propietario:
      `GET /admin/propietarios` (conteos de locales/canchas/reservas por propietario),
      `GET /admin/locales` sin filtro (antes solo pendientes) más `propietarioId`,
      `GET /admin/locales/:id/canchas`, `GET /admin/reservas` (global, con propietario) y
      `POST/DELETE /admin/canchas/:id/turnos/...` (generar/bloquear/liberar la agenda de
      cualquier cancha de cualquier propietario, sin el aislamiento por dueño del propietario)

### Frontend Admin (Web)
- [x] Landing SEO pública
- [x] Panel Propietario: "Mis locales", alta de local, solicitudes de cancelación (con local,
      fecha, hora y jugador)
- [x] Panel Propietario: Dashboard de métricas (reservas hoy/ayer, ocupación, ingresos
      estimados, notificaciones WhatsApp — `specs/004-dashboard-propietario/`)
- [x] Panel Propietario: enlace público, QR descargable y métricas de visitas/reservas
      atribuidas por local (`specs/005-enlace-publico-qr/`)
- [x] Panel Propietario: lista de canchas por local, vista de turnos del día con bloqueo
      manual (motivos sugeridos) y reversión de un bloqueo (`specs/006-bloqueo-turnos-panel/`)
- [x] Página pública sin sesión por local (`/local/:id`) con horarios en vivo y CTA de
      WhatsApp (`specs/005-enlace-publico-qr/`)
- [x] Panel SuperAdmin: locales pendientes, analíticas
- [x] Retrofit a Tailwind CSS
- [x] Panel Propietario con sidebar oscuro de navegación (reemplaza la barra superior),
      "Gestión del local" para editar un local ya aprobado (nombre, dirección, ciudad, contacto),
      agenda visual del dashboard (canchas × horas, bloqueo directo desde ahí), vista de
      "Reservas" con contacto del jugador, y compartir directo + QR en SVG en "Enlace y QR"
      (`specs/008-paridad-diseno-mockup/`)
- [x] Panel SuperAdmin con paridad de menú frente al Propietario (mismo sidebar oscuro
      reutilizado vía `<Sidebar items subtitle>`) y más: "Propietarios" (lista con conteos y
      botón "Gestionar" hacia sus locales/agenda), "Locales" con pestañas de estado
      (pendientes/aprobados/rechazados/todos) y el nombre del propietario dueño, "Reservas"
      globales de todos los propietarios, y una agenda por propietario (mismo componente
      `<AgendaGrid>` del dashboard Propietario, reutilizado) con bloqueo/liberación y "Ampliar
      agenda" para cualquier cancha de cualquier propietario — antes el panel SuperAdmin solo
      tenía 2 pantallas (locales pendientes y analíticas)

### Mobile App (Jugador)
- [x] Login y registro con sesión persistente (`expo-secure-store`, renovación automática de
      token ante un 401, logout explícito — `specs/003-login-movil/`); el checkout de reserva
      exige sesión iniciada
- [x] Mapa interactivo con filtros por deporte
- [x] Detalle de local y selección de turno
- [x] Confirmación de reserva + apertura de WhatsApp
- [x] Retrofit a NativeWind
- [x] Navegación por pestañas (Inicio/Buscar/Reservas/Perfil), pantallas "Mis reservas" y
      "Perfil", búsqueda por texto y tarjetas de canchas cercanas en Explorar, fotos/precio/
      selector de fecha en el detalle del local, resumen y desglose de precio antes de confirmar
      una reserva, y selector de rol jugador/propietario al registrarse
      (`specs/008-paridad-diseno-mockup/`)

### Integración WhatsApp
- [x] Enlace `wa.me` pre-llenado (el jugador lo envía manualmente al confirmar) — sigue activo
      en paralelo, no se retira (Principio IX)
- [x] Proveedor decidido: Meta Cloud API directo (`specs/002-notificaciones-whatsapp/`)
- [x] Envío automático al propietario al confirmar una reserva — implementado y no bloquea la
      reserva si falla (verificado con reservas reales sin credenciales de Meta configuradas:
      sigue devolviendo `201`, el fallo queda auditable en `notificaciones_whatsapp`)
- [ ] Verificación en vivo del envío exitoso contra un WhatsApp real — necesita que el dueño
      del proyecto cree la app en Meta for Developers, ver
      [Próxima sesión](#próxima-sesión-verificar-el-envío-real-de-whatsapp)
- [ ] Número dedicado de producción (explícitamente no el personal) y plantilla aprobada por
      Meta

### Integridad de reservas y cancelación (`specs/009-integridad-reservas-cancelacion/`)
- [x] Un turno cancelado se puede volver a reservar; se rechazan turnos pasados, locales sin
      aprobar y solicitudes duplicadas o ya resueltas
- [x] El jugador solicita la cancelación desde "Mis reservas" en la app móvil
- [ ] Verificar esa pantalla en un dispositivo o emulador

Requiere la migración `0005` (`npm run db:migrate`). Pruebas al cierre: backend 34, web 20,
móvil 11. Las suites de UI usan paquetes compilados: antes de correrlas, `npm run build:packages`
y `npm run build -w packages/test-fixtures`.

### Gestión de un local ya creado (`specs/010-gestion-completa-local/`)
- [x] Editar tarifas, agregar canchas, cambiar servicios, agregar y eliminar fotos (por URL) y
      corregir la ubicación desde "Mis locales"

Las tarifas deben ser mayores que cero y las fotos, URLs `http(s)`. Pruebas al cierre: backend 42,
web 27, móvil 11.

### Reserva móvil completa (`specs/011-reserva-movil-completa/`)
- [x] Elegir cualquier cancha del local; llega preseleccionada la del filtro o el pin
- [x] WhatsApp, redes, correo y "Cómo llegar" desde el detalle
- [x] Un pin por local con el precio "desde"; la pestaña "Buscar" enfoca la búsqueda
- [x] La app y la página pública ya no ofrecen turnos de hoy que ya pasaron
- [ ] Verificar en dispositivo o emulador

Pruebas al cierre: backend 43, web 27, móvil 19.

### Acceso, sesión y panel en el teléfono (`specs/012-acceso-panel-web/`)
- [x] Cerrar sesión, renovación automática del token y rutas protegidas por rol
- [x] Registro de propietarios en `/registro`
- [x] Paneles usables desde 375 px, con menú plegable y foco visible

Las sesiones web abiertas antes de este cambio deben iniciar sesión de nuevo una vez.

### Nombre, superficie y medidas de cada cancha (`specs/013-catalogo-canchas/`)
- [x] El propietario los define en "Canchas"; todos son opcionales
- [x] El nombre se ve en agenda, reservas, app, página pública y WhatsApp
- [x] Sin nombre se usa el deporte, numerado si hay varias iguales ("Fútbol 5 · 2")
- [x] Pádel como deporte: alta, filtro del mapa y portada

Requiere aplicar la migración: `npm run db:migrate -w packages/database`.

### Testing
- [x] Suite Jest + Supertest en `apps/backend` — 24 tests (auth, jugador, propietario,
      superadmin, throttler), contra base de datos real aislada
- [x] Suite de validación de UI con mocks/Gherkin para `apps/web` (Playwright + `playwright-bdd`)
      y `apps/mobile` (Jest + `jest-cucumber` + React Native Testing Library) — 27 escenarios,
      datos simulados vía MSW en `packages/test-fixtures`, sin backend real ni emulador
      (`specs/007-validacion-flujo-mocks/`). Complementa, no reemplaza, la verificación real
      contra el backend levantado que exige el Principio III para features de negocio nuevas.
- [x] Los 24 tests e2e de `apps/backend` verificados sin regresión tras la migración de esquema
      y los endpoints nuevos/editados de `008-paridad-diseno-mockup` (`npm run test:e2e -w
      apps/backend`), corriendo también la migración nueva contra `canchas_test_db`.

### Despliegue
- [x] Imágenes Docker dev/prod para `apps/backend` y `apps/web` (multi-stage, puertos
      distintos — ver sección Docker arriba)
- [ ] CI/CD
- [ ] Hosting real (Vercel/Netlify, Render/Supabase/AWS, o las imágenes Docker de arriba
      en un host de contenedores — decisión pendiente)
- [ ] Publicación en Google Play Store y Apple App Store
- [ ] Fase 2 — pagos digitales (Bold/Wompi/MercadoPago): explícitamente fuera de alcance
      hasta que se decida abrirla

## Estado actual

**Hecho**: el MVP completo de las 3 historias de usuario (Jugador, Propietario,
SuperAdmin) está implementado y verificado de punta a punta — 50 tareas de
`specs/001-sistema-reservas/tasks.md` (T001-T050), más una suite de tests automatizados de
backend añadida después (24 tests). La constitución del proyecto se amplió a **v1.1.0**
para fijar como reglas obligatorias: SOLID/Clean Architecture/DRY, Tailwind CSS como único
sistema de estilos, documentación Swagger obligatoria, evolución hacia WhatsApp Business
API, e identidad visual basada en el prototipo.

Sobre esa base, se completó el **retrofit de Tailwind CSS (web) y NativeWind (mobile)**:
las 9 páginas de `apps/web` y las 4 pantallas de `apps/mobile` migraron de estilos inline /
`StyleSheet.create` genéricos (azul `#1d4ed8`) a la paleta de marca real del prototipo
(verde `#22c55e`/`#16a34a` sobre slate `#0f172a`/`#0b1220`). El panel Propietario/SuperAdmin
ganó un header oscuro compartido (`DashboardHeader`) con layout de doble tono, como pide el
Principio X. Verificado en esta sesión: build de `apps/web` sirviendo y navegando —
login real, "Mis locales" con datos sembrados reales, "Nuevo local", y el bloqueo 403 en
`/admin/analiticas` para un usuario sin rol SuperAdmin (confirma que el Principio IV de
aislamiento por rol sigue intacto); y el bundle de `apps/mobile` compilando de punta a
punta vía Metro (babel + NativeWind + Reanimated). **No verificado**: render visual real en
un simulador/dispositivo móvil (no disponible en este entorno) — declarado explícitamente
como no verificado según el Principio III, no asumido como funcional.

Después se documentó la API con **Swagger/OpenAPI** (22 endpoints en 13 controllers) y se
agregó **Docker** para backend y web en dev y producción. Los esquemas de Swagger se generan
directo desde los Zod schemas de `packages/shared-types` (sin DTOs paralelos, Principio V) —
verificado sirviendo `/api/docs` real, con ejemplos de request/response correctos (formatos,
mínimos de longitud, etc.) y los 24 tests e2e siguen pasando tras decorar los 13 controllers.
Docker: se armaron Dockerfiles multi-stage (dev con hot reload por volumen, prod con build
optimizado) para `apps/backend` y `apps/web`, y se levantó y probó el stack de **producción**
completo (Postgres + backend + web) en los puertos 4000/4001/5402 — incluyendo Swagger UI y
la landing con Tailwind ya funcionando dentro del contenedor. **Incidente durante la
verificación** (ya resuelto): el primer intento de `docker-compose.prod.yml` no tenía un
nombre de proyecto Compose propio, así que compartía el de `docker-compose.yml` (el de la
carpeta) y su `up` recreó el contenedor de Postgres de *desarrollo* — los datos no se
perdieron porque el volumen nombrado es distinto al de producción, pero el contenedor se
reinició. Se corrigió agregando `name:` explícito y distinto en cada archivo Compose (ver
ARCHITECTURE.md) y se confirmó con los datos reales que nada se perdió. **No verificado**:
el perfil Docker de *desarrollo* (`docker compose --profile full up`, con hot reload) se
escribió pero no se levantó ni se probó en esta sesión — solo el de producción.

Después se abordaron las **notificaciones automáticas por WhatsApp** (Principio IX), siguiendo
el flujo SpecKit completo:
[spec.md](specs/002-notificaciones-whatsapp/spec.md) →
[plan.md](specs/002-notificaciones-whatsapp/plan.md) →
[research.md](specs/002-notificaciones-whatsapp/research.md) →
[tasks.md](specs/002-notificaciones-whatsapp/tasks.md). El dueño del proyecto resolvió 2 de
las 4 decisiones pendientes (proveedor: Meta Cloud API directo; número emisor: explícitamente
**no** el personal, por el riesgo de perder su uso normal en WhatsApp al registrarlo en la
plataforma de negocio) y se implementó T001-T010: tabla `notificaciones_whatsapp` (Drizzle),
`WhatsappCloudApiClient` (fetch nativo, sin SDK de terceros), `WhatsappNotificacionesService`
invocado *fire-and-forget* desde `ReservasService.crear()` tras confirmar la reserva. Verificado
esta sesión: `tsc`/`lint` limpios, los 24 tests e2e existentes siguen pasando sin regresión, y
—el caso más exigente— dos reservas reales por `curl` **sin** credenciales de Meta configuradas
devolvieron `201` igual, con el fallo registrado en `notificaciones_whatsapp` con un
`error_detalle` legible. **No verificado**: el envío exitoso real a un WhatsApp (Paso 3 de
[quickstart.md](specs/002-notificaciones-whatsapp/quickstart.md)) — necesita credenciales de
Meta for Developers que solo puede generar el dueño del proyecto (Principio III: se declara
explícitamente en vez de asumir que funciona). El enlace `wa.me` manual no se tocó y sigue
funcionando igual.

Después se implementó el **dashboard de métricas del Propietario**
([spec.md](specs/004-dashboard-propietario/spec.md) →
[plan.md](specs/004-dashboard-propietario/plan.md) →
[tasks.md](specs/004-dashboard-propietario/tasks.md)): un endpoint nuevo y aislado por
propietario (`GET /propietario/dashboard`, `DashboardService`) que agrega en vivo reservas de
hoy/ayer, ocupación (turnos reservados vs. totales), ingresos estimados (tarifa diurna o
nocturna según la hora del turno) y el resultado de las notificaciones automáticas de WhatsApp
de `002-notificaciones-whatsapp` — sin tablas nuevas, reutilizando el mismo patrón de
agregación con Drizzle que ya usa `AnaliticasService`. Verificado esta sesión de punta a punta
con datos reales: se creó una reserva confirmada de hoy vía la API real (los datos sembrados
habían quedado "de ayer" por el simple paso del tiempo desde que se corrió el seed) y se
confirmó por `curl` y en el panel web que las 7 métricas son exactas; el aislamiento
multi-tenant (Principio IV) se probó registrando un segundo propietario sin locales, que ve
las 7 métricas en cero con el estado vacío correcto en la UI, no un error.

También se agregó **autenticación real a la app móvil**
([spec.md](specs/003-login-movil/spec.md) → [plan.md](specs/003-login-movil/plan.md) →
[tasks.md](specs/003-login-movil/tasks.md)): pantallas de login y registro que reutilizan tal
cual el backend de auth JWT ya existente, tokens persistidos en `expo-secure-store`
(Keychain/EncryptedSharedPreferences) para que la sesión sobreviva a cerrar y reabrir la app,
renovación automática del `accessToken` con el `refreshToken` guardado (con un reintento
transparente ante un 401 antes de forzar logout), y un botón de cerrar sesión explícito. El
contrato HTTP (`/auth/login`, `/auth/register`, `/auth/refresh`) quedó verificado contra el
backend real, y `tsc`/`eslint` están limpios. **No verificado**: el render real de las
pantallas — este entorno no tiene simulador/dispositivo Expo disponible, y tampoco
`expo start --web` (faltan `react-native-web`/`@expo/metro-runtime`, deliberadamente fuera del
alcance de esta feature) ni `expo start` nativo (falla por un problema preexistente de
resolución de Metro con npm workspaces, ya presente desde `001-sistema-reservas`, no
introducido por esta feature) — declarado explícitamente en `apps/mobile/README.md` en vez de
asumirse funcional solo porque el código compila (Principio III).

Después se implementaron, en la misma sesión, **el enlace público/QR del local**
([spec.md](specs/005-enlace-publico-qr/spec.md) → [plan.md](specs/005-enlace-publico-qr/plan.md)
→ [tasks.md](specs/005-enlace-publico-qr/tasks.md)) y **el bloqueo manual de turnos desde el
panel** ([spec.md](specs/006-bloqueo-turnos-panel/spec.md) →
[plan.md](specs/006-bloqueo-turnos-panel/plan.md) →
[tasks.md](specs/006-bloqueo-turnos-panel/tasks.md)). Enlace/QR: `GET /locales/:id` (endpoint
público ya existente) gana un campo derivado `whatsappContacto`; se agregó la tabla
`visitas_enlace_publico` y una columna opcional `reservas.origen_visita_id` para atribuir de
mejor esfuerzo una reserva al enlace; el QR se genera y descarga enteramente en el navegador
(sin endpoint nuevo). Bloqueo de turnos: se agregaron dos endpoints que la planificación
original no había previsto y que aparecieron recién al construir la UI —
`GET /locales/:id/canchas` (no existía ninguna forma de listar las canchas de un local después
de crearlo) y `DELETE /canchas/:id/turnos/:turnoId/bloqueo` (para revertir un bloqueo, ya
señalado como pendiente en la propia spec). **Dos bugs reales encontrados y corregidos durante
la verificación** (no durante la planificación): el endpoint de turnos reutilizado no
proyectaba `motivoBloqueo`, y `turno.horaInicio` llega como `HH:mm:ss` desde Postgres mientras
que `BloquearTurnoInput` exige `HH:mm` exacto — sin el `.slice(0, 5)` correspondiente, bloquear
cualquier turno ya existente desde la UI habría fallado con 400. Verificado esta sesión: los 24
tests e2e existentes siguen pasando sin regresión tras el cambio de esquema, y ambos flujos
completos se probaron en un navegador real contra Postgres real — la página pública muestra
info/horarios/CTA de WhatsApp y registra visitas (`visitas30d` subió de verdad al recargarla),
el panel de enlace muestra un QR válido descargable y las métricas reales (una reserva creada
con `origenVisitaId` incrementó `reservasAtribuidas30d` a 1), y el ciclo completo
bloquear→ver diferenciado→liberar funcionó de punta a punta en el panel de una cancha real.
**No verificado**: el hilo real de atribución vía deep link hacia `apps/mobile` — el Paso 5 de
[quickstart.md](specs/005-enlace-publico-qr/quickstart.md) se validó simulando por `curl` el
`origenVisitaId` que la app enviaría, no con un deep link real ni un dispositivo/emulador (ver
[Próxima sesión](#próxima-sesión-verificar-la-atribución-del-enlace-público-vía-deep-link)).

Después se agregó un **suite de validación de UI con mocks y escenarios Gherkin**
([spec.md](specs/007-validacion-flujo-mocks/spec.md) →
[plan.md](specs/007-validacion-flujo-mocks/plan.md) →
[tasks.md](specs/007-validacion-flujo-mocks/tasks.md)) para los 3 flujos end-to-end del MVP —
Jugador (mobile), Propietario (web) y visitante público (web sin sesión) — sin necesitar Docker,
Postgres ni el backend real levantado. Se agregó un paquete de workspace nuevo,
`packages/test-fixtures`, con 35 fixtures (29 de `spec.md` §2 + 6 extensiones encontradas al
implementar: `MOCK_LOGIN_OK_PROPIETARIO`/`_SUPERADMIN` para los escenarios de rol, y
`MOCK_REFRESH_OK`/`_401` porque `apps/mobile/src/lib/api.ts` reintenta `/auth/refresh`
automáticamente ante cualquier 401) validadas en runtime contra los esquemas Zod reales de
`packages/shared-types`, servidas con [MSW](https://mswjs.io/) — `playwright-msw` en `apps/web`
(Chromium real vía Playwright + `playwright-bdd`) y `msw/node` en `apps/mobile` (Jest +
`jest-cucumber` + React Native Testing Library, renderizando `<App/>` completo, no pantallas
sueltas). **27 escenarios verificados en verde** (9 mobile + 18 web) que cubren el camino feliz
de los tres flujos más una batería de casos borde (desconexión, latencia simulada, doble-tap
durante Loading, multi-tenant, condiciones de carrera, errores 4xx/5xx). Dos hallazgos reales de
UX en código de producción, documentados pero no corregidos (fuera de alcance de una feature de
solo-test): `apps/web/src/lib/api.ts` no extrae el detalle de un error de validación cuando
`message` es un array (cae a un genérico `Error 400`), y la página pública de un local
(`apps/web/src/app/local/[id]/page.tsx`) muestra "Local no encontrado" tanto ante un 404 real
como ante cualquier error 5xx, sin distinguirlos. Varias fricciones de tooling reales debieron
resolverse durante la implementación (documentadas en detalle en `tasks.md`): `msw@2.12+`
depende de un paquete ESM-puro (`rettime`) incompatible con Jest bajo React Native — se fijó
`msw` en `2.11.0` exacto en las tres apps; el `customExportConditions` del test environment de
React Native bloquea `msw/node` y fuerza `@cucumber`/`uuid` a un build ESM, resuelto con
`moduleNameMapper`/`transformIgnorePatterns` en `apps/mobile/e2e/jest.config.js`.

Después se auditó **paridad de diseño con el prototipo interactivo**
([spec.md](specs/008-paridad-diseno-mockup/spec.md) →
[plan.md](specs/008-paridad-diseno-mockup/plan.md) →
[tasks.md](specs/008-paridad-diseno-mockup/tasks.md)): se comparó línea por línea
`docs/SpotBook_ Prototipo interactivo/SpotBook.dc.html` contra las 5 pantallas reales de
`apps/mobile` y las 12 páginas reales de `apps/web`, y se cerraron 7 brechas priorizadas. En
mobile: navegación por pestañas (Inicio/Buscar/Reservas/Perfil), pantallas nuevas "Mis reservas"
(consume `GET /reservas/me`, ahora enriquecido con local/cancha/fecha/hora) y "Perfil", búsqueda
de texto y tarjetas de canchas cercanas en Explorar, fotos/precio/selector de fecha en el detalle
de un local (el precio nunca se mostraba antes, pese a existir en el modelo), resumen y desglose
de valor antes de confirmar una reserva, y selector de rol al registrarse. En el panel Propietario:
sidebar oscuro de navegación (reemplaza la barra superior), "Gestión del local" nueva para editar
un local ya aprobado —incluye 5 campos de contacto nuevos en el esquema (ciudad, WhatsApp
directo, correo, Instagram, Facebook)—, agenda visual del dashboard (canchas × horas, con bloqueo
directo desde ahí reutilizando el modal ya existente, extraído a `components/BloqueoModal.tsx`
para no duplicarlo), vista nueva "Reservas" con contacto del jugador
(`GET /propietario/reservas`), y compartir directo + QR en SVG en "Enlace y QR". Y se reescribió
`packages/database/src/seed.ts`: de 1 local en Bogotá a 5 locales aprobados en Florencia, Caquetá
(la ciudad que el propio prototipo usa como ejemplo, con su coordenada real), repartidos entre 2
propietarios, 6 canchas cubriendo los 4 deportes soportados, 30 turnos con los 3 estados
representados, y 5 jugadores nuevos. Verificado esta sesión de punta a punta con datos reales:
seed corrido sobre una base recién migrada y confirmado por SQL (5/5/6/30 según lo esperado);
edición de un local reflejada en su página pública real; agenda del dashboard mostrando los 3
estados y bloqueando un turno libre en vivo; el endpoint nuevo de reservas con contacto probado
con `curl` y en el navegador, incluyendo el `403` de aislamiento entre los dos propietarios
sembrados; los 24 tests e2e de backend sin regresión (requirió migrar también `canchas_test_db`).
**No verificado**: el render visual de las pantallas mobile nuevas/editadas — mismo bloqueo de
entorno que `003-login-movil` (sin simulador/dispositivo Expo disponible); se verificó en su
lugar por `tsc` limpio y por los datos reales que cada pantalla consume vía `curl`.

Después, a partir de feedback directo sobre el panel SuperAdmin (muy pocas pantallas frente al
Propietario, y una agenda fija de solo 5 turnos puntuales por día), se ampliaron ambos: **agenda
configurable** — `POST /canchas/:id/turnos/generar` (propietario) y su equivalente sin dueño
`POST /admin/canchas/:id/turnos/generar` (superadmin) generan los turnos "disponible" que falten
en un rango horario (ej. 06:00-22:00 cada 60 min) reutilizando un helper común
(`generar-turnos.util.ts`), con un control "Ampliar agenda" nuevo tanto en la vista de turnos de
una cancha del Propietario como en la agenda del SuperAdmin; y **paridad + más control del
SuperAdmin** — reutiliza el mismo `<Sidebar>` oscuro del Propietario (generalizado a recibir
`items`/`subtitle` en vez de tener uno fijo por rol) y gana "Propietarios" (lista con conteos de
locales/canchas/reservas y acceso a gestionar la agenda de cualquiera), "Locales" con pestañas de
estado y el propietario dueño visible, y "Reservas" globales de todos los propietarios — antes
solo tenía "Locales pendientes" y "Analíticas". Se aprovechó para extraer a `<AgendaGrid>` la
grilla canchas×horas que antes vivía solo en el dashboard del Propietario, ahora compartida con
la vista de agenda por propietario del SuperAdmin (Principio VI). También se amplió el propio
seed: de 5 turnos puntuales por cancha a una jornada completa de 16 (06:00-21:00 cada hora), para
que la agenda por defecto ya luzca amplia sin necesitar generar nada. **Verificado esta sesión**:
`tsc`/`eslint` limpios en los archivos nuevos/editados, los 24 tests e2e de backend en verde
—incluyendo un bug real encontrado y corregido en el proceso: `resolverAprobacion` del SuperAdmin
dejó de traer `propietarioNombre` (join nuevo agregado a `listar()` pero no a esa consulta),
causando un 500 real al aprobar un local, capturado por el test e2e existente antes de tocar el
navegador—; y en el navegador real, con Postgres real: login como SuperAdmin, las 4 secciones
nuevas del sidebar, aprobar/filtrar locales por estado, entrar a un propietario y bloquear +
liberar un turno de su agenda, generar turnos fuera de la franja original (verificado también
que el propietario dueño ve el mismo cambio reflejado en su propio dashboard), y la lista global
de reservas con el contacto del jugador. También se validó la dependencia de Docker: Docker
Desktop 29.5.3 / Compose v5.1.4 instalados y funcionando, con `canchas_postgres` corriendo sano
(`healthy`) durante toda la sesión — la documentación de la sección Docker de este README
(`docker compose up -d` levanta solo Postgres; backend/web corren nativos salvo
`--profile full`) se confirmó exacta contra el comportamiento real.

**En progreso / próximo**: verificación en vivo del envío de WhatsApp contra un número real de
Meta (ver [Próxima sesión](#próxima-sesión-verificar-el-envío-real-de-whatsapp)), verificación
visual del login móvil y de las pantallas nuevas de `008` con Expo Go o un emulador (ver
[Próxima sesión](#próxima-sesión-verificar-el-login-móvil-con-expo-go)), y verificación del
deep link real de atribución del enlace público (ver
[Próxima sesión](#próxima-sesión-verificar-la-atribución-del-enlace-público-vía-deep-link)).

**Sin empezar**: tests de integración reales contra el backend levantado para `apps/web`/
`apps/mobile` (la suite nueva de `007-validacion-flujo-mocks` es de UI aislada con datos
simulados, un complemento — no un sustituto, ver Principio III), CI/CD, hosting real (elegir
dónde correr las imágenes Docker o usar Vercel/Render/Supabase), número de WhatsApp dedicado de
producción, y publicación en tiendas.

## Próxima sesión: verificar el envío real de WhatsApp

**Objetivo**: correr el Paso 3 de
[quickstart.md](specs/002-notificaciones-whatsapp/quickstart.md) — confirmar que el propietario
recibe de verdad un WhatsApp automático, no solo que el código lo intenta. El resto de la
feature (código, tabla, no-bloqueo ante fallo, auditoría de fallos) ya está implementado y
verificado — ver `specs/002-notificaciones-whatsapp/tasks.md` (T001-T010 hechas, T011 parcial).

**Ya decidido, no volver a preguntar**:
- Proveedor: Meta Cloud API directo.
- Número emisor: **no** el personal del dueño del proyecto — el número de prueba gratuito de
  Meta para desarrollo; un SIM/eSIM nuevo dedicado antes de producción.

**Qué falta para poder probarlo de verdad** (requiere al dueño del proyecto):

1. Crear una app en [Meta for Developers](https://developers.facebook.com/), agregar el
   producto WhatsApp — genera automáticamente el test number, `WHATSAPP_META_PHONE_NUMBER_ID`
   y un token temporal de 24h (pasos exactos en `apps/backend/README.md`).
2. Agregar el número de WhatsApp del propietario de prueba como destinatario verificado
   (máximo 5 con el test number).
3. Aprobar el texto final de la plantilla de notificación y someterla a Meta — la aprobación
   tarda de horas a ~2 días (borrador ya definido: el mismo mensaje que arma hoy
   `whatsapp-link.util.ts` para el enlace manual).
4. Compartir `WHATSAPP_META_ACCESS_TOKEN` / `WHATSAPP_META_PHONE_NUMBER_ID` /
   `WHATSAPP_META_TEMPLATE_NAME` para correr la verificación real.

**Sigue sin decidirse, no bloquea la verificación**: presupuesto/tope de costo por
conversación, y cuándo comprar el número dedicado de producción.

**Qué NO cambia mientras tanto**: el enlace `wa.me` actual sigue funcionando igual — es una
capa nueva encima, no un reemplazo, hasta que la automatizada esté probada de punta a punta
(Principio III: no se retira lo que funciona por algo no verificado).

## Próxima sesión: verificar el login móvil con Expo Go

**Objetivo**: correr los Pasos 2-5 de
[quickstart.md](specs/003-login-movil/quickstart.md) — confirmar visualmente que login,
registro, persistencia de sesión entre aperturas, y logout forzando el checkout funcionan en
la app real. El código (pantallas, módulo de sesión, reintento automático de token) ya está
implementado y el Paso 1 (contrato HTTP contra el backend real) ya quedó verificado — ver
`specs/003-login-movil/tasks.md` (T001-T013 hechas, verificación visual pendiente).

**Qué falta para poder probarlo de verdad** (cualquiera de las dos):

1. Un dispositivo físico con Expo Go, o un emulador Android/iOS configurado, corriendo
   `npm run dev:mobile` contra el backend real.
2. Alternativa sin dispositivo: instalar `react-native-web` y `@expo/metro-runtime`, y
   resolver el problema de resolución del `main` de Metro con npm workspaces (el `main` de
   `apps/mobile/package.json` apunta a una ruta relativa que solo existe hoisteada en la raíz
   del monorepo, no dentro de `apps/mobile/node_modules`) — ver el detalle en
   `apps/mobile/README.md` — para poder usar `expo start --web`.

**Qué NO cambia mientras tanto**: el backend de auth no se tocó (mismo contrato de `001`), y
`apps/web` sigue autenticando propietarios/superadmin exactamente igual que antes — esta
feature es enteramente nueva superficie en `apps/mobile`, no un reemplazo de nada existente.

## Próxima sesión: verificar la atribución del enlace público vía deep link

**Objetivo**: correr el Paso 5 real de
[quickstart.md](specs/005-enlace-publico-qr/quickstart.md) — confirmar que una reserva creada
desde la app móvil, llegando por el deep link del enlace público, queda de verdad atribuida en
`reservasAtribuidas30d`, no solo simulado por `curl`. El resto de la feature (enlace, QR,
registro de visitas, métricas, el campo `whatsappContacto`) ya está implementado y verificado —
ver `specs/005-enlace-publico-qr/tasks.md` (T001-T022 y T024 hechas, T023 pendiente).

**Qué falta para poder probarlo de verdad**:

1. Implementar T023: capturar `origenVisitaId` de un deep link
   `spotbook://locales/:id?origenVisitaId=...` en el entry point de `apps/mobile` y reenviarlo
   en `crearReserva` (`apps/mobile/src/lib/api.ts`) si está presente.
2. Un dispositivo físico con Expo Go, o un emulador Android/iOS configurado, para abrir el deep
   link real desde la página pública y completar una reserva — mismo bloqueo de entorno que
   [verificar el login móvil con Expo Go](#próxima-sesión-verificar-el-login-móvil-con-expo-go).

**Qué NO cambia mientras tanto**: la página pública, el QR y las métricas ya funcionan
igual sin esto — `reservasAtribuidas30d` simplemente se mantiene en `0` salvo que se envíe
`origenVisitaId` manualmente (como se hizo en esta sesión para verificar el cálculo del lado del
backend).

**Nota sobre herramientas pedidas**: se buscaron los skills `vercel-react-best-practices`,
`vercel-react-native-skills` y `api-design-principles` en este entorno y no existen como
paquetes instalables — no se simuló su instalación. En su lugar, las prácticas que esos
nombres implican (convenciones de Next.js/Vercel, buenas prácticas de React Native, diseño
de API REST) quedaron codificadas directamente como reglas verificables en los Principios
VI-VIII de la constitución.
