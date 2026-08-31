# SpotBook — Arquitectura del Sistema

> Este documento describe **cómo está construido** SpotBook. Para **qué falta y en qué
> orden**, ver el roadmap en [README.md](README.md). Para las reglas de desarrollo
> obligatorias, ver [.specify/memory/constitution.md](.specify/memory/constitution.md).

Fuentes: [docs/Documento Técnico y Plan de Desarrollo...docx](docs/Documento%20T%C3%A9cnico%20y%20Plan%20de%20Desarrollo%20-%20Plataforma%20de%20Reserva%20de%20Canchas%20Deportivas.docx),
el prototipo interactivo en `docs/SpotBook_ Prototipo interactivo/`, y el estado real del
código verificado en esta sesión (package.json de cada app, [plan.md](specs/001-sistema-reservas/plan.md),
[tasks.md](specs/001-sistema-reservas/tasks.md)).

## 1. Visión general

SpotBook es un marketplace multi-tenant de reserva de canchas sintéticas (fútbol y
voleibol) con tres roles — **Jugador**, **Propietario**, **SuperAdmin** — sobre un monorepo
TypeScript. El jugador busca canchas por geolocalización y reserva un turno; el pago se
coordina fuera de la plataforma (efectivo/transferencia directa); el propietario administra
sus locales y canchas; el SuperAdmin aprueba locales nuevos y ve analíticas agregadas.

## 2. Stack definitivo

| Capa | Tecnología | Estado |
|---|---|---|
| App Jugador | Expo + React Native 0.74, `react-native-maps`, `expo-location` | Implementado |
| Panel Web (Propietario/SuperAdmin) + Landing SEO | Next.js 14 (App Router) | Implementado |
| Estilos (web) | Tailwind CSS + PostCSS | Implementado |
| Estilos (mobile) | NativeWind 4.1.23 (pin exacto — ver nota abajo) | Implementado |
| API | NestJS 10 | Implementado |
| Documentación de API | `@nestjs/swagger@^7.4.2` (línea 7.x — 8.x exige Nest 12) → `/api/docs` | Implementado |
| Acceso a datos | Drizzle ORM + `postgres.js` | Implementado |
| Base de datos | PostgreSQL 16 + PostGIS 3.4 (Docker, puerto 5401) | Implementado |
| Validación/DTOs compartidos | Zod (`packages/shared-types`) | Implementado |
| Auth | JWT access + refresh, `argon2` | Implementado |
| Confirmación al propietario | Enlace `wa.me` pre-llenado (envío manual del jugador) | Implementado |
| Notificación automatizada al propietario | WhatsApp Business Platform (Meta Cloud API / Twilio / 360dialog — proveedor por decidir) | Pendiente |
| Pagos | Ninguno (acuerdo directo); pasarela (Bold/Wompi/MercadoPago) es Fase 2 explícita | Fuera de alcance actual |
| Testing | Jest + Supertest (`apps/backend`, 24 tests) | Backend listo · web/mobile pendiente |
| Docker (backend + web) | Dockerfile multi-stage por app — target `dev` (hot reload) y `prod` (build optimizado) | Implementado |
| Despliegue (hosting real) | Sin decidir — Docker ya da una opción; doc. técnico sugería Vercel/Render/Supabase como alternativa sin contenedores | Pendiente |

Justificación técnica detallada (por qué NestJS/Drizzle sobre las alternativas evaluadas en
el documento técnico) en [research.md](specs/001-sistema-reservas/research.md).

## 3. Estructura de monorepo (real)

```text
SpotBook/
├── apps/
│   ├── web/                    # Next.js — Dashboard Propietario/SuperAdmin + Landing SEO
│   │   ├── src/app/            # rutas (App Router): propietario/, admin/, page.tsx (landing)
│   │   ├── src/components/     # DashboardHeader.tsx (header oscuro Propietario/SuperAdmin)
│   │   ├── src/lib/            # cliente HTTP hacia apps/backend
│   │   └── tailwind.config.ts
│   ├── mobile/                 # Expo/React Native — app Jugador
│   │   ├── src/screens/        # MapaScreen, LocalDetalleScreen, ConfirmarReservaScreen
│   │   ├── src/lib/api.ts      # cliente HTTP tipado con packages/shared-types
│   │   ├── global.css, metro.config.js, babel.config.js  # wiring de NativeWind
│   │   └── tailwind.config.js
│   └── backend/                # NestJS — API REST
│       ├── src/auth/           # JWT access+refresh, guards
│       ├── src/jugador/        # búsqueda, turnos, reservas, solicitudes-cancelación
│       ├── src/propietario/    # locales, canchas, servicios, bloqueos
│       ├── src/superadmin/     # aprobación de locales, analíticas
│       ├── src/common/         # guards de rol, filtros HTTP, whatsapp-link.util.ts
│       └── test/               # Jest + Supertest (contract/integration/unit)
├── packages/
│   ├── database/                # Drizzle: schema.ts, migrations/, seed.ts
│   └── shared-types/             # Esquemas Zod + tipos TS inferidos
├── specs/001-sistema-reservas/   # SpecKit: spec, plan, research, data-model, contracts, tasks
├── docs/                          # Documento técnico fuente + prototipo interactivo
├── .specify/memory/constitution.md
├── docker-compose.yml             # PostgreSQL+PostGIS local, puerto 5401
├── ARCHITECTURE.md                # este archivo
└── README.md                      # centro de comando / roadmap
```

**Regla de acceso a datos**: solo `apps/backend` (vía `packages/database`) toca PostgreSQL
directamente. `apps/web` y `apps/mobile` hablan exclusivamente con la API REST de
`apps/backend`. Los tres apps comparten DTOs desde `packages/shared-types` para no
duplicar contratos (Constitución, Principio V).

## 4. Arquitectura por capas (Clean Architecture, Principio VI)

En `apps/backend`, cada dominio (`jugador`, `propietario`, `superadmin`) sigue el mismo
corte de responsabilidades:

```text
Controller  → recibe HTTP, valida con ZodValidationPipe, delega — sin lógica de negocio
   ↓
Service     → lógica de negocio y reglas de aislamiento multi-tenant (Principio IV)
   ↓
Drizzle (packages/database) → acceso a datos, único punto de contacto con PostgreSQL/PostGIS
```

Guards compartidos (`JwtAuthGuard`, `RolesGuard` + `@Roles(...)`) se aplican a nivel de
controller, nunca como `if` ad-hoc dentro de un método. Ver Principio IV y VI de la
constitución para el detalle normativo.

## 5. Flujo de reserva: Jugador → Selección → Confirmación → WhatsApp → Dashboard Propietario

```mermaid
sequenceDiagram
    actor J as Jugador (app móvil)
    participant API as apps/backend (NestJS)
    participant DB as PostgreSQL + PostGIS
    actor P as Propietario (panel web)

    J->>API: GET /canchas/search (lat, lng, radio, deporte)
    API->>DB: ST_DWithin(ubicacion, punto, radio)
    DB-->>API: locales y canchas cercanas
    API-->>J: resultados en mapa (react-native-maps)
    J->>API: GET /canchas/:id/turnos
    API-->>J: turnos disponibles (día/noche)
    J->>API: POST /reservas (turno elegido)
    API->>DB: transacción — UNIQUE(cancha_id, fecha, hora_inicio)
    DB-->>API: reserva creada (o 409 si ya estaba tomado)
    API-->>J: confirmación + mensaje pre-formateado

    rect rgba(34, 197, 94, 0.12)
    Note over J: HOY: se abre wa.me con el mensaje — el jugador lo envía manualmente
    J-->>P: WhatsApp — resumen de reserva (cliente, cancha, fecha, hora, valor)
    end

    rect rgba(148, 163, 184, 0.12)
    Note over API,P: PENDIENTE (Principio IX): al confirmar la reserva, apps/backend<br/>notifica automáticamente al propietario vía WhatsApp Business API,<br/>sin depender de que el jugador presione "enviar"
    end

    P->>API: gestiona la reserva (ver/aprobar cancelaciones) en su panel
```

El paso marcado como pendiente es el cambio de mayor alcance pedido en esta sesión: pasa de
"el jugador reenvía un mensaje" a "la plataforma notifica sola" — ver Principio IX de la
constitución para las implicaciones (cuenta de negocio verificada, plantillas aprobadas,
costo por conversación).

## 6. Modelo de datos

Entidades reales (`packages/database/src/schema.ts`): `usuarios`, `locales`, `fotos_local`,
`servicios`, `local_servicios`, `canchas`, `turnos`, `reservas`, `solicitudes_cancelacion`.
Detalle completo, índices y constraints en [data-model.md](specs/001-sistema-reservas/data-model.md) —
no se duplica aquí para evitar que ambos documentos diverjan.

## 7. Identidad visual

Paleta y lineamientos extraídos de `docs/SpotBook_ Prototipo interactivo/SpotBook.dc.html`
están fijados como Principio X de la constitución (verde `#22c55e`/`#16a34a` sobre fondos
slate `#0f172a`/`#0b1220`, superficies claras con tinte verde para paneles de datos,
iconografía de un solo trazo). Implementados como los tokens `brand`/`surface`/`ink` en
`tailwind.config.ts` (web) y `tailwind.config.js` (mobile) — idénticos en ambos, deben
mantenerse en sync manualmente si la paleta cambia (Principio VII).

**Nota técnica — pin de NativeWind**: `nativewind` está fijado en `4.1.23` exacto (sin
`^`) en `apps/mobile/package.json`. Desde `4.2.0`, la dependencia `react-native-css-interop`
agrega incondicionalmente el plugin de Babel `react-native-worklets/plugin` (pensado para
Reanimated 4), que requiere React Native `0.83+` — incompatible con Expo SDK 51 / RN 0.74.5
de este proyecto. Actualizar `nativewind` más allá de `4.1.x` requiere primero migrar a
Reanimated 4 (fuera de alcance actual).

## 8. Seguridad

- Aislamiento multi-tenant obligatorio por recurso (Principio IV) — ya implementado vía
  `assertPropietario` + `RolesGuard` en todos los controllers de Propietario/SuperAdmin.
- Rate limiting (`@nestjs/throttler`) y `helmet` activos en `apps/backend` (T048).
- Secretos reales (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `DATABASE_URL`) obligatorios
  vía variables de entorno en cualquier entorno desplegado — nunca los defaults de
  desarrollo de `docker-compose.yml`.

## 9. Docker (dev y producción, puertos distintos)

Dos archivos Compose, cada uno con su propio nombre de proyecto (`name:` al inicio del
YAML) para que Docker los trate como stacks **completamente independientes** aunque corran
a la vez desde la misma carpeta:

| Archivo | Proyecto Compose | web | backend | postgres |
|---|---|---|---|---|
| `docker-compose.yml` | `spotbook` | 3000 | 3001 | 5401 |
| `docker-compose.prod.yml` | `spotbook-prod` | 4000 | 4001 | 5402 |

`docker-compose.yml` sigue levantando solo `postgres` por defecto (`docker compose up -d`,
igual que antes de esta sesión); `backend`/`web` en modo dev-contenedor están detrás de
`profiles: ["full"]` (`docker compose --profile full up -d`) para no romper el flujo nativo
existente (`npm run dev:backend` / `npm run dev:web`) — son alternativas, no se usan a la vez
sobre el mismo puerto.

**Build de las imágenes** (`apps/backend/Dockerfile`, `apps/web/Dockerfile`): el contexto de
build es la RAÍZ del monorepo (no `apps/backend/`), porque npm workspaces necesita ver
`package.json` + `package-lock.json` + `tsconfig.base.json` de la raíz y de
`packages/database`/`packages/shared-types` para resolver `@spotbook/*`. Cada Dockerfile
tiene un target `dev` (código montado por volumen, hot reload) y uno `prod` (build
compilado, sin devDependencies). `apps/web` usa `output: 'standalone'` de Next.js
(`next.config.js`) para una imagen liviana.

**Gotchas reales encontrados y corregidos verificando el build** (no asumidos — Principio
III):
- `node:20-slim` (Debian/glibc) y no `node:20-alpine` (musl) — `argon2` es un binario nativo
  y sus prebuilds no siempre cubren musl.
- `nest-cli.json` fija `sourceRoot: "src"`, así que `nest build` compila a
  `dist/src/main.js`, **no** `dist/main.js` — el `CMD` de producción usa la ruta real.
- Los tres Dockerfiles deben copiar `tsconfig.base.json` de la raíz explícitamente (los
  `tsconfig.json` de `apps/backend` y `packages/*` lo extienden vía `../../tsconfig.base.json`);
  si falta, `tsc` no falla con "archivo no encontrado" sino que compila con defaults
  distintos (sin `esModuleInterop`/`skipLibCheck`) y produce errores de tipos que parecen
  bugs del código fuente y no lo son.
- `apps/web` no tiene carpeta `public/` — el Dockerfile no la copia (agregar el `COPY` si se
  crea una).
- **Ambos `docker-compose*.yml` necesitan `name:` propio.** Sin esto, Compose usa el nombre
  de la carpeta como proyecto para los dos archivos por igual, los trata como el mismo
  proyecto, y un `up` de uno puede recrear/tumbar el contenedor del otro si define un
  servicio con el mismo nombre (`postgres`) — pasó una vez armando esto: el `postgres` de
  desarrollo se reinició al levantar producción (los datos sobrevivieron porque los
  volúmenes nombrados son distintos, pero el contenedor sí se cayó).

**Producción requiere secretos reales** vía un archivo `.env` junto a
`docker-compose.prod.yml` (no se commitea): `POSTGRES_PASSWORD`, `JWT_ACCESS_SECRET`,
`JWT_REFRESH_SECRET`. El archivo usa `${VAR:?mensaje}` para esos tres — sin ellos, `docker
compose -f docker-compose.prod.yml up` falla explícitamente en vez de arrancar con un valor
vacío.

**Verificado en esta sesión**: build + arranque del stack de producción completo (postgres +
backend + web) con secretos de prueba, Swagger UI real en `/api/docs` (puerto 4001) y la
landing con Tailwind renderizando correctamente (puerto 4000), los tres contenedores
estables (no reiniciando) antes de bajarlos. **No verificado**: el perfil Docker de
*desarrollo* (`--profile full`, hot reload) — se escribió con el mismo patrón que prod pero
no se levantó ni se probó.
