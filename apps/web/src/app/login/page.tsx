'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { INICIO_POR_ROL, guardarSesion } from '@/lib/sesion';

export default function LoginPage() {
  const router = useRouter();
  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      const sesion = await api.login(identificador, password);
      const inicio = INICIO_POR_ROL[sesion.usuario.rol];
      if (!inicio) {
        setError('Esta cuenta es de jugador. Usa la app móvil de SpotBook.');
        return;
      }
      guardarSesion(sesion);
      router.push(inicio);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión');
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-light px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Iniciar sesión</h1>
        <p className="mt-1 text-sm text-ink-muted">Dashboard de Propietario / SuperAdmin</p>
        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
            placeholder="Teléfono o email"
            aria-label="Teléfono o email"
            value={identificador}
            onChange={(e) => setIdentificador(e.target.value)}
            required
          />
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
            type="password"
            placeholder="Contraseña"
            aria-label="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={cargando}
            className="mt-2 rounded-lg bg-brand py-2.5 font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white disabled:opacity-60"
          >
            {cargando ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-ink-muted">
          ¿Tienes un local?{' '}
          <Link href="/registro" className="font-semibold text-brand-dark hover:underline">
            Crea tu cuenta de propietario
          </Link>
        </p>
      </div>
    </main>
  );
}
