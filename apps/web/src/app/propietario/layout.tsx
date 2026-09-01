import type { ReactNode } from 'react';
import { DashboardHeader } from '@/components/DashboardHeader';

export default function PropietarioLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-surface-light">
      <DashboardHeader
        links={[
          { href: '/propietario/dashboard', label: 'Dashboard' },
          { href: '/propietario/locales', label: 'Mis locales' },
          { href: '/propietario/solicitudes', label: 'Solicitudes' },
        ]}
      />
      <div className="mx-auto max-w-3xl px-6 py-8">{children}</div>
    </div>
  );
}
