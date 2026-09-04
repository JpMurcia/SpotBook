---

description: "Task list for 005-enlace-publico-qr"
---

# Tasks: Enlace Público y Código QR del Local

**Input**: Design documents from `/specs/005-enlace-publico-qr/` (spec.md, plan.md, research.md,
data-model.md, contracts/, quickstart.md)

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: No solicitados explícitamente en spec.md — mismo criterio que `001`-`004`. La
verificación real es vía `quickstart.md` (T023).

**Organization**: Tareas agrupadas por historia de usuario. US1 (enlace público) y US2 (QR) no
requieren cambios de esquema y son casi enteramente independientes entre sí; US3 (métricas y
atribución) es la única que toca base de datos y agrega los dos endpoints nuevos de backend. No
hay tareas Foundational que bloqueen a las tres historias a la vez — cada una puede empezar apenas
termine Setup.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: US1 (Compartir el enlace público, P1) · US2 (Descargar el QR, P2) · US3 (Medir el
  desempeño del enlace, P3)

---

## Phase 1: Setup

- [X] T001 [P] Agregar la dependencia `qrcode` (y `@types/qrcode` como devDependency) a
      `apps/web/package.json` — generación de QR 100% en el navegador (research.md §3), usada por
      US2

**Checkpoint**: sin más dependencias nuevas — US1 y US3 no necesitan ninguna.

---

## Phase 2: Foundational (Blocking Prerequisites)

*Ninguna — ver Organization arriba. US1 y US2 solo dependen de Setup; los cambios de esquema y
endpoints nuevos viven enteramente dentro de la Phase 5 (US3), que es la única que los necesita.*

---

## Phase 3: User Story 1 - Compartir un enlace público del local (Priority: P1) 🎯 MVP

**Goal**: cualquier persona con el enlace de un local aprobado ve su información y horarios en
vivo sin cuenta ni app instalada; el propietario puede obtener y copiar ese enlace desde su panel.

**Independent Test**: con un local aprobado y turnos sembrados, abrir su enlace público sin sesión
y verificar nombre/dirección/servicios/horarios; confirmar que un local pendiente/rechazado
responde 404 por ese mismo enlace.

### Implementation for User Story 1

- [X] T002 [US1] En `apps/backend/src/common/whatsapp-link.util.ts`, agregar
      `buildWhatsappContactoLink({ telefonoPropietario, nombreLocal })`: arma un enlace `wa.me`
      con un mensaje genérico de interés, hermana de `buildWhatsappLink` ya existente (FR-009,
      research.md §6)
- [X] T003 [US1] En `apps/backend/src/jugador/locales.service.ts`, extender `obtenerDetalle()`
      para hacer join con `usuarios` (vía `locales.propietarioId`) y devolver `whatsappContacto`
      usando T002 (FR-009, data-model.md "Campo derivado") (depende de T002)
- [X] T004 [P] [US1] En `apps/web/src/lib/api.ts`, agregar `detalleLocalPublico(id)` (`GET
      /locales/:id`, sin token) y `turnosPublicosPorCancha(canchaId, fecha)` (`GET
      /canchas/:id/turnos?fecha=`, sin token), tipados según contracts/enlace-publico.md
- [X] T005 [US1] Crear `apps/web/src/app/local/[id]/page.tsx`: página pública (fuera de los
      layouts `admin`/`propietario` que exigen sesión) que consume `detalleLocalPublico` (T004),
      muestra nombre/dirección/servicios, y para cada cancha del detalle llama
      `turnosPublicosPorCancha` con la fecha de hoy para listar horarios disponibles (FR-001/002);
      muestra un estado "local no encontrado" claro ante un 404 (FR-003) y un aviso claro si una
      cancha no tiene turnos disponibles (Edge Case de spec.md) (depende de T004)
- [X] T006 [P] [US1] En la misma página, agregar el botón "Contactar por WhatsApp" usando
      `whatsappContacto` del detalle (T003/T004) — sin checkout propio en esta iteración (FR-009,
      Assumptions) (depende de T005)
- [X] T007 [US1] En `apps/web/src/app/propietario/locales/page.tsx`, agregar por cada local
      aprobado un link "Enlace y QR" hacia `/propietario/locales/[id]/enlace` (nueva ruta, ver
      T008/T010)
- [X] T008 [US1] Crear `apps/web/src/app/propietario/locales/[id]/enlace/page.tsx`: muestra el
      enlace público (`${NEXT_PUBLIC_WEB_URL}/local/:id}`, construido en el cliente a partir del
      `id` de la URL — sin llamada a backend nueva) con un botón de copiar al portapapeles
      (FR-004, SC-002) (depende de T007)

**Checkpoint**: US1 funcional y probable de forma independiente (MVP) — el enlace público
funciona sin sesión y el propietario puede obtenerlo/copiarlo desde su panel.

---

## Phase 4: User Story 2 - Descargar un código QR del local (Priority: P2)

**Goal**: el propietario descarga, desde el panel, una imagen de QR que abre la misma página
pública de su local.

**Independent Test**: descargar el QR de un local desde el panel y verificar que, al escanearlo
(o abrir el archivo con un lector), lleva exactamente a la misma URL que muestra el Paso de US1.

### Implementation for User Story 2

- [X] T009 [US2] En `apps/web/src/app/propietario/locales/[id]/enlace/page.tsx` (T008), renderizar
      el QR del enlace público en un `<canvas>` usando `qrcode` (T001) apenas se conoce la URL —
      sin llamada a backend (FR-005, research.md §3)
- [X] T010 [US2] En la misma página, agregar un botón "Descargar QR" que exporte el `<canvas>` a
      PNG (`canvas.toDataURL('image/png')`) y dispare la descarga en el navegador (FR-005,
      Assumptions: "ocurre en el navegador del propietario") (depende de T009)

**Checkpoint**: US1 y US2 funcionan de forma independiente — el propietario ya puede promocionar
su local por enlace y por QR impreso.

---

## Phase 5: User Story 3 - Medir el desempeño del enlace (Priority: P3)

**Goal**: el propietario ve, en los últimos 30 días, cuántas visitas recibió su enlace público y
cuántas reservas pueden atribuirse a ese canal.

**Independent Test**: generar varias visitas por `curl`/navegador a la página pública de un local,
seguidas de al menos una reserva creada con `origenVisitaId`, y verificar que el panel del
propietario refleja ambos números para ese local y no para otro.

### Implementation for User Story 3

- [X] T011 [US3] En `packages/database/src/schema.ts`, agregar la tabla `visitasEnlacePublico`
      (`id`, `localId` FK → `locales.id` `ON DELETE CASCADE`, `createdAt`) con índice sobre
      `localId`, y la columna `origenVisitaId` (nullable, FK → `visitasEnlacePublico.id`
      `ON DELETE SET NULL`) en `reservas` (data-model.md)
- [X] T012 [US3] Generar y aplicar la migración Drizzle para T011 (`npm run db:generate` +
      `npm run db:migrate`) — revisar el `.sql` generado por si `drizzle-kit` requiere el ajuste
      manual ya conocido para tipos compuestos (no debería aplicar aquí, ver nota en
      data-model.md) (depende de T011)
- [X] T013 [P] [US3] En `packages/shared-types/src/local.ts`, agregar los esquemas Zod
      `RegistrarVisitaResponse` (`{ id: uuid }`) y `MetricasEnlace`
      (`{ visitas30d: number, reservasAtribuidas30d: number }`) (contracts/enlace-publico.md)
- [X] T014 [P] [US3] En `packages/shared-types/src/reserva.ts`, agregar `origenVisitaId` opcional
      (`z.string().uuid().optional()`) a `CrearReservaInput` (contracts/enlace-publico.md)
- [X] T015 [US3] En `apps/backend/src/jugador/locales.service.ts`, agregar
      `registrarVisita(localId)`: valida que el local exista y esté `aprobado` (mismo guard que
      `obtenerDetalle`, si no 404) e inserta una fila en `visitasEnlacePublico`, devolviendo su
      `id` (FR-006) (depende de T012)
- [X] T016 [US3] En `apps/backend/src/jugador/locales.controller.ts`, agregar
      `POST /locales/:id/visitas` (sin guards, público) documentado con Swagger, delega en T015
      (contracts/enlace-publico.md) (depende de T015)
- [X] T017 [US3] En `apps/backend/src/jugador/reservas.service.ts`, extender `crear()` para
      aceptar `origenVisitaId` (T014) y persistirlo en la reserva creada solo si corresponde a una
      visita existente — cualquier valor inválido o ausente se ignora silenciosamente, nunca
      rompe la creación de la reserva (FR-007, data-model.md "Validaciones") (depende de T012,
      T014)
- [X] T018 [P] [US3] En `apps/backend/src/propietario/locales.service.ts`, agregar
      `obtenerMetricasEnlace(propietarioId, localId)`: valida propiedad vía
      `assertPropietario` (igual que `ServiciosService.reemplazar`) y calcula `visitas30d`
      (`count()` de `visitasEnlacePublico` de los últimos 30 días) y `reservasAtribuidas30d`
      (`count()` de `reservas` con `origenVisitaId is not null` sobre visitas de ese local en los
      últimos 30 días) (research.md §7) (depende de T012)
- [X] T019 [US3] En `apps/backend/src/propietario/locales.controller.ts`, agregar
      `GET /locales/:id/metricas-enlace` (mismos guards que el resto del controller) delegando en
      T018 (contracts/enlace-publico.md) (depende de T018)
- [X] T020 [P] [US3] En `apps/web/src/lib/api.ts`, agregar `registrarVisita(localId)` (`POST
      /locales/:id/visitas`) y `metricasEnlace(localId)` (`GET /locales/:id/metricas-enlace`,
      autenticado) (depende de T013)
- [X] T021 [US3] En `apps/web/src/app/local/[id]/page.tsx` (T005), llamar `registrarVisita` una
      vez al montar la página, de forma fire-and-forget (si falla, no bloquea ni degrada el
      render — mismo criterio que las notificaciones de WhatsApp) (depende de T020)
- [X] T022 [US3] En `apps/web/src/app/propietario/locales/[id]/enlace/page.tsx` (T008), mostrar
      `visitas30d`/`reservasAtribuidas30d` (T020) junto al enlace y el QR, con un estado vacío
      explícito si ambos son cero (mismo criterio de `004-dashboard-propietario`, no un error)
      (depende de T020)

**Checkpoint**: las tres historias de usuario funcionan de forma independiente.

**Nota de alcance declarada — no verificable end-to-end en este entorno**: el hilo completo de
atribución (deep link real `apps/mobile` → `origenVisitaId` reenviado al reservar) requiere un
cambio en el manejo de deep links de la app móvil y un dispositivo/emulador para probarlo
visualmente (mismo bloqueo ya declarado en `003-login-movil`). Queda **fuera del alcance de
T001-T022**, documentado aquí como trabajo de seguimiento explícito en vez de asumirse hecho
(Principio III):

- [ ] T023 [US3] (seguimiento, no bloqueante para el resto de la feature) En el entry point de
      deep linking de `apps/mobile` y en `crearReserva` de `apps/mobile/src/lib/api.ts`: capturar
      `origenVisitaId` de un deep link `spotbook://locales/:id?origenVisitaId=...` y reenviarlo en
      `POST /reservas` si está presente (research.md §5); verificar con un dispositivo/emulador
      real cuando esté disponible

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T024 Ejecutar y validar [quickstart.md](quickstart.md) de punta a punta (Principio III),
      incluyendo el Paso 5 simulado por `curl` (atribución) y el Paso 6 de aislamiento entre dos
      propietarios — declarar explícitamente cualquier paso no verificable en el entorno
      disponible (T023)

      **Verificado en esta sesión**: Pasos 1-4 y 6 con datos reales (backend + Postgres real,
      contenedor `canchas_postgres`) — `GET /locales/:id` devuelve `whatsappContacto` real; 404
      para un id inexistente; 3 visitas registradas por `curl` y reflejadas en
      `visitas30d`; una reserva real creada con `origenVisitaId` incrementó
      `reservasAtribuidas30d` a 1; `403` confirmado para un segundo propietario sin ese local. Los
      24 tests e2e existentes (`apps/backend`) siguen pasando sin regresión tras el cambio de
      esquema. Además, en el navegador real (`npm run dev:web`): la página `/local/:id` renderiza
      nombre/servicios/horarios/CTA de WhatsApp, dispara `registrarVisita` (las visitas subieron a
      5 tras dos cargas reales de la página), y el panel `/propietario/locales/:id/enlace` muestra
      el enlace correcto, un QR válido (PNG 240×240 generado en el navegador) y las métricas
      reales. Un local inexistente muestra el estado "Local no encontrado" en vez de romper.

      **No verificado (declarado explícitamente, Principio III)**: T023 — el hilo real de
      atribución vía deep link `apps/mobile` (Paso 5 del quickstart se validó simulando con
      `curl` el `origenVisitaId` que la app enviaría, no con el deep link real ni con un
      dispositivo/emulador, no disponibles en este entorno).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias — puede iniciar de inmediato.
- **Foundational (Phase 2)**: vacía — ninguna historia bloquea a las demás.
- **US1 (Phase 3)**: depende de Setup solo indirectamente (no usa `qrcode`); puede empezar de
  inmediato.
- **US2 (Phase 4)**: depende de Setup (T001, `qrcode`) y de que exista la página del panel creada
  en US1 (T008) — es la única dependencia real entre historias.
- **US3 (Phase 5)**: depende de Setup; su parte de backend (T011-T019) es independiente de US1/US2,
  pero sus tareas de UI (T021, T022) se insertan en páginas creadas por US1 (T005, T008).
- **Polish (Phase 6)**: depende de las historias que se quieran incluir en el release.

### Within Each User Story

- Esquema/tipos compartidos (T011, T013, T014) antes que los services que los usan.
- Services antes que sus controllers/endpoints.
- Backend (`api.ts`) antes que las páginas que lo consumen.

### Parallel Opportunities

- T001 (Setup) puede correr en paralelo con toda la Phase 3 (US1) — no la bloquea.
- T004 (api.ts de US1) y T006 (CTA de WhatsApp) pueden avanzar en paralelo con T007/T008 una vez
  existe T005.
- T013 y T014 (dos archivos distintos de `packages/shared-types`) son paralelas entre sí.
- T015-T017 (jugador) y T018-T019 (propietario) tocan controllers/services distintos y pueden
  avanzar en paralelo una vez lista la migración (T012).

---

## Parallel Example: User Story 3

```bash
# Una vez aplicada la migración (T012), lanzar en paralelo:
Task: "Agregar RegistrarVisitaResponse/MetricasEnlace en packages/shared-types/src/local.ts"
Task: "Agregar origenVisitaId opcional en packages/shared-types/src/reserva.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Phase 1 (Setup).
2. Completar Phase 3 (US1).
3. **Detener y validar**: abrir `/local/:id` de un local aprobado sin sesión y confirmar el 404 de
   uno no aprobado ([quickstart.md](quickstart.md) Pasos 1-2).
4. Demo: cualquiera puede ver un local y contactar al propietario por WhatsApp sin cuenta.

### Incremental Delivery

1. Setup → `qrcode` listo para cuando haga falta.
2. US1 → validar independientemente → demo (MVP): enlace público funcionando.
3. US2 → agregar el QR descargable a la misma página del panel → validar escaneo real.
4. US3 → migración + endpoints + panel de métricas → validar conteos con datos reales; declarar
   explícitamente pendiente el hilo de atribución real vía deep link móvil (T023).
5. Polish → validación end-to-end completa.

---

## Notes

- 24 tareas totales: 1 Setup, 0 Foundational, 7 US1, 2 US2, 13 US3 (incluye T023, de seguimiento
  declarado), 1 Polish.
- `[P]` = archivos distintos, sin dependencias pendientes.
- No se generaron tareas de test por historia (no solicitado en spec.md, mismo criterio que
  001-004); T024 cubre la validación manual.
- Único cambio de esquema de esta feature: tabla `visitas_enlace_publico` + columna
  `reservas.origen_visita_id` (T011/T012, ver [data-model.md](data-model.md)) — todo dentro de
  US3; US1 y US2 no tocan `packages/database`.
- Endpoints HTTP nuevos: `POST /locales/:id/visitas` (T016) y
  `GET /locales/:id/metricas-enlace` (T019); `GET /locales/:id` gana el campo `whatsappContacto`
  (T003) sin cambiar su contrato de errores.
