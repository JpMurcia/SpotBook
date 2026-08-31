<!--
Sync Impact Report
- Version change: (template, unratified) → 1.0.0
- Modified principles: n/a (first ratification, all 5 slots filled from placeholders)
- Added sections: Restricciones Técnicas, Flujo de Trabajo (repurposed from generic
  Section 2/3 placeholders)
- Removed sections: none
- Templates requiring updates:
  - .specify/templates/plan-template.md ✅ no change needed (Constitution Check section
    already reads this file dynamically)
  - .specify/templates/spec-template.md ✅ no change needed (stack-agnostic by design)
  - .specify/templates/tasks-template.md ✅ no change needed (task categorization already
    matches Principio II — no test tasks unless requested)
  - .claude/skills/*/SKILL.md ✅ no agent-specific references to reconcile
- Follow-up TODOs: none — all placeholders resolved from project history
  (specs/001-sistema-reservas/plan.md, research.md, and this conversation).
-->

# SpotBook Constitution

## Core Principles

### I. TypeScript en todo el stack
Todo código de producción (apps/backend, apps/web, apps/mobile, packages/*) se escribe en
TypeScript con `strict: true`. No se introduce JavaScript plano salvo en archivos de
configuración que la herramienta correspondiente exige en ese formato (p. ej. `babel.config.js`,
`next.config.js`).
**Por qué**: el proyecto depende de tipos compartidos (`packages/shared-types`) entre 3 apps
distintas; mezclar JS sin tipar rompe esa garantía en silencio.

### II. Simplicidad sobre abstracción prematura (YAGNI)
No se introduce una herramienta, capa o abstracción hasta que el problema que resuelve
sea real y presente. Ejemplos ya aplicados en este proyecto: npm workspaces en vez de
Turborepo/Nx (se reconsiderará si los tiempos de build se vuelven un problema medible);
sin tareas de test automatizado por historia de usuario salvo que se pidan explícitamente;
tablas de catálogo (`servicios`) en vez de enums hardcodeados solo donde de verdad se
anticipa crecimiento.
**Por qué**: cada abstracción no solicitada es superficie que mantener y explicar; "tres
líneas parecidas" es preferible a una generalización especulativa.

### III. Verificación real antes de dar por completada una fase
Ninguna tarea o fase se marca completa solo porque el código compila o el linter pasa.
Se debe: (a) levantar el stack real (Docker/Postgres, backend, y cuando aplique el
frontend), (b) ejercer el flujo de punta a punta con datos reales (curl, o un navegador
real para UI), y (c) mostrar evidencia (salida de comandos, capturas) antes de reportar
éxito. Si una parte no se puede probar en el entorno disponible (p. ej. la app móvil sin
simulador), se declara explícitamente como no verificada — nunca se asume que funciona.
**Por qué**: en este proyecto, verificar de verdad encontró bugs reales que una simple
compilación no hubiera detectado (parámetro `?schema=public` incompatible con el driver,
comillas mal generadas por drizzle-kit en el tipo `geography`, una fuga de WKB crudo en
las respuestas, dos copias de React rompiendo el build de Next.js).

### IV. Aislamiento multi-tenant y por rol es no negociable
Todo endpoint que reciba un `:id` de un recurso propiedad de un propietario (local, cancha,
turno, solicitud de cancelación) DEBE validar que ese recurso pertenece al propietario
autenticado antes de leerlo o modificarlo, respondiendo 403 en caso contrario. Todo
endpoint restringido por rol DEBE usar los guards compartidos (`JwtAuthGuard`, `RolesGuard`
+ `@Roles(...)`), nunca una comprobación de rol ad-hoc dentro del controlador.
**Por qué**: es un marketplace multi-tenant (FR-011 de spec.md); una fuga de aislamiento
aquí significa que un propietario puede leer o alterar los datos de otro.

### V. Zod como única fuente de verdad para tipos y validación
Los DTOs de request/response se definen una sola vez, como esquemas Zod en
`packages/shared-types`, e infieren el tipo TypeScript desde ese esquema. Ningún
`apps/*` redefine un tipo que ya existe ahí. La validación de entrada en `apps/backend`
se hace exclusivamente vía `ZodValidationPipe` sobre esos esquemas compartidos.
**Por qué**: es la única forma de que Next.js, Expo y NestJS compartan el mismo contrato
sin decorators atados a un framework (se descartó `class-validator` por esta razón, ver
research.md §3).

## Restricciones Técnicas

- Stack fijo salvo nueva decisión documentada en `research.md` con su justificación:
  NestJS (API), Drizzle ORM + `postgres.js` (acceso a datos), PostgreSQL 16 + PostGIS 3.4,
  Next.js App Router (web), Expo/React Native (mobile), JWT (access + refresh) para auth.
- Toda columna o consulta espacial usa PostGIS (`geography`, `ST_DWithin`, `ST_X`/`ST_Y`) —
  no se aproxima geolocalización con columnas `lat`/`lng` planas y filtrado en memoria.
- Los tres roles (`jugador`, `propietario`, `superadmin`) viven en una única tabla
  `usuarios` con columna `rol`; no se crean tablas de identidad separadas por rol.
- Los secretos de desarrollo (JWT, contraseña de Postgres en `docker-compose.yml`) pueden
  vivir como defaults en código para que el proyecto arranque sin `.env`; en cualquier
  entorno desplegado, `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET`/`DATABASE_URL` reales son
  obligatorios vía variables de entorno (ver README.md de cada app).

## Flujo de Trabajo

- Una tarea de `tasks.md` = un commit (o un grupo lógico pequeño de tareas relacionadas),
  con mensaje que referencia los IDs de tarea (`T0XX`) cerrados.
- Antes de un `git commit`, se revisa `git status`/`git diff` en busca de archivos que no
  deberían entrar (credenciales, artefactos de build, locks de herramientas locales).
- Los checkpoints de `tasks.md` (fin de Setup, fin de Foundational, fin de cada historia
  de usuario) son puntos naturales para pausar y confirmar con el usuario antes de seguir
  a la siguiente fase — no se asume luz verde indefinida para continuar solo.

## Governance

Esta constitución prevalece sobre cualquier práctica ad-hoc dentro de este repositorio.
Cualquier enmienda se hace editando este archivo, incrementando la versión según semver
(MAJOR: se elimina o redefine un principio de forma incompatible con lo ya construido;
MINOR: se añade un principio o sección nueva; PATCH: aclaraciones de redacción sin cambio
de fondo), y actualizando `Última Enmienda` abajo. Un principio que se vuelve obsoleto se
marca como tal explícitamente en vez de borrarse en silencio, para que el historial de
decisiones (research.md de cada feature) siga siendo coherente con esta constitución.

**Versión**: 1.0.0 | **Ratificada**: 2026-08-30 | **Última Enmienda**: 2026-08-30
