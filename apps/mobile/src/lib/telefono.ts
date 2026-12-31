/** Indicativo de Colombia: la app lo pone por la persona. */
export const INDICATIVO = '+57';

/**
 * Acepta un correo, un celular colombiano de 10 dígitos (con o sin +57, con espacios) o un
 * número de otro país escrito con "+". Devuelve lo que espera el backend.
 */
export function normalizarIdentificador(texto: string): string {
  const limpio = texto.trim();
  if (/[a-z@]/i.test(limpio)) return limpio;
  const digitos = limpio.replace(/\D/g, '');
  if (limpio.startsWith('+')) return `+${digitos}`;
  if (digitos.length === 12 && digitos.startsWith('57')) return `+${digitos}`;
  return digitos.length === 10 ? `${INDICATIVO}${digitos}` : limpio;
}

/** El prefijo se muestra mientras lo escrito pueda ser un número sin indicativo. */
export const muestraIndicativo = (texto: string) => /^[\d\s-]*$/.test(texto);
