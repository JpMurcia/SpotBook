# Feature Specification: Paridad de diseño con el prototipo + datos semilla de Florencia, Caquetá

**Feature Branch**: `008-paridad-diseno-mockup`

**Created**: 2026-09-05

**Status**: Draft

**Input**: User description: "valida todos el diseño y pantallas con el mockup, las todo lo que falte como pantallas, botones, layaut, enumeralos en un spec para empezar su ciclo, debe tener datos semillas de ubicacion de Florencia Caquetá, puede ser al azar pero minimos 5 datos semillas para cada lugar o campo"

## Resumen

Auditoría pantalla por pantalla de `apps/web` y `apps/mobile` contra el prototipo interactivo
(`docs/SpotBook_ Prototipo interactivo/SpotBook.dc.html`), realizada en esta sesión comparando las
4 pantallas mobile + 3 secciones web del mockup contra las 5 pantallas mobile reales y las 12
páginas web reales. El mockup usa explícitamente **Florencia, Caquetá** como ciudad de ejemplo
(saludo del jugador "Florencia, Caquetá" y coordenada real `1.6144, -75.6062` en la vista de
ubicación GPS del propietario) — el seed real hoy usa Bogotá y un solo local, lo que esta feature
también corrige.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - El jugador ve el precio antes de reservar (Priority: P1)

Como jugador que explora canchas en la app mobile, quiero ver fotos, precio y poder elegir fecha
en el detalle de un local, y ver un resumen con el valor total antes de confirmar, para decidir con
la misma información que el mockup promete sin tener que preguntarle al propietario por WhatsApp
antes de reservar.

**Why this priority**: Es el flujo de adquisición principal del MVP (Historia de Usuario 1 de
`001-sistema-reservas`) y hoy el precio —dato que ya existe en el modelo (`tarifaDiurna`/
`tarifaNocturna`)— nunca se muestra al jugador en ningún punto de la app mobile. Es la brecha de
mayor impacto de negocio encontrada en la auditoría.

**Independent Test**: Con datos sembrados reales, abrir la app mobile, entrar al detalle de un
local y verificar que se ve el precio de cada turno, se puede elegir un día distinto a hoy, y el
checkout muestra un resumen con desglose de valor antes de confirmar.

**Acceptance Scenarios**:

1. **Given** un local con canchas y turnos sembrados, **When** el jugador abre su detalle, **Then**
   ve las fotos del local, los turnos agrupados por franja diurna/nocturna con su precio, y puede
   elegir cualquiera de los próximos 7 días con turnos configurados.
2. **Given** un turno diurno y uno nocturno con recargo, **When** el jugador los selecciona,
   **Then** el checkout muestra la tarifa base, el recargo nocturno si aplica, y el total a pagar
   en sitio, antes del botón de confirmar.
3. **Given** una reserva ya confirmada, **When** el jugador confirma, **Then** ve un aviso de que
   el pago se coordina directo con el propietario (efectivo o transferencia) antes de abrir
   WhatsApp.

---

### User Story 2 - El jugador consulta su historial y su perfil (Priority: P1)

Como jugador, quiero una navegación persistente con pestañas (Inicio, Buscar, Reservas, Perfil) y
una pantalla de "Mis reservas" con mi historial, para no perder de vista mis reservas pasadas y
futuras ni depender de recordar el link de WhatsApp que me envié a mí mismo.

**Why this priority**: El backend ya expone `GET /reservas/me` (construido en `001`) pero ninguna
pantalla lo consume — es una capacidad ya pagada en desarrollo que el jugador no puede usar hoy.

**Independent Test**: Con al menos una reserva confirmada, iniciar sesión como jugador, tocar la
pestaña "Reservas" y verificar que aparece en la lista con local, cancha, fecha, hora y estado.

**Acceptance Scenarios**:

1. **Given** un jugador con sesión iniciada, **When** navega la app, **Then** ve una barra de
   pestañas fija (Inicio/Buscar/Reservas/Perfil) en las pantallas post-login.
2. **Given** un jugador con reservas previas, **When** entra a la pestaña Reservas, **Then** ve el
   listado con los datos de cada una, sin tener que consultar el chat de WhatsApp.
3. **Given** un jugador en la pestaña Perfil, **When** toca "Cerrar sesión", **Then** vuelve al
   login, igual que el link de texto que existe hoy pero ahora dentro de una pantalla dedicada.

---

### User Story 3 - El propietario edita su local ya publicado (Priority: P2)

Como propietario, quiero una página de "Gestión del local" donde editar nombre, dirección, ciudad y
datos de contacto (WhatsApp directo, correo, Instagram, Facebook) de un local que ya creé y ya fue
aprobado, para corregir o enriquecer mi perfil público sin tener que crear un local nuevo.

**Why this priority**: El backend ya tiene `PATCH /locales/:id` y `ActualizarLocalInput`, pero
ninguna página web los usa fuera del wizard de alta inicial — hoy un local aprobado es de solo
lectura para su propio dueño. Es la segunda brecha de mayor impacto porque bloquea un caso de uso
normal (corregir un error de dirección, agregar redes sociales) sin ninguna vía de escape.

**Independent Test**: Iniciar sesión como propietario con un local aprobado, entrar a "Gestión del
local", cambiar el nombre y agregar un Instagram, guardar, y verificar que el cambio se refleja en
la página pública del local.

**Acceptance Scenarios**:

1. **Given** un local ya aprobado, **When** el propietario abre "Gestión del local", **Then** ve un
   formulario prellenado con nombre, dirección, ciudad, WhatsApp directo, correo, Instagram y
   Facebook actuales (vacíos si nunca se llenaron).
2. **Given** cambios guardados, **When** el propietario visita "Vista previa pública", **Then** ve
   su página pública (`/local/:id`) reflejando los datos nuevos.
3. **Given** un local sin redes sociales cargadas, **When** se guarda el formulario dejando esos
   campos vacíos, **Then** el guardado no falla (son opcionales) y la página pública simplemente no
   los muestra.

---

### User Story 4 - El propietario ve su agenda del día de un vistazo (Priority: P2)

Como propietario, quiero ver en el dashboard una agenda tipo calendario (cancha × horario) con
colores para Libre/Reservado/Bloqueado, y poder bloquear un turno libre directamente desde ahí, en
vez de tener que entrar a Mis locales → Canchas → Turnos para ver una sola cancha a la vez.

**Why this priority**: Reduce clics para la tarea operativa diaria más frecuente del propietario;
la capacidad de bloquear ya existe (`006-bloqueo-turnos-panel`), esta historia es sobre
descubribilidad y velocidad, no sobre una capacidad nueva del backend.

**Independent Test**: Con 2+ canchas y turnos en distintos estados sembrados, abrir el dashboard y
verificar que se ve una grilla con todas las canchas del local en columnas y las horas en filas,
con el color correcto por estado, y que tocar una celda libre abre el mismo modal de bloqueo que ya
existe hoy en la pantalla de turnos.

**Acceptance Scenarios**:

1. **Given** un local con 2 o más canchas y turnos sembrados hoy, **When** el propietario abre el
   dashboard, **Then** ve una grilla con una columna por cancha y una fila por hora, coloreada según
   Libre/Reservado/Bloqueado.
2. **Given** una celda en estado Libre, **When** el propietario la toca, **Then** se abre el modal
   de bloqueo manual ya existente (motivo sugerido + confirmar), sin salir del dashboard.

---

### User Story 5 - Datos semilla realistas de Florencia, Caquetá (Priority: P1)

Como cualquiera que levante el proyecto en un ambiente nuevo (desarrollo, demo, QA), quiero que el
seed genere varios locales ubicados en Florencia, Caquetá — la ciudad que el propio prototipo usa
como ejemplo — en vez de un único local en Bogotá, para poder probar mapas, listados, filtros y
aislamiento multi-tenant con datos que se parecen a los del diseño real.

**Why this priority**: Es un pedido explícito y bloquea la verificación realista de las historias
1-4 de este mismo feature (sin varios locales visibles en el mapa no se puede probar bien un
listado ni una grilla de agenda con varias canchas).

**Independent Test**: Correr `npm run db:seed` sobre una base nueva y verificar por consulta
directa que existen ≥5 locales aprobados con coordenadas dentro del área de Florencia, Caquetá,
≥5 canchas repartidas entre ellos, ≥5 turnos por cancha hoy con al menos un estado de cada tipo, y
≥5 usuarios jugador.

**Acceptance Scenarios**:

1. **Given** una base de datos recién migrada, **When** se corre `npm run db:seed`, **Then** quedan
   creados al menos 5 locales aprobados con coordenadas dentro de Florencia, Caquetá, repartidos
   entre al menos 2 propietarios distintos.
2. **Given** el seed ya corrido, **When** se cuentan canchas y turnos, **Then** hay al menos 5
   canchas en total (cubriendo al menos 3 de los 4 deportes soportados) y al menos 5 turnos por
   cancha para la fecha de hoy, con una mezcla de disponible/reservado/bloqueado.
3. **Given** el seed ya corrido, **When** se abre la app mobile y se busca sin filtro de deporte,
   **Then** aparecen varios pines distintos y separables visualmente dentro de Florencia, Caquetá.

---

### User Story 6 - El propietario ve quién reservó, sin salir del panel (Priority: P3)

Como propietario, quiero una vista de reservas individuales de mis locales (fecha, cancha, hora,
nombre y teléfono del jugador), para confirmar o contactar a un cliente sin depender solo del
mensaje de WhatsApp automático que ya recibo hoy al confirmarse la reserva.

**Why this priority**: Complementa el dashboard agregado (`004-dashboard-propietario`) con el
detalle que el mockup sugiere en el ítem de sidebar "Reservas WhatsApp"; no bloquea ninguna otra
historia de este feature.

**Independent Test**: Con reservas sembradas, abrir la nueva vista y verificar que cada fila
muestra local, cancha, fecha, hora, nombre y teléfono del jugador correspondiente.

**Acceptance Scenarios**:

1. **Given** reservas confirmadas de hoy, **When** el propietario abre la vista de reservas,
   **Then** ve una fila por reserva con los datos del jugador que la hizo, filtrable por local.

---

### User Story 7 - El enlace público se comparte con un toque (Priority: P3)

Como propietario, quiero compartir mi enlace público directo a WhatsApp o Instagram y descargar el
QR también en SVG, para publicarlo en mis redes sin pasos manuales de copiar y pegar.

**Why this priority**: Mejora incremental sobre una funcionalidad que ya funciona (`005-enlace-publico-qr`); es la de menor impacto de las siete historias.

**Independent Test**: Abrir "Enlace y QR" de un local y verificar que existen botones de compartir
por WhatsApp e Instagram, y que el QR se puede descargar en PNG y en SVG.

**Acceptance Scenarios**:

1. **Given** un local con enlace generado, **When** el propietario toca "Compartir por WhatsApp",
   **Then** se abre WhatsApp con el enlace prellenado.
2. **Given** el mismo local, **When** el propietario descarga el QR, **Then** puede elegir entre
   PNG y SVG.

---

### Edge Cases

- ¿Qué pasa si el propietario deja vacíos los campos opcionales de contacto (Instagram, Facebook,
  correo)? El guardado no debe fallar y la página pública simplemente no debe mostrar ese dato.
- ¿Qué pasa con locales o canchas creados antes de este feature, que no tienen los campos nuevos de
  contacto? Deben tratarse como vacíos/`null` sin romper ni el formulario de edición ni la página
  pública.
- ¿Qué pasa si dos locales del seed caen por azar en coordenadas casi idénticas? El generador debe
  garantizar una separación mínima entre locales para que se distingan como pines separados en el
  mapa.
- ¿Qué pasa si un turno del seed queda en estado `bloqueado` y el jugador lo ve en el listado de
  precios? Debe mostrarse como no reservable, igual que el comportamiento ya existente hoy para
  turnos reservados.
- ¿Qué pasa si se corre `npm run db:seed` sobre una base que ya tiene datos (p. ej. la de esta
  sesión)? Sigue fallando por teléfono duplicado, igual que hoy — este feature no cambia ese
  comportamiento, solo el contenido de un seed sobre una base nueva.
- ¿Qué pasa si el propietario intenta bloquear desde la grilla del dashboard un turno que ya está
  `reservado`? La celda no debe ser interactiva para bloqueo, igual que las celdas `reservado` de
  hoy en la pantalla de turnos.

## Requirements *(mandatory)*

### Functional Requirements

**App mobile (Jugador)**

- **FR-001**: La app mobile MUST mostrar una barra de navegación inferior persistente con las
  secciones Inicio, Buscar, Reservas y Perfil en toda pantalla posterior al login.
- **FR-002**: El sistema MUST proveer una pantalla de Perfil con los datos básicos del usuario y la
  acción de cerrar sesión.
- **FR-003**: El sistema MUST proveer una pantalla "Mis reservas" que liste las reservas propias del
  jugador (local, cancha, fecha, hora, estado), reutilizando la consulta ya existente de reservas
  propias.
- **FR-004**: La pantalla de exploración MUST incluir una barra de búsqueda por texto libre que
  filtre canchas por nombre de local o dirección, además del filtro por deporte ya existente.
- **FR-005**: La pantalla de exploración MUST mostrar un saludo con el nombre del usuario y la
  ciudad detectada, y un listado de tarjetas de canchas cercanas (foto si existe, deporte,
  distancia, precio "desde", amenidades) sincronizado con los pines del mapa.
- **FR-006**: La pantalla de detalle de un local MUST mostrar la galería de fotos del local, el
  precio (diurno y nocturno, con indicador de recargo nocturno) de cada turno, un selector para
  elegir cualquier día con turnos configurados dentro de los próximos 7 días, y los servicios como
  elementos visuales diferenciados (no texto plano).
- **FR-007**: La pantalla de confirmación de reserva (checkout) MUST mostrar una tarjeta de resumen
  (local, cancha, dirección, fecha, hora) y un desglose de valor (tarifa base, recargo nocturno si
  aplica, total) antes del botón de confirmar, junto con un aviso de que el pago se coordina
  directo con el propietario.
- **FR-008**: El registro desde la app mobile MUST permitir elegir el rol jugador o propietario
  (hoy siempre crea rol jugador).

**Panel web (Propietario / SuperAdmin)**

- **FR-009**: El panel de Propietario MUST usar una navegación principal fija de tipo barra lateral
  con las secciones Dashboard, Gestión del local y Enlace y QR (reemplaza la barra superior de solo
  texto actual).
- **FR-010**: El Dashboard MUST incluir una agenda visual (canchas en columnas, horas en filas) con
  el estado de cada turno del día (Libre/Reservado/Bloqueado) diferenciado visualmente, para todas
  las canchas de un local a la vez.
- **FR-011**: El sistema MUST permitir bloquear un turno libre directamente desde una celda de esa
  agenda, reutilizando la acción de bloqueo manual ya existente.
- **FR-012**: El sistema MUST proveer una página "Gestión del local" para editar los datos de un
  local ya creado: nombre, dirección, ciudad, WhatsApp directo, correo de contacto, Instagram y
  Facebook.
- **FR-013**: El modelo de datos de un local MUST soportar los campos ciudad, WhatsApp directo (
  distinto del teléfono de la cuenta del propietario), correo de contacto, Instagram y Facebook,
  todos opcionales, visibles también en la página pública del local cuando estén definidos.
- **FR-014**: El sistema MUST permitir editar la tarifa diurna/nocturna de una cancha ya existente y
  alternar los servicios/amenidades de un local ya aprobado, sin necesidad de volver a crearlo.
- **FR-015**: "Gestión del local" MUST incluir un acceso directo de "Vista previa pública" hacia la
  página pública de ese local.
- **FR-016**: La página "Enlace y QR" MUST incluir botones de compartir directo por WhatsApp e
  Instagram, y permitir descargar el código QR tanto en PNG como en SVG.
- **FR-017**: El sistema MUST proveer al propietario una vista de reservas individuales de sus
  locales (fecha, cancha, hora, nombre y teléfono del jugador que reservó), filtrable por local.

**Datos semilla**

- **FR-018**: El script de siembra de datos MUST generar coordenadas dentro del área urbana de
  Florencia, Caquetá (en torno a 1.6144, -75.6062) para todos los locales de ejemplo, en vez de las
  coordenadas de Bogotá usadas hoy.
- **FR-019**: El script de siembra MUST crear un mínimo de 5 locales en estado aprobado, repartidos
  entre al menos 2 propietarios distintos, cada uno con al menos un servicio y al menos una foto
  asignados.
- **FR-020**: El script de siembra MUST crear un mínimo de 5 canchas en total entre esos locales,
  cubriendo al menos 3 de los 4 tipos de deporte soportados.
- **FR-021**: El script de siembra MUST crear un mínimo de 5 turnos por cancha para la fecha actual
  del día en que se ejecuta, con una mezcla de estados disponible/reservado/bloqueado representada
  en el conjunto total de turnos sembrados.
- **FR-022**: El script de siembra MUST crear un mínimo de 5 usuarios con rol jugador, además de
  mantener al menos un usuario propietario y uno superadmin como hoy.
- **FR-023**: Las coordenadas generadas para cada local MUST mantener una separación mínima entre sí
  para que se distingan como ubicaciones distintas en un mapa.

### Key Entities *(include if feature involves data)*

- **Local (extendido)**: entidad ya existente; agrega los atributos opcionales ciudad, WhatsApp
  directo, correo de contacto, Instagram y Facebook, usados en el formulario de "Gestión del local"
  y expuestos en la página pública.
- **Reserva con contacto** (vista, no una tabla nueva): combinación de una reserva con los datos
  del jugador que la hizo (nombre, teléfono), para la vista de reservas individuales del
  propietario.
- **Ubicación semilla**: conjunto de coordenadas de ejemplo dentro del área urbana de Florencia,
  Caquetá, usadas para poblar los locales de ejemplo con separación mínima garantizada entre ellas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un jugador puede ver el precio de un turno antes de confirmar la reserva en el 100%
  de los casos (hoy ese precio no se muestra en ningún punto de la app mobile).
- **SC-002**: Un jugador puede consultar el historial completo de sus propias reservas sin salir de
  la app (hoy requiere buscar el mensaje de WhatsApp enviado en su momento).
- **SC-003**: Un propietario puede corregir o completar los datos de contacto público de un local ya
  aprobado sin necesidad de crear un local nuevo ni contactar soporte.
- **SC-004**: Un propietario puede identificar el estado (Libre/Reservado/Bloqueado) de todas las
  canchas de un local para el día actual con una sola pantalla, sin navegar cancha por cancha.
- **SC-005**: Levantar el proyecto en un ambiente nuevo produce al menos 5 locales navegables
  geoespacialmente dentro de Florencia, Caquetá, sin ningún paso manual adicional al seed.
- **SC-006**: El 100% de los campos de contacto del formulario "Gestión del local" (ciudad,
  WhatsApp, correo, Instagram, Facebook) quedan editables y, cuando tienen valor, visibles en la
  página pública real del local.

## Assumptions

- "Olvidé mi contraseña" queda **fuera de alcance** de este feature: requiere decidir un canal de
  envío (email/SMS) que el proyecto todavía no tiene resuelto; se deja como candidato a una feature
  futura en vez de bloquear este ciclo.
- El rating (★) y las reseñas que aparecen en el mockup son un elemento decorativo del prototipo,
  sin sistema de reseñas real detrás; quedan **fuera de alcance** salvo pedido explícito posterior.
- Los botones de login social (Google/WhatsApp) del mockup son ilustrativos del prototipo y no
  implican integrar un proveedor OAuth real; quedan **fuera de alcance**.
- Los ≥5 locales del seed se reparten entre al menos 2 propietarios distintos (no uno solo con 5
  locales) para poder seguir probando el aislamiento multi-tenant (Principio IV) con datos
  realistas, no solo el listado geoespacial.
- Las coordenadas del seed se generan con una variación aleatoria pequeña (del orden de cientos de
  metros a un par de kilómetros) alrededor de 1.6144, -75.6062, sin necesitar direcciones reales
  verificadas de Florencia — el objetivo es realismo geoespacial para pruebas, no un directorio real
  de cancha sintéticas de esa ciudad.
- La vista de "reservas con contacto del jugador" (Historia 6) reutiliza información que el
  propietario ya recibe automáticamente hoy por WhatsApp al confirmarse cada reserva
  (`002-notificaciones-whatsapp`); no introduce una exposición de datos personales nueva sobre el
  jugador.
- El rol SuperAdmin no está modelado como una sección distinta en el prototipo (que solo distingue
  "Dueño / Admin" como un mismo modo web); las páginas `/admin/locales` y `/admin/analiticas` ya
  existentes se mantienen tal como están — esta feature no les exige paridad visual con un mockup
  que no las contempla.
