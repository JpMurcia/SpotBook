'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

interface Local {
  id: string;
  nombre: string;
  direccionTexto: string;
  estadoAprobacion: string;
  lat: number;
  lng: number;
}

const ESTADO_LABEL: Record<string, string> = {
  pendiente: 'Pendiente de aprobación',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
};

const ESTADO_BADGE: Record<string, string> = {
  pendiente: 'bg-amber-100 text-amber-700',
  aprobado: 'bg-brand/10 text-brand-dark',
  rechazado: 'bg-red-100 text-red-700',
};

export default function MisLocalesPage() {
  const [locales, setLocales] = useState<Local[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    api
      .misLocales()
      .then(setLocales)
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Mis locales</h1>
        <Link
          href="/propietario/locales/nuevo"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white"
        >
          + Nuevo local
        </Link>
      </div>

      {cargando && <p className="mt-6 text-sm text-ink-muted">Cargando...</p>}
      {error && <p className="mt-6 text-sm text-red-600">{error}</p>}
      {!cargando && locales.length === 0 && (
        <p className="mt-6 text-sm text-ink-muted">Todavía no tienes locales registrados.</p>
      )}

      <ul className="mt-6 flex flex-col gap-3">
        {locales.map((local) => (
          <li key={local.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <strong className="text-slate-900">{local.nombre}</strong>
                <div className="text-sm text-ink-muted">{local.direccionTexto}</div>
              </div>
              <span
                className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${ESTADO_BADGE[local.estadoAprobacion] ?? 'bg-slate-100 text-slate-700'}`}
              >
                {ESTADO_LABEL[local.estadoAprobacion] ?? local.estadoAprobacion}
              </span>
            </div>
            <div className="mt-3 flex gap-4">
              <Link
                href={`/propietario/locales/${local.id}/editar`}
                className="text-sm font-medium text-brand-dark hover:underline"
              >
                Editar →
              </Link>
              <Link
                href={`/propietario/locales/${local.id}/canchas`}
                className="text-sm font-medium text-brand-dark hover:underline"
              >
                Canchas →
              </Link>
              {local.estadoAprobacion === 'aprobado' && (
                <Link
                  href={`/propietario/locales/${local.id}/enlace`}
                  className="text-sm font-medium text-brand-dark hover:underline"
                >
                  Enlace y QR →
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
