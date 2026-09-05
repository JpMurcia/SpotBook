'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/api';
import { BloqueoModal } from '@/components/BloqueoModal';

interface PropietarioDashboard {
  reservasHoy: number;
  reservasAyer: number;
  turnosReservadosHoy: number;
  turnosTotalHoy: number;
  ingresosEstimadosHoy: number;
  notificacionesEnviadas: number;
  notificacionesFallidas: number;
}

interface CanchaAgenda {
  id: string;
  localNombre: string;
  tipoDeporte: string;
}

interface TurnoAgenda {
  id: string;
  horaInicio: string;
  duracionMinutos: number;
  estado: 'disponible' | 'reservado' | 'bloqueado';
  motivoBloqueo: string | null;
}

const DEPORTE_LABEL: Record<string, string> = {
  futbol_5: 'Fútbol 5',
  futbol_7: 'Fútbol 7',
  futbol_11: 'Fútbol 11',
  voleibol: 'Voleibol',
};

const ESTADO_ESTILO: Record<TurnoAgenda['estado'], string> = {
  disponible: 'border-dashed border-brand/40 bg-brand/5 text-brand-dark hover:bg-brand/10 cursor-pointer',
  reservado: 'border-slate-300 bg-slate-800 text-white',
  bloqueado: 'border-amber-300 bg-amber-100 text-amber-800',
};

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
  const [turnosPorCancha, setTurnosPorCancha] = useState<Record<string, TurnoAgenda[]>>({});
  const [cargandoAgenda, setCargandoAgenda] = useState(true);
  const [modal, setModal] = useState<{ canchaId: string; turno: TurnoAgenda } | null>(null);
  const [motivo, setMotivo] = useState('');
  const [accionEnCurso, setAccionEnCurso] = useState(false);
  const hoy = fechaHoyBogota();

  useEffect(() => {
    api
      .propietarioDashboard()
      .then(setDatos)
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  function cargarAgenda() {
    setCargandoAgenda(true);
    api
      .misLocales()
      .then(async (locales) => {
        const porLocal = await Promise.all(
          locales.map((local) =>
            api.canchasPorLocal(local.id).then((cs) => cs.map((c) => ({ ...c, localNombre: local.nombre }))),
          ),
        );
        const todas = porLocal.flat();
        setCanchas(todas);
        const entradas = await Promise.all(
          todas.map((c) => api.turnosPorCancha(c.id, hoy).then((t) => [c.id, t as TurnoAgenda[]] as const)),
        );
        setTurnosPorCancha(Object.fromEntries(entradas));
      })
      .finally(() => setCargandoAgenda(false));
  }

  useEffect(cargarAgenda, [hoy]);

  const horas = Array.from(
    new Set(Object.values(turnosPorCancha).flatMap((ts) => ts.map((t) => t.horaInicio.slice(0, 5)))),
  ).sort();

  async function confirmarBloqueo() {
    if (!modal) return;
    setAccionEnCurso(true);
    try {
      await api.bloquearTurno(modal.canchaId, {
        fecha: hoy,
        horaInicio: modal.turno.horaInicio.slice(0, 5),
        duracionMinutos: modal.turno.duracionMinutos,
        motivo: motivo || undefined,
      });
      setModal(null);
      setMotivo('');
      cargarAgenda();
    } finally {
      setAccionEnCurso(false);
    }
  }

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
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-sm font-semibold text-slate-900">Agenda de hoy</h2>
          <div className="ml-auto flex gap-4 text-xs font-medium text-ink-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded border border-dashed border-brand/40 bg-brand/5" />
              Libre
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-slate-800" />
              Reservado
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-amber-100" />
              Bloqueado
            </span>
          </div>
        </div>

        {cargandoAgenda && <p className="mt-4 text-sm text-ink-muted">Cargando agenda...</p>}
        {!cargandoAgenda && canchas.length === 0 && (
          <p className="mt-4 text-sm text-ink-muted">Todavía no tienes canchas registradas.</p>
        )}
        {!cargandoAgenda && canchas.length > 0 && horas.length === 0 && (
          <p className="mt-4 text-sm text-ink-muted">No hay turnos configurados para hoy.</p>
        )}

        {!cargandoAgenda && horas.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-separate border-spacing-1.5 text-sm">
              <thead>
                <tr>
                  <th className="w-16" />
                  {canchas.map((c) => (
                    <th key={c.id} className="px-1 pb-1 text-left text-xs font-bold text-slate-900">
                      {c.localNombre} · {DEPORTE_LABEL[c.tipoDeporte] ?? c.tipoDeporte}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {horas.map((hora) => (
                  <tr key={hora}>
                    <td className="text-xs font-bold text-ink-muted">{hora}</td>
                    {canchas.map((c) => {
                      const turno = turnosPorCancha[c.id]?.find((t) => t.horaInicio.slice(0, 5) === hora);
                      if (!turno) return <td key={c.id} />;
                      return (
                        <td key={c.id}>
                          <button
                            type="button"
                            disabled={turno.estado !== 'disponible'}
                            onClick={() => turno.estado === 'disponible' && setModal({ canchaId: c.id, turno })}
                            title={turno.motivoBloqueo ?? undefined}
                            className={`flex h-11 w-full flex-col items-start justify-center rounded-lg border px-2 text-left ${ESTADO_ESTILO[turno.estado]}`}
                          >
                            <span className="text-[11px] font-bold leading-tight">
                              {turno.estado === 'disponible'
                                ? 'Libre'
                                : turno.estado === 'reservado'
                                  ? 'Reservado'
                                  : 'Bloqueado'}
                            </span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <BloqueoModal
          contexto={`${hoy} a las ${modal.turno.horaInicio.slice(0, 5)}`}
          motivo={motivo}
          onMotivoChange={setMotivo}
          onCancelar={() => {
            setModal(null);
            setMotivo('');
          }}
          onConfirmar={confirmarBloqueo}
          accionEnCurso={accionEnCurso}
        />
      )}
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
