# Implementation Plan: Enlace Público y Código QR del Local

**Branch**: `005-enlace-publico-qr` | **Date**: 2026-09-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/005-enlace-publico-qr/spec.md`

## Summary

Un propietario obtiene, para cada local aprobado, un enlace público (`/local/:id` en `apps/web`)
y un código QR descargable que apuntan a una página de solo lectura sin autenticación —
información del local + horarios en vivo (FR-001/002/004/005/008/009). El detalle público del
local ya existe (`GET /locales/:id`, `apps/backend/src/jugador/locales.controller.ts`) y ya oculta
locales no aprobados (FR-003); esta feature reutiliza ese endpoint y agrega turnos en vivo por
cancha (`GET /canchas/:id/turnos`, ya existente), y se le agrega un campo derivado
`whatsappContacto` para el CTA de contacto directo que pide FR-009 (sin checkout propio en esta
iteración). El QR se genera enteramente en el navegador (sin endpoint nuevo). Se agregan: una tabla `visitas_enlace_publico` para medir tráfico
(FR-006/007), un endpoint público para registrar cada visita, un endpoint de propietario para leer
las métricas de los últimos 30 días, y un campo opcional de atribución de mejor esfuerzo en la
reserva (`origenVisitaId`) que se completa solo si el jugador llegó a reservar desde el enlace
público vía deep link a la app móvil.

## Technical Context

**Language/Version**: TypeScript 5.5, `strict: true` (Principio I)

**Primary Dependencies**: NestJS 10 + Drizzle ORM (backend, ya existente); Next.js 14 App Router
+ Tailwind CSS (web, ya existente); `qrcode` (nueva, generación de QR 100% en el navegador — ver
research.md); Zod (`packages/shared-types`, ya existente)

**Storage**: PostgreSQL 16 (Docker, ya existente) — una tabla nueva (`visitas_enlace_publico`) y
una columna nueva (`reservas.origen_visita_id`)

**Testing**: Jest + Supertest en `apps/backend` (mismo patrón que las 24 pruebas e2e existentes,
contra base de datos real)

**Target Platform**: Web (Next.js, público, sin sesión) + API (NestJS) + toque mínimo en
`apps/mobile` (reenviar `origenVisitaId` si llegó por deep link, ver research.md)

**Project Type**: Web application (monorepo existente: `apps/backend` + `apps/web` + `apps/mobile`
+ `packages/shared-types` + `packages/database`)

**Performance Goals**: la página pública debe cargar en menos de 3 segundos (SC-001) — sin
requisitos nuevos de throughput; el volumen de visitas es bajo comparado con el resto de la API

**Constraints**: la página pública NO debe exponer locales no aprobados (FR-003, ya lo garantiza
`LocalesService.obtenerDetalle` de `jugador`); el registro de una visita nunca debe bloquear ni
romper el render de la página si falla (mismo criterio de "no bloqueante" que las notificaciones
de WhatsApp, Principio IX)

**Scale/Scope**: 1 tabla nueva, 1 columna nueva, 3 endpoints nuevos (2 backend + reutilización del
existente), 2 páginas nuevas en `apps/web` (pública + panel propietario), 1 cambio menor en
`apps/mobile`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. TypeScript en todo el stack**: todo el código nuevo (backend, web, el toque en mobile) es
  TypeScript estricto. ✅ Sin violación.
- **II. YAGNI**: se descartó generación de QR en el backend (una imagen es un dato derivado del
  enlace, no necesita persistirse ni servirse); se descartó un endpoint nuevo de "detalle público"
  duplicando `GET /locales/:id` ya existente; se descartó un mecanismo de atribución complejo
  (tracking cross-device, cookies de terceros) a favor de un campo opcional simple. ✅ Sin
  violación — ver research.md.
- **III. Verificación real antes de completar**: se verificará con datos reales (un local
  aprobado con turnos sembrados) que la página pública carga, que un local no aprobado no es
  accesible, que el QR descargado abre la misma URL, y que una visita + una reserva atribuida
  aparecen en las métricas del propietario. Lo que no se pueda verificar en este entorno (el
  render del deep link en un dispositivo/emulador móvil real) se declarará explícitamente como no
  verificado, igual que ya ocurre con `003-login-movil`. ✅ Sin violación, ver quickstart.md.
- **IV. Aislamiento multi-tenant y por rol**: el endpoint de métricas
  (`GET /locales/:id/metricas-enlace`) reutiliza `LocalesService.assertPropietario` (mismo patrón
  que `ServiciosService.reemplazar`) para que un propietario solo vea las métricas de sus propios
  locales; el endpoint público de detalle y de registro de visita no requieren rol pero solo
  exponen locales `aprobado`. ✅ Sin violación.
- **V. Zod como única fuente de verdad**: los DTOs nuevos (`RegistrarVisitaResponse`,
  `MetricasEnlace`, el campo `origenVisitaId` en `CrearReservaInput`) se agregan a
  `packages/shared-types`, no se redefinen en `apps/backend` ni `apps/web`. ✅ Sin violación.
- **VI. SOLID/Clean Architecture/DRY**: nuevo `VisitasEnlaceService` (un service, una
  responsabilidad); `ReservasService.crear` gana un parámetro opcional en vez de una rama de
  lógica paralela. ✅ Sin violación.
- **VII. Tailwind CSS**: las páginas nuevas de `apps/web` usan exclusivamente clases Tailwind,
  mismos tokens de marca que el resto del panel Propietario. ✅ Sin violación.
- **VIII. Swagger/OpenAPI**: los 2 endpoints nuevos se documentan con los decoradores
  `@nestjs/swagger` existentes (`@ApiTags`, `@ApiOperation`, `@ApiResponse`), igual que el resto de
  `apps/backend`. ✅ Sin violación.
- **IX. Notificaciones WhatsApp**: no aplica directamente; el registro de visita sigue el mismo
  patrón "no bloqueante ante fallo" que ya estableció esta feature para las notificaciones. ✅ Sin
  violación.
- **X. Identidad visual**: la página pública y el panel usan la paleta de marca ya vigente
  (verde `#22c55e`/`#16a34a`, superficies del prototipo), sin introducir estilos nuevos. ✅ Sin
  violación.

**Resultado**: ninguna violación que requiera `Complexity Tracking`.

## Project Structure

### Documentation (this feature)

```text
specs/005-enlace-publico-qr/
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
└── schema.ts                              # + tabla visitas_enlace_publico, + columna reservas.origen_visita_id

packages/shared-types/src/
├── local.ts                                # + RegistrarVisitaResponse, MetricasEnlace
└── reserva.ts                              # + origenVisitaId opcional en CrearReservaInput

apps/backend/src/jugador/
├── locales.controller.ts                   # + POST /locales/:id/visitas (público)
├── locales.service.ts                      # obtenerDetalle() + whatsappContacto; + registrarVisita(localId)
└── reservas.service.ts                     # crear() acepta y persiste origenVisitaId si viene

apps/backend/src/common/
└── whatsapp-link.util.ts                   # + buildWhatsappContactoLink (hermana de buildWhatsappLink)

apps/backend/src/propietario/
├── locales.controller.ts                   # + GET /locales/:id/metricas-enlace
└── locales.service.ts                      # + obtenerMetricasEnlace(propietarioId, localId)

apps/web/src/app/
├── local/[id]/page.tsx                     # NUEVO: página pública sin autenticación
└── propietario/locales/[id]/enlace/page.tsx  # NUEVO: panel de enlace, QR y métricas

apps/web/src/lib/api.ts                     # + detalleLocalPublico, registrarVisita, metricasEnlace

apps/mobile/src/
├── App.tsx (o el entry point de deep linking existente)  # captura origenVisitaId del deep link
└── src/lib/api.ts                          # crearReserva reenvía origenVisitaId si está presente
```

**Structure Decision**: se extiende el monorepo existente (`apps/backend` NestJS,
`apps/web` Next.js App Router, `apps/mobile` Expo) sin nuevos paquetes ni servicios. La página
pública vive en `apps/web` bajo una ruta nueva y separada (`/local/[id]`) fuera de los layouts
`admin`/`propietario` (que exigen sesión), reutilizando `packages/shared-types` y
`packages/database` tal como el resto del proyecto.

## Complexity Tracking

*Sin violaciones — tabla no aplica.*
