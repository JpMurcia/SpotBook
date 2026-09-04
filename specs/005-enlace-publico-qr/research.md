# Research: Enlace Público y Código QR del Local

## 1. Identificador del enlace público

**Decision**: el enlace público es `${NEXT_PUBLIC_WEB_URL}/local/:id}`, donde `:id` es el UUID ya
existente de `locales.id` — no se genera un slug ni un identificador nuevo.

**Rationale**: `locales.id` ya es único, estable (no cambia si el propietario edita el nombre del
local) y no adivinable por fuerza bruta (UUID v4). Cumple el requisito de la spec de que "el
formato exacto es un detalle de diseño técnico" sin introducir una tabla ni una columna nueva
solo para un slug.

**Alternatives considered**:
- *Slug legible* (`/local/cancha-el-golazo`): más agradable de compartir, pero requiere resolver
  colisiones entre locales con nombres parecidos (edge case explícito de la spec) y una migración
  para asignarlos a locales ya creados. Se descarta por YAGNI (Principio II) — se puede agregar
  después sin romper el enlace UUID si hace falta.

## 2. Página pública: qué endpoint(s) reusar

**Decision**: la página `/local/:id` en `apps/web` llama a dos endpoints ya existentes del módulo
`jugador` (ninguno requiere sesión):
- `GET /locales/:id` (`apps/backend/src/jugador/locales.controller.ts`) → nombre, dirección,
  servicios, canchas. Ya devuelve 404 si el local no existe o no está `aprobado` (FR-003 ya
  cubierto, no requiere cambio).
- `GET /canchas/:id/turnos?fecha=YYYY-MM-DD` (`apps/backend/src/jugador/turnos.controller.ts`),
  una vez por cada cancha devuelta arriba, para la fecha de hoy (horario de Bogotá, mismo cálculo
  que `DashboardService.fechaBogota`).

**Rationale**: ambos endpoints ya existen, ya están probados, y ya implementan exactamente las
reglas de negocio que pide la spec (ocultar no aprobados, horarios en vivo). Evita construir un
tercer endpoint "agregado" que duplicaría lógica.

**Alternatives considered**:
- *Nuevo endpoint agregado* `GET /locales/:id/publico` que devuelva local + turnos de todas las
  canchas en una sola llamada: más eficiente en round-trips, pero para el número de canchas por
  local esperado (pocas unidades) no justifica la duplicación de lógica frente a reusar lo
  existente (Principio II). Se puede introducir después si el N+1 real se vuelve un problema
  medido.

## 3. Generación del código QR

**Decision**: generación 100% en el navegador con la librería `qrcode` (npm), en el panel del
propietario (`apps/web/src/app/propietario/locales/[id]/enlace/page.tsx`): se renderiza a un
`<canvas>` y el botón de descarga usa `canvas.toDataURL('image/png')` para el archivo.

**Rationale**: coincide literalmente con la Assumption de la spec ("la descarga del código QR
ocurre en el navegador del propietario; no incluye un flujo de impresión integrado"). No requiere
endpoint nuevo, no requiere persistir ni cachear una imagen, y el contenido codificado (la URL del
enlace) ya lo tiene el cliente. `qrcode` es una dependencia madura, sin binarios nativos, apta para
bundlear en Next.js.

**Alternatives considered**:
- *Generación en el backend* (`qrcode` en `apps/backend`, sirviendo un PNG por endpoint): evita
  reimplementar el request en cada cliente, pero agrega un endpoint, tráfico y superficie de
  caché para un dato 100% derivado de una URL que el cliente ya conoce. Se descarta por YAGNI.
- *Servicio de terceros* (API pública de generación de QR): se descarta — dependencia externa
  para algo que una librería local resuelve sin red ni límites de tasa.

## 4. Registro de visitas (FR-006)

**Decision**: nueva tabla `visitas_enlace_publico` (`localId`, `createdAt`) y un endpoint público
`POST /locales/:id/visitas` en el módulo `jugador` que inserta una fila y devuelve `{ id }`. La
página pública lo llama una vez al montar (fire-and-forget: si falla, no bloquea ni degrada el
render de la página — mismo criterio que `WhatsappNotificacionesService`, Principio IX).

**Rationale**: es el registro mínimo necesario para contar visitas por local en una ventana de
tiempo (FR-006/007, SC-004). Igual que el endpoint de detalle, debe devolver 404 si el local no
existe o no está aprobado, para no exponer/permitir tracking de locales ocultos.

**Alternatives considered**:
- *Analítica de terceros* (Google Analytics, Plausible): fuera de alcance — introduce una
  dependencia externa y no permite atribuir reservas dentro del propio dominio de datos del
  producto (se necesitaría de todas formas una tabla propia para FR-007).
- *Contar visitas a partir de logs del servidor web*: no da un `id` de visita reutilizable para el
  mecanismo de atribución de la sección 5, y acopla la métrica a la infraestructura de logging en
  vez del dominio.

## 5. Atribución de reservas al enlace (FR-007) — mecanismo de mejor esfuerzo

**Decision**: se agrega una columna nullable `reservas.origen_visita_id` (FK a
`visitas_enlace_publico.id`) y un campo opcional `origenVisitaId` en `CrearReservaInput`
(`packages/shared-types`). La página pública embebe el `id` de la visita recién registrada en el
enlace de "Abrir en la app" (deep link `spotbook://locales/:id?origenVisitaId=<uuid>`); si la app
móvil se abre desde ese deep link, guarda ese `origenVisitaId` en memoria durante la sesión de
navegación y lo reenvía en `POST /reservas` si el jugador termina reservando. Si el jugador llega
por cualquier otro camino (búsqueda normal en el mapa, o el CTA de WhatsApp), el campo queda vacío
y esa reserva simplemente no se cuenta como atribuida.

**Rationale**: es explícitamente "de mejor esfuerzo" según la Assumption de la spec, no atribución
perfecta multi-canal. Este mecanismo es honesto: solo cuenta reservas donde existe una señal real
de que el jugador llegó por el enlace público, en vez de una heurística por ventana de tiempo que
sobreestimaría en locales con tráfico orgánico alto. El cambio en `apps/mobile` es mínimo (leer un
parámetro del deep link inicial y reenviarlo en una llamada que ya existe).

**Alternatives considered**:
- *Heurística por ventana de tiempo* ("toda reserva del local en las horas siguientes a una
  visita cuenta como atribuida"): se descarta — sobreestima sistemáticamente en locales
  populares, dando al propietario un número que no refleja la realidad (viola el espíritu del
  Principio III: no reportar algo como funcionando cuando en realidad es una aproximación
  engañosa).
- *Cookie/localStorage cross-dominio entre `apps/web` y `apps/mobile`*: no es técnicamente viable
  — son dos runtimes distintos (navegador vs. app nativa) sin almacenamiento compartido; el deep
  link es el único canal real de paso de datos entre ambos en este punto del producto.
- *No implementar atribución de reservas en esta iteración* (dejar `reservasAtribuidas` siempre
  en 0): se descarta porque la spec lo marca como requisito obligatorio (FR-007) con un criterio
  de éxito medible (SC-004), no como una mejora opcional.

## 6. Contacto por WhatsApp desde la página pública (FR-009)

**Decision**: extender `LocalesService.obtenerDetalle` (`apps/backend/src/jugador/locales.service.ts`,
el mismo endpoint público de la sección 2) para que además devuelva `whatsappContacto: string` — un
enlace `wa.me` construido en el backend a partir del `telefono` del propietario del local (join con
`usuarios` vía `locales.propietarioId`), con un mensaje genérico de interés ("Hola, vi tu local
{nombre} en SpotBook y quiero consultar disponibilidad."). Se extrae una función reutilizable
`buildWhatsappContactoLink` en `apps/backend/src/common/whatsapp-link.util.ts`, hermana de
`buildWhatsappLink` (ya existente, usada al confirmar una reserva) — misma normalización de
teléfono, mensaje distinto porque aquí no hay todavía un turno confirmado.

**Rationale**: la página pública no tiene checkout propio en esta iteración (Assumption de la
spec) — el único "camino de conversión" es contactar al propietario o abrir la app. El teléfono
del propietario nunca se expone en crudo al visitante: solo se entrega ya envuelto en un enlace
`wa.me` con mensaje pre-armado, igual que en el flujo de reserva ya existente. Es un cambio aditivo
sobre un endpoint ya público — no cambia sus reglas de 403/404 (FR-003 sigue intacto).

**Alternatives considered**:
- *Formulario de contacto propio* (guarda un mensaje en la plataforma para que el propietario lo
  vea en su panel): agrega una entidad y un flujo de notificación nuevos para replicar algo que
  WhatsApp ya resuelve mejor y es el canal que la Constitución (Principio IX) ya declaró como
  estándar del proyecto. Se descarta por YAGNI.
- *Exponer el teléfono crudo en la respuesta y armar el link en el cliente*: se descarta — el
  backend ya tiene la utilidad de armado de enlaces (`whatsapp-link.util.ts`); duplicarla en
  `apps/web` violaría DRY (Principio VI) sin ninguna ventaja.

## 7. Métricas para el propietario (FR-007)

**Decision**: nuevo endpoint `GET /locales/:id/metricas-enlace` en `apps/backend/src/propietario`,
protegido igual que el resto del módulo (`JwtAuthGuard` + `RolesGuard` + `Roles('propietario')`),
validando propiedad del local vía `LocalesService.assertPropietario` (mismo patrón que
`ServiciosService.reemplazar`). Devuelve `{ visitas: number, reservasAtribuidas: number }` para
los últimos 30 días, calculado con dos `count()` (uno sobre `visitas_enlace_publico`, otro sobre
`reservas` filtrando por `origenVisitaId is not null` y por local).

**Rationale**: sigue el mismo patrón ya validado por `DashboardService` (agregación en vivo con
Drizzle, sin tablas de resumen precomputadas) — consistente con Principio II (no se optimiza para
una escala que el proyecto no tiene todavía).

**Alternatives considered**: ninguna — es una extensión directa de un patrón ya establecido y
verificado en `004-dashboard-propietario`.
