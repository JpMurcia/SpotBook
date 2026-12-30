import type { ReactNode } from 'react';
import { Panel } from '@/components/Panel';

const NAV_ITEMS = [
  { href: '/propietario/dashboard', icon: '📊', label: 'Dashboard' },
  { href: '/propietario/locales', icon: '🏟️', label: 'Mis locales' },
  { href: '/propietario/reservas', icon: '💬', label: 'Reservas' },
  { href: '/propietario/solicitudes', icon: '📋', label: 'Solicitudes' },
];

export default function PropietarioLayout({ children }: { children: ReactNode }) {
  return (
    <Panel rol="propietario" items={NAV_ITEMS} subtitle="PANEL PROPIETARIO" ancho="max-w-3xl">
      {children}
    </Panel>
  );
}
