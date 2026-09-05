# Research: Paridad de diseño con el prototipo + datos semilla de Florencia, Caquetá

No quedó ningún `NEEDS CLARIFICATION` en el Technical Context del plan — las decisiones abiertas se
resuelven aquí porque son de implementación (cómo), no de alcance (qué), que ya quedó fijado en
`spec.md`.

## §1. Campos de contacto nuevos en `locales`: columnas nullable vs. tabla aparte

**Decisión**: agregar `ciudad`, `whatsapp_directo`, `correo_contacto`, `instagram`, `facebook` como
columnas `text` nullable directamente en la tabla `locales` existente.

**Rationale**: son atributos 1:1 del local (no repetibles, no tienen su propio ciclo de vida como
`fotos` o `servicios`), igual de cardinalidad que `nombre`/`direccion_texto` ya existentes. Una
tabla aparte para 5 columnas opcionales sería una normalización sin beneficio real (Principio II).
Nullable porque son opcionales por spec (Edge Cases: guardar sin ellos no debe fallar) y porque los
locales creados antes de esta feature no los tendrán.

**Alternatives considered**: (a) tabla `locales_contacto` 1:1 — rechazada, JOIN innecesario para un
dato que siempre se lee junto con el local; (b) columna JSON única `contacto` — rechazada, pierde
la validación de tipo por campo que Drizzle+Zod dan a columnas tipadas, y complica el `SELECT`
parcial que ya usa `LocalesService`.

## §2. Navegación por pestañas en mobile: `react-navigation` vs. extender el enrutador manual

**Decisión**: extender el enrutador manual por estado (`type Ruta = ...`, `useState<Ruta>`) que ya
existe en `apps/mobile/App.tsx`, agregando las rutas `'misReservas'` y `'perfil'`, y envolviendo las
4 pantallas post-login con un componente `TabBar` propio (NativeWind) que solo cambia el estado
`ruta` — no una librería de navegación.

**Rationale**: la app hoy no depende de `react-navigation` en absoluto (Principio II, YAGNI ya
aplicado en `003-login-movil`: "sin simulador disponible, se prefirió el camino que compila y se
verifica por contrato HTTP" — mismo espíritu aquí). Son 4 destinos planos sin necesidad de stacks
anidados, deep linking nuevo, ni gestos de swipe — el enrutador actual ya resuelve exactamente eso.
Introducir una librería de navegación completa para 4 botones sería una abstracción no solicitada.

**Alternatives considered**: `@react-navigation/native` + `@react-navigation/bottom-tabs` —
rechazada por ahora; si una futura feature necesita deep linking real (ver
`005-enlace-publico-qr`, "Próxima sesión: verificar la atribución del enlace público vía deep
link" en el README) puede justificar revisar esta decisión, no antes.

## §3. Reservas con contacto del jugador: nuevo endpoint vs. extender el dashboard

**Decisión**: nuevo controlador `apps/backend/src/propietario/reservas.controller.ts` con
`GET /propietario/reservas` (filtro opcional `?localId=`), respaldado por un
`ReservasPropietarioService` nuevo — no se agrega este listado a `DashboardService` existente.

**Rationale**: `DashboardService` devuelve *números agregados* (Principio de responsabilidad única,
Principio VI) — mezclar ahí un listado de filas concretas con datos personales del jugador
(nombre/teléfono) le daría una segunda responsabilidad distinta (agregación vs. proyección de
filas) al mismo service. Reutiliza el guard y el patrón `assertPropietario` ya existentes en
`LocalesService` para el filtro multi-tenant (Principio IV): el servicio nuevo solo puede filtrar
por locales cuyo `propietarioId` sea el del usuario autenticado.

**Alternatives considered**: extender `GET /propietario/dashboard` con un array adicional —
rechazada, ese endpoint ya está documentado y consumido por `004-dashboard-propietario` con una
forma de respuesta (`PropietarioDashboard`) estable; cambiarle la forma es más riesgoso que agregar
un endpoint de solo lectura nuevo.

## §4. Búsqueda de texto libre en canchas: nuevo endpoint vs. parámetro adicional

**Decisión**: agregar un parámetro opcional `q` a `BuscarCanchasQuery` / `GET /canchas/search`
(filtro `ILIKE` sobre `locales.nombre` y `locales.direccion_texto`, combinado con `AND` al filtro
geoespacial y de deporte ya existentes).

**Rationale**: es el mismo endpoint que ya resuelve "canchas cerca de mí" (`001-sistema-reservas`);
un endpoint de búsqueda paralelo duplicaría el join con `locales`/PostGIS que este ya hace.

**Alternatives considered**: motor de búsqueda de texto completo de Postgres (`tsvector`) —
rechazado por ahora, `ILIKE` es suficiente para nombres/direcciones de un catálogo de decenas de
locales (Principio II); se documenta como candidato a revisar si el catálogo crece a un volumen
donde `ILIKE` sea lento.

## §5. Agenda visual del dashboard: librería de calendario vs. grilla propia

**Decisión**: una grilla CSS (`grid-template-columns` de Tailwind) construida a mano con las
canchas del local como columnas y las horas del día como filas, coloreando cada celda según el
`estado` del turno correspondiente (mismo dato que ya devuelve `GET /canchas/:id/turnos`, uno por
cancha).

**Rationale**: el propio prototipo implementa su agenda exactamente así (ver `agendaRows`/
`courtCols` en `SpotBook.dc.html`), sin ninguna librería — es un `<div>` grid simple. Una librería
de calendario (FullCalendar, react-big-calendar) traería recurrencia, drag-and-drop y vistas
mensuales que esta feature no pide (Principio II).

**Alternatives considered**: `react-big-calendar` — rechazada, resuelve un problema
(eventos con duración arbitraria, recurrencia) que no existe aquí (los turnos ya son slots fijos de
60/90 min por cancha).

## §6. Datos semilla de Florencia, Caquetá: coordenadas fijas vs. generadas con jitter

**Decisión**: un array de 5 pares `[lat, lng]` fijos, pre-calculados una sola vez con jitter
aleatorio (~200-800 m) alrededor de la coordenada real del prototipo (`1.6144, -75.6062`, centro de
Florencia, Caquetá), embebidos como constantes en `seed.ts` — no un generador aleatorio en tiempo
de ejecución sin semilla fija.

**Rationale**: la spec permite "al azar" (Assumptions de spec.md) pero un seed **debe ser
reproducible** entre corridas para que el resto del equipo vea siempre los mismos nombres/IDs al
depurar — un `Math.random()` sin semilla generaría coordenadas distintas cada vez que alguien migre
una base nueva, dificultando comparar resultados entre sesiones. El jitter ya fue "tirado al azar"
una vez al escribir esta feature; de ahí en adelante es un dato estático como el resto del seed.

**Alternatives considered**: `Math.random()` en cada corrida — rechazado por la razón de
reproducibilidad de arriba; geocodificar direcciones reales de Florencia vía un servicio externo —
rechazado, agrega una dependencia de red al seed y el spec no pide direcciones reales verificadas
(Assumptions de spec.md).
