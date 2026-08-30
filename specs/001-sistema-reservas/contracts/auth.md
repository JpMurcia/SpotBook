# Contract: Autenticación

Base: `/auth` · Ninguno de estos endpoints requiere token (son el punto de entrada).

| Método | Ruta | Body | Respuesta | Notas |
|---|---|---|---|---|
| POST | `/auth/register` | `{ nombre, telefono, email?, password, rol }` | `{ usuario, accessToken, refreshToken }` | `rol` ∈ {`jugador`,`propietario`}. Ver [data-model.md](../data-model.md#usuarios). Cuentas `superadmin` no son autorregistrables (se crean por seed/migración — supuesto, no especificado en el spec). |
| POST | `/auth/login` | `{ telefono \| email, password }` | `{ usuario, accessToken, refreshToken }` | 401 si credenciales inválidas. |
| POST | `/auth/refresh` | `{ refreshToken }` | `{ accessToken }` | |

**Errores comunes**: 409 si `telefono`/`email` ya existen (unicidad, ver data-model.md). Ver [research.md §4](../research.md#4-autenticación-y-autorización) para el esquema JWT + roles.
