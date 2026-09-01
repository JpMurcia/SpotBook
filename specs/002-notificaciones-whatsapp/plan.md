# Implementation Plan: Notificaciones Automáticas por WhatsApp

**Branch**: `002-notificaciones-whatsapp` (sin branch de git dedicada — se trabaja sobre `master`,
mismo patrón que `001-sistema-reservas`) | **Date**: 2026-08-31 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-notificaciones-whatsapp/spec.md`

## Summary

Reemplazar la dependencia de que el jugador envíe manualmente el enlace `wa.me` por un envío
automático que la propia plataforma hace al propietario cuando se confirma una reserva, usando
WhatsApp Business Platform vía Meta Cloud API directo (decisión ya tomada por el dueño del
proyecto). El enlace manual no se retira: queda como respaldo mientras el canal automatizado se
verifica end-to-end (Principio IX de la constitución). Enfoque técnico: un cliente HTTP delgado
sobre `fetch` nativo (sin SDK nuevo), invocado de forma no bloqueante desde `ReservasService` tras
confirmar la reserva, con cada intento registrado en una tabla nueva (`notificaciones_whatsapp`)
para poder auditar fallos sin necesitar cola/infraestructura nueva (ver [research.md](research.md)).

## Technical Context

**Language/Version**: TypeScript en todo el stack; Node.js 24.x — sin cambios respecto a 001.

**Primary Dependencies**: reutiliza NestJS/Drizzle ORM/Zod ya existentes en `apps/backend`;
llamada saliente a Meta Graph API vía `fetch` nativo de Node, sin SDK nuevo (ver
[research.md §1](research.md)).

**Storage**: PostgreSQL 16 (mismo, vía `packages/database`) + tabla nueva
`notificaciones_whatsapp` (ver [data-model.md](data-model.md)).

**Testing**: Jest + Supertest (mismo patrón que 001), con el cliente HTTP hacia Meta mockeado en la
frontera del proceso (ver [research.md §4](research.md)); verificación real end-to-end manual vía
[quickstart.md](quickstart.md) contra el test number de Meta.

**Target Platform**: mismo backend en contenedor Linux (Docker) — sin apps ni servicios nuevos.

**Project Type**: extensión del monorepo existente — no se crea ningún proyecto/app nueva, solo
código dentro de `apps/backend` y `packages/database`.

**Performance Goals**: el envío de la notificación no debe agregar latencia perceptible a
`POST /reservas` (invocación no bloqueante, ver [research.md §2](research.md)); mismos objetivos de
001 para el resto de endpoints (sin cambios).

**Constraints**: los mensajes deben usar una plantilla pre-aprobada por Meta (restricción de la
plataforma WhatsApp, no del proyecto); el número emisor de desarrollo es el test number gratuito
de Meta, no el número personal del dueño del proyecto (spec.md → Assumptions); sin reintento
automático en esta iteración (FR-007 solo exige poder auditar, no reintentar solo).

**Scale/Scope**: mismo alcance que 001 (~500 usuarios concurrentes); un solo evento dispara
notificación (reserva confirmada) — cancelaciones y otros avisos quedan fuera de alcance (spec.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. TypeScript en todo el stack** — cumple: código nuevo 100% TS estricto, sin excepciones.
- **II. Simplicidad sobre abstracción prematura** — cumple: sin SDK de terceros, sin cola/Redis;
  fire-and-forget + una tabla de auditoría es la solución más simple que satisface FR-005/FR-007
  (research.md §1-3).
- **III. Verificación real antes de completar una fase** — se aplicará al implementar: esta
  feature no se reporta completa sin ejecutar [quickstart.md](quickstart.md) contra el test number
  real de Meta — no alcanza con que el mock de los tests automatizados pase.
- **IV. Aislamiento multi-tenant y por rol** — cumple: el destinatario (`propietario_id`) se deriva
  del mismo dato ya validado por `ReservasService` en 001; esta feature no expone ningún endpoint
  nuevo por `:id` que necesite un guard adicional.
- **V. Zod como única fuente de verdad** — cumple para cualquier tipo interno nuevo (el payload que
  arma `WhatsappNotificacionesService`); el contrato con Meta es externo, no un DTO de
  `packages/shared-types` (documentado en [contracts/meta-cloud-api.md](contracts/meta-cloud-api.md),
  ver nota en Complexity Tracking).
- **VI. SOLID, Clean Architecture y DRY** — cumple: `WhatsappCloudApiClient` (I/O puro hacia Meta)
  y `WhatsappNotificacionesService` (arma el mensaje, decide componentes, persiste el intento) son
  responsabilidades separadas; `ReservasService` solo invoca al segundo, no conoce a Meta.
- **VII. Tailwind CSS** — no aplica (sin UI nueva en esta feature).
- **VIII. Documentación de API vía Swagger/OpenAPI** — no aplica: esta feature no agrega ningún
  endpoint HTTP nuevo expuesto por `apps/backend` (ver Project Structure). Si en el futuro se
  agrega un endpoint de auditoría/reintento sobre `notificaciones_whatsapp`, ese sí deberá
  documentarse con Swagger.
- **IX. Notificaciones automatizadas por WhatsApp** — es la razón de ser de esta feature; el
  enlace `wa.me` no se retira hasta verificación end-to-end real (cumple por diseño).
- **X. Identidad visual** — no aplica (sin UI).

Sin violaciones. Nada que registrar en Complexity Tracking más allá de la nota aclaratoria abajo.

## Project Structure

### Documentation (this feature)

```text
specs/002-notificaciones-whatsapp/
├── plan.md                    # Este archivo (/speckit-plan)
├── research.md                # Fase 0 (/speckit-plan)
├── data-model.md              # Fase 1 (/speckit-plan)
├── quickstart.md              # Fase 1 (/speckit-plan)
├── contracts/
│   └── meta-cloud-api.md      # Fase 1 (/speckit-plan) — contrato saliente hacia Meta
├── checklists/
│   └── requirements.md
└── tasks.md                   # Fase 2 (/speckit-tasks — no creado por /speckit-plan)
```

### Source Code (repository root)

```text
apps/backend/src/
├── common/
│   ├── whatsapp-link.util.ts              # ya existe — sin cambios, sigue siendo el respaldo manual
│   └── whatsapp/                          # nuevo
│       ├── whatsapp-cloud-api.client.ts       # fetch hacia graph.facebook.com (I/O puro)
│       └── whatsapp-notificaciones.service.ts # arma el mensaje, invoca al client, persiste el intento
└── jugador/
    └── reservas.service.ts                # ya existe — un punto de invocación nuevo, no bloqueante,
                                            # tras el commit de la transacción de POST /reservas

packages/database/src/
├── schema.ts                              # + tabla notificaciones_whatsapp
└── migrations/                            # + migración nueva
```

**Structure Decision**: se extiende `apps/backend` (mismo NestJS) y `packages/database` (mismo
Drizzle) del monorepo ya existente — no se crea ningún proyecto/app nueva. Un módulo nuevo y
autocontenido (`common/whatsapp/`) en vez de mezclar el cliente de Meta dentro de `jugador/`,
porque no es lógica propia del dominio Jugador sino una integración transversal que
`ReservasService` simplemente invoca (Principio VI).

## Complexity Tracking

> Sin violaciones que justificar (ver Constitution Check arriba). Nota aparte, no una violación:
> el contrato con Meta en `contracts/meta-cloud-api.md` describe una integración saliente, a
> diferencia de los contratos de [001](../001-sistema-reservas/contracts/) que documentan
> endpoints entrantes de `apps/backend` — se documenta en el mismo directorio por consistencia con
> el resto del proyecto, no porque sea un DTO de `packages/shared-types` (Principio V sigue
> aplicando solo a contratos internos entre las 3 apps).
