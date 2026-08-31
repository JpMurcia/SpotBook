# mobile

Proyecto React Native (Expo) — App Cliente/Deportista.

## Variables de entorno

| Variable | Requerida | Default si falta | Descripción |
|---|---|---|---|
| `EXPO_PUBLIC_API_URL` | No | `http://localhost:3001` | URL base del backend. Debe empezar con `EXPO_PUBLIC_` para que Expo la incluya en el bundle del cliente. En un dispositivo físico o emulador, `localhost` no resuelve al backend de tu máquina — usa la IP de tu red local (p. ej. `http://192.168.1.10:3001`). |

## Desarrollo

```bash
npm run start -w apps/mobile
```

Requiere Expo Go (dispositivo) o un emulador Android/iOS configurado. No se ha podido validar visualmente en este entorno (sin simulador/dispositivo disponible) — ver `specs/001-sistema-reservas/quickstart.md`.
