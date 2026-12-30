/** Un turno ya pasó cuando su hora de inicio quedó atrás en Colombia (UTC-5, sin horario de verano). */
export function turnoYaPaso(fecha: string, horaInicio: string): boolean {
  return new Date(`${fecha}T${horaInicio.slice(0, 5)}:00-05:00`).getTime() <= Date.now();
}
