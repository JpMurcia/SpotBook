export function buildWhatsappLink(params: {
  telefonoPropietario: string;
  nombreCancha: string;
  fecha: string;
  horaInicio: string;
}): string {
  const telefono = params.telefonoPropietario.replace(/[^\d]/g, '');
  const mensaje =
    `Hola, confirmé una reserva en ${params.nombreCancha} ` +
    `para el ${params.fecha} a las ${params.horaInicio}.`;
  return `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
}
