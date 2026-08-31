import { zodToJsonSchema } from 'zod-to-json-schema';
import type { ZodSchema } from 'zod';
import type { SchemaObject } from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';

/**
 * Convierte un esquema Zod ya existente (packages/shared-types) a un SchemaObject
 * de OpenAPI, para documentar con @nestjs/swagger sin duplicar la forma del dato
 * en una clase DTO paralela (Principio V: Zod es la única fuente de verdad).
 */
export function zodSchema(schema: ZodSchema): SchemaObject {
  // zod-to-json-schema's generics blow up TS's instantiation depth when fed the
  // wide `ZodSchema` type — the conversion is inherently untyped output anyway.
  const json = { ...zodToJsonSchema(schema as never, { target: 'openApi3', $refStrategy: 'none' }) } as Record<
    string,
    unknown
  >;
  delete json.$schema;
  return json as SchemaObject;
}
