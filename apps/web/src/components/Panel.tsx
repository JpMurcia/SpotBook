'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar, type NavItem } from '@/components/Sidebar';
import {
  INICIO_POR_ROL,
  borrarSesion,
  getRefreshToken,
  getToken,
  leerUsuario,
  type UsuarioSesion,
} from '@/lib/sesion';

/**
 * Marco de los paneles: exige sesión y rol antes de montar la página (012, FR-003). Es solo
 * comodidad de navegación; quien protege los datos son los guards del backend.
 */
export function Panel({
  rol,
  items,
  subtitle,
  ancho,
  children,
}: {
  rol: 'propietario' | 'superadmin';
  items: NavItem[];
  subtitle: string;
  ancho: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);

  useEffect(() => {
    const actual = leerUsuario();
    if (!actual || !INICIO_POR_ROL[actual.rol] || (!getToken() && !getRefreshToken())) {
      borrarSesion();
      router.replace('/login');
    } else if (actual.rol !== rol) {
      router.replace(INICIO_POR_ROL[actual.rol]);
    } else {
      setUsuario(actual);
    }
  }, [rol, router]);

  if (!usuario) return null;

  function cerrarSesion() {
    borrarSesion();
    router.replace('/login');
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-light md:flex-row">
      <Sidebar items={items} subtitle={subtitle} usuario={usuario.nombre} onCerrarSesion={cerrarSesion} />
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
        <div className={`mx-auto ${ancho}`}>{children}</div>
      </main>
    </div>
  );
}
