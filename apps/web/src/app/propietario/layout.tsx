import type { ReactNode } from 'react';
import { Sidebar } from '@/components/Sidebar';

const NAV_ITEMS = [
  { href: '/propietario/dashboard', icon: '📊', label: 'Dashboard' },
  { href: '/propietario/locales', icon: '🏟️', label: 'Mis locales' },
  { href: '/propietario/reservas', icon: '💬', label: 'Reservas' },
  { href: '/propietario/solicitudes', icon: '📋', label: 'Solicitudes' },
];

export default function PropietarioLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-surface-light">
      <Sidebar items={NAV_ITEMS} subtitle="PANEL PROPIETARIO" />
      <div className="flex-1 px-8 py-8">
        <div className="mx-auto max-w-3xl">{children}</div>
      </div>
    </div>
  );
}
