'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/api';
import { AgendaGrid, type CanchaAgenda } from '@/components/AgendaGrid';

interface PropietarioDashboard {
  reservasHoy: number;
  reservasAyer: number;
  turnosReservadosHoy: number;
  turnosTotalHoy: number;
  ingresosEstimadosHoy: number;
  notificacionesEnviadas: number;
  notificacionesFallidas: number;
}

const formatoMoneda = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

function fechaHoyBogota(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

export default function PropietarioDashboardPage() {
  const [datos, setDatos] = useState<PropietarioDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const [canchas, setCanchas] = useState<CanchaAgenda[]>([]);
  const [cargandoAgenda, setCargandoAgenda] = useState(true);
  const hoy = fechaHoyBogota();

  useEffect(() => {
    api
      .propietarioDashboard()
      .then(setDatos)
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  useEffect(() => {
    setCargandoAgenda(true);
    api
      .misLocales()
      .then(async (locales) => {
        const porLocal = await Promise.all(
          locales.map((local) =>
            api.canchasPorLocal(local.id).then((cs) => cs.map((c) => ({ ...c, localNombre: local.nombre }))),
          ),
        );
        setCanchas(porLocal.flat());
      })
      .finally(() => setCargandoAgenda(false));
  }, []);

  const sinDatos =
    datos &&
    datos.reservasHoy === 0 &&
    datos.reservasAyer === 0 &&
    datos.turnosTotalHoy === 0 &&
    datos.ingresosEstimadosHoy === 0 &&
    datos.notificacionesEnviadas === 0 &&
    datos.notificacionesFallidas === 0;

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>

      {cargando && <p className="mt-6 text-sm text-ink-muted">Cargando...</p>}
      {error && <p className="mt-6 text-sm text-red-600">{error}</p>}

      {sinDatos && (
        <p className="mt-6 text-sm text-ink-muted">
          Todavía no hay reservas ni turnos hoy para tus locales.
        </p>
      )}

      {datos && !sinDatos && (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Stat
              label="Reservas hoy"
              value={datos.reservasHoy}
              nota={<ComparacionAyer hoy={datos.reservasHoy} ayer={datos.reservasAyer} />}
            />
            <Stat
              label="Ocupación hoy"
              value={`${datos.turnosReservadosHoy}/${datos.turnosTotalHoy}`}
              nota="turnos reservados"
            />
            <Stat label="Ingresos estimados hoy" value={formatoMoneda.format(datos.ingresosEstimadosHoy)} />
          </div>

          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Notificaciones de WhatsApp</h2>
            <div className="mt-3 flex gap-6">
              <div>
                <div className="text-xl font-bold text-brand-dark">{datos.notificacionesEnviadas}</div>
                <div className="text-xs text-ink-muted">Enviadas</div>
              </div>
              <div>
                <div
                  className={`text-xl font-bold ${datos.notificacionesFallidas > 0 ? 'text-red-600' : 'text-slate-900'}`}
                >
                  {datos.notificacionesFallidas}
                </div>
                <div className="text-xs text-ink-muted">Fallidas</div>
              </div>
            </div>
            {datos.notificacionesFallidas > 0 && (
              <p className="mt-3 text-xs font-medium text-red-600">
                Algunas notificaciones de reserva no llegaron por WhatsApp.
              </p>
            )}
          </div>
        </>
      )}

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Agenda de hoy</h2>
        {cargandoAgenda && <p className="text-sm text-ink-muted">Cargando agenda...</p>}
        {!cargandoAgenda && (
          <AgendaGrid
            canchas={canchas}
            fecha={hoy}
            onBloquear={api.bloquearTurno}
            onLiberar={api.liberarTurno}
            onGenerar={api.generarTurnos}
          />
        )}
      </div>
    </div>
  );
}

function ComparacionAyer({ hoy, ayer }: { hoy: number; ayer: number }) {
  const diferencia = hoy - ayer;
  if (diferencia === 0) return <span>igual que ayer ({ayer})</span>;
  const signo = diferencia > 0 ? '+' : '';
  const color = diferencia > 0 ? 'text-brand-dark' : 'text-red-600';
  return (
    <span>
      <span className={`font-semibold ${color}`}>
        {signo}
        {diferencia}
      </span>{' '}
      vs. ayer ({ayer})
    </span>
  );
}

function Stat({ label, value, nota }: { label: string; value: number | string; nota?: ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm">
      <div className="text-2xl font-bold text-brand-dark">{value}</div>
      <div className="mt-1 text-xs text-ink-muted">{label}</div>
      {nota && <div className="mt-1 text-xs text-ink-muted">{nota}</div>}
    </div>
  );
}
