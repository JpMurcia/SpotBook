# Research: Autenticación en la App Móvil (Jugador)

## 1. Almacenamiento del token en el dispositivo

**Decision**: usar `expo-secure-store` (Keychain en iOS, EncryptedSharedPreferences en Android)
para persistir `accessToken` y `refreshToken` entre aperturas de la app.

**Rationale**: son credenciales de sesión (el `refreshToken` vive 30 días, ver
[auth.service.ts](../../apps/backend/src/auth/auth.service.ts)); `expo-secure-store` es la opción
oficial de Expo para este caso exacto y ya es compatible con Expo SDK 51 (mismo SDK que el
proyecto usa hoy, sin tocar la versión). No agrega infraestructura nueva más allá de una librería
ya mantenida por el propio Expo.

**Alternatives considered**:
- `AsyncStorage`: descartado — no está pensado para secretos (sin cifrado en el dispositivo).
- Mantener el token solo en memoria (patrón actual de `apps/mobile/src/lib/api.ts`, que ya tiene
  `setAccessToken`/`accessToken` a nivel de módulo, sin persistencia): descartado como *única*
  capa, porque no cumple FR-003 del spec (la sesión debe sobrevivir a cerrar y reabrir la app) —
  pero el módulo en memoria se conserva como caché rápida en runtime; `expo-secure-store` es la
  fuente persistente que la rehidrata al abrir la app.

## 2. Renovación de sesión con el refresh token

**Decision**: al abrir la app, si hay un `refreshToken` guardado, canjearlo contra
`POST /auth/refresh` para obtener un `accessToken` nuevo antes de mostrar cualquier pantalla que
requiera sesión; si el `accessToken` en uso expira durante la sesión (respuesta 401), reintentar
una vez tras renovar con el mismo `refreshToken` antes de forzar logout.

**Rationale**: el backend ya expone `POST /auth/refresh` (ver
[contracts/auth.md](../001-sistema-reservas/contracts/auth.md) de 001, sin cambios) y ya emite un
`refreshToken` de 30 días en cada `login`/`register` — hoy nadie lo usa en el cliente (`apps/web`
guarda solo el `accessToken` en `localStorage` y descarta el `refreshToken`, así que su sesión
expira en 15 minutos sin renovar). Esta feature es la primera en cerrar ese circuito del lado del
cliente; no requiere ningún cambio de backend porque el contrato ya soporta este flujo.

**Alternatives considered**:
- Pedir credenciales de nuevo cada 15 minutos: descartado — viola directamente FR-003 del spec y
  la expectativa estándar de cualquier app móvil.
- Extender el backend con rotación de refresh tokens o revocación: fuera de alcance — el spec no
  lo pide y el contrato actual (un refresh token de larga duración, sin rotación) ya es suficiente
  para el caso de uso; se deja como mejora futura si se detecta abuso real (Principio II, YAGNI).

## 3. Navegación y control de acceso dentro de la app

**Decision**: extender el enrutamiento manual ya existente en
[App.tsx](../../apps/mobile/App.tsx) (un `useState<Ruta>` con un `type Ruta` discriminado) con dos
rutas nuevas (`login`, `registro`) y un chequeo de sesión al montar: si no hay `accessToken`
vigente (tras intentar renovar con el `refreshToken` guardado), la ruta inicial es `login` en vez
de `mapa`; `confirmarReserva` sigue exigiendo sesión igual que hoy exige haber pasado por
`localDetalle`.

**Rationale**: la app ya resuelve su navegación completa (`mapa` → `localDetalle` →
`confirmarReserva`) con un `useState` y un `type Ruta` sin ninguna librería de navegación; agregar
2 variantes más al mismo patrón es la extensión más simple que cumple FR-001/FR-006 sin introducir
una dependencia nueva.

**Alternatives considered**:
- Adoptar `@react-navigation/native`: descartado por ahora — sería la primera dependencia de
  navegación del proyecto solo para 5 pantallas en total; no hay ningún requisito de esta feature
  (deep links, historial complejo, tabs) que el `useState` actual no resuelva (Principio II,
  YAGNI). Si una feature futura necesita navegación genuinamente compleja, se reconsidera entonces.

## 4. Contrato de backend

**Decision**: no se modifica `apps/backend` en esta feature. Se reutiliza tal cual el contrato ya
documentado en [contracts/auth.md](../001-sistema-reservas/contracts/auth.md) de
`001-sistema-reservas` (`POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`), el mismo
que ya consume `apps/web`.

**Rationale**: el spec (FR-002, FR-007) no pide ninguna capacidad que el backend no tenga ya —
`RegisterInput` en `packages/shared-types` ya acepta `rol: 'jugador' | 'propietario'`, y el cliente
móvil simplemente nunca expone la opción `propietario` en su formulario. No hay necesidad de un
endpoint ni un DTO nuevo (Principio V/VI).

**Alternatives considered**: ninguna — no había una decisión real que tomar aquí, se documenta
para dejar explícito que Phase 1 de esta feature no incluye `contracts/` nuevos (ver
`plan.md` § Project Structure).

## 5. Registro con rol fijo desde el móvil

**Decision**: el formulario de registro de la app móvil no incluye ningún selector de rol; siempre
envía `rol: 'jugador'` al invocar `POST /auth/register`.

**Rationale**: cumple FR-007 del spec sin necesitar ningún cambio de validación en el backend
(`RegisterInput.rol` ya acepta `'jugador'` como valor válido); la restricción vive enteramente en
la interfaz móvil, que es donde tiene sentido (un propietario nunca usa esta app).

**Alternatives considered**: validar en el backend que el registro "desde móvil" solo permita
`jugador` (p. ej. vía un header o cliente distinto): descartado — no hay ninguna señal fiable de
"origen móvil" en el request, y no es necesaria: cualquier cliente que use `rol: 'propietario'`
sigue estando sujeto a las mismas reglas de negocio ya existentes: no es una superficie nueva que
esta feature introduzca.
