'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface ReservaConContacto {
  id: string;
  estado: string;
  fecha: string;
  horaInicio: string;
  localId: string;
  localNombre: string;
  tipoDeporte: string;
  jugadorNombre: string;
  jugadorTelefono: string;
}

interface Local {
  id: string;
  nombre: string;
}

const DEPORTE_LABEL: Record<string, string> = {
  futbol_5: 'Fútbol 5',
  futbol_7: 'Fútbol 7',
  futbol_11: 'Fútbol 11',
  voleibol: 'Voleibol',
};

const ESTADO_LABEL: Record<string, string> = {
  confirmada: 'Confirmada',
  cancelada: 'Cancelada',
};

export default function ReservasPage() {
  const [locales, setLocales] = useState<Local[]>([]);
  const [localId, setLocalId] = useState<string>('');
  const [reservas, setReservas] = useState<ReservaConContacto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.misLocales().then((data) => setLocales(data as Local[]));
  }, []);

  useEffect(() => {
    setCargando(true);
    api
      .reservasConContacto(localId || undefined)
      .then(setReservas)
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, [localId]);

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Reservas</h1>
        <select
          value={localId}
          onChange={(e) => setLocalId(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
        >
          <option value="">Todos mis locales</option>
          {locales.map((l) => (
            <option key={l.id} value={l.id}>
              {l.nombre}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {cargando && <p className="mt-6 text-sm text-ink-muted">Cargando...</p>}
      {!cargando && reservas.length === 0 && (
        <p className="mt-6 text-sm text-ink-muted">Todavía no hay reservas para este filtro.</p>
      )}

      <div className="mt-6 flex flex-col gap-3">
        {reservas.map((r) => (
          <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <strong className="text-slate-900">{r.localNombre}</strong>
                <div className="text-sm text-ink-muted">
                  {DEPORTE_LABEL[r.tipoDeporte] ?? r.tipoDeporte} · {r.fecha} · {r.horaInicio}
                </div>
              </div>
              <span
                className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
                  r.estado === 'confirmada' ? 'bg-brand/10 text-brand-dark' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {ESTADO_LABEL[r.estado] ?? r.estado}
              </span>
            </div>
            <div className="mt-3 flex gap-4 text-sm text-slate-700">
              <span>👤 {r.jugadorNombre}</span>
              <a href={`https://wa.me/${r.jugadorTelefono.replace(/[^\d]/g, '')}`} target="_blank" rel="noreferrer" className="font-medium text-brand-dark hover:underline">
                📱 {r.jugadorTelefono}
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
