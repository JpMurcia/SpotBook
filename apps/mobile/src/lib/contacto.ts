export interface DatosContacto {
  whatsappContacto: string;
  instagram: string | null;
  facebook: string | null;
  correoContacto: string | null;
  lat: number;
  lng: number;
}

/** El propietario puede haber escrito un enlace completo o solo su usuario ("@local", "/local"). */
function enlaceRed(dominio: string, valor: string): string {
  if (/^https?:\/\//i.test(valor)) return valor;
  return `https://${dominio}/${valor.replace(/^[@/]+/, '')}`;
}

/** Solo los canales con dato. Todos son https o mailto: sin la app, abren en el navegador. */
export function enlacesDeContacto(c: DatosContacto): { etiqueta: string; icono: string; url: string }[] {
  return [
    { etiqueta: 'WhatsApp', icono: '💬', url: c.whatsappContacto },
    { etiqueta: 'Instagram', icono: '📷', url: c.instagram && enlaceRed('instagram.com', c.instagram) },
    { etiqueta: 'Facebook', icono: '👍', url: c.facebook && enlaceRed('facebook.com', c.facebook) },
    { etiqueta: 'Correo', icono: '✉️', url: c.correoContacto && `mailto:${c.correoContacto}` },
    {
      etiqueta: 'Cómo llegar',
      icono: '🧭',
      url: `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`,
    },
  ].filter((e): e is { etiqueta: string; icono: string; url: string } => !!e.url);
}
