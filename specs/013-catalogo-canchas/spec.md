# Feature Specification: Nombre, superficie y medidas de cada cancha

**Feature Branch**: `013-catalogo-canchas`
**Created**: 2026-12-25
**Status**: Implementada (2026-12-26)
**Input**: El mockup y el documento técnico (§3.2) muestran nombre, superficie y dimensiones; el modelo solo tiene deporte y tarifas.

## User Scenarios & Testing

### User Story 1 - Distinguir mis canchas (Priority: P2)
1. El propietario pone nombre ("Sintética #2"), superficie y medidas, y se ven en agenda, reservas, app y página pública.

### User Story 2 - Pádel (Priority: P3)
1. Un propietario registra una cancha de pádel y el jugador puede filtrar por ese deporte en la app.

Decisión (2026-12-26): se agrega Pádel; amplía los deportes de FR-002 de 001.

## Requirements
- **FR-001**: Cada cancha MUST poder tener nombre, superficie (sintética, césped, madera, arena) y medidas.
- **FR-002**: Las canchas existentes MUST seguir funcionando con un nombre derivado del deporte.
- **FR-003**: El nombre MUST reemplazar la etiqueta genérica en agenda, reservas, app y WhatsApp.

## Success Criteria
- **SC-001**: Dos canchas del mismo deporte se distinguen en el 100% de las vistas.

## Assumptions
- Campos opcionales; el rating del mockup sigue fuera de alcance.
