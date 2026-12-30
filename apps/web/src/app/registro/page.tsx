'use client';

import { useState, type FormEvent, type InputHTMLAttributes } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { guardarSesion } from '@/lib/sesion';

function Campo({ etiqueta, ...input }: { etiqueta: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
      {etiqueta}
      <input
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
        {...input}
      />
    </label>
  );
}

export default function RegistroPage() {
  const router = useRouter();
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      const sesion = await api.registrarPropietario({
        nombre: nombre.trim(),
        telefono: telefono.replace(/\s/g, ''),
        email: email.trim() || undefined,
        password,
      });
      guardarSesion(sesion);
      router.push('/propietario/locales/nuevo');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta');
      setCargando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-light px-4 py-8">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Registrar mi local</h1>
        <p className="mt-1 text-sm text-ink-muted">Primero crea tu cuenta de propietario.</p>
        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
          <Campo etiqueta="Nombre completo" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
          <Campo etiqueta="Teléfono" type="tel" autoComplete="tel" placeholder="+57 300 000 0000" minLength={7} value={telefono} onChange={(e) => setTelefono(e.target.value)} required />
          <Campo etiqueta="Correo (opcional)" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Campo etiqueta="Contraseña" type="password" autoComplete="new-password" placeholder="Mínimo 8 caracteres" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={cargando}
            className="mt-2 rounded-lg bg-brand py-2.5 font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white disabled:opacity-60"
          >
            {cargando ? 'Creando...' : 'Crear cuenta'}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-ink-muted">
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" className="font-semibold text-brand-dark hover:underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </main>
  );
}
