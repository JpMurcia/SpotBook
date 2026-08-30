# Research & Technical Decisions: Sistema de Reservas de Canchas Sintéticas

**Feature**: `001-sistema-reservas` | **Date**: 2026-08-30

Este documento resuelve los puntos técnicos abiertos del `plan.md`, incluyendo las dos decisiones que el usuario delegó explícitamente al arquitecto (framework de API y ORM).

## 1. Framework de la API backend: NestJS (sobre Express)

- **Decision**: NestJS.
- **Rationale**: El sistema es multi-tenant con tres roles claramente diferenciados (Jugador, Propietario, SuperAdmin) que requieren módulos, guards de autorización por rol y validación de DTOs consistentes. NestJS aporta esa estructura de forma nativa (módulos, DI, Guards, Pipes, decoradores), lo que reduce la deriva arquitectónica típica de Express en proyectos que crecen ("megaproyecto"). Su integración con TypeScript es de primera clase y encaja con el monorepo TS ya definido. Además, genera documentación OpenAPI/Swagger casi gratis, útil para los contratos de API de este mismo plan.
- **Alternatives considered**: Express — más liviano y con menor curva de entrada, pero exige imponer manualmente convenciones (estructura de carpetas, RBAC, validación) que NestJS ya resuelve; para un proyecto con 3 roles y multi-tenancy, el costo de mantener esas convenciones a mano supera el ahorro inicial de simplicidad.

## 2. Capa de acceso a datos: Drizzle ORM (sobre Prisma)

- **Decision**: Drizzle ORM + driver `postgres.js` (o `node-postgres`).
- **Rationale**: La consulta más importante del producto (búsqueda de canchas por geolocalización, historia P1) depende de tipos y funciones espaciales de PostGIS (`geography(Point,4326)`, `ST_DWithin`, `ST_Distance`). Prisma no tiene soporte de primera clase para tipos geoespaciales: requiere declarar la columna como `Unsupported("geography(Point,4326)")` y recurrir a `$queryRaw` para cualquier filtro espacial, perdiendo el tipado en justo la query más crítica del sistema. Drizzle es un query-builder "SQL-first": permite mezclar fragmentos `sql` (para `ST_DWithin`, etc.) dentro de una consulta por lo demás tipada, sin salir a una capa "raw" completamente separada, y tiene menor overhead en runtime.
- **Alternatives considered**: Prisma — mejor DX "out of the box" y migraciones más maduras, pero el manejo de PostGIS es de segunda clase; TypeORM — soporte histórico de PostGIS vía `geometry` column type, pero el proyecto está en mantenimiento menos activo y su API de query builder es menos type-safe que Drizzle.
- **Nota**: el `DATABASE_URL` de ejemplo (`.env.example`) trae `?schema=public`, que es una convención propia de Prisma. Con Drizzle ese parámetro es simplemente ignorado por el driver de Postgres subyacente (no rompe nada, ya que `public` ya es el schema por defecto).

## 3. Validación y tipos compartidos: Zod en `packages/shared-types`

- **Decision**: Definir los DTOs como esquemas Zod en `packages/shared-types`, e inferir los tipos TypeScript desde esos esquemas (`z.infer`).
- **Rationale**: Zod es agnóstico de framework, así que el mismo esquema de validación se puede usar en el backend (NestJS, validando request bodies) y en el frontend/mobile (validar formularios antes de enviarlos), evitando duplicar reglas de validación en 3 apps distintas. Alternativas como `class-validator` quedan atadas a decoradores de NestJS y no son reutilizables en Next.js/Expo.
- **Alternatives considered**: `class-validator` + `class-transformer` (acoplado a NestJS, no reusable en el mobile/web), Yup (menos soporte de inferencia de tipos TS que Zod).

## 4. Autenticación y autorización

- **Decision**: JWT (access token corto + refresh token), con un claim de rol (`jugador` | `propietario` | `superadmin`) verificado mediante Guards de NestJS. Contraseñas con hash `argon2`.
- **Rationale**: Es el patrón estándar para separar la API (consumida por 2 clientes: Next.js y Expo) de la sesión; evita depender de cookies de sesión de servidor, que son más difíciles de manejar desde una app móvil nativa.
- **Alternatives considered**: Sesiones de servidor con cookies — más simple para el dashboard web, pero incómodo para el cliente Expo; OAuth social login — fuera de alcance por ahora (no solicitado en el spec).

## 5. Búsqueda geoespacial

- **Decision**: Columna `geography(Point, 4326)` en la tabla `locales`, con índice GiST. Endpoint `GET /canchas/search?lat&lng&radiusKm&deporte` que ejecuta `ST_DWithin(locales.ubicacion, ST_MakePoint(:lng,:lat)::geography, :radiusKm * 1000)`.
- **Rationale**: SRID 4326 (WGS84) es el estándar para coordenadas lat/lng de GPS; `geography` (vs `geometry`) calcula distancias en metros directamente sobre la esfera terrestre, evitando errores de proyección para radios de búsqueda en km.
- **Alternatives considered**: Filtrado por bounding-box con columnas `lat`/`lng` planas — más simple pero impreciso en los bordes y no aprovecha el índice espacial de PostGIS que ya se incluyó en el `docker-compose.yml`.

## 6. Mapa y geolocalización en mobile

- **Decision**: `expo-location` (permisos + posición actual del dispositivo) + `react-native-maps` (mapa interactivo y pines).
- **Rationale**: Son las librerías de facto del ecosistema Expo para este caso de uso, con soporte oficial y buena documentación.
- **Alternatives considered**: Mapbox GL — más features de estilización, pero mayor complejidad de configuración nativa; no justificado para el MVP.

## 7. Enlace directo a WhatsApp

- **Decision**: Deep link `https://wa.me/<telefono>?text=<mensaje-url-encoded>` generado en el cliente tras confirmar la reserva.
- **Rationale**: El spec solo pide "generación de un enlace directo a WhatsApp", no una integración de mensajería transaccional; el esquema `wa.me` no requiere credenciales ni aprobación de Meta (a diferencia de la API oficial de WhatsApp Business), por lo que es la opción más simple que cumple el requisito.
- **Alternatives considered**: WhatsApp Business Platform API — permite enviar mensajes automáticos desde el servidor, pero exige registro de negocio y aprobación de plantillas; sobredimensionado para el requerimiento actual.

## 8. Testing

- **Decision**: Jest para unit/integration tests en `apps/backend`, `apps/web` y `packages/*`; Supertest para tests de contrato HTTP sobre la API NestJS; React Native Testing Library para componentes de `apps/mobile`. E2E móvil (Detox) se pospone hasta después del MVP.
- **Rationale**: Es el stack de testing más estándar en el ecosistema Node/TypeScript/Next.js/NestJS, minimizando configuración adicional. Detox añade complejidad de builds nativos que no se justifica antes de validar el producto.
- **Alternatives considered**: Vitest (más rápido, pero menos maduro en integración con NestJS); Detox desde el día uno (se descarta por costo de configuración vs. valor en esta etapa).

## 9. Herramienta de monorepo

- **Decision**: Mantener npm workspaces (ya configurado en `package.json` raíz), sin adoptar Turborepo/Nx todavía.
- **Rationale**: Con 3 apps y 2 packages, la complejidad de orquestación de builds/caching que resuelven Turborepo/Nx todavía no es un cuello de botella (YAGNI). Se puede introducir más adelante sin romper la estructura de carpetas ya creada.
- **Alternatives considered**: Turborepo — buen candidato futuro cuando los tiempos de build/test dupliquen entre apps; se documenta aquí para revisar en una fase posterior.

## 10. Objetivos de rendimiento y escala (supuestos, no especificados por el usuario)

- **Decision**: p95 < 300ms para la búsqueda geoespacial, p95 < 200ms para el resto de endpoints CRUD; escala inicial objetivo ~500 usuarios concurrentes, despliegue en una sola región.
- **Rationale**: El usuario calificó el stack como "de alto rendimiento" pero no dio metas numéricas; estos valores son objetivos razonables de arranque para un piloto y quedan documentados como supuesto, ajustable cuando existan datos reales de uso.
- **Alternatives considered**: No fijar ninguna meta — se descarta porque el plan requiere metas verificables (Success Criteria del spec ya piden medibilidad).
