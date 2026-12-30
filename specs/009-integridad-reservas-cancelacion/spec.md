# Feature Specification: Integridad de reservas y cancelación de punta a punta

**Feature Branch**: `009-integridad-reservas-cancelacion`
**Created**: 2026-12-25
**Status**: Implementada (2026-12-25); falta verificar la app móvil en un dispositivo
**Input**: Auditoría de 001 (ver [../ESTADO.md](../ESTADO.md)). Completa FR-004, FR-012 y FR-017 de `001-sistema-reservas`.

## User Scenarios & Testing

### User Story 1 - Un turno liberado vuelve a venderse (Priority: P1)
El propietario aprueba una cancelación y otro jugador reserva ese mismo turno.
**Independent Test**: reservar, solicitar cancelación, aprobar y reservar con otro usuario.
1. **Given** una reserva cancelada, **When** otro jugador reserva el turno, **Then** recibe 201. *Hoy: 500.*
2. **Given** dos jugadores a la vez sobre el turno liberado, **Then** uno recibe 201 y el otro 409.

### User Story 2 - El jugador cancela desde la app (Priority: P1)
1. **Given** una reserva confirmada futura en "Mis reservas", **When** toca "Solicitar cancelación" y confirma, **Then** ve "Cancelación pendiente".
2. **Given** una solicitud resuelta, **Then** ve "Cancelada" o que fue rechazada.

### User Story 3 - No se aceptan reservas ni solicitudes inválidas (Priority: P2)
1. Turno de un local no aprobado → 404. *Hoy: 201.*
2. Turno cuya fecha y hora ya pasaron (America/Bogota) → 409. *Hoy: 201.*
3. Segunda solicitud pendiente, o sobre una reserva cancelada → 409. *Hoy: 201.*

### User Story 4 - El propietario entiende qué está aprobando (Priority: P3)
La solicitud muestra local, cancha, fecha, hora y jugador, no solo el identificador de la reserva.

### Edge Cases
- Resolver una solicitud ya resuelta → 409.
- Cancelar no borra la reserva anterior: el historial se conserva.
- El enlace de WhatsApp y la notificación automática no cambian.

## Requirements
- **FR-001**: El sistema MUST permitir una nueva reserva sobre un turno cuya reserva anterior está cancelada, y MUST impedir dos reservas confirmadas sobre el mismo turno.
- **FR-002**: El sistema MUST rechazar reservas sobre locales no aprobados y sobre turnos pasados.
- **FR-003**: El sistema MUST admitir como máximo una solicitud pendiente por reserva y solo sobre reservas confirmadas.
- **FR-004**: El sistema MUST impedir resolver dos veces una solicitud.
- **FR-005**: `GET /reservas/me` MUST informar el estado de la solicitud de cancelación.
- **FR-006**: La app móvil MUST permitir solicitar la cancelación, con motivo opcional.
- **FR-007**: La lista de solicitudes del propietario MUST incluir local, cancha, fecha, hora y jugador.

## Success Criteria
- **SC-001**: El 100% de los turnos liberados se puede volver a reservar.
- **SC-002**: Cero respuestas 500 en el ciclo reservar → cancelar → reservar.
- **SC-003**: Un jugador solicita la cancelación en menos de 30 segundos.

## Assumptions
- La cancelación sigue requiriendo aprobación del propietario (FR-017 de 001).
- No hay plazo mínimo de anticipación ni penalización.
