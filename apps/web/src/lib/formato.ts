export const DEPORTE_LABEL: Record<string, string> = {
  futbol_5: 'Fútbol 5',
  futbol_7: 'Fútbol 7',
  futbol_11: 'Fútbol 11',
  voleibol: 'Voleibol',
  padel: 'Pádel',
};

export const SERVICIO_LABEL: Record<string, string> = {
  iluminacion_nocturna: 'Iluminación nocturna',
  parqueadero: 'Parqueadero',
  vestidores: 'Vestidores',
  cafeteria: 'Cafetería',
  wifi: 'WiFi',
};

export const ERROR_TARIFA = 'La tarifa debe ser un número mayor que cero.';

/** Pesos sin separadores: así "80.000" no se guarda como 80. Devuelve null si no es válida. */
export function leerTarifa(texto: string): number | null {
  const limpio = texto.trim();
  if (!/^\d+$/.test(limpio)) return null;
  const valor = Number(limpio);
  return valor > 0 ? valor : null;
}

/** Un turno ya pasó cuando su hora de inicio quedó atrás en Colombia (UTC-5, sin horario de verano). */
export function turnoYaPaso(fecha: string, horaInicio: string): boolean {
  return new Date(`${fecha}T${horaInicio.slice(0, 5)}:00-05:00`).getTime() <= Date.now();
}

export const SUPERFICIE_LABEL: Record<string, string> = {
  sintetica: 'Sintética',
  cesped: 'Césped',
  madera: 'Madera',
  arena: 'Arena',
};

/** "Sintética · 40 x 20 m"; vacío si la cancha no tiene esos datos. */
export function describirCancha(c: { superficie?: string | null; dimensiones?: string | null }): string {
  return [c.superficie && SUPERFICIE_LABEL[c.superficie], c.dimensiones].filter(Boolean).join(' · ');
}
