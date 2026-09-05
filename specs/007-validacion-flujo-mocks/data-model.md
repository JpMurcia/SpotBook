# Data Model: Validación del Flujo Completo de SpotBook con Mocks y Mockups

Esta feature no modela entidades de dominio (no toca `packages/database` ni `packages/shared-types`
como contrato de producción). Las "entidades" aquí son los objetos que produce
`packages/test-fixtures` para que `apps/web` y `apps/mobile` los consuman en sus tests. Se
documentan como interfaces TypeScript porque **son** el artefacto real que se va a escribir.

## Fixture

Cada uno de los 29 mocks de `spec.md` §2 se modela igual, sin importar el endpoint:

```ts
export interface Fixture<T> {
  /** nombre literal usado en spec.md §2/§3, p. ej. "MOCK_LOGIN_OK" */
  readonly nombre: string;
  /** código HTTP que debe devolver el handler */
  readonly status: number;
  /** body ya validado con Schema.parse(...) contra packages/shared-types (ver research.md §4) */
  readonly body: T;
}
```

- Para respuestas 2xx, `T` es el tipo Zod real (`Local`, `Turno[]`, `CrearReservaResponse`, etc.).
- Para 4xx/5xx, `T` es la forma de error estándar de NestJS ya usada en toda la API:
  `{ statusCode: number; message: string | string[]; error: string }`.
- Las fixtures se agrupan por endpoint en un archivo por agregado (`fixtures/auth.ts`,
  `fixtures/turnos.ts`, ...), siguiendo la Sección 2 de `spec.md` como índice 1:1.

## RequestHandler (MSW)

```ts
export interface EndpointHandlers {
  /** ruta tal como la expone apps/backend, p. ej. "/canchas/:id/turnos" */
  readonly ruta: string;
  readonly metodo: 'get' | 'post' | 'patch' | 'delete';
  /** fixture que responde por defecto (camino feliz) */
  readonly porDefecto: Fixture<unknown>;
}
```

Cada archivo de `handlers/*.handlers.ts` exporta un array de handlers de MSW (`http.get(...)`, etc.)
construido a partir de sus `EndpointHandlers`, con la fixture "camino feliz" como respuesta por
defecto. Un escenario que necesite un error o un delay lo sobreescribe puntualmente con
`server.use(...)` (Jest/Node) o `page.route/worker.use(...)` (Playwright) dentro de su paso
`Given`, sin tocar el handler por defecto — así el 90% de los escenarios "camino feliz" no necesita
ninguna configuración extra.

Los tres archivos de handlers se agrupan por flujo, no por endpoint, porque varios endpoints
(`GET /canchas/:id/turnos`, por ejemplo) se consumen distinto según el flujo (§2.5: variante
jugador/pública sin `motivoBloqueo` vs. variante propietario con `motivoBloqueo`):

| Archivo | Flujo | Endpoints que agrupa |
|---|---|---|
| `handlers/jugador.handlers.ts` | A (mobile) | `POST /auth/login`, `GET /canchas/search`, `GET /locales/:id`, `GET /canchas/:id/turnos` (variante pública), `POST /reservas` |
| `handlers/propietario.handlers.ts` | B (web) | `POST /auth/login`, `GET /propietario/dashboard`, `GET /locales/me`, `GET /locales/:id/canchas`, `GET /canchas/:id/turnos` (variante propietario), `POST /canchas/:id/turnos/bloqueo`, `DELETE /canchas/:id/turnos/:turnoId/bloqueo`, `GET /locales/:id/metricas-enlace` |
| `handlers/publico.handlers.ts` | C (web, sin auth) | `GET /locales/:id`, `GET /canchas/:id/turnos` (variante pública), `POST /locales/:id/visitas` |

## Escenario Gherkin → Fixture

No es una entidad nueva, es la trazabilidad que exige `spec.md` §3: cada paso `Given ... responde
MOCK_X` de un `.feature` referencia el `nombre` exacto de una `Fixture` definida arriba. Esta tabla
es la matriz de trazabilidad completa (fixture → escenario que la ejercita), para verificar en
Fase 2 (`tasks.md`) que ninguna fixture de la spec queda sin un escenario que la use:

| Fixture (spec.md §2) | Escenario(s) que la usa (spec.md §3) |
|---|---|
| `MOCK_LOGIN_OK` | A / Login exitoso navega al mapa; B / Login exitoso redirige a Mis Locales; B / Login de un superadmin redirige al panel de administración |
| `MOCK_LOGIN_401` | A / Login con credenciales inválidas permanece en la pantalla |
| `MOCK_LOGIN_400`, `MOCK_LOGIN_500` | Cobertura de casos borde §4 ("Errores 5xx" / validación de formulario) — sin escenario Gherkin dedicado, cubiertos como casos de error genérico |
| `MOCK_BUSCAR_CANCHAS_OK` | A / Buscar canchas por deporte filtra los resultados; A / Tocar un marker navega al detalle del local |
| `MOCK_BUSCAR_CANCHAS_EMPTY`, `MOCK_BUSCAR_CANCHAS_400` | Casos borde §4 (reactividad ante mocks / formulario inválido) |
| `MOCK_LOCAL_DETALLE_OK` | A / Tocar un marker navega al detalle...; C / Un visitante sin sesión ve el detalle...; C / Registro de visita es fire-and-forget |
| `MOCK_LOCAL_DETALLE_404` | C / Enlace a un local inexistente muestra la pantalla de no encontrado |
| `MOCK_LOCAL_DETALLE_500` | Casos borde §4 ("Errores 5xx") |
| `MOCK_TURNOS_OK` | A / Tocar un marker...; C / Un visitante sin sesión ve el detalle... |
| `MOCK_TURNOS_PROPIETARIO_OK` | B / Ver la grilla de turnos de una cancha para hoy |
| `MOCK_TURNOS_EMPTY` | C / Una cancha sin turnos disponibles hoy lo comunica explícitamente |
| `MOCK_TURNOS_400` | Casos borde §4 (formulario inválido — fecha fuera de rango) |
| `MOCK_CREAR_RESERVA_OK` | A / Confirmar una reserva exitosamente |
| `MOCK_CREAR_RESERVA_409` | A / Confirmar una reserva sobre un turno que ya no está disponible |
| `MOCK_CREAR_RESERVA_401` | A / Sesión expirada durante la confirmación de reserva fuerza logout |
| `MOCK_CREAR_RESERVA_500` | Casos borde §4 ("Errores 5xx") |
| `MOCK_DASHBOARD_OK` | Casos borde §4 (reactividad, camino feliz de B2 — implícito en Background de Flujo B) |
| `MOCK_DASHBOARD_EMPTY` | Casos borde §4 (estado Empty de B2, ver matriz §1.2) |
| `MOCK_DASHBOARD_403` | Casos borde §4 (multi-tenant / rol incorrecto) |
| `MOCK_MIS_LOCALES_OK` | B / El link "Enlace y QR" solo aparece para locales aprobados |
| `MOCK_MIS_LOCALES_EMPTY` | B / Mis Locales muestra el estado vacío... |
| `MOCK_CANCHAS_LOCAL_OK` | B / Ver la grilla de turnos... (navegación previa, Background) |
| `MOCK_CANCHAS_LOCAL_403` | Casos borde §4 (multi-tenant) |
| `MOCK_BLOQUEAR_OK` | B / Bloquear un turno disponible con un motivo sugerido |
| `MOCK_BLOQUEAR_409` | B / Intentar bloquear un turno que ya fue tomado |
| `MOCK_BLOQUEAR_400` | Casos borde §4 (formulario inválido — motivo demasiado largo) |
| `MOCK_LIBERAR_OK` | B / Liberar un turno bloqueado |
| `MOCK_LIBERAR_409` | Casos borde §4 (concurrencia — liberar un turno ya liberado) |
| `MOCK_REGISTRAR_VISITA_OK` | C / Un visitante sin sesión ve el detalle... (llamada fire-and-forget) |
| `MOCK_METRICAS_ENLACE_OK` | B / Generar y descargar el QR del enlace público |
| `MOCK_METRICAS_ENLACE_EMPTY` | Casos borde §4 (estado Empty de B6, ver matriz §1.2) |

Toda fila sin un escenario `Scenario:` explícito en spec.md §3 queda cubierta como parte de la
matriz de casos borde §4 (que referencia sus mocks por nombre en la última columna) — se deja
constancia aquí para que `/speckit-tasks` pueda generar una tarea de test por cada fila sin
inventar cobertura nueva no pedida por la spec.
