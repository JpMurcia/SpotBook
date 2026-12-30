import type { ReactNode } from 'react';
import { Panel } from '@/components/Panel';

const NAV_ITEMS = [
  { href: '/admin/analiticas', icon: '📊', label: 'Analíticas' },
  { href: '/admin/propietarios', icon: '🧑‍💼', label: 'Propietarios' },
  { href: '/admin/locales', icon: '🏟️', label: 'Locales' },
  { href: '/admin/reservas', icon: '💬', label: 'Reservas' },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Panel rol="superadmin" items={NAV_ITEMS} subtitle="PANEL ADMIN" ancho="max-w-5xl">
      {children}
    </Panel>
  );
}
