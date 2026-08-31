<!--
Sync Impact Report
- Version change: 1.0.0 → 1.1.0
- Modified principles: n/a (I-V preservados verbatim de la ratificación original)
- Added principles: VI. SOLID, Clean Architecture y DRY en el diseño del código;
  VII. Tailwind CSS como único sistema de estilos; VIII. Documentación de API vía
  Swagger/OpenAPI; IX. Notificaciones automatizadas por WhatsApp; X. Identidad visual —
  el prototipo interactivo es la fuente de verdad
- Added sections: none (contenido nuevo añadido como principios, no como secciones top-level)
- Modified sections: Restricciones Técnicas (bullet "Stack fijo..." extendida con
  Tailwind CSS/NativeWind y `@nestjs/swagger`)
- Removed sections: none
- Templates requiring updates:
  - .specify/templates/plan-template.md ✅ no change needed (Constitution Check section
    ya lee este archivo dinámicamente, sin referencias a principios específicos)
  - .specify/templates/spec-template.md ✅ no change needed (agnóstico de stack por diseño)
  - .specify/templates/tasks-template.md ✅ no change needed (categorización de tareas ya
    genérica, sin referencias a principios específicos)
  - .claude/skills/*/SKILL.md ✅ sin referencias específicas a reconciliar
  - .specify/extensions.yml — revisado: sin hooks before_constitution/after_constitution
    registrados (solo after_specify/after_plan de agent-context), ninguno que ejecutar
- Follow-up TODOs:
  - README.md / ARCHITECTURE.md (raíz del repo) deben reflejar que Tailwind/NativeWind y
    @nestjs/swagger son retrofits pendientes — no estaban instalados en apps/web,
    apps/mobile ni apps/backend al momento de esta enmienda (verificado en package.json).
    Se resuelve en esta misma sesión.
  - Proveedor concreto de WhatsApp Business Platform (Principio IX): pendiente de
    research.md de una futura feature.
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

### VI. SOLID, Clean Architecture y DRY en el diseño del código
El código de `apps/backend` sigue Clean Architecture dentro de los límites ya existentes
(`module` → `controller` → `service` → acceso a datos vía `packages/database`): un
controller no contiene lógica de negocio, un service no conoce detalles de HTTP. Las
clases y funciones respetan SOLID — en particular Single Responsibility (un service por
agregado, no un "GodService") y Dependency Inversion (los services dependen de la
abstracción del provider de Drizzle, no de un cliente de Postgres instanciado a mano).
DRY se aplica reutilizando `packages/shared-types` y utilidades de `apps/backend/src/common`
en vez de duplicar validación o formateo. Estos principios se subordinan al Principio II
(YAGNI): no se crean interfaces, factories o capas de indirección para un único caso de uso
hipotético — SOLID/Clean Architecture describen cómo organizar el código que sí es
necesario, no una licencia para abstraer de más.
**Por qué**: el pedido explícito del propietario del proyecto es aplicar SOLID/Clean
Architecture/DRY de forma estricta; formalizarlo evita que quede como una aspiración vaga
y lo ata al principio de simplicidad ya vigente para que no se contradigan entre sí.

### VII. Tailwind CSS como único sistema de estilos
Todo estilo visual en `apps/web` (vía `tailwindcss` + PostCSS) y `apps/mobile` (vía
NativeWind, que compila clases Tailwind a estilos de React Native) se expresa con clases
utilitarias de Tailwind. No se introduce CSS-in-JS, `styled-components`, Sass ni hojas de
estilo manuales para UI nueva; los tokens de color/espaciado se centralizan en el
`tailwind.config` de cada app en vez de repetirse hardcodeados por componente.
**Por qué**: mantiene un único lenguaje de estilos entre las tres apps del monorepo y
permite que el token de marca (Principio X) se defina una vez y se herede en todos lados.

### VIII. Documentación de API vía Swagger/OpenAPI
Todo endpoint de `apps/backend` se documenta con los decoradores de `@nestjs/swagger`
(`@ApiTags`, `@ApiOperation`, `@ApiResponse`, DTOs anotados) y queda expuesto en
`/api/docs`. Un endpoint nuevo no se considera terminado hasta que aparece correctamente
en el Swagger UI generado, incluyendo sus respuestas de error relevantes (401/403/404/409).
**Por qué**: con 3 apps consumidoras (web, mobile, y futuros integradores) y contratos hoy
documentados solo como Markdown en `specs/*/contracts/`, un contrato ejecutable/interactivo
reduce el desfase entre lo documentado y lo implementado.

### IX. Notificaciones automatizadas por WhatsApp
Más allá del enlace `wa.me` ya existente (que el jugador abre y envía manualmente al
reservar), el sistema DEBE evolucionar hacia notificaciones automatizadas — confirmación de
reserva y avisos relevantes — enviadas por la plataforma al propietario vía WhatsApp
Business Platform (Meta Cloud API o un proveedor equivalente tipo Twilio/360dialog). La
elección concreta del proveedor, el manejo de plantillas de mensaje aprobadas por Meta y el
modelo de costos son una decisión técnica pendiente que se documenta en el `research.md` de
la feature que la implemente — esta constitución fija la obligación, no la implementación.
El enlace `wa.me` actual no se retira mientras no exista un reemplazo automatizado
funcionando end-to-end (Principio III: no se reporta completo sin verificación real).
**Por qué**: el pedido del propietario del proyecto es envío automatizado a los dueños de
canchas, un salto real de alcance frente al deep-link actual (requiere cuenta de negocio
verificada y tiene costo por conversación) que merece quedar explícito para no asumirse
como "ya hecho".

### X. Identidad visual: el prototipo interactivo es la fuente de verdad
El prototipo en `docs/SpotBook_ Prototipo interactivo/SpotBook.dc.html` fija la dirección
visual del producto y no se reinterpreta libremente. Paleta base (valores reales extraídos
del prototipo, a usar como tokens de Tailwind):
- Acento verde: `#22c55e` (primario), `#16a34a` (hover/oscuro), `#052e16` (fondo de badge oscuro)
- Superficies oscuras: `#0f172a`, `#0b1220` (navegación, app móvil Jugador en tema oscuro completo)
- Superficies claras con tinte verde: `#eef1f0`, `#f1f5f4`, `#e8efe9` (paneles de datos del propietario)
- Texto: `#e2e8f0` (claro sobre oscuro), `#64748b` / `#94a3b8` (mutado)
El panel Propietario usa un layout de doble tono (navegación lateral oscura + área de
contenido clara); la app Jugador usa tema oscuro completo. Iconografía simple de un solo
trazo (estilo `lucide-react` / `lucide-react-native`), sin mezclar sets de íconos distintos.
**Por qué**: sin una referencia concreta, "moderno y deportivo" es subjetivo y deriva en
inconsistencia entre las 3 apps; estos valores ya están validados por el propietario del
proyecto en el prototipo.

## Restricciones Técnicas

- Stack fijo salvo nueva decisión documentada en `research.md` con su justificación:
  NestJS (API), Drizzle ORM + `postgres.js` (acceso a datos), PostgreSQL 16 + PostGIS 3.4,
  Next.js App Router (web), Expo/React Native (mobile), JWT (access + refresh) para auth,
  Tailwind CSS + NativeWind (estilos, Principio VII), `@nestjs/swagger` (documentación de
  API, Principio VIII).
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

**Versión**: 1.1.0 | **Ratificada**: 2026-08-30 | **Última Enmienda**: 2026-08-30
