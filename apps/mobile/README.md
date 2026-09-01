# mobile

Proyecto React Native (Expo) — App Cliente/Deportista.

## Variables de entorno

| Variable | Requerida | Default si falta | Descripción |
|---|---|---|---|
| `EXPO_PUBLIC_API_URL` | No | `http://localhost:3001` | URL base del backend. Debe empezar con `EXPO_PUBLIC_` para que Expo la incluya en el bundle del cliente. En un dispositivo físico o emulador, `localhost` no resuelve al backend de tu máquina — usa la IP de tu red local (p. ej. `http://192.168.1.10:3001`). |

## Sesión (login, 003-login-movil)

La app exige sesión antes de llegar al mapa: `App.tsx` la resuelve al montar (`src/lib/session.ts`
+ `POST /auth/refresh`) antes de decidir la ruta inicial (`login` o `mapa`).

- **Dependencia nueva**: `expo-secure-store` — persiste `accessToken`/`refreshToken` en el
  almacenamiento cifrado del dispositivo (Keychain en iOS, EncryptedSharedPreferences en
  Android), bajo las claves `spotbook_access_token`/`spotbook_refresh_token`.
- **Dónde vive cada cosa**: `src/lib/session.ts` (persistencia en disco) es independiente de
  `src/lib/api.ts` (caché en memoria del token para las cabeceras `Authorization` + reintento
  automático de un 401 vía `POST /auth/refresh`, ver `ApiError`).
- **Renovación**: el `accessToken` dura 15 minutos; al abrir la app, o al recibir un 401 en
  cualquier llamada fuera de `/auth/*`, se intenta renovar una sola vez con el `refreshToken`
  guardado (dura 30 días) antes de forzar volver a `login`.
- **Cierre de sesión**: botón "Cerrar sesión" en `MapaScreen` — borra ambos tokens del
  almacenamiento seguro y de memoria.

## Desarrollo

```bash
npm run start -w apps/mobile
```

Requiere Expo Go (dispositivo) o un emulador Android/iOS configurado. No se ha podido validar
visualmente en este entorno (sin simulador/dispositivo disponible) — ver
`specs/001-sistema-reservas/quickstart.md`.

`expo start --web` tampoco es una alternativa viable aquí: faltan `react-native-web` y
`@expo/metro-runtime` (no instalados a propósito — no son parte del alcance de ninguna feature
hasta ahora), y `expo start` (nativo) falla al resolver el `main` de `package.json`
(`node_modules/expo/AppEntry.js`) por cómo npm workspaces hoist a `expo` fuera de
`apps/mobile/node_modules` — no es algo introducido por `003-login-movil`, ya ocurría desde la
config de Metro/Expo de `001-sistema-reservas`.

**Estado de verificación de `003-login-movil`** (Principio III): el contrato HTTP
(`/auth/login`, `/auth/register`, `/auth/refresh`) quedó validado contra el backend real —
ver [quickstart.md](../../specs/003-login-movil/quickstart.md) Paso 1. Los Pasos 2-5 (UI real:
login, registro, persistencia de sesión, logout forzando checkout) **no se pudieron verificar
en este entorno** por lo anterior — quedan pendientes de una pasada manual con Expo Go o un
emulador.
