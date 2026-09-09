'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface ReservaAdmin {
  id: string;
  estado: string;
  fecha: string;
  horaInicio: string;
  localNombre: string;
  tipoDeporte: string;
  jugadorNombre: string;
  jugadorTelefono: string;
  propietarioId: string;
  propietarioNombre: string;
}

const DEPORTE_LABEL: Record<string, string> = {
  futbol_5: 'Fútbol 5',
  futbol_7: 'Fútbol 7',
  futbol_11: 'Fútbol 11',
  voleibol: 'Voleibol',
};

function linkWhatsapp(telefono: string) {
  return `https://wa.me/${telefono.replace(/[^\d]/g, '')}`;
}

export default function AdminReservasPage() {
  const [reservas, setReservas] = useState<ReservaAdmin[]>([]);
  const [propietarios, setPropietarios] = useState<{ id: string; nombre: string }[]>([]);
  const [propietarioId, setPropietarioId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    api.adminPropietarios().then(setPropietarios).catch(() => undefined);
  }, []);

  useEffect(() => {
    setCargando(true);
    api
      .adminReservas(propietarioId || undefined)
      .then(setReservas)
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, [propietarioId]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Reservas</h1>
      <p className="mt-1 text-sm text-ink-muted">Todas las reservas de la plataforma, de cualquier propietario.</p>

      <div className="mt-4">
        <select
          value={propietarioId}
          onChange={(e) => setPropietarioId(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
        >
          <option value="">Todos los propietarios</option>
          {propietarios.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {cargando && <p className="mt-4 text-sm text-ink-muted">Cargando...</p>}
      {!cargando && reservas.length === 0 && <p className="mt-4 text-sm text-ink-muted">No hay reservas.</p>}

      {!cargando && reservas.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-bold uppercase text-ink-muted">
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Local</th>
                <th className="px-4 py-3">Propietario</th>
                <th className="px-4 py-3">Jugador</th>
                <th className="px-4 py-3">Estado</th>
              </tr>
            </thead>
            <tbody>
              {reservas.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 text-ink-muted">
                    {r.fecha} · {r.horaInicio}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{r.localNombre}</div>
                    <div className="text-xs text-ink-muted">{DEPORTE_LABEL[r.tipoDeporte] ?? r.tipoDeporte}</div>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{r.propietarioNombre}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{r.jugadorNombre}</div>
                    <a
                      href={linkWhatsapp(r.jugadorTelefono)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-brand-dark hover:underline"
                    >
                      {r.jugadorTelefono}
                    </a>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        r.estado === 'confirmada' ? 'bg-brand/15 text-brand-dark' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {r.estado}
                    </span>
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
