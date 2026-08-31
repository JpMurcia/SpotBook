# Implementation Plan: Sistema de Reservas de Canchas Sintéticas (Fútbol y Voleibol)

**Branch**: `001-sistema-reservas` | **Date**: 2026-08-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-sistema-reservas/spec.md`

## Summary

Plataforma multi-tenant de reserva de canchas sintéticas (fútbol y voleibol) con tres módulos: Jugador (búsqueda geoespacial y reserva de turnos), Propietario (alta y administración de locales/canchas) y SuperAdmin (aprobación de locales y analíticas). Enfoque técnico: monorepo TypeScript (Next.js + Expo + NestJS) sobre PostgreSQL/PostGIS, con Drizzle ORM para aprovechar las consultas espaciales que exige la búsqueda por geolocalización (ver [research.md](research.md)), pago gestionado presencialmente fuera de la plataforma, y coordinación jugador↔propietario vía enlace directo a WhatsApp.

## Technical Context

**Language/Version**: TypeScript en todo el monorepo; Node.js 24.x (runtime ya instalado en el entorno de desarrollo).

**Primary Dependencies**: NestJS (API), Drizzle ORM + `postgres.js` (acceso a datos), Zod (validación/DTOs compartidos), Next.js (dashboard admin + landing), Expo + React Native + `react-native-maps` + `expo-location` (app Jugador). Justificación de NestJS/Drizzle en [research.md §1-2](research.md).

**Storage**: PostgreSQL 16 + PostGIS 3.4, vía Docker en el puerto 5401 (`docker-compose.yml`, ya creado). Ver esquema completo en [data-model.md](data-model.md).

**Testing**: Jest + Supertest (backend, contratos HTTP), Jest (web), React Native Testing Library (mobile). Ver [research.md §8](research.md).

**Target Platform**: Backend en contenedor Linux (Docker); Web responsive (Next.js, SSR); Mobile iOS + Android vía Expo.

**Project Type**: Monorepo multi-app (web + mobile + API) — no encaja en las opciones "single project" ni "web application" simples de la plantilla; ver estructura real más abajo.

**Performance Goals**: p95 < 300ms en búsqueda geoespacial (`GET /canchas/search`), p95 < 200ms en el resto de endpoints CRUD. Supuesto documentado en [research.md §10](research.md) (el usuario no fijó una meta numérica).

**Constraints**: Coordenadas en SRID 4326 (WGS84); sin soporte offline (app requiere conectividad); sin procesamiento de pagos en la plataforma (FR-015).

**Scale/Scope**: Escala inicial ~500 usuarios concurrentes, piloto en una sola región/ciudad (supuesto, no especificado por el usuario).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` fue ratificado como v1.0.0 el 2026-08-30 (posterior a la
implementación de US1-US3; ver T049 en tasks.md). Re-chequeo retroactivo contra los 5
principios:

- **I. TypeScript en todo el stack** — cumple (todo `apps/*` y `packages/*` es TS estricto).
- **II. Simplicidad sobre abstracción prematura** — cumple (npm workspaces, sin capa de test no solicitada).
- **III. Verificación real antes de completar una fase** — cumple (cada fase se validó con curl y/o navegador real antes de reportarse como hecha).
- **IV. Aislamiento multi-tenant y por rol** — cumple (`LocalesService.assertPropietario`, `RolesGuard` en todos los controladores de Propietario/SuperAdmin).
- **V. Zod como única fuente de verdad** — cumple (`packages/shared-types`, `ZodValidationPipe` en todos los endpoints).

Sin violaciones registradas.

## Project Structure

### Documentation (this feature)

```text
specs/001-sistema-reservas/
├── plan.md              # Este archivo (/speckit-plan)
├── research.md          # Fase 0 (/speckit-plan)
├── data-model.md         # Fase 1 (/speckit-plan)
├── quickstart.md         # Fase 1 (/speckit-plan)
├── contracts/             # Fase 1 (/speckit-plan)
│   ├── auth.md
│   ├── jugador.md
│   ├── propietario.md
│   └── superadmin.md
├── checklists/
│   └── requirements.md
└── tasks.md              # Fase 2 (/speckit-tasks — no creado por /speckit-plan)
```

### Source Code (repository root)

```text
apps/
├── web/                  # Next.js — Dashboard Admin (Propietario, SuperAdmin) & Landing SEO
│   ├── src/
│   │   ├── app/          # rutas (App Router)
│   │   ├── components/
│   │   └── lib/          # cliente HTTP hacia apps/backend
│   └── tests/
├── mobile/               # Expo / React Native — app Jugador
│   ├── src/
│   │   ├── screens/      # mapa, búsqueda, detalle de local, confirmación de reserva
│   │   ├── components/
│   │   └── lib/
│   └── tests/
└── backend/              # NestJS — API REST
    ├── src/
    │   ├── auth/
    │   ├── jugador/      # búsqueda, turnos, reservas, solicitudes-cancelacion
    │   ├── propietario/  # locales, canchas, servicios, bloqueos
    │   ├── superadmin/   # aprobación de locales, analíticas
    │   └── common/       # guards de rol, filtros, DTOs base
    └── tests/
        ├── contract/     # Supertest contra contracts/*.md
        ├── integration/
        └── unit/

packages/
├── database/             # Drizzle: schema.ts (tablas de data-model.md), migraciones, seed
└── shared-types/          # Esquemas Zod + tipos TS inferidos (DTOs de contracts/*.md)
```

**Structure Decision**: Monorepo `apps/` + `packages/` (ya creado en el PASO 3 de este proyecto). Los tres apps consumen `packages/shared-types` para no duplicar DTOs, y solo `apps/backend` (vía `packages/database`) tiene acceso directo a PostgreSQL — `apps/web` y `apps/mobile` hablan con la base de datos únicamente a través de la API REST de `apps/backend`, nunca directamente.

## Complexity Tracking

> Sin violaciones que justificar: la constitución todavía no define gates (ver Constitution Check arriba), por lo que no hay complejidad que trackear contra reglas inexistentes.
