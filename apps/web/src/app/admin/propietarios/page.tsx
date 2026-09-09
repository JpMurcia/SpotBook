'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

interface Propietario {
  id: string;
  nombre: string;
  telefono: string;
  email: string | null;
  createdAt: string;
  totalLocales: number;
  totalCanchas: number;
  totalReservas: number;
}

export default function AdminPropietariosPage() {
  const [propietarios, setPropietarios] = useState<Propietario[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    api
      .adminPropietarios()
      .then(setPropietarios)
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Propietarios</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Control central sobre todos los propietarios de la plataforma — locales, canchas y agenda de
        cualquiera de ellos.
      </p>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {cargando && <p className="mt-4 text-sm text-ink-muted">Cargando...</p>}
      {!cargando && propietarios.length === 0 && (
        <p className="mt-4 text-sm text-ink-muted">Todavía no hay propietarios registrados.</p>
      )}

      {!cargando && propietarios.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-bold uppercase text-ink-muted">
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Contacto</th>
                <th className="px-4 py-3">Locales</th>
                <th className="px-4 py-3">Canchas</th>
                <th className="px-4 py-3">Reservas</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {propietarios.map((p) => (
                <tr key={p.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 font-semibold text-slate-900">{p.nombre}</td>
                  <td className="px-4 py-3 text-ink-muted">
                    {p.telefono}
                    {p.email && <div>{p.email}</div>}
                  </td>
                  <td className="px-4 py-3">{p.totalLocales}</td>
                  <td className="px-4 py-3">{p.totalCanchas}</td>
                  <td className="px-4 py-3">{p.totalReservas}</td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/propietarios/${p.id}`} className="font-semibold text-brand-dark hover:underline">
                      Gestionar →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
