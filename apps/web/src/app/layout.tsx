import type { ReactNode } from 'react';

export const metadata = {
  title: 'SpotBook',
  description: 'Reserva de canchas sintéticas de fútbol y voleibol',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
