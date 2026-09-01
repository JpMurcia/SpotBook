# Implementation Plan: Panel de Métricas del Propietario

**Branch**: `004-dashboard-propietario` (sin branch de git dedicada — se trabaja sobre `master`,
mismo patrón que `001`/`002`/`003`) | **Date**: 2026-08-31 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/004-dashboard-propietario/spec.md`

## Summary

Agregar un dashboard propio para el rol Propietario: hoy no existe ninguna vista de métricas
filtrada a los locales de un propietario — el único panel de analíticas (`admin/analiticas`) es
global y exclusivo de SuperAdmin. Se agrega un endpoint nuevo y aislado por propietario
(`GET /propietario/dashboard`) que agrega en vivo reservas de hoy, ocupación, ingresos estimados y
el resultado de las notificaciones automáticas de WhatsApp (`002-notificaciones-whatsapp`), y una
página nueva en el panel web que lo consume — sin tablas nuevas, sin job de reporting, reutilizando
el mismo patrón de agregación que ya usa `AnaliticasService` (ver [research.md](research.md)).

## Technical Context

**Language/Version**: TypeScript en todo el stack; NestJS 10 (backend) + Next.js 14 App Router
(web) — sin cambios de versión respecto a 001.

**Primary Dependencies**: reutiliza NestJS/Drizzle ORM/Zod ya existentes; sin librerías nuevas ni
en `apps/backend` ni en `apps/web` — mismo patrón de queries que
[analiticas.service.ts](../../apps/backend/src/superadmin/analiticas.service.ts) y mismas clases
Tailwind que las páginas de `apps/web/src/app/propietario` existentes.

**Storage**: PostgreSQL 16 (mismo, vía `packages/database`); sin tabla ni columna nueva — solo
queries de agregación nuevas sobre `reservas`/`turnos`/`canchas`/`locales`/`notificaciones_whatsapp`
ya existentes (ver [data-model.md](data-model.md)).

**Testing**: Jest + Supertest (mismo patrón que 001), sin tareas de test automatizado nuevas por
historia salvo que se pidan explícitamente (mismo criterio ya usado en 001/002); verificación real
de punta a punta vía [quickstart.md](quickstart.md).

**Target Platform**: mismo backend en contenedor Linux (Docker) + panel web Next.js — sin apps ni
servicios nuevos.

**Project Type**: extensión del monorepo existente — código nuevo en `apps/backend`,
`packages/shared-types` y `apps/web`; no se crea ningún proyecto/app nueva.

**Performance Goals**: el dashboard carga en menos de 2 segundos (SC-004 de spec.md); las queries
de agregación nuevas no deben degradar los endpoints de Propietario ya existentes.

**Constraints**: cada métrica DEBE quedar aislada por `propietarioId` sin excepción (FR-004,
Principio IV) — es el requisito central de esta feature, no un detalle secundario.

**Scale/Scope**: mismo alcance que 001 (~500 usuarios concurrentes); sin selector de fecha
personalizado ni filtro por local individual en esta iteración (ver Assumptions de spec.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. TypeScript en todo el stack** — cumple: controller, service, schema y página nuevos, 100%
  TS estricto.
- **II. Simplicidad sobre abstracción prematura** — cumple: sin capa de reporting ni job
  programado nuevo ([research.md §2, §5](research.md)); un endpoint nuevo y aislado en vez de
  generalizar `admin/analiticas` con un parámetro condicional ([research.md §1](research.md)).
- **III. Verificación real antes de completar una fase** — se aplicará al implementar: no se
  reporta completa sin ejecutar [quickstart.md](quickstart.md) contra el backend y el panel web
  reales, con datos de al menos dos propietarios distintos (para probar el aislamiento).
- **IV. Aislamiento multi-tenant y por rol** — es el requisito central de esta feature (FR-004):
  cada query de `DashboardService` filtra por `locales.propietario_id = :propietarioId`; el
  endpoint usa `JwtAuthGuard` + `RolesGuard` + `@Roles('propietario')`, igual que el resto de
  `apps/backend/src/propietario/*`.
- **V. Zod como única fuente de verdad** — cumple: `PropietarioDashboard` se define una sola vez en
  `packages/shared-types`, sin tipo paralelo en `apps/backend` ni `apps/web`.
- **VI. SOLID, Clean Architecture y DRY** — cumple: `DashboardController` solo delega,
  `DashboardService` concentra las queries de agregación (mismo corte controller/service que el
  resto del módulo); reutiliza el patrón `sql<string>\`count(*)\`` ya usado por `AnaliticasService`
  en vez de introducir una forma distinta de agregar datos.
- **VII. Tailwind CSS** — cumple: la página nueva de `apps/web` usa las mismas clases utilitarias y
  tokens de marca que las páginas de Propietario ya existentes, sin CSS nuevo.
- **VIII. Documentación de API vía Swagger/OpenAPI** — cumple: el endpoint nuevo se documenta con
  `@ApiTags`/`@ApiOperation`/`@ApiResponse` (incluyendo 401/403), igual que el resto de
  `apps/backend/src/propietario/*` — ver [contracts/dashboard.md](contracts/dashboard.md).
- **IX. Notificaciones automatizadas por WhatsApp** — no agrega ni modifica el envío; solo *lee*
  `notificaciones_whatsapp`, ya escrita por `002-notificaciones-whatsapp`, sin tocar esa feature.
- **X. Identidad visual** — cumple: reutiliza el layout de doble tono ya establecido para el panel
  Propietario (`DashboardHeader`) y los tokens de marca ya fijados (`#22c55e`/`#0f172a`); el
  prototipo no define tarjetas de métrica pixel-a-pixel para esta pantalla, así que se siguen los
  mismos tokens/componentes ya en uso en vez de inventar un estilo nuevo.

Sin violaciones. Nada que registrar en Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/004-dashboard-propietario/
├── plan.md                    # Este archivo (/speckit-plan)
├── research.md                # Fase 0 (/speckit-plan)
├── data-model.md              # Fase 1 (/speckit-plan) — sin tablas nuevas
├── quickstart.md              # Fase 1 (/speckit-plan)
├── contracts/
│   └── dashboard.md           # Fase 1 (/speckit-plan) — único endpoint nuevo de esta feature
├── checklists/
│   └── requirements.md
└── tasks.md                   # Fase 2 (/speckit-tasks — no creado por /speckit-plan)
```

### Source Code (repository root)

```text
apps/backend/src/propietario/
├── dashboard.controller.ts    # nuevo — GET /propietario/dashboard
├── dashboard.service.ts       # nuevo — agregación por propietarioId (research.md)
└── propietario.module.ts      # + registrar DashboardController/DashboardService

packages/shared-types/src/
└── local.ts                   # + esquema PropietarioDashboard (junto a Analiticas existente)

apps/web/src/
├── app/propietario/
│   ├── dashboard/page.tsx     # nuevo
│   └── layout.tsx             # + link "Dashboard" en el nav (junto a Mis locales/Solicitudes)
└── lib/api.ts                  # + api.propietarioDashboard()
```

**Structure Decision**: se extiende `apps/backend/src/propietario` (mismo corte
controller/service que ya usa el módulo), `packages/shared-types` (un esquema nuevo) y
`apps/web/src/app/propietario` (una página nueva); no se crean apps/servicios nuevos y no se toca
`packages/database` — sin tablas nuevas (ver [data-model.md](data-model.md)).

## Complexity Tracking

> Sin violaciones que justificar (ver Constitution Check arriba).
