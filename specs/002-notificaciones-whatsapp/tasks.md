---
description: "Task list for 002-notificaciones-whatsapp"
---

# Tasks: Notificaciones Automáticas por WhatsApp

**Input**: Design documents from `/specs/002-notificaciones-whatsapp/` (spec.md, plan.md, research.md, data-model.md, contracts/, quickstart.md)

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: No solicitados explícitamente en spec.md — no se generan tareas de test por historia,
mismo criterio que `001-sistema-reservas/tasks.md`. La estrategia para si se piden después ya
queda decidida en [research.md §4](research.md) (mockear `WhatsappCloudApiClient`, resto contra la
DB real de test). T011 cubre la validación manual vía quickstart.md.

**Organization**: Tareas agrupadas por historia de usuario (spec.md) para permitir implementación
y prueba independiente de cada una.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: US1 (Notificación automática, P1) · US2 (Resiliencia ante fallo, P2)

---

## Phase 1: Setup

- [X] T001 [P] Documentar como placeholder las 4 variables de entorno nuevas
      (`WHATSAPP_META_ACCESS_TOKEN`, `WHATSAPP_META_PHONE_NUMBER_ID`, `WHATSAPP_META_TEMPLATE_NAME`,
      `WHATSAPP_META_TEMPLATE_LANG`) en `apps/backend/README.md` — reutiliza el
      `ConfigModule.forRoot({ isGlobal: true })` ya configurado en `apps/backend/src/app.module.ts`,
      sin módulo de configuración nuevo (Principio II)

**Checkpoint**: nombres de configuración documentados, sin bloquear el resto.

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: ninguna historia de usuario puede empezar hasta completar esta fase.

- [X] T002 Extender `packages/database/src/schema.ts`: agregar
      `estadoNotificacionWhatsappEnum = pgEnum('estado_notificacion_whatsapp', ['enviado', 'fallido'])`
      (mismo patrón que `estadoReservaEnum`/`estadoSolicitudEnum`) y la tabla `notificacionesWhatsapp`
      (`notificaciones_whatsapp`): `id` (uuid pk), `reservaId` (fk → `reservas.id`), `propietarioId`
      (fk → `usuarios.id`), `estado`, `proveedorMessageId` (nullable), `errorDetalle` (nullable),
      `createdAt` — ver [data-model.md](data-model.md). Se re-exporta solo vía
      `export * from './schema'` en `packages/database/src/index.ts`, sin tocar ese archivo.
- [X] T003 Generar y aplicar la migración Drizzle en `packages/database/migrations/` para
      `notificaciones_whatsapp` (depende de T002)

**Checkpoint**: tabla y variables de entorno listas — las historias de usuario pueden empezar.

---

## Phase 3: User Story 1 - Notificación automática al confirmarse una reserva (Priority: P1) 🎯 MVP

**Goal**: al confirmar una reserva, el propietario recibe automáticamente un WhatsApp con
cancha/fecha/hora, sin que el jugador haga nada manual.

**Independent Test**: con el test number de Meta configurado (prerrequisitos de
[quickstart.md](quickstart.md)) y los datos sembrados de 001, confirmar una reserva vía
`POST /reservas` y verificar que el propietario recibe el mensaje y que queda una fila
`estado = 'enviado'` en `notificaciones_whatsapp`.

- [X] T004 [P] [US1] Crear `WhatsappCloudApiClient` en
      `apps/backend/src/common/whatsapp/whatsapp-cloud-api.client.ts` — `fetch` hacia
      `POST https://graph.facebook.com/v23.0/{WHATSAPP_META_PHONE_NUMBER_ID}/messages` con el body
      de plantilla (ver [contracts/meta-cloud-api.md](contracts/meta-cloud-api.md)), leyendo
      credenciales vía `ConfigService`; devuelve el `messageId` de la respuesta en éxito
- [X] T005 [US1] Crear `WhatsappNotificacionesService` en
      `apps/backend/src/common/whatsapp/whatsapp-notificaciones.service.ts` con
      `notificarConfirmacion({ reservaId, propietarioId, telefonoPropietario, nombreCancha, fecha, horaInicio })`:
      llama a `WhatsappCloudApiClient` (T004); en éxito inserta en `notificaciones_whatsapp` con
      `estado: 'enviado'` y `proveedorMessageId`; en fallo, atrapa el error y solo lo loguea por
      ahora — nunca lo relanza (persistir el fallo en la tabla es tarea de US2, ver nota abajo)
- [X] T006 [US1] Crear `WhatsappModule` en `apps/backend/src/common/whatsapp/whatsapp.module.ts`
      (`providers: [WhatsappCloudApiClient, WhatsappNotificacionesService]`,
      `exports: [WhatsappNotificacionesService]`) (depende de T004, T005)
- [X] T007 [US1] Inyectar `WhatsappNotificacionesService` en `ReservasService`
      (`apps/backend/src/jugador/reservas.service.ts`, importando `WhatsappModule` en
      `apps/backend/src/jugador/jugador.module.ts`) y modificar `crear()`: capturar
      `{ reserva, whatsappLink, propietario, local, cancha, turno }` como resultado de
      `this.db.transaction(...)`, y tras ese `await` (transacción ya commiteada), invocar
      `notificarConfirmacion(...)` **sin** `await` (fire-and-forget, [research.md §2](research.md))
      antes de `return { reserva, whatsappLink }` — la firma de retorno no cambia (depende de T006)

**Checkpoint**: US1 funcional y probable de forma independiente (MVP) — el propietario recibe el
WhatsApp en el número de prueba de Meta.

**Nota de implementación**: FR-005 ("la reserva nunca depende del canal de notificación") exige
que `notificarConfirmacion` nunca relance un error, porque al invocarse sin `await` (T007) una
excepción no atrapada terminaría el proceso de Node entero, no solo esa reserva — por eso el
`try/catch` de T005 es parte de US1 desde el inicio y no una mejora de US2. Lo que sí queda para
US2 es *persistir* el detalle del fallo para poder auditarlo (FR-007); hasta entonces, un fallo
se contiene de forma segura pero solo se loguea.

---

## Phase 4: User Story 2 - La reserva nunca depende del canal de notificación (Priority: P2)

**Goal**: cuando el envío automático falla, además de no bloquear la reserva (ya garantizado desde
US1, ver nota arriba), el fallo queda registrado con detalle suficiente para revisarlo manualmente.

**Independent Test**: forzar un fallo (token inválido o plantilla no aprobada, ver
[quickstart.md Paso 4](quickstart.md)), confirmar una reserva, y verificar que (a) la respuesta al
jugador sigue siendo `201 Created` normal y (b) la fila más reciente de `notificaciones_whatsapp`
tiene `estado = 'fallido'` con un `errorDetalle` legible (no un mensaje genérico).

- [X] T008 [US2] Enriquecer `WhatsappCloudApiClient`
      (`apps/backend/src/common/whatsapp/whatsapp-cloud-api.client.ts`, T004) para que, ante una
      respuesta no-2xx de Meta, el error que lanza incluya el status HTTP y el `error.message`/
      `error.code` del body (ver [contracts/meta-cloud-api.md](contracts/meta-cloud-api.md))
- [X] T009 [US2] Extender el `catch` de `WhatsappNotificacionesService.notificarConfirmacion()`
      (`apps/backend/src/common/whatsapp/whatsapp-notificaciones.service.ts`, T005) para insertar
      en `notificaciones_whatsapp` con `estado: 'fallido'` y `errorDetalle` (usando el error
      enriquecido de T008, o el mensaje de error de red si Meta no llegó a responder) — sigue sin
      relanzar en ningún caso (depende de T008)

**Checkpoint**: US1 y US2 funcionan de forma independiente — un fallo no bloquea la reserva y
queda registrado con detalle suficiente para revisión manual (FR-007).

---

## Phase 5: Polish & Cross-Cutting Concerns

- [X] T010 [P] Documentar en `apps/backend/README.md` el proceso real para obtener el test number
      de Meta (Meta for Developers → producto WhatsApp → API Setup) y las 4 variables de entorno
      con su origen, más allá del placeholder de T001 (ver [research.md §6](research.md))
- [ ] T011 Ejecutar y validar [quickstart.md](quickstart.md) de punta a punta — Pasos 1-5: envío
      exitoso (US1), fallo forzado sin romper la reserva y con el registro correspondiente (US2), y
      el enlace manual `wa.me` intacto (Principio III: no se reporta esta feature completa sin esto)

      **Parcialmente verificado en esta sesión** (Principio III — se declara explícitamente en vez
      de asumir): Pasos 1, 2, 4 y 5 sí se ejecutaron contra el stack real (Docker + Postgres +
      backend), con curl real, sin credenciales de Meta configuradas — confirmado que la reserva
      siempre devuelve `201` y que el fallo queda en `notificaciones_whatsapp` con `error_detalle`
      legible. También se corrió la suite existente de 24 tests e2e (sin regresiones) y se migró
      `canchas_test_db`. **Paso 3 (envío exitoso real a un WhatsApp) NO se pudo ejecutar**: requiere
      que el dueño del proyecto cree la app en Meta for Developers y comparta
      `WHATSAPP_META_ACCESS_TOKEN`/`WHATSAPP_META_PHONE_NUMBER_ID`/`WHATSAPP_META_TEMPLATE_NAME`
      (ver T010) — queda pendiente de una sesión futura con esas credenciales disponibles.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias — puede iniciar de inmediato.
- **Foundational (Phase 2)**: depende de Setup — bloquea las dos historias de usuario.
- **US1 (Phase 3)**: depende de Foundational.
- **US2 (Phase 4)**: depende de Foundational; en la práctica extiende el mismo servicio que crea
  US1 (T005/T004), así que en un equipo pequeño conviene hacerla después de US1 aunque no dependa
  de ningún endpoint nuevo de US1.
- **Polish (Phase 5)**: depende de las historias que se quieran incluir en el release (T011 cubre
  ambas).

### Within Each User Story

- Client (T004) antes que Service (T005) antes que wiring en `ReservasService` (T007).
- US1 completa (T004-T007) antes que US2 (T008-T009), porque US2 edita los mismos dos archivos que
  US1 crea.

### Parallel Opportunities

- T001 (Setup) puede correr en paralelo con T002-T003 (Foundational) — son archivos distintos.
- T004 (client) puede empezar en paralelo con T002-T003 (Foundational) si el schema de la tabla ya
  está acordado — no depende de la tabla existir, solo de las credenciales de config.

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Phase 1 (Setup) y Phase 2 (Foundational).
2. Completar Phase 3 (US1).
3. **Detener y validar**: confirmar una reserva real contra el test number de Meta
   ([quickstart.md](quickstart.md) Pasos 1-3).
4. Demo: el propietario recibe el WhatsApp automático.

### Incremental Delivery

1. Setup + Foundational → tabla y config listas.
2. US1 → validar independientemente → demo (MVP): notificación automática funcionando.
3. US2 → forzar un fallo → validar que la reserva no se rompe y que queda auditable.
4. Polish → documentación real de env vars, validación end-to-end completa.

---

## Notes

- 11 tareas totales: 1 Setup, 2 Foundational, 4 US1, 2 US2, 2 Polish.
- `[P]` = archivos distintos, sin dependencias pendientes.
- No se generaron tareas de test por historia (no solicitado en spec.md, mismo criterio que 001);
  T011 cubre la validación manual.
- Commitear tras cada tarea o grupo lógico pequeño.
- Ningún endpoint HTTP nuevo se agrega en esta feature (Constitution Check de plan.md) — por eso no
  hay tareas de Swagger ni de `packages/shared-types`.
- **Estado actual**: T001-T010 completas y verificadas (tipos, lint, 24 tests e2e sin regresión,
  y curl real contra el stack local con el caso de fallo forzado). T011 solo parcialmente — falta
  el envío exitoso real contra el test number de Meta, que requiere credenciales del dueño del
  proyecto (ver nota en T011).
