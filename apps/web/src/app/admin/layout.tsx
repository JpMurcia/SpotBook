import type { ReactNode } from 'react';
import { DashboardHeader } from '@/components/DashboardHeader';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-surface-light">
      <DashboardHeader
        links={[
          { href: '/admin/locales', label: 'Locales pendientes' },
          { href: '/admin/analiticas', label: 'Analíticas' },
        ]}
      />
      <div className="mx-auto max-w-3xl px-6 py-8">{children}</div>
    </div>
  );
}
