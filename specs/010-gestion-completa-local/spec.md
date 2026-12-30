# Feature Specification: Gestión completa de un local ya creado

**Feature Branch**: `010-gestion-completa-local`
**Created**: 2026-12-25
**Status**: Implementada (2026-12-25)
**Input**: Completa FR-014 de `008` (nunca se convirtió en tarea) y FR-007/008/009 de `001`; pantalla "Gestión del local" del mockup.

## User Scenarios & Testing

### User Story 1 - Cambiar tarifas (Priority: P1)
1. **Given** una cancha existente, **When** el propietario guarda nuevas tarifas diurna y nocturna, **Then** app y página pública muestran el precio nuevo.

### User Story 2 - Agregar canchas y servicios (Priority: P1)
1. **Given** un local aprobado, **When** agrega una cancha, **Then** aparece en su lista y puede generar turnos.
2. **Given** un local aprobado, **When** activa o desactiva un servicio, **Then** se refleja en la página pública.

### User Story 3 - Administrar fotos (Priority: P2)
1. Agregar una foto por URL, verla y eliminarla.

### User Story 4 - Ubicación (Priority: P3)
1. Corregir latitud y longitud de un local existente.

### Edge Cases
- Tarifas negativas, cero o no numéricas se rechazan con un mensaje junto al campo.
- Las reservas ya hechas no se borran al cambiar tarifas.
- Un propietario no puede modificar locales ajenos (403).

## Requirements
- **FR-001**: El propietario MUST poder editar las tarifas de una cancha existente.
- **FR-002**: El propietario MUST poder agregar canchas a un local existente.
- **FR-003**: El propietario MUST ver los servicios actuales precargados y poder cambiarlos.
- **FR-004**: El propietario MUST poder listar, agregar y eliminar fotos.
- **FR-005**: El propietario SHOULD poder editar la ubicación.
- **FR-006**: Los nombres de deporte y servicio MUST mostrarse legibles (hoy el alta muestra `iluminacion_nocturna`, `futbol_5`).

## Success Criteria
- **SC-001**: Cambiar una tarifa toma menos de 1 minuto.
- **SC-002**: Ningún dato del alta requiere recrear el local para corregirse.

## Assumptions
- Las fotos siguen siendo URL; subir archivos requiere elegir almacenamiento y queda fuera.
- El ingreso estimado del dashboard usa la tarifa vigente; guardar el precio por reserva queda fuera.
