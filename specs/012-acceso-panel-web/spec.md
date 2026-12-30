# Feature Specification: Acceso, sesión y uso móvil del panel web

**Feature Branch**: `012-acceso-panel-web`
**Created**: 2026-12-25
**Status**: Implementada (2026-12-25)
**Input**: El panel no tiene cierre de sesión ni registro web y no se adapta a pantallas estrechas (verificado a 375 px). El documento técnico pide web responsive.

## User Scenarios & Testing

### User Story 1 - Cerrar sesión (Priority: P1)
1. **When** toca "Cerrar sesión", **Then** se borra el token y vuelve a `/login`.

### User Story 2 - Sesión expirada o sin permiso (Priority: P1)
1. **Given** un token vencido (15 min) o ausente, **When** abre una ruta del panel, **Then** se renueva o va a `/login`.
2. Un propietario que abre `/admin/*` es redirigido a su panel.

### User Story 3 - Registrar mi local (Priority: P2)
1. Desde la portada, un dueño crea cuenta de propietario en la web.

### User Story 4 - Panel en el teléfono (Priority: P2)
1. A 375 px el menú se colapsa y no hay desplazamiento horizontal de la página.

## Requirements
- **FR-001**: Ambos paneles MUST ofrecer cerrar sesión y mostrar quién está conectado.
- **FR-002**: La web MUST renovar el token con el refresh token o redirigir a `/login`.
- **FR-003**: Las rutas del panel MUST exigir sesión y rol.
- **FR-004**: La web MUST permitir registrar una cuenta de propietario (nunca superadmin).
- **FR-005**: Los paneles MUST ser usables desde 375 px.
- **FR-006**: Botones e iconos MUST tener nombre accesible y foco visible.

## Success Criteria
- **SC-001**: Nadie queda en una pantalla con error por sesión vencida.
- **SC-002**: Un dueño nuevo llega a "Nuevo local" en menos de 2 minutos.

## Assumptions
- Recuperar contraseña y login social siguen fuera de alcance (008).
