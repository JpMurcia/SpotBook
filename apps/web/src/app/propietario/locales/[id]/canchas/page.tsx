'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { DEPORTE_LABEL, ERROR_TARIFA, SUPERFICIE_LABEL, leerTarifa } from '@/lib/formato';

interface Cancha {
  id: string;
  tipoDeporte: string;
  tarifaDiurna: string;
  tarifaNocturna: string;
  canchaNombre: string;
  nombre: string | null;
  superficie: string | null;
  dimensiones: string | null;
}

const inputClass =
  'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand';
const labelClass = 'flex flex-1 flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-ink-muted';
const buttonClass =
  'rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white disabled:opacity-60';

function CampoTarifa({
  etiqueta,
  valor,
  onChange,
  conError,
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  conError: boolean;
}) {
  return (
    <label className={labelClass}>
      {etiqueta}
      <input
        className={inputClass}
        inputMode="numeric"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={conError && leerTarifa(valor) === null}
      />
      {conError && leerTarifa(valor) === null && (
        <span role="alert" className="font-normal normal-case tracking-normal text-red-600">
          {ERROR_TARIFA}
        </span>
      )}
    </label>
  );
}

interface Datos {
  nombre: string;
  superficie: string;
  dimensiones: string;
}

const DATOS_VACIOS: Datos = { nombre: '', superficie: '', dimensiones: '' };

/** Lo que se envía: en blanco significa "sin dato". */
const aEnvio = (d: Datos) => ({
  nombre: d.nombre.trim() || null,
  superficie: d.superficie || null,
  dimensiones: d.dimensiones.trim() || null,
});

function CamposDatos({ datos, onChange }: { datos: Datos; onChange: (d: Datos) => void }) {
  return (
    <div className="flex w-full flex-wrap items-start gap-3">
      <label className={labelClass}>
        Nombre
        <input
          className={inputClass}
          maxLength={60}
          placeholder="Opcional, p. ej. Sintética #2"
          value={datos.nombre}
          onChange={(e) => onChange({ ...datos, nombre: e.target.value })}
        />
      </label>
      <label className={labelClass}>
        Superficie
        <select
          className={inputClass}
          value={datos.superficie}
          onChange={(e) => onChange({ ...datos, superficie: e.target.value })}
        >
          <option value="">Sin indicar</option>
          {Object.entries(SUPERFICIE_LABEL).map(([valor, etiqueta]) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Medidas
        <input
          className={inputClass}
          maxLength={40}
          placeholder="p. ej. 40 x 20 m"
          value={datos.dimensiones}
          onChange={(e) => onChange({ ...datos, dimensiones: e.target.value })}
        />
      </label>
    </div>
  );
}

/** Datos y tarifas editables de una cancha existente. */
function TarjetaCancha({
  localId,
  cancha,
  onGuardada,
}: {
  localId: string;
  cancha: Cancha;
  onGuardada: () => Promise<void>;
}) {
  const [datos, setDatos] = useState<Datos>({
    nombre: cancha.nombre ?? '',
    superficie: cancha.superficie ?? '',
    dimensiones: cancha.dimensiones ?? '',
  });
  const [diurna, setDiurna] = useState(String(Number(cancha.tarifaDiurna)));
  const [nocturna, setNocturna] = useState(String(Number(cancha.tarifaNocturna)));
  const [intentado, setIntentado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setIntentado(true);
    setMensaje(null);
    setError(null);
    const tarifaDiurna = leerTarifa(diurna);
    const tarifaNocturna = leerTarifa(nocturna);
    if (tarifaDiurna === null || tarifaNocturna === null) return;
    setGuardando(true);
    try {
      await api.actualizarCancha(cancha.id, { tarifaDiurna, tarifaNocturna, ...aEnvio(datos) });
      await onGuardada();
      setMensaje('Cancha guardada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la cancha');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <strong className="text-slate-900">{cancha.canchaNombre}</strong>
          {cancha.nombre && (
            <span className="ml-2 text-xs text-ink-muted">{DEPORTE_LABEL[cancha.tipoDeporte]}</span>
          )}
        </div>
        <Link
          href={`/propietario/locales/${localId}/canchas/${cancha.id}/turnos`}
          className="text-sm font-medium text-brand-dark hover:underline"
        >
          Ver turnos →
        </Link>
      </div>
      <form onSubmit={guardar} noValidate className="mt-3 flex flex-wrap items-start gap-3">
        <CamposDatos datos={datos} onChange={setDatos} />
        <CampoTarifa etiqueta="Tarifa diurna" valor={diurna} onChange={setDiurna} conError={intentado} />
        <CampoTarifa etiqueta="Tarifa nocturna" valor={nocturna} onChange={setNocturna} conError={intentado} />
        <button type="submit" disabled={guardando} className={`${buttonClass} self-end`}>
          {guardando ? 'Guardando...' : 'Guardar cancha'}
        </button>
      </form>
      {mensaje && <p role="status" className="mt-2 text-sm font-medium text-brand-dark">{mensaje}</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </li>
  );
}

function NuevaCancha({ localId, onCreada }: { localId: string; onCreada: () => Promise<void> }) {
  const [tipoDeporte, setTipoDeporte] = useState('futbol_5');
  const [datos, setDatos] = useState<Datos>(DATOS_VACIOS);
  const [diurna, setDiurna] = useState('');
  const [nocturna, setNocturna] = useState('');
  const [intentado, setIntentado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function crear(e: FormEvent) {
    e.preventDefault();
    setIntentado(true);
    setMensaje(null);
    setError(null);
    const tarifaDiurna = leerTarifa(diurna);
    const tarifaNocturna = leerTarifa(nocturna);
    if (tarifaDiurna === null || tarifaNocturna === null) return;
    setGuardando(true);
    try {
      await api.crearCancha(localId, { tipoDeporte, tarifaDiurna, tarifaNocturna, ...aEnvio(datos) });
      setDatos(DATOS_VACIOS);
      setDiurna('');
      setNocturna('');
      setIntentado(false);
      await onCreada();
      setMensaje('Cancha agregada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo agregar la cancha');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form
      onSubmit={crear}
      noValidate
      aria-label="Agregar cancha"
      className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <h2 className="font-semibold text-slate-900">Agregar cancha</h2>
      <label className={labelClass}>
        Deporte
        <select className={inputClass} value={tipoDeporte} onChange={(e) => setTipoDeporte(e.target.value)}>
          {Object.entries(DEPORTE_LABEL).map(([valor, etiqueta]) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </select>
      </label>
      <CamposDatos datos={datos} onChange={setDatos} />
      <div className="flex flex-wrap items-start gap-3">
        <CampoTarifa etiqueta="Tarifa diurna" valor={diurna} onChange={setDiurna} conError={intentado} />
        <CampoTarifa etiqueta="Tarifa nocturna" valor={nocturna} onChange={setNocturna} conError={intentado} />
      </div>
      <button type="submit" disabled={guardando} className={buttonClass}>
        {guardando ? 'Agregando...' : 'Agregar cancha'}
      </button>
      {mensaje && <p role="status" className="text-sm font-medium text-brand-dark">{mensaje}</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

export default function CanchasDelLocalPage() {
  const params = useParams<{ id: string }>();
  const [canchas, setCanchas] = useState<Cancha[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(
    () =>
      api
        .canchasPorLocal(params.id)
        .then(setCanchas)
        .catch((err: Error) => setError(err.message))
        .finally(() => setCargando(false)),
    [params.id],
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900">Canchas</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Ponle nombre a cada cancha, ajusta sus tarifas (en pesos, sin puntos) o entra a sus turnos.
      </p>

      {cargando && <p className="mt-6 text-sm text-ink-muted">Cargando...</p>}
      {error && <p className="mt-6 text-sm text-red-600">{error}</p>}
      {!cargando && !error && canchas.length === 0 && (
        <p className="mt-6 text-sm text-ink-muted">Este local todavía no tiene canchas registradas.</p>
      )}

      <ul className="mt-6 flex flex-col gap-3">
        {canchas.map((cancha) => (
          <TarjetaCancha key={cancha.id} localId={params.id} cancha={cancha} onGuardada={cargar} />
        ))}
      </ul>

      {!cargando && !error && <NuevaCancha localId={params.id} onCreada={cargar} />}
    </div>
  );
}
