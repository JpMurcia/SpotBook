export interface Fixture<T> {
  readonly nombre: string;
  readonly status: number;
  readonly body: T;
  /** Delay artificial en ms, agregado por conDelay() (spec.md §4, "Latencia simulada"). */
  readonly delayMs?: number;
}

/** Forma de error por defecto de NestJS (ver spec.md §2.1). */
export interface ErrorResponse {
  statusCode: number;
  message: string | string[];
  error: string;
}

export function fixture<T>(nombre: string, status: number, body: T): Fixture<T> {
  return { nombre, status, body };
}
