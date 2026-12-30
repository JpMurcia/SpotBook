'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { turnoYaPaso, describirCancha } from '@/lib/formato';

interface DetalleLocal {
  id: string;
  nombre: string;
  direccionTexto: string;
  ciudad: string | null;
  correoContacto: string | null;
  instagram: string | null;
  facebook: string | null;
  fotos: { id: string; url: string; orden: number }[];
  servicios: string[];
  canchas: { id: string; tipoDeporte: string; tarifaDiurna: string; tarifaNocturna: string; canchaNombre: string; nombre: string | null; superficie: string | null; dimensiones: string | null }[];
  whatsappContacto: string;
}

interface TurnoPublico {
  id: string;
  horaInicio: string;
  duracionMinutos: number;
  estado: string;
}

function fechaHoyBogota(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

const DEPORTE_LABEL: Record<string, string> = {
  futbol_5: 'Fútbol 5',
  futbol_7: 'Fútbol 7',
  futbol_11: 'Fútbol 11',
  voleibol: 'Voleibol',
  padel: 'Pádel',
};

const SERVICIO_LABEL: Record<string, string> = {
  iluminacion_nocturna: 'Iluminación nocturna',
  parqueadero: 'Parqueadero',
  vestidores: 'Vestidores',
  cafeteria: 'Cafetería',
  wifi: 'WiFi',
};

export default function LocalPublicoPage({ params }: { params: { id: string } }) {
  const [local, setLocal] = useState<DetalleLocal | null>(null);
  const [turnosPorCancha, setTurnosPorCancha] = useState<Record<string, TurnoPublico[]>>({});
  const [cargando, setCargando] = useState(true);
  const [noEncontrado, setNoEncontrado] = useState(false);

  useEffect(() => {
    api
      .detalleLocalPublico(params.id)
      .then(async (detalle) => {
        setLocal(detalle);
        const hoy = fechaHoyBogota();
        const entradas = await Promise.all(
          detalle.canchas.map(async (cancha) => {
            try {
              const turnos = await api.turnosPublicosPorCancha(cancha.id, hoy);
              return [cancha.id, turnos] as const;
            } catch {
              return [cancha.id, [] as TurnoPublico[]] as const;
            }
          }),
        );
        setTurnosPorCancha(Object.fromEntries(entradas));
      })
      .catch(() => setNoEncontrado(true))
      .finally(() => setCargando(false));
  }, [params.id]);

  useEffect(() => {
    // Fire-and-forget: si falla, no debe afectar el render de la página (mismo criterio que
    // las notificaciones de WhatsApp, Principio IX).
    api.registrarVisita(params.id).catch(() => {});
  }, [params.id]);

  if (cargando) {
    return (
      <div className="mx-auto flex min-h-screen max-w-2xl items-center justify-center px-6">
        <p className="text-sm text-slate-500">Cargando...</p>
      </div>
    );
  }

  if (noEncontrado || !local) {
    return (
      <div className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-2 px-6 text-center">
        <h1 className="text-xl font-bold text-slate-900">Local no encontrado</h1>
        <p className="text-sm text-slate-500">
          Este enlace no corresponde a un local disponible en SpotBook.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-light">
      <header className="bg-surface-dark px-6 py-4">
        <span className="text-lg font-bold text-white">SpotBook</span>
      </header>

      <div className="mx-auto max-w-2xl px-6 py-8">
        <h1 className="text-2xl font-bold text-slate-900">{local.nombre}</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {local.direccionTexto}
          {local.ciudad ? ` · ${local.ciudad}` : ''}
        </p>

        {(local.instagram || local.facebook || local.correoContacto) && (
          <div className="mt-3 flex flex-wrap gap-3 text-sm text-ink-muted">
            {local.instagram && <span>📷 {local.instagram}</span>}
            {local.facebook && <span>👍 {local.facebook}</span>}
            {local.correoContacto && <span>✉️ {local.correoContacto}</span>}
          </div>
        )}

        {local.fotos.length > 0 && (
          <div className="mt-4 flex gap-2 overflow-x-auto">
            {local.fotos.map((foto) => (
              <img
                key={foto.id}
                src={foto.url}
                alt={local.nombre}
                className="h-32 w-48 flex-shrink-0 rounded-lg object-cover"
              />
            ))}
          </div>
        )}

        {local.servicios.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {local.servicios.map((s) => (
              <span
                key={s}
                className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand-dark"
              >
                {SERVICIO_LABEL[s] ?? s}
              </span>
            ))}
          </div>
        )}

        <a
          href={local.whatsappContacto}
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white"
        >
          Contactar por WhatsApp
        </a>

        <h2 className="mt-8 text-lg font-semibold text-slate-900">Horarios de hoy</h2>
        {local.canchas.length === 0 && (
          <p className="mt-3 text-sm text-ink-muted">
            Este local todavía no tiene canchas registradas.
          </p>
        )}
        <div className="mt-3 flex flex-col gap-4">
          {local.canchas.map((cancha) => {
            const turnos = turnosPorCancha[cancha.id] ?? [];
            const disponibles = turnos.filter(
              (t) => t.estado === 'disponible' && !turnoYaPaso(fechaHoyBogota(), t.horaInicio),
            );
            return (
              <div key={cancha.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <strong className="text-slate-900">{cancha.canchaNombre}</strong>
                {cancha.nombre && (
                  <span className="ml-2 text-xs text-ink-muted">{DEPORTE_LABEL[cancha.tipoDeporte]}</span>
                )}
                {describirCancha(cancha) && (
                  <p className="text-xs text-ink-muted">{describirCancha(cancha)}</p>
                )}
                {disponibles.length === 0 ? (
                  <p className="mt-2 text-sm text-ink-muted">Sin horarios disponibles hoy.</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {disponibles.map((t) => (
                      <span
                        key={t.id}
                        className="rounded-lg border border-brand/30 bg-brand/5 px-3 py-1 text-sm text-brand-dark"
                      >
                        {t.horaInicio.slice(0, 5)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
