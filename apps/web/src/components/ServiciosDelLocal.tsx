'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { SERVICIO_LABEL } from '@/lib/formato';

export default function ServiciosDelLocal({ localId }: { localId: string }) {
  // null hasta leer los actuales: guardar antes reemplazaría la lista por una vacía.
  const [servicios, setServicios] = useState<string[] | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .serviciosLocal(localId)
      .then(setServicios)
      .catch((err: Error) => setError(err.message));
  }, [localId]);

  function alternar(servicio: string) {
    setMensaje(null);
    setServicios((prev) =>
      prev!.includes(servicio) ? prev!.filter((s) => s !== servicio) : [...prev!, servicio],
    );
  }

  async function guardar() {
    if (!servicios) return;
    setGuardando(true);
    setError(null);
    try {
      await api.actualizarServicios(localId, servicios);
      setMensaje('Servicios guardados.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron guardar los servicios');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="font-semibold text-slate-900">Servicios</h2>
      {servicios && (
        <>
          <div className="mt-3 flex flex-col">
            {Object.entries(SERVICIO_LABEL).map(([valor, etiqueta]) => (
              <label key={valor} className="flex cursor-pointer items-center gap-2 py-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 accent-brand"
                  checked={servicios.includes(valor)}
                  onChange={() => alternar(valor)}
                />
                {etiqueta}
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={guardar}
            disabled={guardando}
            className="mt-3 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white disabled:opacity-60"
          >
            {guardando ? 'Guardando...' : 'Guardar servicios'}
          </button>
        </>
      )}
      {mensaje && <p role="status" className="mt-2 text-sm font-medium text-brand-dark">{mensaje}</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </section>
  );
}
