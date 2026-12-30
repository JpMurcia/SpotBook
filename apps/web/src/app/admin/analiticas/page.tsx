'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Analiticas {
  totalReservas: number;
  localesActivos: number;
  localesPendientes: number;
}

export default function AdminAnaliticasPage() {
  const [datos, setDatos] = useState<Analiticas | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.adminAnaliticas().then(setDatos).catch((err: Error) => setError(err.message));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Analíticas</h1>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {datos && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Stat label="Reservas totales" value={datos.totalReservas} />
          <Stat label="Locales activos" value={datos.localesActivos} />
          <Stat label="Locales pendientes" value={datos.localesPendientes} />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm">
      <div className="text-2xl font-bold text-brand-dark">{value}</div>
      <div className="mt-1 text-xs text-ink-muted">{label}</div>
    </div>
  );
}
