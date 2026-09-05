'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { href: '/propietario/dashboard', icon: '📊', label: 'Dashboard' },
  { href: '/propietario/locales', icon: '🏟️', label: 'Mis locales' },
  { href: '/propietario/reservas', icon: '💬', label: 'Reservas' },
  { href: '/propietario/solicitudes', icon: '📋', label: 'Solicitudes' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-60 flex-none flex-col bg-surface-dark p-4">
      <Link href="/" className="mb-6 flex items-center gap-2.5 px-1.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-sm font-bold text-surface-dark">
          S
        </span>
        <span className="leading-tight">
          <span className="block text-base font-extrabold text-white">SpotBook</span>
          <span className="block text-[10px] font-bold tracking-wider text-brand">PANEL PROPIETARIO</span>
        </span>
      </Link>

      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const activo = pathname?.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                activo ? 'bg-brand/15 text-brand' : 'text-ink-subtle hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="w-5 text-center">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
