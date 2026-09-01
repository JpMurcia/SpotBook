# Data Model: Autenticación en la App Móvil (Jugador)

Sin entidades nuevas. Esta feature es de interfaz móvil sobre datos y autenticación que ya
existen: reutiliza la tabla `usuarios` (rol `jugador`) tal como está documentada en
[001-sistema-reservas/data-model.md § usuarios](../001-sistema-reservas/data-model.md#usuarios), sin
ninguna columna, tabla ni migración nueva.

El único estado nuevo vive en el dispositivo del jugador (no en la base de datos): el
`accessToken` y el `refreshToken` que ya emite `POST /auth/login` / `POST /auth/register`,
persistidos en el almacenamiento seguro del teléfono (ver [research.md §1](research.md)) — no es
una entidad de dominio, es una copia local de un token que el backend ya emite hoy.
