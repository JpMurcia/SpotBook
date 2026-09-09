'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { BloqueoModal } from '@/components/BloqueoModal';
import { GenerarTurnosForm } from '@/components/GenerarTurnosForm';

export interface CanchaAgenda {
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

type BloquearInput = { fecha: string; horaInicio: string; duracionMinutos: number; motivo?: string };
type GenerarInput = { fecha: string; horaInicio: string; horaFin: string; duracionMinutos: number };

/** Agenda de canchas × horas para una fecha, con bloqueo/liberación de turnos y ampliación de la
 * agenda (rango horario configurable) — compartida entre el panel Propietario (solo lo propio) y
 * el panel SuperAdmin (cualquier propietario), que solo difieren en qué función de red usan. */
export function AgendaGrid({
  canchas,
  fecha,
  onBloquear,
  onLiberar,
  onGenerar,
}: {
  canchas: CanchaAgenda[];
  fecha: string;
  onBloquear: (canchaId: string, input: BloquearInput) => Promise<unknown>;
  onLiberar: (canchaId: string, turnoId: string) => Promise<unknown>;
  onGenerar?: (canchaId: string, input: GenerarInput) => Promise<unknown>;
}) {
  const [turnosPorCancha, setTurnosPorCancha] = useState<Record<string, TurnoAgenda[]>>({});
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<{ canchaId: string; turno: TurnoAgenda } | null>(null);
  const [motivo, setMotivo] = useState('');
  const [accionEnCurso, setAccionEnCurso] = useState(false);
  const [canchaGenerar, setCanchaGenerar] = useState(canchas[0]?.id ?? '');

  const idsCanchas = canchas.map((c) => c.id).join(',');

  function cargar() {
    if (canchas.length === 0) {
      setTurnosPorCancha({});
      setCargando(false);
      return;
    }
    setCargando(true);
    Promise.all(
      canchas.map((c) => api.turnosPorCancha(c.id, fecha).then((t) => [c.id, t as TurnoAgenda[]] as const)),
    )
      .then((entradas) => setTurnosPorCancha(Object.fromEntries(entradas)))
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }

  useEffect(cargar, [idsCanchas, fecha]);

  const horas = Array.from(
    new Set(Object.values(turnosPorCancha).flatMap((ts) => ts.map((t) => t.horaInicio.slice(0, 5)))),
  ).sort();

  async function confirmarBloqueo() {
    if (!modal) return;
    setAccionEnCurso(true);
    try {
      await onBloquear(modal.canchaId, {
        fecha,
        horaInicio: modal.turno.horaInicio.slice(0, 5),
        duracionMinutos: modal.turno.duracionMinutos,
        motivo: motivo || undefined,
      });
      setModal(null);
      setMotivo('');
      cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo bloquear el turno');
    } finally {
      setAccionEnCurso(false);
    }
  }

  async function liberar(canchaId: string, turnoId: string) {
    setAccionEnCurso(true);
    try {
      await onLiberar(canchaId, turnoId);
      cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo liberar el turno');
    } finally {
      setAccionEnCurso(false);
    }
  }

  return (
    <div>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {onGenerar && canchas.length > 0 && (
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-semibold text-ink-muted" htmlFor="canchaGenerar">
              Cancha
            </label>
            <select
              id="canchaGenerar"
              value={canchaGenerar}
              onChange={(e) => setCanchaGenerar(e.target.value)}
              className="mt-1 rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
            >
              {canchas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.localNombre} · {DEPORTE_LABEL[c.tipoDeporte] ?? c.tipoDeporte}
                </option>
              ))}
            </select>
          </div>
          <GenerarTurnosForm
            onGenerar={async (input) => {
              await onGenerar(canchaGenerar, { fecha, ...input });
              cargar();
            }}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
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

      {cargando && <p className="mt-4 text-sm text-ink-muted">Cargando agenda...</p>}
      {!cargando && canchas.length === 0 && (
        <p className="mt-4 text-sm text-ink-muted">No hay canchas registradas.</p>
      )}
      {!cargando && canchas.length > 0 && horas.length === 0 && (
        <p className="mt-4 text-sm text-ink-muted">
          No hay turnos configurados para esta fecha{onGenerar ? ' — usa "Ampliar agenda" para crearlos.' : '.'}
        </p>
      )}

      {!cargando && horas.length > 0 && (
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
                          disabled={turno.estado === 'reservado' || accionEnCurso}
                          onClick={() => {
                            if (turno.estado === 'disponible') setModal({ canchaId: c.id, turno });
                            else if (turno.estado === 'bloqueado') liberar(c.id, turno.id);
                          }}
                          title={
                            turno.estado === 'bloqueado'
                              ? `${turno.motivoBloqueo ?? 'Bloqueado'} — clic para liberar`
                              : undefined
                          }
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

      {modal && (
        <BloqueoModal
          contexto={`${fecha} a las ${modal.turno.horaInicio.slice(0, 5)}`}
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
