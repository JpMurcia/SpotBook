# Data Model: Enlace Público y Código QR del Local

## Entidad nueva: `visitas_enlace_publico`

Representa una carga de la página pública de un local (ver "Visita al enlace público" en
spec.md → Key Entities).

| Columna     | Tipo                          | Notas |
|-------------|--------------------------------|-------|
| `id`        | `uuid`, PK, default `gen_random_uuid()` | Identificador reenviado al deep link para atribución (ver research.md §5) |
| `local_id`  | `uuid`, FK → `locales.id`, `ON DELETE CASCADE`, NOT NULL | Local visitado |
| `created_at`| `timestamp with time zone`, NOT NULL, default `now()` | Momento de la visita |

**Índices**: `idx_visitas_enlace_publico_local_id` sobre `local_id` (consultas de conteo por local
y rango de fechas, mismo patrón que `idx_notificaciones_whatsapp_reserva`).

**Validaciones / reglas de negocio**:
- Solo se inserta una fila si el `local_id` corresponde a un local existente con
  `estado_aprobacion = 'aprobado'` (mismo guard que `LocalesService.obtenerDetalle`) — un local no
  aprobado nunca acumula visitas ni expone su existencia vía este endpoint (404 en ambos casos).
- No tiene relación con `usuarios` — la visita es anónima por diseño (FR-001/FR-008: sin cuenta).

## Cambio a entidad existente: `reservas`

| Columna nueva      | Tipo                          | Notas |
|---------------------|--------------------------------|-------|
| `origen_visita_id`  | `uuid`, FK → `visitas_enlace_publico.id`, NULLABLE, sin `ON DELETE CASCADE` (usar `ON DELETE SET NULL`) | Se completa solo si la reserva se originó en el deep link del enlace público (research.md §5); `NULL` en el resto de los casos (la inmensa mayoría) |

**Validaciones / reglas de negocio**:
- Es estrictamente opcional y de solo lectura para métricas — nunca condiciona si una reserva se
  puede crear o no.
- Si el cliente envía un `origenVisitaId` que no existe (por ejemplo, una visita ya purgada en el
  futuro, o un valor corrupto), el backend lo ignora silenciosamente (guarda `NULL`) en vez de
  fallar la creación de la reserva — la atribución nunca debe romper el flujo de reserva
  (Principio III: robustez por encima de una métrica).

## Campo derivado (sin columna nueva): `whatsappContacto`

`GET /locales/:id` (endpoint público ya existente) agrega un campo `whatsappContacto: string` a su
respuesta — un enlace `wa.me` calculado en el momento a partir de `usuarios.telefono` del
propietario (join existente por `locales.propietarioId`), reutilizando el patrón de
`buildWhatsappLink` (research.md §6). No es una columna persistida: es un valor derivado, igual
que `whatsappLink` que ya devuelve `POST /reservas` hoy.

## Relaciones

```text
locales (1) ──< (N) visitas_enlace_publico
visitas_enlace_publico (1) ──< (0..N) reservas   [vía origen_visita_id, opcional]
```

## Migración Drizzle

Se agrega en `packages/database/src/schema.ts`:
- `export const visitasEnlacePublico = pgTable('visitas_enlace_publico', { ... })`
- `origenVisitaId: uuid('origen_visita_id').references(() => visitasEnlacePublico.id, { onDelete: 'set null' })` dentro de la definición existente de `reservas`.

Nota heredada del comentario ya existente sobre `geography` en este archivo: ninguna de las dos
columnas nuevas usa el tipo custom `geography`, así que no aplica el workaround de comillas de
`drizzle-kit` — la migración generada debería aplicarse sin edición manual.
