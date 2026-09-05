# Implementation Plan: Paridad de diseño con el prototipo + datos semilla de Florencia, Caquetá

**Branch**: `008-paridad-diseno-mockup` | **Date**: 2026-09-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/008-paridad-diseno-mockup/spec.md`

## Summary

7 historias de usuario que cierran las brechas encontradas al auditar `apps/web`/`apps/mobile`
contra el prototipo (`docs/SpotBook_ Prototipo interactivo/SpotBook.dc.html`): mostrar precio y
resumen antes de reservar en mobile (P1), navegación por pestañas + "Mis reservas" en mobile (P1),
página para editar un local ya aprobado con campos de contacto nuevos (P2), agenda visual del
dashboard web (P2), datos semilla de Florencia, Caquetá con mínimo 5 registros por entidad (P1),
vista de reservas con contacto del jugador (P3), y mejoras de compartir en Enlace y QR (P3). La
mayoría son pantallas/UI nuevas sobre endpoints ya existentes; el trabajo de backend nuevo se
limita a: 5 columnas opcionales en `locales` (ciudad, whatsapp directo, correo, Instagram,
Facebook), un parámetro de búsqueda de texto libre en `GET /canchas/search`, un endpoint de
lectura para reservas con datos del jugador, y la reescritura de `packages/database/src/seed.ts`.

## Technical Context

**Language/Version**: TypeScript 5.5, `strict: true` (Principio I) — sin cambios, reutiliza el
stack existente de `apps/backend` (NestJS), `apps/web` (Next.js 14) y `apps/mobile` (Expo/React
Native).

**Primary Dependencies**: ninguna dependencia nueva. Reutiliza Drizzle ORM + `postgres.js`, Zod
(`packages/shared-types`), Tailwind CSS (web) / NativeWind (mobile), `qrcode` (ya usado en
Enlace y QR, se reutiliza su soporte nativo de SVG para FR-016), `react-native-maps` +
`expo-location` (ya usados en `MapaScreen`, sin cambios de librería).

**Storage**: PostgreSQL 16 + PostGIS 3.4 (sin cambios de motor). Una migración Drizzle nueva agrega
5 columnas `text` nullable a `locales` (research.md §1). Sin tablas nuevas: la "vista de reservas
con contacto" (US6) es una consulta de lectura sobre `reservas`+`turnos`+`canchas`+`locales`+
`usuarios`, no una tabla nueva (Principio II).

**Testing**: Jest + Supertest en `apps/backend` (24 tests existentes, se agregan los que cubran los
endpoints nuevos/editados); verificación real manual vía `curl` y navegador/Expo real por historia
de usuario antes de cerrarla (Principio III), igual que en `004`/`005`/`006`. La suite de mocks de
`007-validacion-flujo-mocks` no es objetivo de esta feature (podrá ampliarse después si se pide).

**Target Platform**: Web (Chromium real, Docker dev o `npm run dev:web`); Mobile — Expo, mismo
límite ya documentado en `003-login-movil`/README (sin simulador/dispositivo disponible en este
entorno; se declara explícitamente lo no verificado, Principio III).

**Project Type**: Web + Mobile + API monorepo existente (`apps/web`, `apps/mobile`,
`apps/backend`, `packages/*`); esta feature no agrega ningún proyecto nuevo al workspace.

**Performance Goals**: sin metas nuevas — los endpoints nuevos son lecturas simples (agregaciones
ya usadas como patrón en `AnaliticasService`/`DashboardService`) o un `ILIKE` adicional sobre una
consulta PostGIS que ya existe.

**Constraints**: el endpoint nuevo de reservas con contacto del jugador y el de búsqueda por texto
deben respetar el aislamiento multi-tenant (Principio IV) igual que todo endpoint de
`apps/propietario/*` — el propietario solo ve reservas de sus propios locales. Toda UI nueva usa
exclusivamente Tailwind/NativeWind (Principio VII) y los tokens de color del Principio X (sidebar
oscuro + contenido claro en web, tema oscuro completo en mobile).

**Scale/Scope**: ~7 pantallas mobile tocadas/creadas (tab bar, Perfil, Mis reservas, y ediciones a
Mapa/Detalle/Checkout/Registro), ~8 páginas web tocadas/creadas (sidebar, agenda del dashboard,
Gestión del local, editar canchas/servicios, reservas con contacto, mejoras de Enlace y QR), 1
migración de esquema + reescritura de `seed.ts`, 2-3 endpoints nuevos/extendidos de backend.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. TypeScript en todo el stack**: todo el código nuevo (pantallas, endpoints, migración, seed)
  es TypeScript estricto, sin excepciones. ✅
- **II. YAGNI**: se evaluó y se descartó (a) introducir `react-navigation` en mobile solo para 4
  pestañas — se extiende el enrutador manual por estado que ya existe en `App.tsx` (research.md
  §2); (b) una librería de calendario para la agenda del dashboard web — se implementa como una
  grilla CSS con Tailwind, mismo patrón visual que ya usa `courtCols`/`agendaRows` en el prototipo,
  sin dependencia nueva; (c) una tabla de auditoría o un sistema de reseñas/rating real — el rating
  del mockup es decorativo y queda fuera de alcance (ver Assumptions de spec.md); (d) un selector de
  mapa interactivo (Leaflet/Mapbox) para editar lat/lng del local — el spec no lo exige (FR-012 no
  incluye reubicar el pin), se mantienen los campos numéricos ya existentes. ✅ Sin violación.
- **III. Verificación real antes de completar**: cada historia de usuario se verifica end-to-end
  contra el backend real levantado (Docker/Postgres + `npm run dev:backend`) antes de cerrarse;
  mobile se declara explícitamente no verificado visualmente si no hay simulador disponible, igual
  que en features previas. ✅
- **IV. Aislamiento multi-tenant y por rol**: el endpoint nuevo de reservas con contacto reutiliza
  el guard `JwtAuthGuard`+`RolesGuard`+`@Roles('propietario')` y el mismo patrón
  `assertPropietario` ya usado en `LocalesService`/`CanchasService`/`DashboardService` — un
  propietario nunca puede leer reservas de un local ajeno. ✅ Sin violación, ver research.md §3.
- **V. Zod como única fuente de verdad**: los 5 campos de contacto nuevos se agregan a `Local`,
  `CrearLocalInput`/`ActualizarLocalInput` en `packages/shared-types`; el parámetro de búsqueda se
  agrega a `BuscarCanchasQuery`; el tipo de "reserva con contacto" se define una sola vez ahí y lo
  consumen `apps/web` y el Swagger de `apps/backend` sin redefinirlo. ✅
- **VI. SOLID/Clean Architecture/DRY**: el endpoint de reservas con contacto se agrega como un
  método nuevo de responsabilidad única (no se mezcla dentro de `DashboardService`, que ya agrega
  números — este devuelve filas concretas); controllers siguen sin lógica de negocio. ✅
- **VII. Tailwind CSS**: toda pantalla nueva o editada usa exclusivamente clases Tailwind
  (`apps/web`) o NativeWind (`apps/mobile`), reutilizando los tokens de color ya definidos en cada
  `tailwind.config`. ✅
- **VIII. Swagger/OpenAPI**: los endpoints nuevos/editados (`GET /canchas/search` con `q`,
  `PATCH /locales/:id` con los campos nuevos, el endpoint nuevo de reservas) se documentan con
  `@nestjs/swagger` igual que los 26 endpoints existentes, antes de darlos por terminados. ✅
- **IX. Notificaciones WhatsApp**: N/A — no se toca `WhatsappNotificacionesService` ni el flujo de
  confirmación de reserva.
- **X. Identidad visual**: esta feature es, en gran parte, una corrección de divergencia respecto a
  este principio (sidebar oscuro, tema oscuro completo en mobile, tokens de color ya fijados en la
  constitución) — no introduce ninguna paleta o iconografía nueva. ✅

**Resultado**: ninguna violación que requiera `Complexity Tracking`.

## Project Structure

### Documentation (this feature)

```text
specs/008-paridad-diseno-mockup/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
packages/database/src/
├── schema.ts                        # + 5 columnas nullable en `locales` (research.md §1)
├── migrate.ts                       # sin cambios (ya corre migraciones pendientes)
├── seed.ts                          # REESCRITO: Florencia, Caquetá, ≥5 por entidad (data-model.md)
└── drizzle/000X_xxx.sql             # NUEVO — migración generada por `npm run db:generate`

packages/shared-types/src/
├── local.ts                         # + ciudad/whatsappDirecto/correoContacto/instagram/facebook
├── cancha.ts                        # BuscarCanchasQuery + `q` opcional (texto libre)
└── reserva.ts                       # + ReservaConContacto (nuevo tipo de solo lectura)

apps/backend/src/
├── jugador/canchas.controller.ts    # `GET /canchas/search` acepta `q`
├── jugador/canchas.service.ts       # filtro ILIKE sobre nombre/direccion cuando llega `q`
├── propietario/locales.service.ts   # crear/actualizar aceptan los 5 campos nuevos
├── propietario/reservas.controller.ts  # NUEVO — `GET /propietario/reservas`
└── propietario/reservas.service.ts     # NUEVO — join reservas+turno+cancha+local+usuario

apps/web/src/
├── components/Sidebar.tsx           # NUEVO — reemplaza DashboardHeader en el panel Propietario
├── app/propietario/layout.tsx       # usa Sidebar en vez de DashboardHeader
├── app/propietario/dashboard/page.tsx        # + grilla de agenda (cancha × hora)
├── app/propietario/locales/[id]/editar/page.tsx   # NUEVO — "Gestión del local"
├── app/propietario/locales/[id]/canchas/page.tsx  # + edición de tarifas y toggle de servicios
├── app/propietario/locales/[id]/enlace/page.tsx   # + compartir WhatsApp/Instagram + QR en SVG
├── app/propietario/reservas/page.tsx         # NUEVO — reservas con contacto del jugador
└── app/local/[id]/page.tsx          # muestra los campos de contacto nuevos si existen

apps/mobile/src/
├── components/TabBar.tsx            # NUEVO — pestañas Inicio/Buscar/Reservas/Perfil
├── screens/PerfilScreen.tsx         # NUEVO
├── screens/MisReservasScreen.tsx    # NUEVO — consume `GET /reservas/me` (ya existente)
├── screens/MapaScreen.tsx           # + buscador de texto + listado de tarjetas
├── screens/LocalDetalleScreen.tsx   # + fotos, precio, selector de fecha, chips de servicios
├── screens/ConfirmarReservaScreen.tsx  # + resumen y desglose de precio antes de confirmar
└── screens/RegistroScreen.tsx       # + selector de rol jugador/propietario

apps/mobile/App.tsx                  # + rutas 'misReservas'/'perfil', envuelve rutas post-login
                                      #   con el TabBar nuevo
```

**Structure Decision**: no se crea ningún paquete ni app nueva — todo el trabajo vive dentro de las
3 apps y `packages/*` ya existentes del monorepo, siguiendo exactamente los mismos directorios que
usan `001`-`007` (`apps/backend/src/<rol>/*`, `apps/web/src/app/<rol>/*`,
`apps/mobile/src/screens/*`).

## Complexity Tracking

*Sin violaciones — tabla no aplica.*
