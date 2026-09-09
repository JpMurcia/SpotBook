'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { BloqueoModal } from '@/components/BloqueoModal';
import { GenerarTurnosForm } from '@/components/GenerarTurnosForm';

interface Turno {
  id: string;
  horaInicio: string;
  duracionMinutos: number;
  estado: 'disponible' | 'reservado' | 'bloqueado';
  motivoBloqueo: string | null;
}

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

      <div className="mt-6">
        <GenerarTurnosForm
          onGenerar={async (input) => {
            await api.generarTurnos(params.canchaId, { fecha, ...input });
            cargarTurnos();
          }}
        />
      </div>

      {cargando && <p className="mt-6 text-sm text-ink-muted">Cargando...</p>}

      {!cargando && turnos.length === 0 && (
        <p className="mt-6 text-sm text-ink-muted">
          No hay turnos configurados para esta fecha — usa &ldquo;Ampliar agenda&rdquo; arriba para crearlos.
        </p>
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
        <BloqueoModal
          contexto={`${fecha} a las ${turnoModal.horaInicio.slice(0, 5)}`}
          motivo={motivo}
          onMotivoChange={setMotivo}
          onCancelar={() => {
            setTurnoModal(null);
            setMotivo('');
          }}
          onConfirmar={confirmarBloqueo}
          accionEnCurso={accionEnCurso}
        />
      )}
    </div>
  );
}
