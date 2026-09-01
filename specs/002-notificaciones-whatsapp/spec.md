# Feature Specification: Notificaciones Automáticas por WhatsApp

**Feature Branch**: `002-notificaciones-whatsapp`

**Created**: 2026-08-31

**Status**: Draft

**Input**: User description: "Notificación automática por WhatsApp al propietario del local cuando un jugador confirma una reserva, reemplazando la dependencia de que el jugador presione \"enviar\" manualmente en el enlace wa.me actual. Decisiones ya tomadas: proveedor Meta Cloud API directo; número emisor interino un WhatsApp personal (+57 310 282 8537). El mensaje debe incluir cancha, fecha y hora, igual que el mensaje manual actual. El enlace wa.me manual no se retira; es una capa nueva en paralelo. Fuera de alcance: notificar al jugador, canales distintos de WhatsApp."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Notificación automática al confirmarse una reserva (Priority: P1)

Cuando un jugador confirma una reserva de cancha, el propietario del local recibe automáticamente
un mensaje de WhatsApp enviado por la plataforma —sin que el jugador tenga que abrir WhatsApp ni
presionar "enviar" — con los datos del turno reservado.

**Why this priority**: es el valor central de la feature (Principio IX de la constitución): hoy la
notificación depende de que el jugador complete un paso manual opcional después de reservar, lo
que puede no ocurrir. Automatizarla es lo único que esta feature necesita entregar para ser útil.

**Independent Test**: con un local y propietario ya sembrados (seed existente), un jugador confirma
una reserva vía `POST /reservas`; se verifica que el propietario recibe el mensaje de WhatsApp en su
número registrado, con cancha/fecha/hora correctos, sin ninguna acción del jugador más allá de
confirmar la reserva.

**Acceptance Scenarios**:

1. **Given** un propietario con local aprobado y número de WhatsApp registrado, **When** un jugador
   confirma una reserva de un turno disponible, **Then** el propietario recibe en ese número un
   mensaje de WhatsApp con el nombre de la cancha, la fecha y la hora del turno, en menos de 1
   minuto desde la confirmación.
2. **Given** una reserva ya confirmada y notificada, **When** se consulta el historial de la
   reserva, **Then** queda registrado que la notificación automática fue enviada (para poder
   auditar sin depender de que el propietario confirme haberla visto).

---

### User Story 2 - La reserva nunca depende del canal de notificación (Priority: P2)

Si el envío automático de WhatsApp falla por cualquier motivo (plantilla aún no aprobada por Meta,
error del proveedor, número mal configurado, límite de conversaciones alcanzado), la reserva del
jugador se confirma exactamente igual, y el enlace manual `wa.me` que ya existe hoy sigue disponible
como respaldo.

**Why this priority**: el canal automatizado depende de piezas externas al control del proyecto
(aprobación de Meta, disponibilidad de su API, validez del número interino). Que una falla ahí
bloquee la reserva de un jugador sería una regresión grave sobre el comportamiento actual.

**Independent Test**: se fuerza un fallo del envío automático (p. ej. credenciales inválidas o
plantilla no aprobada) y se confirma una reserva; el jugador ve su reserva confirmada con
normalidad y el enlace `wa.me` sigue funcionando igual que antes de esta feature.

**Acceptance Scenarios**:

1. **Given** el proveedor de WhatsApp Business Platform no disponible o con error, **When** un
   jugador confirma una reserva, **Then** la reserva se confirma igual y la respuesta al jugador
   no expone el error del canal de notificación.
2. **Given** un fallo de envío automático ya ocurrido, **When** se revisa el registro de
   notificaciones, **Then** el intento fallido queda registrado para revisión manual posterior.

---

### Edge Cases

- ¿Qué pasa si la plantilla de mensaje todavía no fue aprobada por Meta cuando la feature se
  despliega? El envío automático falla de forma controlada (ver US2); el enlace manual sigue
  siendo el único canal hasta que la plantilla se apruebe.
- ¿Qué pasa si el número de teléfono registrado del propietario no tiene WhatsApp activo o es
  inválido? El envío falla de forma controlada y queda registrado (US2); no se reintenta
  automáticamente en esta iteración.
- ¿Qué pasa si el mismo jugador cancela la reserva inmediatamente después de que se envió la
  notificación? Fuera de alcance de esta feature — el flujo de solicitudes de cancelación
  existente no cambia.
- ¿Qué pasa si dos reservas se confirman casi al mismo tiempo para el mismo propietario? Cada una
  dispara su propia notificación independiente; no se agrupan en esta iteración.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE enviar automáticamente un mensaje de WhatsApp al propietario del
  local cuando una reserva es confirmada por un jugador, sin requerir ninguna acción manual del
  jugador para que el envío ocurra.
- **FR-002**: El mensaje enviado DEBE incluir, como mínimo, el nombre de la cancha, la fecha y la
  hora de inicio del turno reservado.
- **FR-003**: El sistema DEBE enviar la notificación usando WhatsApp Business Platform vía Meta
  Cloud API directo (decisión ya tomada por el dueño del proyecto).
- **FR-004**: El sistema DEBE usar una plantilla de mensaje pre-aprobada por Meta para el envío,
  dado que es un mensaje iniciado por el negocio (requisito de la plataforma de WhatsApp, no del
  proyecto).
- **FR-005**: El sistema NO DEBE fallar ni retrasar la confirmación de la reserva del jugador si el
  envío de la notificación automática falla por cualquier motivo (ver User Story 2).
- **FR-006**: El enlace manual `wa.me` existente DEBE seguir funcionando sin cambios de
  comportamiento, en paralelo al nuevo canal automatizado, hasta que este último esté verificado de
  punta a punta (Principio III y IX de la constitución).
- **FR-007**: El sistema DEBE registrar cada intento de envío automático (éxito o fallo) de forma
  que pueda revisarse manualmente cuáles notificaciones no llegaron.
- **FR-008**: El sistema NO DEBE notificar a nadie más que al propietario del local de la reserva
  confirmada (notificar al jugador y otros canales quedan fuera de alcance de esta feature).
- **FR-009**: El sistema DEBE reutilizar el número de contacto del propietario ya almacenado (el
  mismo que hoy recibe el enlace manual `wa.me`); esta feature no introduce una captura de datos
  nueva.

### Key Entities *(include if feature involves data)*

- **Intento de Notificación**: representa un envío automático de WhatsApp asociado a una reserva
  confirmada. Atributos conceptuales: reserva asociada, propietario destinatario, resultado
  (enviado / fallido), motivo de fallo cuando aplica, marca de tiempo. Existe para poder auditar
  qué propietarios no recibieron el aviso automático (FR-007), sin bloquear ni depender de la
  reserva misma.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El propietario recibe la notificación de una reserva confirmada en menos de 1 minuto
  desde que el jugador la confirma, sin que el jugador realice ninguna acción adicional.
- **SC-002**: El 100% de las reservas se confirman exitosamente para el jugador incluso cuando el
  envío de la notificación automática falla.
- **SC-003**: El enlace manual de WhatsApp sigue funcionando sin regresión mientras el canal
  automatizado esté en validación (0 casos de ruptura del flujo manual existente).
- **SC-004**: El sistema intenta notificar automáticamente el 100% de las reservas confirmadas
  (no depende de que el jugador decida enviar el WhatsApp manual para que exista un intento de
  aviso al propietario).

## Assumptions

- **Proveedor**: Meta Cloud API directo (WhatsApp Business Platform) — decisión ya tomada por el
  dueño del proyecto, no Twilio ni 360dialog.
- **Número emisor**: el dueño del proyecto decidió explícitamente NO usar un número personal
  (riesgo: registrar un número en WhatsApp Business Platform normalmente lo saca de la app normal
  de WhatsApp, salvo el feature limitado de "coexistencia" de Meta). Plan adoptado:
  - Desarrollo y prueba de esta feature: el número de prueba gratuito que Meta asigna
    automáticamente al crear la app en Meta for Developers (hasta 5 destinatarios verificados, sin
    SIM real) — suficiente para construir y verificar el flujo completo de US1/US2.
  - Producción: un número dedicado nuevo (SIM/eSIM prepago, no personal) que el dueño del proyecto
    debe adquirir y registrar antes de operar con propietarios reales. Sigue siendo una decisión
    pendiente (cuál operador, cuándo comprarlo) — no bloquea esta especificación ni el plan
    técnico, sí bloquea el paso de producción.
- **Texto de la plantilla**: pendiente de redacción final y aprobación de Meta. Se usa como
  borrador de partida el mensaje manual actual ("Hola, confirmé una reserva en {cancha} para el
  {fecha} a las {hora}."). El texto definitivo lo aprueba el dueño del producto antes de someterlo
  a Meta — no bloquea esta especificación, sí bloquea el envío real en producción hasta tenerlo.
- **Presupuesto / tope de costo por conversación**: no definido todavía por el dueño del proyecto.
  Se documenta como pendiente, no bloqueante para esta especificación ni para el diseño técnico;
  debe resolverse antes de operar en producción con volumen real.
- **Alcance de eventos**: solo "reserva confirmada" dispara notificación en esta iteración. Otros
  avisos que menciona el Principio IX de la constitución (p. ej. cancelaciones) quedan fuera de
  alcance y son una feature futura independiente.
- **Sin reintento automático**: un fallo de envío se registra (FR-007) pero no se reintenta solo en
  esta iteración; el respaldo es el enlace manual `wa.me` ya existente.
- **Dato ya disponible**: el número de contacto del propietario ya existe en el sistema (se usa hoy
  para `whatsapp-link.util.ts`); no se requiere una nueva pantalla ni campo para capturarlo.
