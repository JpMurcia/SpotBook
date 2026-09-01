# Feature Specification: Enlace Público y Código QR del Local

**Feature Branch**: `005-enlace-publico-qr`

**Created**: 2026-08-31

**Status**: Draft

**Input**: User description: "Enlace público y QR para el rol Propietario: el mockup interactivo (pantalla \"Enlace y QR\" del modo Panel Web) muestra un enlace público único por local (para compartir en bio de Instagram, estados de WhatsApp, publicaciones), un código QR descargable para imprimir, y métricas de visitas/reservas/conversión de ese enlace. Hoy no existe ninguna página pública de un local ni generación de QR en el proyecto — solo el enlace `wa.me` de contacto directo. Falta que un propietario pueda promocionar su local fuera de la plataforma con un enlace que cualquiera pueda abrir sin cuenta."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Compartir un enlace público del local (Priority: P1)

Un propietario obtiene, desde su panel, un enlace público único de su local que puede pegar en su
bio de Instagram, en un estado de WhatsApp o en una publicación. Cualquier persona que abra ese
enlace ve la información del local (nombre, dirección, servicios) y los horarios disponibles en
vivo, sin necesitar cuenta ni tener la app instalada.

**Why this priority**: es el valor central de la feature — hoy un propietario no tiene ninguna
forma de dirigir tráfico externo hacia su local dentro de la plataforma; sin la página pública, un
enlace no tendría nada que mostrar.

**Independent Test**: con un local aprobado y turnos disponibles ya sembrados, obtener su enlace
público, abrirlo desde un navegador sin haber iniciado sesión, y verificar que muestra la
información del local y sus horarios disponibles actualizados.

**Acceptance Scenarios**:

1. **Given** un local aprobado con turnos disponibles, **When** cualquier persona abre el enlace
   público de ese local sin iniciar sesión, **Then** ve el nombre, la dirección, los servicios y
   los horarios disponibles del local, actualizados en tiempo real.
2. **Given** un propietario en su panel, **When** busca el enlace de uno de sus locales, **Then**
   puede copiarlo o compartirlo directamente sin pasos adicionales.
3. **Given** un local que todavía no fue aprobado por SuperAdmin, **When** alguien intenta abrir su
   enlace público, **Then** el sistema no expone la información del local.

---

### User Story 2 - Descargar un código QR del local (Priority: P2)

El propietario descarga un código QR que enlaza a la misma página pública de su local, para
imprimirlo en la entrada del complejo, en volantes o en vallas.

**Why this priority**: extiende el alcance del enlace público (P1) a promoción física; no aporta
valor por sí sola si el enlace subyacente no existe todavía.

**Independent Test**: desde el panel del propietario, descargar el código QR de un local y
verificar que, al escanearlo, abre la misma página pública que el enlace de texto.

**Acceptance Scenarios**:

1. **Given** un local con enlace público ya generado, **When** el propietario descarga su código
   QR, **Then** obtiene una imagen que, al escanearse, abre la página pública de ese local.

---

### User Story 3 - Medir el desempeño del enlace (Priority: P3)

El propietario ve cuántas visitas recibió su enlace público y cuántas reservas pueden atribuirse a
ese canal, para decidir si vale la pena seguir promocionándolo.

**Why this priority**: es una mejora de contexto sobre una funcionalidad que ya entrega valor sin
ella (P1/P2 ya son útiles sin métricas).

**Independent Test**: generar varias visitas a la página pública de un local seguidas de al menos
una reserva originada desde ese enlace, y verificar que el panel del propietario refleja ambos
números.

**Acceptance Scenarios**:

1. **Given** un local con visitas registradas a su página pública, **When** el propietario revisa
   el panel de su enlace, **Then** ve el número de visitas de un período reciente.
2. **Given** al menos una reserva originada desde el enlace público, **When** el propietario revisa
   ese mismo panel, **Then** ve cuántas reservas pueden atribuirse a ese canal.

---

### Edge Cases

- ¿Qué pasa si un local no tiene canchas o turnos disponibles todavía? La página pública lo indica
  claramente en vez de mostrar una lista vacía sin explicación.
- ¿Qué pasa si alguien intenta reservar directamente desde la página pública? En esta iteración la
  página no incluye un checkout propio; ofrece contactar al propietario directamente o abrir la
  app (ver Assumptions).
- ¿Qué pasa si dos locales tienen nombres muy parecidos? El enlace de cada uno debe ser único sin
  importar qué tan similares sean sus nombres.
- ¿Qué pasa si un local aprobado luego es rechazado o desactivado? Su enlace público deja de
  mostrar la información del local.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE generar un enlace público único por local, accesible sin necesidad de
  iniciar sesión.
- **FR-002**: La página del enlace público DEBE mostrar el nombre, la dirección, los servicios y
  los horarios disponibles en vivo del local.
- **FR-003**: El sistema NO DEBE exponer, a través de este enlace, la información de un local que
  no esté aprobado.
- **FR-004**: El sistema DEBE permitir al propietario obtener y copiar el enlace público de cada
  uno de sus locales desde su panel.
- **FR-005**: El sistema DEBE generar una imagen de código QR descargable que apunte al enlace
  público del local.
- **FR-006**: El sistema DEBE registrar las visitas recibidas en la página pública de cada local.
- **FR-007**: El sistema DEBE mostrar al propietario cuántas visitas recibió el enlace de cada
  local y cuántas reservas pueden atribuirse a ese canal, en un período reciente.
- **FR-008**: La página pública NO DEBE requerir que el visitante cree una cuenta ni instale la app
  móvil para ver la información del local.
- **FR-009**: La página pública DEBE ofrecer una forma directa de contactar al propietario (p. ej.
  WhatsApp) para coordinar la reserva, en vez de un proceso de reserva propio en esta iteración.

### Key Entities *(include if feature involves data)*

- **Visita al enlace público**: representa una carga de la página pública de un local. Atributos
  conceptuales: local asociado, marca de tiempo, y si esa visita derivó o no en una reserva
  atribuible. Existe para poder medir cuántas personas llegan por este canal y cuántas de ellas
  terminan reservando (FR-006/FR-007).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Cualquier persona puede abrir el enlace público de un local aprobado y ver su
  información y horarios sin crear cuenta, en menos de 3 segundos de carga.
- **SC-002**: Un propietario puede obtener el enlace y el código QR de un local en menos de 30
  segundos desde su panel.
- **SC-003**: El 0% de los locales no aprobados queda expuesto a través de este enlace.
- **SC-004**: Un propietario puede ver cuántas visitas y reservas atribuidas recibió su enlace en
  los últimos 30 días desde su propio panel, sin ayuda externa.

## Assumptions

- **Alcance de la página pública en esta iteración**: es de solo lectura (información del local +
  horarios en vivo) con un llamado a la acción para contactar por WhatsApp o abrir la app — no
  incluye un checkout de reserva completo para visitantes anónimos. Habilitar reserva directa desde
  el enlace, sin cuenta, es una decisión de producto mayor (implicaría exponer el flujo de reserva
  a usuarios no autenticados) que se deja fuera de esta especificación y debe confirmarse antes de
  planificar si se quiere ampliar.
- El identificador del enlace se deriva de un identificador único y estable del local (no
  necesariamente su nombre, que puede repetirse o cambiar); el formato exacto es un detalle de
  diseño técnico, no de este spec.
- La atribución de "reservas desde el enlace" es de mejor esfuerzo (p. ej. por el origen de la
  visita que precedió a la reserva), no una atribución perfecta multi-canal.
- La descarga del código QR ocurre en el navegador del propietario; no incluye un flujo de
  impresión integrado.
- El enlace `wa.me` de contacto directo ya existente no se modifica ni se reemplaza — esta feature
  agrega un canal de promoción nuevo, no cambia el flujo de contacto actual.
