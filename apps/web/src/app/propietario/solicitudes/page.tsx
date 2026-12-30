'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Solicitud {
  id: string;
  reservaId: string;
  estado: string;
  motivo: string | null;
  createdAt: string;
  localNombre: string;
  canchaNombre: string;
  fecha: string;
  horaInicio: string;
  jugadorNombre: string;
}

export default function SolicitudesCancelacionPage() {
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [error, setError] = useState<string | null>(null);

  function cargar() {
    api
      .solicitudesCancelacion('pendiente')
      .then(setSolicitudes)
      .catch((err: Error) => setError(err.message));
  }

  useEffect(cargar, []);

  async function resolver(id: string, estado: 'aprobada' | 'rechazada') {
    setError(null);
    try {
      await api.resolverSolicitud(id, estado);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo resolver la solicitud');
    }
    cargar();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Solicitudes de cancelación pendientes</h1>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {solicitudes.length === 0 && <p className="mt-4 text-sm text-ink-muted">No hay solicitudes pendientes.</p>}
      <ul className="mt-6 flex flex-col gap-3">
        {solicitudes.map((s) => (
          <li key={s.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <strong className="text-slate-900">{s.localNombre}</strong>
            <div className="text-sm text-slate-700">
              {s.canchaNombre} · {s.fecha} · {s.horaInicio}
            </div>
            <div className="text-sm text-slate-700">{s.jugadorNombre}</div>
            <div className="text-sm text-ink-muted">Motivo: {s.motivo ?? '(sin motivo)'}</div>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => resolver(s.id, 'aprobada')}
                className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white"
              >
                Aprobar (libera el turno)
              </button>
              <button
                onClick={() => resolver(s.id, 'rechazada')}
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
