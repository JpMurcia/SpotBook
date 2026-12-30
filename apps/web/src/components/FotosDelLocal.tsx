'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';

interface Foto {
  id: string;
  url: string;
}

export default function FotosDelLocal({ localId }: { localId: string }) {
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [url, setUrl] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => setFotos(await api.fotosLocal(localId)), [localId]);

  useEffect(() => {
    cargar().catch((err: Error) => setError(err.message));
  }, [cargar]);

  async function escribir(accion: () => Promise<unknown>, exito: string) {
    setOcupado(true);
    setMensaje(null);
    setError(null);
    try {
      await accion();
      await cargar();
      setMensaje(exito);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron actualizar las fotos');
    } finally {
      setOcupado(false);
    }
  }

  function agregar(e: FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    escribir(async () => {
      await api.agregarFoto(localId, url.trim());
      setUrl('');
    }, 'Foto agregada.');
  }

  function eliminar(foto: Foto) {
    if (!window.confirm('¿Eliminar esta foto del local?')) return;
    escribir(() => api.eliminarFoto(localId, foto.id), 'Foto eliminada.');
  }

  return (
    <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="font-semibold text-slate-900">Fotos</h2>
      {fotos.length === 0 && <p className="mt-2 text-sm text-ink-muted">Este local todavía no tiene fotos.</p>}
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {fotos.map((foto, i) => (
          <li key={foto.id} className="flex flex-col gap-1">
            <img src={foto.url} alt={`Foto ${i + 1}`} className="h-28 w-full rounded-lg bg-slate-100 object-cover" />
            <button
              type="button"
              onClick={() => eliminar(foto)}
              disabled={ocupado}
              aria-label={`Eliminar foto ${i + 1}`}
              className="py-2 text-sm font-medium text-red-600 hover:underline disabled:opacity-60"
            >
              Eliminar
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={agregar} className="mt-3 flex items-end gap-2">
        <label className="flex flex-1 flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">
          URL de la foto
          <input
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
          />
        </label>
        <button
          type="submit"
          disabled={ocupado}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 disabled:opacity-60"
        >
          Agregar foto
        </button>
      </form>
      {mensaje && <p role="status" className="mt-2 text-sm font-medium text-brand-dark">{mensaje}</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </section>
  );
}
