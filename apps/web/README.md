# web

Proyecto Next.js — Dashboard Admin & Landing SEO.

## Variables de entorno

| Variable | Requerida | Default si falta | Descripción |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:3001` | URL base del backend. Debe empezar con `NEXT_PUBLIC_` para ser accesible desde el navegador (Next.js la incrusta en el bundle en build time). |

## Desarrollo

```bash
npm run dev -w apps/web
```

Rutas: `/login`, `/propietario/locales` (+ `/nuevo`), `/propietario/solicitudes`, `/admin/locales`, `/admin/analiticas`.
