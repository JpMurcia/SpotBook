# Quickstart: Paridad de diseño con el prototipo + datos semilla de Florencia, Caquetá

Valida de punta a punta las 7 historias de [spec.md](spec.md) una vez implementadas. Requiere el
stack levantado (`docker compose up -d && npm run db:migrate`).

## Paso 0: Datos semilla de Florencia, Caquetá (US5)

```bash
npm run db:seed
```

**Esperado**: log final con 5 locales, ≥5 canchas y ≥5 usuarios jugador creados. Verificar
coordenadas dentro de Florencia, Caquetá:

```bash
docker exec canchas_postgres psql -U admin_canchas -d canchas_db -c \
  "SELECT nombre, estado_aprobacion, ST_Y(ubicacion::geometry) AS lat, ST_X(ubicacion::geometry) AS lng FROM locales;"
```

**Esperado**: 5 filas, `estado_aprobacion = 'aprobado'`, todas las `lat`/`lng` cercanas a
`1.6144, -75.6062` (SC-005).

```bash
docker exec canchas_postgres psql -U admin_canchas -d canchas_db -c \
  "SELECT tipo_deporte, count(*) FROM canchas GROUP BY tipo_deporte;"
docker exec canchas_postgres psql -U admin_canchas -d canchas_db -c \
  "SELECT estado, count(*) FROM turnos GROUP BY estado;"
```

**Esperado**: ≥3 tipos de deporte distintos, y los 3 estados (`disponible`/`reservado`/`bloqueado`)
presentes en la segunda consulta.

## Paso 1: Precio visible antes de reservar (US1)

Con el backend levantado (`npm run dev:backend`) y la app mobile apuntando a él:

1. Login como uno de los 5 jugadores sembrados.
2. Explorar → abrir el detalle de un local sembrado.

**Esperado**: se ven fotos del local, cada turno con su precio (diurno/nocturno), y un selector de
fecha con al menos los próximos días con turnos configurados (US1, FR-006).

3. Elegir un turno nocturno → Checkout.

**Esperado**: tarjeta de resumen (local, cancha, dirección, fecha, hora) + desglose de valor
(tarifa base + recargo nocturno + total) + aviso de pago directo con el propietario, antes del
botón de confirmar (FR-007, SC-001).

## Paso 2: Navegación y "Mis reservas" (US2)

1. Confirmar la reserva del Paso 1.
2. Tocar la pestaña "Reservas" de la barra inferior.

**Esperado**: la reserva recién creada aparece en el listado, con local/cancha/fecha/hora/estado,
sin salir de la app (FR-003, SC-002). Tocar "Perfil" → "Cerrar sesión" vuelve al login (FR-002).

## Paso 3: Editar un local ya aprobado (US3)

```bash
TOKEN_PROP="<access token de un propietario sembrado>"
LOCAL_ID="<id de uno de sus locales sembrados>"
curl -s -X PATCH http://localhost:3001/locales/$LOCAL_ID -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN_PROP" \
  -d '{"ciudad":"Florencia, Caquetá","instagram":"@cancha.qa","correoContacto":"reservas@cancha.co"}' | jq
```

**Esperado**: `200` con los 3 campos reflejados en la respuesta. Repetir sin token → `401`; con el
token de otro propietario → `403` (Principio IV).

```bash
curl -s http://localhost:3001/locales/$LOCAL_ID | jq '.ciudad, .instagram, .correoContacto'
```

**Esperado**: los mismos valores, visibles en el endpoint público (SC-006). En el navegador: "Mis
locales" → el local → "Gestión del local" → editar y guardar → "Vista previa pública" muestra el
cambio (US3, SC-003).

## Paso 4: Agenda visual del dashboard (US4)

Con un local de 2+ canchas y turnos en distintos estados sembrados (Paso 0):

1. Login como su propietario en `apps/web`.
2. Abrir el Dashboard.

**Esperado**: una grilla con una columna por cancha y una fila por hora de hoy, coloreada según
Libre/Reservado/Bloqueado (SC-004). Tocar una celda libre abre el modal de bloqueo ya existente
(FR-011); confirmar el bloqueo actualiza la celda sin recargar la página.

## Paso 5: Reservas con contacto del jugador (US6)

```bash
curl -s http://localhost:3001/propietario/reservas -H "Authorization: Bearer $TOKEN_PROP" | jq
```

**Esperado**: `200` con una fila por reserva de los locales de ese propietario, incluyendo
`jugadorNombre`/`jugadorTelefono`. Repetir con `?localId=<id de un local ajeno>` → `403`.

## Paso 6: Compartir y QR en SVG (US7)

En el navegador: "Mis locales" → el local → "Enlace y QR".

**Esperado**: botones de compartir por WhatsApp e Instagram visibles y funcionales, y la descarga
del QR ofrece tanto PNG como SVG (FR-016).

## Paso 7: Aislamiento multi-tenant de punta a punta (Principio IV, todas las historias)

Repetir los Pasos 3 y 5 con el token de un segundo propietario sembrado, apuntando al `LOCAL_ID`
del primero.

**Esperado**: `403` en ambos casos, igual que en `004`/`005`/`006`.
