# Research: Panel de Métricas del Propietario

## 1. Endpoint nuevo vs. reutilizar `admin/analiticas`

**Decision**: crear un endpoint nuevo `GET /propietario/dashboard`
(`apps/backend/src/propietario/dashboard.controller.ts` + `dashboard.service.ts`), en vez de
extender o reutilizar `GET /admin/analiticas` (`apps/backend/src/superadmin/analiticas.*`).

**Rationale**: `admin/analiticas` es deliberadamente global (agrega `count(*)` sin `WHERE` por
propietario, ver [analiticas.service.ts](../../apps/backend/src/superadmin/analiticas.service.ts))
y está protegido con `@Roles('superadmin')`. Añadir un filtro condicional ahí mezclaría dos
audiencias con reglas de aislamiento distintas en el mismo controller (Principio IV/VI); un
endpoint nuevo con `@Roles('propietario')` y `WHERE locales.propietario_id = :id` en cada query es
la forma en que ya se protege el resto de `apps/backend/src/propietario/*`
([locales.service.ts](../../apps/backend/src/propietario/locales.service.ts)).

**Alternatives considered**:
- Parámetro `?propietarioId=` en `admin/analiticas`: descartado — permitiría a cualquier rol con
  acceso a ese endpoint pedir datos de un propietario arbitrario si no se valida con cuidado;
  separar el endpoint por rol es más simple y ya es el patrón establecido.

## 2. Cómo se agregan las métricas (reservas, ocupación, ingresos)

**Decision**: un solo service (`DashboardService.obtener(propietarioId)`) que hace 2-3 queries de
agregación con Drizzle (mismo estilo `sql<string>\`count(*)\`` que ya usa `AnaliticasService`),
uniendo `reservas → turnos → canchas → locales` y filtrando por
`locales.propietarioId = :propietarioId` en cada una — sin vista materializada ni tabla de
reporting nueva.

**Rationale**: el volumen de datos (~500 usuarios concurrentes, mismo alcance que
`001-sistema-reservas`) no justifica una capa de agregación separada; 2-3 queries con índices ya
existentes (`turnos` tiene únique por cancha+fecha+hora, `locales` tiene FK a propietario) resuelven
con margen para ese volumen (Principio II, YAGNI).

**Alternatives considered**:
- Job programado que precalcula métricas en una tabla aparte: descartado por ahora — es
  complejidad de infraestructura (scheduler, tabla nueva, posible desfase de datos) que ningún
  requisito de `spec.md` pide; se reconsidera solo si el cálculo en vivo demuestra ser lento en
  producción real.

## 3. Ingresos estimados: qué tarifa aplica a cada turno

**Decision**: un turno con `hora_inicio >= 18:00` usa `canchas.tarifa_nocturna`; el resto usa
`canchas.tarifa_diurna`. El ingreso estimado del período es la suma de esa tarifa sobre los turnos
con una reserva `confirmada`.

**Rationale**: hoy `apps/backend` no aplica esta distinción en ningún lugar — ambas tarifas se
devuelven al jugador ([canchas.service.ts](../../apps/backend/src/jugador/canchas.service.ts)) pero
ninguna pantalla decide cuál corresponde a qué horario, y `reservas` no guarda el precio cobrado
(no hay columna de monto). El único precedente de un corte día/noche en todo el proyecto es el
prototipo interactivo (`docs/SpotBook_ Prototipo interactivo/SpotBook.dc.html`), cuya lista de
franjas de ejemplo marca "noche" desde las 06:00 PM — se reutiliza ese mismo umbral por
consistencia, no porque sea una regla de negocio ya decidida.

**Alternatives considered**:
- Usar siempre `tarifaDiurna` (ignorar la tarifa nocturna en el estimado): descartado — subestima
  sistemáticamente los ingresos de cualquier propietario con turnos nocturnos, que el propio
  prototipo destaca como un caso común (recargo nocturno).
- Pedir al dueño del producto que defina el umbral exacto antes de planificar: se optó por el
  default del prototipo en vez de bloquear, porque es un detalle de precisión del estimado (la
  métrica ya es "estimada", no contable — ver Assumptions de `spec.md`), no una decisión de
  alcance; queda fácil de ajustar después si el umbral real difiere.

## 4. Notificaciones de WhatsApp (éxito/fallo) por propietario

**Decision**: `SELECT estado, count(*) FROM notificaciones_whatsapp WHERE propietario_id = :id
GROUP BY estado`, sin ningún join adicional.

**Rationale**: la tabla `notificaciones_whatsapp`
([schema.ts](../../packages/database/src/schema.ts), agregada en
`002-notificaciones-whatsapp`) ya tiene `propietarioId` como columna propia — no requiere pasar
por `reservas`/`turnos`/`locales` como el resto de las métricas.

## 5. Comparación contra el período anterior (US3)

**Decision**: la métrica "reservas de hoy" ejecuta la misma query de conteo dos veces (una con la
fecha de hoy, otra con la de ayer, ambas en zona horaria `America/Bogota` — mismo criterio que ya
usa [seed.ts](../../packages/database/src/seed.ts) para evitar el desfase de `toISOString()` en
UTC) y devuelve ambos números; el porcentaje/diferencia se calcula en la respuesta, no se persiste.

**Rationale**: es el mismo patrón de agregación en vivo de la Decision 2, sin tabla de series de
tiempo — suficiente para "hoy vs. ayer" (todo lo que pide US3), y evita construir infraestructura
de reporting histórico que esta iteración no necesita (Principio II).

**Alternatives considered**: guardar un snapshot diario de métricas: descartado, mismo argumento
que en la Decision 2 (YAGNI hasta que el cálculo en vivo sea un problema medible).
