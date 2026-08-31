'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Local {
  id: string;
  nombre: string;
  direccionTexto: string;
  lat: number;
  lng: number;
  createdAt: string;
}

export default function AdminLocalesPage() {
  const [locales, setLocales] = useState<Local[]>([]);
  const [error, setError] = useState<string | null>(null);

  function cargar() {
    api
      .adminLocalesPendientes()
      .then(setLocales)
      .catch((err: Error) => setError(err.message));
  }

  useEffect(cargar, []);

  async function resolver(id: string, estado: 'aprobado' | 'rechazado') {
    await api.adminResolverAprobacion(id, estado);
    cargar();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Locales pendientes de aprobación</h1>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {locales.length === 0 && <p className="mt-4 text-sm text-ink-muted">No hay locales pendientes.</p>}
      <ul className="mt-6 flex flex-col gap-3">
        {locales.map((local) => (
          <li key={local.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <strong className="text-slate-900">{local.nombre}</strong>
            <div className="text-sm text-ink-muted">{local.direccionTexto}</div>
            <div className="text-sm text-ink-muted">
              lat: {local.lat}, lng: {local.lng}
            </div>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => resolver(local.id, 'aprobado')}
                className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white"
              >
                Aprobar
              </button>
              <button
                onClick={() => resolver(local.id, 'rechazado')}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:border-slate-300"
              >
                Rechazar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
