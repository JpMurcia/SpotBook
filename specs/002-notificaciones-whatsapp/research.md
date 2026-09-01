# Research: Notificaciones Automáticas por WhatsApp

**Feature**: 002-notificaciones-whatsapp | **Date**: 2026-08-31

## 1. Cliente HTTP hacia Meta Cloud API

- **Decision**: `fetch` nativo de Node.js (disponible en Node 24.x, ya el runtime del proyecto)
  contra `https://graph.facebook.com/v23.0/{PHONE_NUMBER_ID}/messages`, sin SDK de terceros.
- **Rationale**: Meta no publica un SDK oficial de Node.js para Cloud API (a diferencia de
  Twilio); es una API REST de un solo endpoint relevante para este caso. Envolverlo en un cliente
  propio de un archivo cumple Principio VI (Dependency Inversion vía una interfaz mínima e
  inyectable) sin sumar una dependencia npm nueva que mantener (Principio II, YAGNI).
- **Alternatives considered**:
  - `whatsapp-web.js` y libs similares: automatizan WhatsApp Web (navegador headless sobre una
    cuenta personal), no son el Cloud API oficial de Meta — violan los Términos de Servicio de
    WhatsApp para uso de negocio y son la causa más común de baneo de número. Descartado.
  - SDKs no oficiales de npm que envuelven Cloud API: dependencia externa de bajo mantenimiento
    para envolver 1 endpoint HTTP — no se justifica frente a `fetch` nativo.
  - Twilio/360dialog SDK: implicaría cambiar de proveedor — decisión ya cerrada por el dueño del
    proyecto (Meta Cloud API directo).

## 2. Patrón de envío: no bloqueante

- **Decision**: tras el commit exitoso de la transacción de `POST /reservas` en
  `ReservasService`, se invoca `WhatsappNotificacionesService.notificarConfirmacion(...)` sin
  `await` en el camino de respuesta al jugador. El servicio captura internamente cualquier error
  (red, timeout, 4xx/5xx de Meta) y lo persiste como intento fallido — nunca lo relanza hacia el
  controller.
- **Rationale**: cumple FR-005 (la reserva nunca depende del canal de notificación) sin
  infraestructura nueva. Un `try/catch` interno + registro en DB alcanza para auditar fallos
  (FR-007) al volumen actual del proyecto.
- **Alternatives considered**:
  - `await` síncrono dentro de la respuesta HTTP: más simple de leer, pero acopla la latencia (y
    disponibilidad) de la API de Meta a la de `POST /reservas`, en contra del objetivo de
    rendimiento p95 <200ms ya fijado en 001 para endpoints CRUD.
  - Cola de trabajos (BullMQ + Redis): correcto a mayor escala (reintentos, backoff), pero suma
    una pieza de infraestructura sin un problema medible todavía — mismo criterio que Principio II
    ya aplicó al descartar Turborepo/Nx en 001. Se reconsiderará si el volumen o la tasa de fallos
    de Meta lo justifican.

## 3. Persistencia de intentos de notificación

- **Decision**: tabla nueva `notificaciones_whatsapp` en `packages/database` (ver
  [data-model.md](data-model.md)), un registro por intento de envío.
- **Rationale**: FR-007 exige poder revisar manualmente qué notificaciones fallaron; una tabla
  consultable por SQL/Drizzle cumple esto sin necesitar un endpoint ni panel nuevo (no pedido en
  el spec — YAGNI).
- **Alternatives considered**:
  - Solo logs de aplicación: se pierden en rotación y no son consultables por SQL, inconsistente
    con que el resto del proyecto usa Postgres como fuente de verdad.
  - Reutilizar `reservas` con una columna de estado de notificación: mezclaría el estado de la
    reserva con el de un intento de integración externa, y no soporta más de un intento por
    reserva si se agrega reintento en el futuro — descartado (Principio VI, Single Responsibility).

## 4. Estrategia de testing

- **Decision**: el `WhatsappCloudApiClient` (único punto que hace `fetch` hacia
  `graph.facebook.com`) se mockea en `apps/backend/test/`; el resto del flujo (transacción de
  reserva, persistencia del intento, no bloqueo ante fallo) se prueba contra la base de datos real
  de test (`canchas_test_db`), igual que el resto de la suite existente.
- **Rationale**: la política "sin mocks" de la adenda de tests en `tasks.md` de 001 aplica a
  infraestructura que el proyecto controla (Postgres/PostGIS), para no enmascarar bugs reales de
  consultas/transacciones. Meta Cloud API es un tercero sin sandbox local equivalente a un
  contenedor Docker — mockear solo esa frontera es lo único que permite un test determinista y sin
  costo por conversación en cada corrida. La verificación real contra el test number de Meta queda
  para [quickstart.md](quickstart.md) (Principio III), manual, no en la suite automatizada.
- **Alternatives considered**:
  - Llamar a la API real de Meta en los tests: no determinista (depende de red/cuota) y factura
    conversaciones reales en cada corrida de CI — inviable.
  - No probar el flujo de notificación: dejaría sin cubrir FR-005, el requisito más crítico y el
    más fácil de probar forzando el mock a fallar.

## 5. Plantilla y configuración

- **Decision**: nombre de plantilla, código de idioma y credenciales
  (`WHATSAPP_META_ACCESS_TOKEN`, `WHATSAPP_META_PHONE_NUMBER_ID`, `WHATSAPP_META_TEMPLATE_NAME`,
  `WHATSAPP_META_TEMPLATE_LANG`) se leen vía el `ConfigModule` ya existente en `apps/backend`, sin
  hardcodear valores de negocio en el código.
- **Rationale**: son datos que cambian por entorno (test number en desarrollo, número dedicado en
  producción) y credenciales sensibles — mismo patrón que `DATABASE_URL`/`JWT_*` ya establecido
  (Restricciones Técnicas de la constitución).
- **Alternatives considered**: ninguna evaluada — es el patrón ya vigente en el proyecto, sin
  motivo para desviarse.

## 6. Número emisor: test number de Meta ahora, número dedicado en producción

- **Decision**: el desarrollo y la verificación de esta feature usan el número de prueba gratuito
  que Meta asigna al agregar el producto WhatsApp a una app de Meta for Developers (hasta 5
  destinatarios verificados; token temporal de 24h, renovable manualmente durante desarrollo).
  Antes de operar con propietarios reales, el dueño del proyecto debe registrar un número dedicado
  no personal (SIM/eSIM prepago nuevo) y generar un token permanente (System User de la Business
  Manager) — ver spec.md → Assumptions.
- **Rationale**: permite construir y verificar el flujo completo (US1 y US2) sin comprar hardware
  ni exponer un número real todavía. El dueño del proyecto descartó explícitamente usar su número
  personal por el riesgo de perder su uso normal en la app de WhatsApp (registrar un número en
  WhatsApp Business Platform lo saca de la app de consumo, salvo el feature limitado de
  "coexistencia" de Meta).
- **Alternatives considered**:
  - Esperar el número de producción antes de escribir código: bloquearía todo el desarrollo por
    una decisión de compra ajena al trabajo técnico — innecesario, ya que Meta provee el test
    number gratis para exactamente este caso.

## 7. Contrato del mensaje saliente

- **Decision**: `POST https://graph.facebook.com/v23.0/{PHONE_NUMBER_ID}/messages`, header
  `Authorization: Bearer {ACCESS_TOKEN}`, body con `type: "template"` y `components[0]` de tipo
  `body` con 3 parámetros de texto (cancha, fecha, hora) — ver
  [contracts/meta-cloud-api.md](contracts/meta-cloud-api.md) para el contrato completo con
  ejemplos de request/response.
- **Rationale**: formato verificado contra la documentación oficial de Meta for Developers
  (agosto 2026 — [Messaging Guide](https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages/),
  [Template Messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/template-messages/)).
  Categoría de plantilla "utility" (no "marketing") por ser una confirmación transaccional
  iniciada por una acción del usuario, no una campaña — mejores condiciones de entrega y costo en
  la mayoría de países que "marketing".
- **Alternatives considered**: n/a — es el único formato que Cloud API soporta para mensajes
  iniciados por el negocio fuera de la ventana de 24h de servicio al cliente.

## Resumen de NEEDS CLARIFICATION

Ninguno pendiente para avanzar a Phase 1. Las decisiones de negocio aún abiertas (texto final de
la plantilla, presupuesto, fecha de compra del número dedicado) están documentadas en
[spec.md → Assumptions](spec.md) y no bloquean el diseño técnico — solo bloquean el paso a
producción.

## Fuentes consultadas

- [Messaging - WhatsApp Cloud API - Meta for Developers](https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages/)
- [Template messages - Meta for Developers](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/template-messages/)
- [Get Started - WhatsApp Cloud API - Meta for Developers](https://developers.facebook.com/docs/whatsapp/cloud-api/get-started/)
- [Business phone numbers - Meta for Developers](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/phone-numbers)
