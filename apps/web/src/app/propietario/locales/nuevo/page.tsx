'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { DEPORTE_LABEL, ERROR_TARIFA, SERVICIO_LABEL, leerTarifa } from '@/lib/formato';

const SERVICIOS_DISPONIBLES = Object.keys(SERVICIO_LABEL);
const DEPORTES = Object.keys(DEPORTE_LABEL);

const inputClass =
  'rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand';
const buttonClass =
  'rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white disabled:opacity-60';
const buttonSecondaryClass =
  'rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300';

export default function NuevoLocalPage() {
  const router = useRouter();
  const [paso, setPaso] = useState<'datos' | 'detalles'>('datos');
  const [localId, setLocalId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [nombre, setNombre] = useState('');
  const [direccionTexto, setDireccionTexto] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');

  const [servicios, setServicios] = useState<string[]>([]);
  const [fotoUrl, setFotoUrl] = useState('');
  const [tipoDeporte, setTipoDeporte] = useState(DEPORTES[0]);
  const [tarifaDiurna, setTarifaDiurna] = useState('');
  const [tarifaNocturna, setTarifaNocturna] = useState('');
  const [mensaje, setMensaje] = useState<string | null>(null);

  async function crearLocal(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const local = await api.crearLocal({
        nombre,
        direccionTexto,
        lat: Number(lat),
        lng: Number(lng),
      });
      setLocalId(local.id);
      setPaso('detalles');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear el local');
    }
  }

  function toggleServicio(s: string) {
    setServicios((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  }

  /** Ejecuta una escritura mostrando su error en vez de dejarlo sin capturar. */
  async function intentar(accion: () => Promise<void>) {
    setError(null);
    setMensaje(null);
    try {
      await accion();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    }
  }

  async function guardarServicios() {
    if (!localId) return;
    await intentar(async () => {
      await api.actualizarServicios(localId, servicios);
      setMensaje('Servicios guardados.');
    });
  }

  async function agregarFoto() {
    if (!localId || !fotoUrl) return;
    await intentar(async () => {
      await api.agregarFoto(localId, fotoUrl);
      setFotoUrl('');
      setMensaje('Foto agregada.');
    });
  }

  async function crearCancha(e: FormEvent) {
    e.preventDefault();
    if (!localId) return;
    const diurna = leerTarifa(tarifaDiurna);
    const nocturna = leerTarifa(tarifaNocturna);
    if (diurna === null || nocturna === null) {
      setMensaje(null);
      setError(ERROR_TARIFA);
      return;
    }
    await intentar(async () => {
      await api.crearCancha(localId, { tipoDeporte, tarifaDiurna: diurna, tarifaNocturna: nocturna });
      setMensaje('Cancha creada. Puedes agregar otra o terminar.');
      setTarifaDiurna('');
      setTarifaNocturna('');
    });
  }

  if (paso === 'datos') {
    return (
      <div className="mx-auto max-w-md">
        <h1 className="text-2xl font-bold text-slate-900">Nuevo local</h1>
        <form
          onSubmit={crearLocal}
          className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <input
            className={inputClass}
            placeholder="Nombre del local"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
          />
          <input
            className={inputClass}
            placeholder="Dirección"
            value={direccionTexto}
            onChange={(e) => setDireccionTexto(e.target.value)}
            required
          />
          <div className="flex gap-3">
            <input
              className={`${inputClass} w-full`}
              placeholder="Latitud"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              required
            />
            <input
              className={`${inputClass} w-full`}
              placeholder="Longitud"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              required
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" className={buttonClass}>
            Crear local
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold text-slate-900">{nombre}</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Local creado en estado <strong>pendiente</strong>. Ahora agrega servicios, fotos y canchas.
      </p>
      {mensaje && <p className="mt-3 text-sm font-medium text-brand-dark">{mensaje}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Servicios</h2>
        <div className="mt-3 flex flex-col gap-2">
          {SERVICIOS_DISPONIBLES.map((s) => (
            <label key={s} className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand"
                checked={servicios.includes(s)}
                onChange={() => toggleServicio(s)}
              />
              {SERVICIO_LABEL[s]}
            </label>
          ))}
        </div>
        <button type="button" onClick={guardarServicios} className={`${buttonSecondaryClass} mt-4`}>
          Guardar servicios
        </button>
      </section>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Fotos</h2>
        <div className="mt-3 flex gap-2">
          <input
            className={`${inputClass} flex-1`}
            placeholder="URL de la foto"
            value={fotoUrl}
            onChange={(e) => setFotoUrl(e.target.value)}
          />
          <button type="button" onClick={agregarFoto} className={buttonSecondaryClass}>
            Agregar
          </button>
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Canchas</h2>
        <form onSubmit={crearCancha} className="mt-3 flex flex-col gap-3">
          <select className={inputClass} value={tipoDeporte} onChange={(e) => setTipoDeporte(e.target.value)}>
            {DEPORTES.map((d) => (
              <option key={d} value={d}>
                {DEPORTE_LABEL[d]}
              </option>
            ))}
          </select>
          <div className="flex gap-3">
            <input
              className={`${inputClass} w-full`}
              placeholder="Tarifa diurna"
              value={tarifaDiurna}
              onChange={(e) => setTarifaDiurna(e.target.value)}
              required
            />
            <input
              className={`${inputClass} w-full`}
              placeholder="Tarifa nocturna"
              value={tarifaNocturna}
              onChange={(e) => setTarifaNocturna(e.target.value)}
              required
            />
          </div>
          <button type="submit" className={buttonClass}>
            Agregar cancha
          </button>
        </form>
      </section>

      <button onClick={() => router.push('/propietario/locales')} className={`${buttonSecondaryClass} mt-6 w-full`}>
        Terminar
      </button>
    </div>
  );
}
