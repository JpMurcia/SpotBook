'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';

interface Cancha {
  id: string;
  tipoDeporte: string;
  tarifaDiurna: string;
  tarifaNocturna: string;
}

const DEPORTE_LABEL: Record<string, string> = {
  futbol_5: 'Fútbol 5',
  futbol_7: 'Fútbol 7',
  futbol_11: 'Fútbol 11',
  voleibol: 'Voleibol',
};

export default function CanchasDelLocalPage() {
  const params = useParams<{ id: string }>();
  const [canchas, setCanchas] = useState<Cancha[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .canchasPorLocal(params.id)
      .then(setCanchas)
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, [params.id]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Canchas</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Elige una cancha para ver y bloquear sus turnos.
      </p>

      {cargando && <p className="mt-6 text-sm text-ink-muted">Cargando...</p>}
      {error && <p className="mt-6 text-sm text-red-600">{error}</p>}
      {!cargando && canchas.length === 0 && (
        <p className="mt-6 text-sm text-ink-muted">Este local todavía no tiene canchas registradas.</p>
      )}

      <ul className="mt-6 flex flex-col gap-3">
        {canchas.map((cancha) => (
          <li key={cancha.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <strong className="text-slate-900">{DEPORTE_LABEL[cancha.tipoDeporte] ?? cancha.tipoDeporte}</strong>
              <Link
                href={`/propietario/locales/${params.id}/canchas/${cancha.id}/turnos`}
                className="text-sm font-medium text-brand-dark hover:underline"
              >
                Ver turnos →
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
