# Implementation Plan: Bloqueo Manual de Turnos desde el Panel de Propietario

**Branch**: `006-bloqueo-turnos-panel` | **Date**: 2026-09-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/006-bloqueo-turnos-panel/spec.md`

## Summary

El backend ya soporta el bloqueo manual de turnos (`POST /canchas/:id/turnos/bloqueo`, estado
`bloqueado` en `turnos`, `apps/backend/src/propietario/turnos.{controller,service}.ts`), pero
`apps/web` no tiene ninguna pantalla que lo use. Esta feature es mayormente de interfaz: una
página nueva en el panel del propietario para elegir cancha + fecha, ver el estado de cada turno
del día (disponible/reservado/bloqueado, distinguidos visualmente) y bloquear uno con un motivo
sugerido o libre. Se agregan dos capacidades de backend pequeñas que hoy faltan: **listar las
canchas de un local propio** (hoy solo se crean inline al dar de alta el local, nunca se vuelven a
listar — necesario para que el propietario elija una) y **revertir** un bloqueo (señalada en la
propia spec, Assumptions/US3). La lectura de turnos de un día reutiliza el endpoint público ya
existente (`GET /canchas/:id/turnos?fecha=`), sin duplicarlo, porque no expone nada que un jugador
no vea ya al buscar horarios.

## Technical Context

**Language/Version**: TypeScript 5.5, `strict: true` (Principio I)

**Primary Dependencies**: NestJS 10 + Drizzle ORM (backend, ya existente, sin dependencias
nuevas); Next.js 14 App Router + Tailwind CSS (web, ya existente, sin dependencias nuevas); Zod
(`packages/shared-types`, ya existente)

**Storage**: PostgreSQL 16 (Docker, ya existente) — **sin tablas ni columnas nuevas**; se reutiliza
el enum `estado_turno` (`disponible` | `reservado` | `bloqueado`) ya modelado desde `001`

**Testing**: Jest + Supertest en `apps/backend` (mismo patrón que las 24 pruebas e2e existentes)

**Target Platform**: Web (`apps/web`, panel del propietario) + un endpoint nuevo en `apps/backend`

**Project Type**: Web application (monorepo existente)

**Performance Goals**: bloquear o liberar un turno debe completarse en menos de 30 segundos desde
que se abre la vista (SC-001/SC-004) — sin requisitos nuevos de throughput, mismo volumen de
escritura que las reservas ya existentes

**Constraints**: un turno `reservado` nunca puede pasar a `bloqueado` (FR-004, ya lo garantiza
`TurnosService.bloquear` con `ConflictException`); liberar un turno debe fallar de forma clara si
alguien más ya lo tomó entre que se abrió la vista y se confirmó la acción (Edge Case de
condición de carrera, ya mitigado por la unicidad `canchaFechaHoraUnique` + el chequeo de estado
antes de actualizar)

**Scale/Scope**: 2 endpoints nuevos (listar canchas de un local propio, liberar un turno), 1
página nueva en `apps/web` con su modal de bloqueo, sin cambios de esquema

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. TypeScript en todo el stack**: código nuevo (backend + web) en TypeScript estricto. ✅
- **II. YAGNI**: se descartó un endpoint propietario duplicado para *listar* turnos (el ya
  existente de `jugador` alcanza y ya está probado); no se agrega bloqueo recurrente/masivo ni
  expiración automática (explícitamente fuera de alcance en la spec). ✅ Sin violación.
- **III. Verificación real antes de completar**: se verificará con datos reales que un turno
  bloqueado deja de estar `disponible` para `GET /canchas/:id/turnos` (vista de jugador), que
  bloquear un turno `reservado` sigue devolviendo 409, y que liberar un turno `bloqueado` lo
  regresa a `disponible` de inmediato. ✅ Ver quickstart.md.
- **IV. Aislamiento multi-tenant y por rol**: el endpoint nuevo de liberar reutiliza
  `CanchasService.obtenerYValidar` (mismo guard que ya usa `bloquear`) para impedir que un
  propietario libere turnos de canchas ajenas (FR-007). ✅ Sin violación.
- **V. Zod como única fuente de verdad**: no se necesita un DTO de request nuevo (liberar no lleva
  body); la respuesta reutiliza el esquema `Turno` ya existente en `packages/shared-types`. ✅
- **VI. SOLID/Clean Architecture/DRY**: `liberar()` se agrega a `TurnosService` (propietario) ya
  existente, junto a `bloquear()` — mismo agregado, misma responsabilidad, sin un service nuevo.
  ✅ Sin violación.
- **VII. Tailwind CSS**: la página y el modal nuevos usan exclusivamente clases Tailwind, mismos
  tokens de marca del panel Propietario ya vigente (`DashboardHeader`, paleta del prototipo). ✅
- **VIII. Swagger/OpenAPI**: el endpoint nuevo se documenta con los decoradores `@nestjs/swagger`
  ya usados en `TurnosController`. ✅
- **IX. Notificaciones WhatsApp**: no aplica — la spec descarta explícitamente notificar al
  jugador ante un bloqueo (Assumptions, "un turno bloqueado nunca llegó a tener una reserva").
- **X. Identidad visual**: los tres estados de turno (disponible/reservado/bloqueado) usan la
  paleta ya vigente (verde de marca para disponible, y dos tonos distintos y consistentes para
  reservado/bloqueado, sin introducir colores nuevos fuera del token set del prototipo). ✅

**Resultado**: ninguna violación que requiera `Complexity Tracking`.

## Project Structure

### Documentation (this feature)

```text
specs/006-bloqueo-turnos-panel/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
apps/backend/src/propietario/
├── canchas.controller.ts  # + GET /locales/:id/canchas
├── canchas.service.ts     # + listarPorLocal(propietarioId, localId)
├── turnos.controller.ts   # + DELETE /canchas/:id/turnos/:turnoId/bloqueo
└── turnos.service.ts      # + liberar(propietarioId, canchaId, turnoId)

apps/web/src/app/propietario/locales/[id]/canchas/
└── page.tsx                 # NUEVO: lista las canchas del local con link a su vista de turnos

apps/web/src/app/propietario/locales/[id]/canchas/[canchaId]/turnos/
└── page.tsx                # NUEVO: selector de fecha, grilla de turnos del día, modal de bloqueo

apps/web/src/lib/api.ts     # + canchasPorLocal(localId), turnosPorCancha(canchaId, fecha), bloquearTurno(...), liberarTurno(...)
```

**Structure Decision**: se extiende `apps/backend/src/propietario/turnos.*` (ya existente, sin
service ni controller nuevos) y se agrega una única página anidada bajo la ruta ya establecida de
un local propio en `apps/web`, siguiendo el mismo patrón de anidación que
`propietario/locales/nuevo`.

## Complexity Tracking

*Sin violaciones — tabla no aplica.*
