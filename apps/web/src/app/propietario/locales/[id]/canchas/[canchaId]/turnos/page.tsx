'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';

interface Turno {
  id: string;
  horaInicio: string;
  duracionMinutos: number;
  estado: 'disponible' | 'reservado' | 'bloqueado';
  motivoBloqueo: string | null;
}

const MOTIVOS_SUGERIDOS = ['Mantenimiento', 'Reserva presencial', 'Uso personal'];

const ESTADO_ESTILO: Record<Turno['estado'], string> = {
  disponible: 'border-brand/30 bg-brand/5 text-brand-dark hover:bg-brand/10 cursor-pointer',
  reservado: 'border-slate-300 bg-slate-100 text-slate-600',
  bloqueado: 'border-amber-300 bg-amber-50 text-amber-700',
};

const ESTADO_LABEL: Record<Turno['estado'], string> = {
  disponible: 'Disponible',
  reservado: 'Reservado',
  bloqueado: 'Bloqueado',
};

function fechaHoyBogota(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

export default function TurnosDeCanchaPage() {
  const params = useParams<{ id: string; canchaId: string }>();
  const [fecha, setFecha] = useState(fechaHoyBogota());
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [turnoModal, setTurnoModal] = useState<Turno | null>(null);
  const [motivo, setMotivo] = useState('');
  const [accionEnCurso, setAccionEnCurso] = useState(false);

  function cargarTurnos() {
    setCargando(true);
    api
      .turnosPorCancha(params.canchaId, fecha)
      .then((data) => setTurnos(data as Turno[]))
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }

  useEffect(() => {
    cargarTurnos();
  }, [params.canchaId, fecha]);

  async function confirmarBloqueo() {
    if (!turnoModal) return;
    setAccionEnCurso(true);
    setError(null);
    try {
      await api.bloquearTurno(params.canchaId, {
        fecha,
        horaInicio: turnoModal.horaInicio.slice(0, 5),
        duracionMinutos: turnoModal.duracionMinutos,
        motivo: motivo || undefined,
      });
      setTurnoModal(null);
      setMotivo('');
      cargarTurnos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo bloquear el turno');
    } finally {
      setAccionEnCurso(false);
    }
  }

  async function liberar(turno: Turno) {
    setAccionEnCurso(true);
    setError(null);
    try {
      await api.liberarTurno(params.canchaId, turno.id);
      cargarTurnos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo liberar el turno');
    } finally {
      setAccionEnCurso(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Turnos de la cancha</h1>
      <div className="mt-4 flex items-center gap-3">
        <label className="text-sm text-ink-muted" htmlFor="fecha">
          Fecha
        </label>
        <input
          id="fecha"
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
        />
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {cargando && <p className="mt-6 text-sm text-ink-muted">Cargando...</p>}

      {!cargando && turnos.length === 0 && (
        <p className="mt-6 text-sm text-ink-muted">No hay turnos configurados para esta fecha.</p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        {turnos.map((turno) => (
          <div
            key={turno.id}
            className={`flex flex-col items-start rounded-lg border px-4 py-2 text-sm ${ESTADO_ESTILO[turno.estado]}`}
            title={turno.motivoBloqueo ?? undefined}
            onClick={() => turno.estado === 'disponible' && setTurnoModal(turno)}
          >
            <span className="font-semibold">{turno.horaInicio.slice(0, 5)}</span>
            <span className="text-xs">{ESTADO_LABEL[turno.estado]}</span>
            {turno.estado === 'bloqueado' && (
              <>
                {turno.motivoBloqueo && <span className="text-xs italic">{turno.motivoBloqueo}</span>}
                <button
                  type="button"
                  disabled={accionEnCurso}
                  onClick={(e) => {
                    e.stopPropagation();
                    liberar(turno);
                  }}
                  className="mt-1 text-xs font-semibold text-amber-800 underline disabled:opacity-60"
                >
                  Liberar
                </button>
              </>
            )}
          </div>
        ))}
      </div>

      {turnoModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">
            <h2 className="text-lg font-bold text-slate-900">Bloquear horario manualmente</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {fecha} a las {turnoModal.horaInicio.slice(0, 5)}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {MOTIVOS_SUGERIDOS.map((sugerido) => (
                <button
                  key={sugerido}
                  type="button"
                  onClick={() => setMotivo(sugerido)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    motivo === sugerido
                      ? 'border-brand bg-brand/10 text-brand-dark'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {sugerido}
                </button>
              ))}
            </div>

            <input
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Motivo (opcional)"
              className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
            />

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setTurnoModal(null);
                  setMotivo('');
                }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={accionEnCurso}
                onClick={confirmarBloqueo}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white disabled:opacity-60"
              >
                Bloquear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
