'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { AgendaGrid, type CanchaAgenda } from '@/components/AgendaGrid';

interface Local {
  id: string;
  nombre: string;
  direccionTexto: string;
  estadoAprobacion: string;
}

function fechaHoyBogota(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

export default function AdminPropietarioDetallePage() {
  const params = useParams<{ id: string }>();
  const [locales, setLocales] = useState<Local[]>([]);
  const [canchas, setCanchas] = useState<CanchaAgenda[]>([]);
  const [fecha, setFecha] = useState(fechaHoyBogota());
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    setCargando(true);
    api
      .adminLocales({ propietarioId: params.id })
      .then(async (locs) => {
        setLocales(locs);
        const porLocal = await Promise.all(
          locs.map((local) =>
            api.adminCanchasDeLocal(local.id).then((cs) => cs.map((c) => ({ ...c, localNombre: local.nombre }))),
          ),
        );
        setCanchas(porLocal.flat());
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, [params.id]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Locales del propietario</h1>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {cargando && <p className="mt-4 text-sm text-ink-muted">Cargando...</p>}

      {!cargando && locales.length === 0 && (
        <p className="mt-4 text-sm text-ink-muted">Este propietario todavía no tiene locales.</p>
      )}

      {!cargando && locales.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {locales.map((local) => (
            <li
              key={local.id}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-sm"
            >
              <span className="font-semibold text-slate-900">{local.nombre}</span>
              <span className="text-ink-muted">{local.direccionTexto}</span>
              <span className="rounded-full bg-brand/15 px-2 py-0.5 text-xs font-semibold text-brand-dark">
                {local.estadoAprobacion}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h2 className="text-sm font-semibold text-slate-900">Agenda</h2>
          <label className="ml-auto flex items-center gap-2 text-sm text-ink-muted" htmlFor="fechaAgenda">
            Fecha
            <input
              id="fechaAgenda"
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
            />
          </label>
        </div>

        {!cargando && (
          <AgendaGrid
            canchas={canchas}
            fecha={fecha}
            onBloquear={api.adminBloquearTurno}
            onLiberar={api.adminLiberarTurno}
            onGenerar={api.adminGenerarTurnos}
          />
        )}
      </div>
    </div>
  );
}
