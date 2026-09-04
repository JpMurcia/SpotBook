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

/** Enlace de contacto directo desde la página pública de un local (sin reserva de por medio). */
export function buildWhatsappContactoLink(params: {
  telefonoPropietario: string;
  nombreLocal: string;
}): string {
  const telefono = params.telefonoPropietario.replace(/[^\d]/g, '');
  const mensaje = `Hola, vi tu local ${params.nombreLocal} en SpotBook y quiero consultar disponibilidad.`;
  return `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
}
