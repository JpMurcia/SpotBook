# Estado de las especificaciones — validado el 2026-12-25

## Cómo se validó

- **Pruebas:** backend 24/24, UI web 18/18, UI móvil 9/9. `tsc` y lint sin errores (antes de tocar `jest.config.js`; ese archivo no lo cubre el lint).
- **API real** sobre `canchas_test_db`: ciclo reservar → cancelar → reservar y casos inválidos.
- **Navegador:** inicio de sesión y dashboard del propietario, en escritorio y a 375 px.
- **Código:** requisitos contrastados con pantallas y servicios.
- **No verificado:** app móvil en dispositivo o emulador, WhatsApp real, despliegue y stacks Docker completos.

"Completa" significa que los requisitos están en el código. Las casillas de `tasks.md` por sí solas no bastan: 008 tiene 42/42 y aun así le falta un requisito.

> **Actualización:** la 009 quedó implementada el 2026-12-25 y cierra FR-004, FR-012 y FR-017 de 001. Pruebas actuales: backend 34/34, web 20/20, móvil 11/11. La 010 también quedó implementada ese día y cierra FR-007 a 009 de 001 y FR-014 de 008: backend 42/42, web 27/27. La 011 está implementada salvo la verificación en dispositivo (T008): backend 43/43, web 27/27, móvil 19/19. La 012 está implementada. La 013 también, incluido Pádel: backend 49/49, web 40/40, móvil 21/21. El detalle de abajo describe la auditoría previa a esos cambios.

## Resumen

| Spec | Tareas | Veredicto | Lo que falta | Se completa en |
|---|---|---|---|---|
| 001 Sistema de reservas | 50/50 | **Incompleta** | Galería, servicios y tarifas solo durante el alta (FR-007 a 009) | 010 |
| 002 Notificaciones WhatsApp | 10/11 | Código completo, sin verificar | T011: envío real (credenciales de Meta) | 002 |
| 003 Login móvil | 13/13 | Completa, sin verificación visual | Probar en dispositivo | 003 |
| 004 Dashboard | 15/15 | Completa | — | — |
| 005 Enlace y QR | 23/24 | Parcial | T023: deep link; la app nunca envía `origenVisitaId` | 005 |
| 006 Bloqueo de turnos | 15/15 | Completa | — | — |
| 007 Validación con mocks | 38/38 | Completa (27 escenarios en verde) | No cubre varias canchas ni cancelación | 009, 011 |
| 008 Paridad con el prototipo | 42/42 | **Incompleta** | FR-014 sin implementar; FR-006 solo para la primera cancha | 010, 011 |

## Detalle de 001

| Requisito | Estado | Evidencia |
|---|---|---|
| FR-001, 002, 005, 006, 010, 011, 013–016 | Cumple | Código y pruebas |
| FR-003 turnos de 60/90 min | Cumple | El propietario los genera con esa duración |
| FR-004 sin doble reserva | Cumple, con defecto | El `UNIQUE` sobre `turno_id` impide revender un turno cancelado |
| FR-007 galería | Parcial | Solo por URL y solo durante el alta |
| FR-008 servicios, FR-009 tarifas | Parcial | Solo durante el alta |
| FR-012 aprobación previa | Parcial | No aparece en búsqueda, pero la API acepta reservar sus turnos (201) |
| FR-017 cancelación | **No cumple** | La app no permite solicitarla y el turno liberado da 500 |

## Detalle de 002 a 008

- **002:** FR-001 a FR-009 en código; SC-001 (entrega en menos de 1 min) sin medir.
- **003:** FR-001 a FR-008 en código. 008 FR-008 sustituye a FR-007 (ahora se puede registrar un propietario).
- **004 y 006:** requisitos presentes en código.
- **005:** FR-001 a FR-009 en código; la atribución de reservas no funciona desde la app.
- **007:** las suites corren tras corregir `apps/mobile/e2e/jest.config.js` e instalar Chromium.
- **008:** FR-001 a 005 y 007 a 013, 015 a 023 en código. FR-014 nunca tuvo tarea.

## Mockup frente a la aplicación

| Elemento del prototipo | Estado |
|---|---|
| Login, explorar, detalle, checkout, mis reservas, perfil | Implementado |
| Panel: dashboard, agenda, bloqueo, gestión del local, enlace y QR | Implementado en parte |
| Agregar cancha, tarifas y amenidades en gestión | Falta → 010 |
| Contacto (Instagram, Facebook, WhatsApp) en el detalle móvil | Falta → 011 |
| Precio en los pines | Falta → 011 |
| "Registra tu local" | Falta en la web → 012 |
| Nombre, superficie y medidas de cancha; Pádel | Falta → 013 |
| Nombre del cliente en la agenda, métrica "Vía WhatsApp", buscador del panel, conversión y URL personalizada | No especificado; decidir si se quiere |
| Login social, "Olvidé mi contraseña", ratings | Fuera de alcance (supuestos de 008) |

## Del documento técnico, sin especificar

Requieren una decisión antes de especificarse: analíticas por zona y canchas populares, parámetros configurables por el SuperAdmin, tarifas por día de la semana, pagos digitales (fase 2), CI/CD, hosting y publicación en tiendas.

## Orden recomendado

~~009~~ → ~~010~~ → 011 → 012 → 013.
