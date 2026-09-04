# Research: Bloqueo Manual de Turnos desde el Panel de Propietario

## 1. Cómo listar los turnos de una cancha para la vista del propietario (FR-001)

**Decision**: reutilizar el endpoint público ya existente
`GET /canchas/:id/turnos?fecha=YYYY-MM-DD` (`apps/backend/src/jugador/turnos.controller.ts`),
llamado desde la página del propietario con el mismo `fetch` sin `Authorization` (o con ella, es
indistinto — el endpoint no la exige).

**Rationale**: ya devuelve `estado` por turno, exactamente lo que pide FR-001, y ya está probado.
Duplicarlo en el módulo `propietario` solo para exigir sesión no agrega ninguna garantía real: el
propietario ya ve esta misma información (disponibilidad de una cancha) sin sesión cuando actúa
como visitante, y la spec no pide ocultarle nada aquí — pide que **bloquear/liberar** esté
restringido a canchas propias (FR-007), no que **listar** lo esté.

**Corrección durante la verificación de esta feature**: `TurnosService.listarPorCanchaYFecha`
(`jugador`) proyectaba `id`/`horaInicio`/`duracionMinutos`/`estado` pero **no** `motivoBloqueo` —
un vencío detectado recién al probar el endpoint con `curl` durante la implementación, no al
planificar. Se agregó `motivoBloqueo` a esa proyección (dato ya público de por sí, sin
información sensible del propietario) en vez de crear un endpoint paralelo solo para ese campo,
manteniendo la decisión de esta sección.

**Alternatives considered**:
- *Endpoint propietario dedicado* `GET /propietario/canchas/:id/turnos`: agregaría una ruta,
  un controller/service casi idéntico y una validación de propiedad que no cambia el resultado
  (los datos son los mismos que ya son públicos). Se descarta por YAGNI (Principio II) — además
  evita un conflicto de rutas, ya que `jugador/turnos.controller.ts` y un eventual
  `propietario/turnos.controller.ts` comparten el mismo path base `canchas/:id/turnos`.

## 2. Elegir una cancha antes de ver sus turnos (FR-001) — falta un listado

**Decision**: nuevo endpoint `GET /locales/:id/canchas` en
`apps/backend/src/propietario/canchas.controller.ts`, protegido igual que el resto del módulo
(`JwtAuthGuard` + `RolesGuard` + `@Roles('propietario')`), validando propiedad vía
`LocalesService.assertPropietario` (mismo patrón que `CanchasService.crear`). Nuevo método
`CanchasService.listarPorLocal(propietarioId, localId)`.

**Rationale**: hoy `apps/web` crea canchas inline durante el alta de un local
(`propietario/locales/nuevo/page.tsx`) pero no existe ninguna pantalla que las liste después — la
spec asume implícitamente que "un propietario elige una de sus canchas" (US1), lo cual requiere
verlas primero. No se puede reutilizar el detalle público (`GET /locales/:id` de `jugador`) para
esto porque ese endpoint oculta locales no aprobados (FR-003 de `005`) y un propietario debe poder
gestionar los turnos de un local propio incluso mientras está `pendiente` de aprobación.

**Alternatives considered**:
- *Reusar el detalle público de `jugador`*: se descarta por la razón anterior (bloquearía la
  gestión de turnos en locales aún no aprobados) y porque mezclaría un endpoint sin autenticación
  con una vista que sí necesita aislamiento por propietario.
- *Incluir las canchas dentro de `GET /locales/me`*: infla la respuesta de un endpoint ya usado en
  la lista principal de locales con datos que solo hacen falta en esta pantalla nueva. Se prefiere
  un endpoint específico, más simple de cachear/invalidar por separado.

## 3. Revertir un bloqueo (FR-008, US3) — la única otra capacidad de backend nueva

**Decision**: nuevo endpoint `DELETE /canchas/:id/turnos/:turnoId/bloqueo` en
`apps/backend/src/propietario/turnos.controller.ts` (mismo controller que ya expone `POST
:id/turnos/bloqueo`), con un método `liberar()` nuevo en `TurnosService` (propietario). Reglas:
- Valida propiedad de la cancha vía `CanchasService.obtenerYValidar` (mismo guard que `bloquear`).
- Si el turno no existe, o no pertenece a esa cancha, o su `estado` no es `bloqueado` →
  `409 Conflict` con un mensaje claro ("el turno no está bloqueado" / ya fue tomado por alguien
  más), nunca un 500 silencioso.
- Si pasa las validaciones, actualiza `estado = 'disponible'` y `motivo_bloqueo = NULL`.

**Rationale**: es la extensión mínima que pide la propia spec (Assumptions: "puede requerir una
capacidad de backend nueva... se resuelve como una extensión técnica menor"). Usar `DELETE` sobre
el mismo recurso `.../bloqueo` que crea `POST` es simétrico y consistente con el resto de la API
REST del proyecto.

**Alternatives considered**:
- *Reusar `PATCH /canchas/:id/turnos/bloqueo`* con un campo `estado` en el body para
  "des-bloquear": mezclaría la semántica de "crear/actualizar un bloqueo" con "quitarlo" en el
  mismo verbo, menos claro que un `DELETE` explícito para una acción explícitamente reversible
  (US3). Se descarta por claridad de la API.
- *Endpoint separado sin `turnoId`* (recibiendo `fecha`+`horaInicio` como en `bloquear`): posible,
  pero como el turno ya existe en este punto (fue bloqueado antes), usar su `id` directamente es
  más simple y evita reconstruir la búsqueda por fecha/hora que sí tiene sentido en `bloquear`
  (donde el turno puede no existir todavía).

## 4. Distinción visual reservado vs. bloqueado (FR-006)

**Decision**: puramente de interfaz — sin cambios de datos. `apps/web` usa `estado` +
`motivoBloqueo` (ya presentes en la respuesta de turnos) para renderizar tres estilos Tailwind
distintos (disponible: acento verde de marca; reservado: un tono neutro "ocupado"; bloqueado: un
tono de advertencia con el motivo visible en un tooltip/subtítulo), reutilizando los tokens de
color ya fijados por el Principio X de la constitución.

**Rationale**: la spec no pide ningún dato nuevo para esta distinción — el enum `estado_turno` ya
la modela desde `001-sistema-reservas`. Es un problema de presentación, no de dominio.

**Alternatives considered**: ninguna — no hay ambigüedad técnica aquí.

## 5. Motivos sugeridos (FR-003)

**Decision**: lista fija en el frontend (`['Mantenimiento', 'Reserva presencial', 'Uso personal']`)
mostrada como chips/opciones rápidas sobre un `<input>` de texto libre ya vinculado al campo
`motivo` existente de `BloquearTurnoInput` — sin cambios en `packages/shared-types` ni en el
backend.

**Rationale**: la spec es explícita: "el campo de motivo sigue siendo texto libre y opcional, sin
cambiar el contrato ya existente". Una lista de sugerencias es una ayuda puramente visual.

**Alternatives considered**:
- *Enum de motivos en el backend*: se descarta explícitamente por la propia spec (Assumptions) —
  cambiaría un contrato que hoy es texto libre sin necesidad real.
