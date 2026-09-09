'use client';

import { useState } from 'react';

interface Props {
  onGenerar: (input: { horaInicio: string; horaFin: string; duracionMinutos: number }) => Promise<void>;
}

export function GenerarTurnosForm({ onGenerar }: Props) {
  const [horaInicio, setHoraInicio] = useState('06:00');
  const [horaFin, setHoraFin] = useState('22:00');
  const [duracionMinutos, setDuracionMinutos] = useState(60);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generar() {
    setCargando(true);
    setError(null);
    try {
      await onGenerar({ horaInicio, horaFin, duracionMinutos });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo ampliar la agenda');
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-dashed border-brand/40 bg-brand/5 p-3">
      <div>
        <label className="block text-xs font-semibold text-ink-muted" htmlFor="genHoraInicio">
          Desde
        </label>
        <input
          id="genHoraInicio"
          type="time"
          value={horaInicio}
          onChange={(e) => setHoraInicio(e.target.value)}
          className="mt-1 rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-ink-muted" htmlFor="genHoraFin">
          Hasta
        </label>
        <input
          id="genHoraFin"
          type="time"
          value={horaFin}
          onChange={(e) => setHoraFin(e.target.value)}
          className="mt-1 rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-ink-muted" htmlFor="genDuracion">
          Duración
        </label>
        <select
          id="genDuracion"
          value={duracionMinutos}
          onChange={(e) => setDuracionMinutos(Number(e.target.value))}
          className="mt-1 rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
        >
          <option value={60}>60 min</option>
          <option value={90}>90 min</option>
        </select>
      </div>
      <button
        type="button"
        disabled={cargando}
        onClick={generar}
        className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white disabled:opacity-60"
      >
        {cargando ? 'Generando…' : 'Ampliar agenda'}
      </button>
      {error && <p className="w-full text-xs text-red-600">{error}</p>}
    </div>
  );
}
