# Tasks: 009 Integridad de reservas y cancelación

## US1 (P1)
- [x] T001 Test e2e que falle: reservar → cancelar → reservar, en `apps/backend/test/jugador.e2e-spec.ts`
- [x] T002 Cambiar el `unique` de `turnoId` por índice único parcial en `schema.ts` y generar la migración
- [x] T003 Test de concurrencia sobre el turno liberado (201 + 409)
## US3 (P2)
- [x] T004 Tests e2e: local no aprobado, turno pasado, solicitud duplicada, reserva cancelada, doble resolución
- [x] T005 Validar aprobación y fecha/hora en `ReservasService.crear`
- [x] T006 Validar estado y solicitud pendiente en `solicitarCancelacion`; 409 en `resolver` si ya está resuelta
## US2 (P1)
- [x] T007 Añadir estado de solicitud a `ReservaConDetalle` y a `GET /reservas/me`
- [x] T008 `solicitarCancelacion` en `apps/mobile/src/lib/api.ts` y botón con confirmación en `MisReservasScreen.tsx`
- [x] T009 Escenario Gherkin en `apps/mobile/e2e`
## US4 (P3)
- [x] T010 Enriquecer `GET /solicitudes-cancelacion` y la página web de solicitudes
## Cierre
- [x] T011 Swagger, `tsc`, lint, las tres suites y actualizar README
