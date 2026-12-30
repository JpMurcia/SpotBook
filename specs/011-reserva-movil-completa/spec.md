# Feature Specification: Reserva móvil completa (varias canchas y contacto)

**Feature Branch**: `011-reserva-movil-completa`
**Created**: 2026-12-25
**Status**: Implementada (2026-12-25); falta T008, verificar en dispositivo o emulador
**Input**: `LocalDetalleScreen` usa solo `canchas[0]`; faltan contacto y "Cómo llegar" (mockup y documento técnico §3.1). Completa FR-001 de `001` y FR-006 de `008`.

## User Scenarios & Testing

### User Story 1 - Elegir la cancha (Priority: P1)
1. **Given** un local con Fútbol 5 y Voleibol, **When** el jugador abre el detalle, **Then** puede elegir entre ambas y ve turnos y precios de la elegida.
2. **Given** que llegó filtrando por Voleibol, **Then** Voleibol viene preseleccionado. *Hoy puede mostrar la cancha de fútbol.*

### User Story 2 - Contactar y llegar (Priority: P2)
1. Botones de WhatsApp, Instagram, Facebook, correo y "Cómo llegar"; solo los que tengan dato.

### User Story 3 - Precio y distancia en el mapa (Priority: P3)
1. El pin muestra el precio "desde"; la pestaña "Buscar" lleva al campo de búsqueda y se marca como activa.

### Edge Cases
- Local sin canchas: mensaje explícito.
- Los turnos de hoy que ya pasaron no deben ofrecerse: desde 009 la API los rechaza (409), pero la app y la página pública aún los listan.
- Varias canchas del mismo deporte: deben distinguirse (nombre de 013; mientras tanto "Fútbol 5 · 1", "· 2").
- App externa no instalada: se abre en el navegador.

## Requirements
- **FR-001**: El detalle MUST permitir seleccionar cualquier cancha del local.
- **FR-002**: La cancha preseleccionada MUST respetar el filtro o el pin de origen.
- **FR-003**: El resumen de reserva MUST identificar la cancha elegida.
- **FR-004**: El detalle MUST ofrecer contacto y "Cómo llegar".
- **FR-005**: Los botones táctiles MUST tener etiqueta accesible y área mínima de 44 pt (iOS) / 48 dp (Android).
- **FR-006**: Los pines SHOULD mostrar el precio desde.

## Success Criteria
- **SC-001**: El 100% de las canchas de un local son reservables desde la app.
- **SC-002**: Contactar al local toma un toque desde el detalle.

## Assumptions
- El detalle público ya devuelve canchas y redes; para "Cómo llegar" hay que añadir lat/lng a la respuesta.
