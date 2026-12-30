'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import FotosDelLocal from '@/components/FotosDelLocal';
import ServiciosDelLocal from '@/components/ServiciosDelLocal';

interface LocalPropio {
  id: string;
  nombre: string;
  direccionTexto: string;
  lat: number;
  lng: number;
  ciudad: string | null;
  whatsappDirecto: string | null;
  correoContacto: string | null;
  instagram: string | null;
  facebook: string | null;
}

const inputClass =
  'rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand';
const labelClass = 'text-xs font-semibold uppercase tracking-wide text-ink-muted';
const buttonClass =
  'rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white disabled:opacity-60';
const buttonSecondaryClass =
  'rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300';

export default function EditarLocalPage() {
  const params = useParams<{ id: string }>();
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [encontrado, setEncontrado] = useState(false);
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [mensaje, setMensaje] = useState<string | null>(null);

  const [nombre, setNombre] = useState('');
  const [direccionTexto, setDireccionTexto] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [whatsappDirecto, setWhatsappDirecto] = useState('');
  const [correoContacto, setCorreoContacto] = useState('');
  const [instagram, setInstagram] = useState('');
  const [facebook, setFacebook] = useState('');

  useEffect(() => {
    api
      .misLocales()
      .then((locales) => {
        const local = (locales as LocalPropio[]).find((l) => l.id === params.id);
        if (!local) {
          setError('Local no encontrado entre tus locales.');
          return;
        }
        setEncontrado(true);
        setLat(String(local.lat));
        setLng(String(local.lng));
        setNombre(local.nombre);
        setDireccionTexto(local.direccionTexto);
        setCiudad(local.ciudad ?? '');
        setWhatsappDirecto(local.whatsappDirecto ?? '');
        setCorreoContacto(local.correoContacto ?? '');
        setInstagram(local.instagram ?? '');
        setFacebook(local.facebook ?? '');
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, [params.id]);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMensaje(null);
    const latitud = Number(lat);
    const longitud = Number(lng);
    if (!lat.trim() || !(Math.abs(latitud) <= 90) || !lng.trim() || !(Math.abs(longitud) <= 180)) {
      setError('Revisa la ubicación: latitud entre -90 y 90, longitud entre -180 y 180 (con punto decimal).');
      return;
    }
    setGuardando(true);
    try {
      await api.actualizarLocal(params.id, {
        nombre,
        direccionTexto,
        lat: latitud,
        lng: longitud,
        ciudad: ciudad.trim() || undefined,
        whatsappDirecto: whatsappDirecto.trim() || undefined,
        correoContacto: correoContacto.trim() || undefined,
        instagram: instagram.trim() || undefined,
        facebook: facebook.trim() || undefined,
      });
      setMensaje('Cambios guardados.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el local');
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) return <p className="text-sm text-ink-muted">Cargando...</p>;
  if (!encontrado) return <p className="text-sm text-red-600">{error}</p>;

  return (
    <div className="mx-auto max-w-lg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-slate-900">Gestión del local</h1>
        <Link
          href={`/local/${params.id}`}
          target="_blank"
          className={buttonSecondaryClass}
        >
          Vista previa pública
        </Link>
      </div>
      <p className="mt-1 text-sm text-ink-muted">
        Esta información se muestra a los jugadores en la página pública del local.
      </p>

      <form onSubmit={guardar} className="mt-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Nombre del complejo</span>
          <input className={inputClass} value={nombre} onChange={(e) => setNombre(e.target.value)} required />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Dirección</span>
          <input
            className={inputClass}
            value={direccionTexto}
            onChange={(e) => setDireccionTexto(e.target.value)}
            required
          />
        </label>
        <div className="flex gap-3">
          <label className="flex min-w-0 flex-1 flex-col gap-1">
            <span className={labelClass}>Latitud</span>
            <input className={`${inputClass} w-full`} inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} />
          </label>
          <label className="flex min-w-0 flex-1 flex-col gap-1">
            <span className={labelClass}>Longitud</span>
            <input className={`${inputClass} w-full`} inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} />
          </label>
        </div>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Ciudad</span>
          <input
            className={inputClass}
            value={ciudad}
            onChange={(e) => setCiudad(e.target.value)}
            placeholder="Florencia, Caquetá"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>WhatsApp directo</span>
          <input
            className={inputClass}
            value={whatsappDirecto}
            onChange={(e) => setWhatsappDirecto(e.target.value)}
            placeholder="+57 300 000 0000"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Correo de contacto</span>
          <input
            className={inputClass}
            type="email"
            value={correoContacto}
            onChange={(e) => setCorreoContacto(e.target.value)}
            placeholder="reservas@tulocal.co"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Instagram</span>
          <input
            className={inputClass}
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            placeholder="@tulocal"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Facebook</span>
          <input
            className={inputClass}
            value={facebook}
            onChange={(e) => setFacebook(e.target.value)}
            placeholder="/tulocal"
          />
        </label>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {mensaje && <p role="status" className="text-sm font-medium text-brand-dark">{mensaje}</p>}
        <button type="submit" disabled={guardando} className={buttonClass}>
          {guardando ? 'Guardando...' : 'Guardar cambios'}
        </button>
      </form>

      <ServiciosDelLocal localId={params.id} />
      <FotosDelLocal localId={params.id} />
    </div>
  );
}
