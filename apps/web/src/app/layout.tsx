import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SpotBook — Reserva canchas de fútbol y voleibol',
  description:
    'Encuentra y reserva canchas sintéticas de fútbol (5, 7, 11) y voleibol cerca de ti. Busca en el mapa, elige tu turno y confirma en minutos.',
  openGraph: {
    title: 'SpotBook — Reserva canchas de fútbol y voleibol',
    description:
      'Encuentra y reserva canchas sintéticas de fútbol y voleibol cerca de ti, en minutos.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="m-0 bg-white font-sans text-slate-900 antialiased">{children}</body>
    </html>
  );
}
