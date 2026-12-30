'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

interface Local {
  id: string;
  propietarioId: string;
  propietarioNombre: string;
  nombre: string;
  direccionTexto: string;
  estadoAprobacion: string;
  lat: number;
  lng: number;
  createdAt: string;
}

const TABS: { value: string; label: string }[] = [
  { value: 'pendiente', label: 'Pendientes' },
  { value: 'aprobado', label: 'Aprobados' },
  { value: 'rechazado', label: 'Rechazados' },
  { value: '', label: 'Todos' },
];

const ESTADO_ESTILO: Record<string, string> = {
  pendiente: 'bg-amber-100 text-amber-800',
  aprobado: 'bg-brand/15 text-brand-dark',
  rechazado: 'bg-red-100 text-red-700',
};

export default function AdminLocalesPage() {
  const [tab, setTab] = useState('pendiente');
  const [locales, setLocales] = useState<Local[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  function cargar() {
    setCargando(true);
    api
      .adminLocales(tab ? { estado: tab } : undefined)
      .then(setLocales)
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }

  useEffect(cargar, [tab]);

  async function resolver(id: string, estado: 'aprobado' | 'rechazado') {
    await api.adminResolverAprobacion(id, estado);
    cargar();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Locales</h1>

      <div className="mt-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
              tab === t.value
                ? 'bg-surface-dark text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {cargando && <p className="mt-4 text-sm text-ink-muted">Cargando...</p>}
      {!cargando && locales.length === 0 && <p className="mt-4 text-sm text-ink-muted">No hay locales.</p>}

      <ul className="mt-6 flex flex-col gap-3">
        {locales.map((local) => (
          <li key={local.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <strong className="text-slate-900">{local.nombre}</strong>
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${ESTADO_ESTILO[local.estadoAprobacion] ?? 'bg-slate-100 text-slate-700'}`}
                >
                  {local.estadoAprobacion}
                </span>
              </div>
              <Link
                href={`/admin/propietarios/${local.propietarioId}`}
                className="text-xs font-semibold text-brand-dark hover:underline"
              >
                Propietario: {local.propietarioNombre} →
              </Link>
            </div>
            <div className="text-sm text-ink-muted">{local.direccionTexto}</div>
            <div className="text-sm text-ink-muted">
              lat: {local.lat}, lng: {local.lng}
            </div>
            {local.estadoAprobacion === 'pendiente' && (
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
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
