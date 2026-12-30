import { getTableColumns, sql } from 'drizzle-orm';
import { canchas } from '@spotbook/database';

// Se escribe `canchas.` a mano: en consultas de una sola tabla Drizzle omite el prefijo y dentro
// de la subconsulta las columnas se resolverían contra `c2`.
const MISMO_DEPORTE = sql.raw(
  'FROM canchas c2 WHERE c2.local_id = canchas.local_id AND c2.tipo_deporte = canchas.tipo_deporte',
);

/** Nombre visible de una cancha (013, FR-002 y FR-003): el que le puso el propietario o, si no
 * tiene, su deporte, numerado cuando el local tiene varias del mismo. */
export const canchaNombreSql = sql<string>`COALESCE(canchas.nombre,
  CASE canchas.tipo_deporte
    WHEN 'futbol_5' THEN 'Fútbol 5'
    WHEN 'futbol_7' THEN 'Fútbol 7'
    WHEN 'futbol_11' THEN 'Fútbol 11'
    WHEN 'voleibol' THEN 'Voleibol'
    ELSE 'Pádel'
  END ||
  CASE WHEN (SELECT count(*) ${MISMO_DEPORTE}) > 1
    THEN ' · ' || (SELECT count(*) ${MISMO_DEPORTE} AND (c2.created_at, c2.id) <= (canchas.created_at, canchas.id))
    ELSE ''
  END)`;

export const columnasCancha = { ...getTableColumns(canchas), canchaNombre: canchaNombreSql };
