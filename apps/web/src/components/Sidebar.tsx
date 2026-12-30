'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export interface NavItem {
  href: string;
  icon: string;
  label: string;
}

function Marca({ subtitle }: { subtitle: string }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-1.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-sm font-bold text-surface-dark">
        S
      </span>
      <span className="leading-tight">
        <span className="block text-base font-extrabold text-white">SpotBook</span>
        <span className="block text-[10px] font-bold tracking-wider text-brand">{subtitle}</span>
      </span>
    </Link>
  );
}

/** Columna fija desde `md`; en pantallas estrechas, barra superior con menú plegable. */
export function Sidebar({
  items,
  subtitle,
  usuario,
  onCerrarSesion,
}: {
  items: NavItem[];
  subtitle: string;
  usuario: string;
  onCerrarSesion: () => void;
}) {
  const pathname = usePathname();
  const [abierto, setAbierto] = useState(false);

  useEffect(() => setAbierto(false), [pathname]);

  return (
    <>
      <header className="flex items-center justify-between bg-surface-dark p-3 md:hidden">
        <Marca subtitle={subtitle} />
        <button
          type="button"
          aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={abierto}
          aria-controls="menu-panel"
          onClick={() => setAbierto(!abierto)}
          className="h-11 w-11 rounded-xl text-xl text-white hover:bg-white/5"
        >
          <span aria-hidden="true">{abierto ? '✕' : '☰'}</span>
        </button>
      </header>

      <aside
        id="menu-panel"
        className={`${abierto ? 'flex' : 'hidden'} w-full flex-none flex-col bg-surface-dark p-4 md:flex md:w-60`}
      >
        <div className="mb-6 hidden md:block">
          <Marca subtitle={subtitle} />
        </div>

        <nav className="flex flex-col gap-1">
          {items.map((item) => {
            const activo = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={activo ? 'page' : undefined}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                  activo ? 'bg-brand/15 text-brand' : 'text-ink-subtle hover:bg-white/5 hover:text-white'
                }`}
              >
                <span aria-hidden="true" className="w-5 text-center">
                  {item.icon}
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-4 border-t border-white/10 pt-4 md:mt-auto">
          <p className="truncate px-3 text-sm font-semibold text-white">{usuario}</p>
          <button
            type="button"
            onClick={onCerrarSesion}
            className="mt-2 w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-subtle hover:bg-white/5 hover:text-white"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>
    </>
  );
}
