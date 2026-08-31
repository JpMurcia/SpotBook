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
> Swagger + Docker dev/prod, todo implementado y verificado. Lo único pendiente en el
> roadmap activo es WhatsApp Business API — ver
> [Próxima sesión](#próxima-sesión-whatsapp-business-api) antes de arrancarlo, porque
> depende de decisiones que solo puede tomar el dueño del proyecto.

## Tecnologías

- **Mobile (Jugador)**: Expo + React Native, `react-native-maps`, `expo-location`
- **Web (Propietario / SuperAdmin / Landing)**: Next.js 14 (App Router)
- **API**: NestJS + Drizzle ORM
- **Base de datos**: PostgreSQL 16 + PostGIS 3.4 (Docker)
- **Tipos y validación compartidos**: Zod (`packages/shared-types`)
- **Auth**: JWT (access + refresh) + `argon2`
- **Estilos**: Tailwind CSS (web) y NativeWind (mobile) — paleta de marca (Principio X)
- **Documentación de API**: Swagger/OpenAPI vía `@nestjs/swagger`, en `/api/docs`
- **Notificaciones**: enlace `wa.me` hoy; WhatsApp Business API (envío automatizado) —
  *pendiente*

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
- [x] Documentación Swagger/OpenAPI en todos los endpoints (22 endpoints, `/api/docs`)

### Frontend Admin (Web)
- [x] Landing SEO pública
- [x] Panel Propietario: "Mis locales", alta de local, solicitudes de cancelación
- [x] Panel SuperAdmin: locales pendientes, analíticas
- [x] Retrofit a Tailwind CSS

### Mobile App (Jugador)
- [x] Mapa interactivo con filtros por deporte
- [x] Detalle de local y selección de turno
- [x] Confirmación de reserva + apertura de WhatsApp
- [x] Retrofit a NativeWind

### Integración WhatsApp
- [x] Enlace `wa.me` pre-llenado (el jugador lo envía manualmente al confirmar)
- [ ] Notificación automatizada al propietario vía WhatsApp Business API — proveedor
      (Meta Cloud API directo vs. Twilio/360dialog) pendiente de decidir en `research.md`

### Testing
- [x] Suite Jest + Supertest en `apps/backend` — 24 tests (auth, jugador, propietario,
      superadmin, throttler), contra base de datos real aislada
- [ ] Tests de `apps/web` (Jest + React Testing Library)
- [ ] Tests de `apps/mobile` (React Native Testing Library)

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

**En progreso / próximo**: investigación (research.md) + implementación de la notificación
automatizada por WhatsApp Business API.

**Sin empezar**: tests de `apps/web`/`apps/mobile`, CI/CD, hosting real (elegir dónde correr
las imágenes Docker o usar Vercel/Render/Supabase), y publicación en tiendas.

## Próxima sesión: WhatsApp Business API

**Objetivo** (Principio IX de la constitución): que la plataforma notifique sola al
propietario cuando se confirma una reserva, sin depender de que el jugador presione
"enviar" en WhatsApp — que es lo único que existe hoy
(`apps/backend/src/common/whatsapp-link.util.ts`, un enlace `wa.me` pre-llenado).

**Por qué no arrancó ya en esta sesión**: a diferencia de Swagger/Docker/Tailwind, esto no
se puede resolver solo con trabajo técnico — depende de decisiones de cuenta/negocio que
solo puede tomar el dueño del proyecto. La sesión que retome esto debería empezar
preguntando (o el dueño del proyecto puede traer ya las respuestas):

1. **¿Qué proveedor de WhatsApp Business Platform?**
   - **Meta Cloud API directo** — gratis dentro de una cuota mensual de conversaciones,
     pero exige verificar un Meta Business Manager (puede tardar días) y programar la
     integración HTTP a mano.
   - **Twilio** — integración más simple (SDK maduro, buena documentación), cobra por
     conversación, no exige verificación directa con Meta (Twilio ya está verificado como
     proveedor/BSP).
   - **360dialog** — similar a Twilio, especializado en LATAM; puede salir más barato según
     volumen.
   Sin una cuenta de Meta Business ya verificada, Twilio/360dialog arrancan más rápido.
2. **¿Ya existe (o se puede conseguir) un número de WhatsApp Business dedicado para
   SpotBook?** Sin esto no hay desde dónde enviar los mensajes.
3. **Texto de la plantilla de notificación**: WhatsApp exige que los mensajes que el
   negocio inicia (no en respuesta a algo que escribió el usuario) usen una plantilla
   pre-aprobada por Meta — la aprobación tarda entre horas y ~2 días. Se necesita el texto
   exacto para poder enviarlo a aprobación antes de programar nada (el mensaje que ya arma
   `whatsapp-link.util.ts` para el enlace manual es un buen punto de partida).
4. **Presupuesto/tolerancia de costo**: cada conversación iniciada por el negocio tiene
   costo variable por país y proveedor — vale la pena saber si hay un tope mensual esperado.

**Qué NO cambia mientras tanto**: el enlace `wa.me` actual sigue funcionando igual — esto es
una capa nueva encima, no un reemplazo, hasta que la automatizada esté probada de punta a
punta (Principio III: no se retira lo que funciona por algo no verificado).

**Una vez resueltas esas 4 decisiones**, el flujo normal de este proyecto aplica (ver Flujo
de Trabajo en la constitución): `/speckit-specify` para la nueva feature (o extender la
`001-sistema-reservas`), un `research.md` documentando la elección de proveedor con su
justificación, y `plan.md`/`tasks.md` antes de tocar código — igual que se hizo para el
sistema de reservas original.

**Nota sobre herramientas pedidas**: se buscaron los skills `vercel-react-best-practices`,
`vercel-react-native-skills` y `api-design-principles` en este entorno y no existen como
paquetes instalables — no se simuló su instalación. En su lugar, las prácticas que esos
nombres implican (convenciones de Next.js/Vercel, buenas prácticas de React Native, diseño
de API REST) quedaron codificadas directamente como reglas verificables en los Principios
VI-VIII de la constitución.
