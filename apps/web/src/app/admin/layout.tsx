import type { ReactNode } from 'react';
import { Sidebar } from '@/components/Sidebar';

const NAV_ITEMS = [
  { href: '/admin/analiticas', icon: '📊', label: 'Analíticas' },
  { href: '/admin/propietarios', icon: '🧑‍💼', label: 'Propietarios' },
  { href: '/admin/locales', icon: '🏟️', label: 'Locales' },
  { href: '/admin/reservas', icon: '💬', label: 'Reservas' },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-surface-light">
      <Sidebar items={NAV_ITEMS} subtitle="PANEL ADMIN" />
      <div className="flex-1 px-8 py-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </div>
    </div>
  );
}
