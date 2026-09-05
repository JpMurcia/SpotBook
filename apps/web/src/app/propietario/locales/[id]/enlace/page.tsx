'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import QRCode from 'qrcode';
import { api } from '@/lib/api';

const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL ?? 'http://localhost:3000';

export default function EnlaceLocalPage() {
  const params = useParams<{ id: string }>();
  const [enlace, setEnlace] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [metricas, setMetricas] = useState<{ visitas30d: number; reservasAtribuidas30d: number } | null>(
    null,
  );
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setEnlace(`${WEB_URL}/local/${params.id}`);
  }, [params.id]);

  useEffect(() => {
    api
      .metricasEnlace(params.id)
      .then(setMetricas)
      .catch(() => setMetricas({ visitas30d: 0, reservasAtribuidas30d: 0 }));
  }, [params.id]);

  useEffect(() => {
    if (!enlace || !canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, enlace, { width: 240, margin: 1 }).catch(() => {});
  }, [enlace]);

  async function copiar() {
    await navigator.clipboard.writeText(enlace);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  function descargarQrPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `spotbook-qr-${params.id}.png`;
    a.click();
  }

  async function descargarQrSvg() {
    const svg = await QRCode.toString(enlace, { type: 'svg', margin: 1 });
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spotbook-qr-${params.id}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function compartirWhatsapp() {
    const mensaje = `Mira los horarios en vivo de mi local en SpotBook: ${enlace}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(mensaje)}`, '_blank', 'noreferrer');
  }

  async function compartirInstagram() {
    await navigator.clipboard.writeText(enlace);
    window.open('https://instagram.com', '_blank', 'noreferrer');
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold text-slate-900">Enlace y QR</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Comparte este enlace en tu bio de Instagram, en un estado de WhatsApp o en una publicación.
      </p>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Enlace público</h2>
        <div className="mt-3 flex gap-2">
          <input
            readOnly
            value={enlace}
            className="flex-1 truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
          />
          <button
            type="button"
            onClick={copiar}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white"
          >
            {copiado ? 'Copiado' : 'Copiar'}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={compartirWhatsapp}
            className="rounded-lg border border-brand/30 bg-brand/10 px-4 py-2 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand/20"
          >
            Compartir por WhatsApp
          </button>
          <button
            type="button"
            onClick={compartirInstagram}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300"
          >
            Compartir por Instagram
          </button>
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Código QR</h2>
        <canvas ref={canvasRef} className="mt-3 rounded-lg border border-slate-100" />
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={descargarQrPng}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300"
          >
            Descargar PNG
          </button>
          <button
            type="button"
            onClick={descargarQrSvg}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300"
          >
            Descargar SVG
          </button>
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Desempeño (últimos 30 días)</h2>
        {!metricas ? (
          <p className="mt-3 text-sm text-ink-muted">Cargando...</p>
        ) : metricas.visitas30d === 0 && metricas.reservasAtribuidas30d === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">
            Todavía no hay visitas registradas para este enlace.
          </p>
        ) : (
          <dl className="mt-3 grid grid-cols-2 gap-4">
            <div>
              <dt className="text-xs text-ink-muted">Visitas</dt>
              <dd className="text-2xl font-bold text-slate-900">{metricas.visitas30d}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Reservas atribuidas</dt>
              <dd className="text-2xl font-bold text-slate-900">{metricas.reservasAtribuidas30d}</dd>
            </div>
          </dl>
        )}
      </section>
    </div>
  );
}
