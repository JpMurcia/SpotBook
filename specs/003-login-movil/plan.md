# Implementation Plan: Autenticación en la App Móvil (Jugador)

**Branch**: `003-login-movil` (sin branch de git dedicada — se trabaja sobre `master`, mismo
patrón que `001-sistema-reservas` y `002-notificaciones-whatsapp`) | **Date**: 2026-08-31 |
**Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/003-login-movil/spec.md`

## Summary

Agregar autenticación real a la app móvil (Jugador): hoy `App.tsx` arranca directo en el mapa sin
pedir ninguna credencial. Se agregan pantallas de login y registro que reutilizan tal cual el
backend de auth JWT ya existente (`POST /auth/register|login|refresh`, el mismo que consume
`apps/web`), se persisten `accessToken`/`refreshToken` en almacenamiento seguro del dispositivo
(`expo-secure-store`) para que la sesión sobreviva a cerrar y reabrir la app, y se extiende el
enrutamiento manual ya existente (`useState<Ruta>`) para exigir sesión antes del checkout de
reserva. No se modifica `apps/backend` ni `packages/database` — el contrato ya soporta todo lo que
este spec pide (ver [research.md](research.md)).

## Technical Context

**Language/Version**: TypeScript en todo el stack; Expo SDK 51 / React Native 0.74.5 en
`apps/mobile` — sin cambios respecto a 001.

**Primary Dependencies**: reutiliza React/Expo ya existentes en `apps/mobile`; única dependencia
nueva: `expo-secure-store` para persistir tokens (ver [research.md §1](research.md)). Reutiliza el
cliente HTTP ya existente en `apps/mobile/src/lib/api.ts` (mismo patrón `fetch` + módulo, sin SDK
nuevo).

**Storage**: ninguna nueva en base de datos (ver [data-model.md](data-model.md)); almacenamiento
seguro en el dispositivo del jugador vía `expo-secure-store` (Keychain/EncryptedSharedPreferences).

**Testing**: sin tareas de test automatizado nuevas (no solicitadas explícitamente en spec.md,
mismo criterio que 001/002); verificación real de punta a punta vía
[quickstart.md](quickstart.md). El backend de auth ya está cubierto por la suite Jest+Supertest
existente de `apps/backend` y no cambia en esta feature.

**Target Platform**: app móvil Expo (iOS/Android vía Expo Go) — mismo target que 001; sin apps ni
plataformas nuevas.

**Project Type**: extensión del monorepo existente — solo `apps/mobile` cambia; no se crean
proyectos/apps nuevos.

**Performance Goals**: iniciar sesión y renovarla al abrir la app no deben agregar una espera
perceptible (SC-001/SC-004 de spec.md); mismos objetivos de 001 para el resto de la app.

**Constraints**: el registro hecho desde el móvil siempre asigna rol `jugador` (FR-007, forzado en
el cliente); reutiliza el límite de intentos por minuto que el backend ya aplica a `/auth/*`
(`AUTH_THROTTLE_LIMIT`), sin duplicar esa regla del lado del cliente.

**Scale/Scope**: mismo alcance que 001 (~500 usuarios concurrentes); no agrega carga nueva al
backend — son los mismos endpoints que `apps/web` ya usa en producción de datos de prueba.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. TypeScript en todo el stack** — cumple: pantallas y módulo de sesión nuevos, 100% TS
  estricto, sin excepciones.
- **II. Simplicidad sobre abstracción prematura** — cumple: sin librería de navegación nueva
  (extiende el `useState<Ruta>` ya existente, [research.md §3](research.md)), sin endpoint de
  backend nuevo ([research.md §4](research.md)); una única dependencia nueva (`expo-secure-store`),
  justificada porque no hay alternativa ya instalada que cifre datos en el dispositivo.
- **III. Verificación real antes de completar una fase** — se aplicará al implementar: no se
  reporta completa sin ejecutar [quickstart.md](quickstart.md) contra el backend real; si el
  entorno no tiene simulador/dispositivo Expo disponible, se declara explícitamente qué quedó sin
  verificar (mismo patrón ya usado para `apps/mobile` en 001).
- **IV. Aislamiento multi-tenant y por rol** — cumple: no agrega endpoints ni roles nuevos; el
  registro desde el móvil fuerza `rol: 'jugador'` únicamente en la interfaz (FR-007), sobre las
  mismas reglas de backend ya vigentes (`RegisterInput.rol` ya acepta `'jugador'`).
- **V. Zod como única fuente de verdad** — cumple: reutiliza `RegisterInput`/`LoginInput`/
  `AuthResponse` de `packages/shared-types` sin definir un tipo paralelo en `apps/mobile`.
- **VI. SOLID, Clean Architecture y DRY** — cumple: la lógica de sesión (guardar, leer y renovar
  tokens) se aísla en un módulo propio (`apps/mobile/src/lib/session.ts`), separado del cliente
  HTTP (`api.ts`) y de las pantallas — mismo corte que ya usa el resto de `apps/mobile`
  (`lib/` vs `screens/`).
- **VII. Tailwind CSS** — cumple: las pantallas nuevas se construyen con NativeWind, reutilizando
  los tokens de marca ya definidos en `apps/mobile/tailwind.config.js`, sin estilos inline nuevos.
- **VIII. Documentación de API vía Swagger/OpenAPI** — no aplica: no se agrega ni modifica ningún
  endpoint de `apps/backend` (ver [research.md §4](research.md)).
- **IX. Notificaciones automatizadas por WhatsApp** — no aplica a esta feature.
- **X. Identidad visual** — cumple: la pantalla de login reproduce el diseño ya validado del
  prototipo (`docs/SpotBook_ Prototipo interactivo/SpotBook.dc.html`, pantalla "Login" del modo
  móvil) — mismos tokens (`#0f172a` fondo, `#22c55e` acento) que ya usan las otras 3 pantallas de
  la app Jugador.

Sin violaciones. Nada que registrar en Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/003-login-movil/
├── plan.md                    # Este archivo (/speckit-plan)
├── research.md                # Fase 0 (/speckit-plan)
├── data-model.md              # Fase 1 (/speckit-plan) — sin entidades nuevas
├── quickstart.md              # Fase 1 (/speckit-plan)
├── checklists/
│   └── requirements.md
└── tasks.md                   # Fase 2 (/speckit-tasks — no creado por /speckit-plan)
```

Sin carpeta `contracts/` nueva: esta feature reutiliza tal cual
[001-sistema-reservas/contracts/auth.md](../001-sistema-reservas/contracts/auth.md) — no hay
ningún endpoint nuevo ni modificado que documentar (ver [research.md §4](research.md)).

### Source Code (repository root)

```text
apps/mobile/
├── App.tsx                              # + rutas 'login'/'registro', chequeo de sesión al montar
├── src/
│   ├── screens/
│   │   ├── LoginScreen.tsx              # nuevo
│   │   ├── RegistroScreen.tsx           # nuevo
│   │   ├── MapaScreen.tsx               # ya existe, sin cambios — ahora solo alcanzable con sesión
│   │   ├── LocalDetalleScreen.tsx       # ya existe, sin cambios
│   │   └── ConfirmarReservaScreen.tsx   # ya existe, sin cambios
│   └── lib/
│       ├── api.ts                       # + login/register/refresh; usa el token persistido
│       └── session.ts                   # nuevo — guardar/leer/borrar tokens en expo-secure-store
└── package.json                          # + expo-secure-store
```

**Structure Decision**: se extiende únicamente `apps/mobile` (mismo patrón `lib/` + `screens/` ya
existente); no se crean apps ni servicios nuevos y no se toca `apps/backend` ni
`packages/database` — toda la funcionalidad de backend que esta feature necesita ya existe (ver
[research.md](research.md)).

## Complexity Tracking

> Sin violaciones que justificar (ver Constitution Check arriba).
