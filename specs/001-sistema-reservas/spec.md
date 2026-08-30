# Feature Specification: Sistema de Reservas de Canchas Sintéticas (Fútbol y Voleibol)

**Feature Branch**: `001-sistema-reservas`

**Created**: 2026-08-30

**Status**: Draft

**Input**: User description: "Sistema de Reservas de Canchas Sintéticas (Fútbol y Voleibol). Plataforma multi-tenant de reserva de canchas deportivas sintéticas (fútbol y voleibol) con tres módulos: (1) Módulo Jugador: búsqueda en mapa interactivo con pins dinámicos por geolocalización de las canchas disponibles, filtros por tipo de deporte (Fútbol 5, Fútbol 7, Fútbol 11, Voleibol), selección de turnos de 60 o 90 minutos, confirmación de la reserva y generación de un enlace directo a WhatsApp para contactar al local/propietario tras reservar. (2) Módulo Propietario (multi-tenant): registro de locales/canchas propias, carga de galerías de fotos de cada local, configuración de servicios disponibles (iluminación nocturna, parqueadero, vestidores, cafetería, Wi-Fi), definición de tarifas diurnas y nocturnas, y bloqueo manual de horarios. (3) Módulo SuperAdmin: panel global de administración para aprobar el alta de nuevos locales antes de que sean visibles a los jugadores, y visualizar analíticas agregadas de uso de la plataforma."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Búsqueda y reserva de cancha (Jugador) (Priority: P1)

Un jugador abre la app, ve un mapa interactivo con pines de canchas disponibles cerca de su ubicación, filtra por tipo de deporte (Fútbol 5, Fútbol 7, Fútbol 11, Voleibol), elige una cancha, selecciona un turno disponible de 60 o 90 minutos, confirma la reserva y recibe un enlace directo a WhatsApp para coordinar con el propietario del local.

**Why this priority**: Es el flujo que genera el valor transaccional principal de la plataforma. Sin la posibilidad de buscar y reservar, no existe producto.

**Independent Test**: Puede probarse por completo usando un conjunto de canchas ya sembradas (seed data), sin que el Módulo Propietario esté operativo en el mismo ciclo de prueba: un jugador busca, filtra, reserva un turno y recibe el enlace de WhatsApp.

**Acceptance Scenarios**:

1. **Given** un jugador con geolocalización activa y canchas de Fútbol 5 a menos de 5 km, **When** abre el mapa y filtra por "Fútbol 5", **Then** ve únicamente pines de canchas de Fútbol 5 dentro del radio de búsqueda.
2. **Given** una cancha con turnos disponibles hoy, **When** el jugador selecciona un turno de 60 minutos y confirma, **Then** el turno queda marcado como reservado y deja de aparecer disponible para otros jugadores.
3. **Given** una reserva recién confirmada, **When** se completa la confirmación, **Then** el sistema genera un enlace directo a WhatsApp precargado con los datos de la reserva (cancha, fecha, hora) dirigido al propietario del local.
4. **Given** un jugador filtra por un deporte sin canchas disponibles en su zona, **When** aplica el filtro, **Then** el sistema muestra un estado vacío indicando que no hay resultados.

---

### User Story 2 - Registro y gestión de locales (Propietario) (Priority: P2)

Un propietario se registra y administra uno o varios locales (multi-tenant): carga la información de cada local (fotos, servicios como iluminación nocturna, parqueadero, vestidores, cafetería, Wi-Fi), define tarifas diurnas y nocturnas por cancha, y puede bloquear manualmente horarios (mantenimiento, uso propio).

**Why this priority**: Es la fuente de la oferta (inventario de canchas) que alimenta el Módulo Jugador. No es P1 porque el flujo de reserva puede validarse de forma aislada con datos sembrados, pero sin este módulo no hay manera sostenible de mantener la oferta actualizada.

**Independent Test**: Un propietario puede registrarse, crear un local completo con fotos, servicios y tarifas, y bloquear un horario — todo verificable sin que ningún jugador haya reservado nada todavía.

**Acceptance Scenarios**:

1. **Given** un propietario autenticado, **When** registra un nuevo local con nombre, ubicación, fotos y servicios, **Then** el local queda creado en estado "pendiente de aprobación".
2. **Given** un local ya aprobado, **When** el propietario define una tarifa diurna y una nocturna distintas para una cancha, **Then** las reservas futuras muestran el precio correcto según el horario del turno.
3. **Given** un local con turnos publicados, **When** el propietario bloquea manualmente un rango horario para mantenimiento, **Then** ese rango deja de estar disponible para reserva por jugadores.
4. **Given** un propietario con múltiples locales, **When** accede a su panel, **Then** ve y administra únicamente los locales que le pertenecen (aislamiento multi-tenant).

---

### User Story 3 - Aprobación de locales y analíticas (SuperAdmin) (Priority: P3)

Un SuperAdmin revisa los locales nuevos registrados por propietarios y los aprueba o rechaza antes de que sean visibles para los jugadores, y consulta analíticas agregadas de uso de la plataforma (reservas totales, locales activos, locales pendientes).

**Why this priority**: Es una capa de gobernanza y visibilidad que no bloquea el valor transaccional central (P1/P2) en un piloto controlado, pero se vuelve necesaria antes de operar con propietarios externos a mayor escala.

**Independent Test**: Puede probarse de forma aislada creando un local de prueba en estado pendiente y verificando que un SuperAdmin puede aprobarlo/rechazarlo y ver las métricas agregadas, sin depender de jugadores activos simultáneamente.

**Acceptance Scenarios**:

1. **Given** un local recién registrado por un propietario, **When** el SuperAdmin lo revisa y lo aprueba, **Then** el local se vuelve visible y buscable para los jugadores.
2. **Given** un local recién registrado, **When** el SuperAdmin lo rechaza, **Then** el local no aparece en las búsquedas de jugadores y el propietario es notificado del rechazo.
3. **Given** actividad de reservas en la plataforma, **When** el SuperAdmin abre el panel de analíticas, **Then** ve el número total de reservas, locales activos y locales pendientes de aprobación.

---

### Edge Cases

- ¿Qué ocurre cuando dos jugadores intentan reservar el mismo turno simultáneamente? El sistema debe garantizar que solo una de las reservas se confirme.
- ¿Qué ocurre si un propietario intenta bloquear un horario que ya tiene una reserva confirmada?
- ¿Qué ocurre si un jugador pierde la conexión a internet justo después de confirmar la reserva pero antes de abrir el enlace de WhatsApp?
- ¿Qué ocurre si un local es rechazado por el SuperAdmin después de que ya tenía turnos publicados?
- ¿Qué ocurre si un propietario define una tarifa nocturna sin definir una diurna (o viceversa)?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE permitir a los jugadores buscar canchas en un mapa interactivo, mostrando pines dinámicos según la geolocalización del usuario.
- **FR-002**: El sistema DEBE permitir filtrar canchas por tipo de deporte (Fútbol 5, Fútbol 7, Fútbol 11, Voleibol).
- **FR-003**: El sistema DEBE permitir a los jugadores seleccionar turnos de 60 o 90 minutos de duración.
- **FR-004**: El sistema DEBE impedir que dos jugadores reserven el mismo turno de la misma cancha simultáneamente.
- **FR-005**: El sistema DEBE generar, tras confirmar una reserva, un enlace directo a WhatsApp precargado con los datos de la reserva, dirigido al propietario del local.
- **FR-006**: El sistema DEBE permitir a los propietarios registrar uno o más locales bajo su misma cuenta (multi-tenant).
- **FR-007**: El sistema DEBE permitir a los propietarios cargar una galería de fotos por local.
- **FR-008**: El sistema DEBE permitir a los propietarios configurar los servicios disponibles por local (iluminación nocturna, parqueadero, vestidores, cafetería, Wi-Fi).
- **FR-009**: El sistema DEBE permitir a los propietarios definir tarifas diurnas y nocturnas independientes por cancha.
- **FR-010**: El sistema DEBE permitir a los propietarios bloquear manualmente horarios específicos para que no estén disponibles a reserva.
- **FR-011**: El sistema DEBE aislar los datos de cada propietario, de forma que solo pueda ver y administrar sus propios locales.
- **FR-012**: El sistema DEBE requerir aprobación de un SuperAdmin antes de que un local nuevo sea visible para los jugadores.
- **FR-013**: El sistema DEBE permitir a un SuperAdmin aprobar o rechazar locales pendientes.
- **FR-014**: El sistema DEBE proveer a un SuperAdmin un panel de analíticas agregadas (reservas totales, locales activos, locales pendientes de aprobación).
- **FR-015**: El sistema DEBE confirmar la reserva sin procesar ningún pago dentro de la plataforma; el pago se coordina y realiza directamente entre jugador y propietario en el local (efectivo, datáfono u otro medio presencial).
- **FR-016**: El sistema DEBE requerir que el jugador tenga una cuenta registrada (nombre, teléfono y credenciales de acceso) antes de poder confirmar una reserva.
- **FR-017**: El sistema DEBE permitir que un jugador solicite la cancelación de una reserva confirmada, y DEBE requerir que el propietario del local apruebe o rechace dicha solicitud antes de liberar el turno para otros jugadores.

### Key Entities *(include if feature involves data)*

- **Jugador**: Persona que busca y reserva canchas; requiere una cuenta registrada (nombre, teléfono, credenciales de acceso) para confirmar reservas.
- **Propietario**: Dueño de uno o más locales; atributos clave: nombre/razón social, datos de contacto, locales asociados.
- **Local**: Complejo deportivo con ubicación geográfica, galería de fotos, servicios disponibles y una o más canchas; tiene un estado de aprobación (pendiente, aprobado, rechazado).
- **Cancha**: Unidad reservable dentro de un local; tiene un tipo de deporte (Fútbol 5/7/11, Voleibol) y tarifas diurna/nocturna propias.
- **Turno/Reserva**: Bloque de tiempo (60 o 90 min) asociado a una cancha en una fecha y hora concretas; tiene un estado (disponible, reservado, bloqueado) y, si está reservado, el jugador asociado.
- **Bloqueo Manual**: Rango horario marcado por el propietario como no disponible, independiente de las reservas de jugadores.
- **Solicitud de Cancelación**: Petición de un jugador para cancelar una reserva confirmada; tiene un estado (pendiente, aprobada, rechazada) y queda asociada a la reserva y al propietario que debe resolverla.
- **SuperAdmin**: Rol de gobernanza global de la plataforma; aprueba o rechaza locales y visualiza analíticas agregadas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un jugador puede completar el flujo de búsqueda y reserva de una cancha (desde abrir el mapa hasta recibir el enlace de WhatsApp) en menos de 2 minutos.
- **SC-002**: Un propietario puede registrar un local completo (datos, fotos, servicios, tarifas) en menos de 10 minutos.
- **SC-003**: El sistema evita el 100% de los intentos de doble reserva sobre el mismo turno/cancha (cero conflictos de reserva simultánea).
- **SC-004**: Un SuperAdmin puede revisar y aprobar o rechazar un local pendiente en menos de 2 minutos desde el panel de administración.
- **SC-005**: El panel de analíticas refleja el número de reservas y locales activos con un retraso máximo de 5 minutos respecto a la actividad real.

## Assumptions

- Un mismo "local" puede tener múltiples canchas de distinto tipo de deporte (Fútbol 5/7/11, Voleibol) bajo el mismo complejo.
- Un "propietario" puede administrar múltiples locales bajo una sola cuenta (multi-tenant real, no una cuenta por local).
- La aprobación de un local por el SuperAdmin es un paso obligatorio único antes de su primera publicación; ediciones posteriores no requieren nueva aprobación salvo que se indique lo contrario.
- La notificación al propietario sobre la aprobación o rechazo de su local se envía por email como canal por defecto (canal no especificado explícitamente por el usuario).
- La app mobile (Jugador) y el dashboard web (Propietario/SuperAdmin) comparten el mismo backend y modelo de datos.
- No se define un límite de tiempo para que el propietario resuelva una solicitud de cancelación en esta versión; queda a su criterio y disponibilidad.
