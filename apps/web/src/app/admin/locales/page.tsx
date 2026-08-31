'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Local {
  id: string;
  nombre: string;
  direccionTexto: string;
  lat: number;
  lng: number;
  createdAt: string;
}

export default function AdminLocalesPage() {
  const [locales, setLocales] = useState<Local[]>([]);
  const [error, setError] = useState<string | null>(null);

  function cargar() {
    api
      .adminLocalesPendientes()
      .then(setLocales)
      .catch((err: Error) => setError(err.message));
  }

  useEffect(cargar, []);

  async function resolver(id: string, estado: 'aprobado' | 'rechazado') {
    await api.adminResolverAprobacion(id, estado);
    cargar();
  }

  return (
    <main style={{ maxWidth: 640, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Locales pendientes de aprobación</h1>
      <p>
        <a href="/admin/analiticas">Ver analíticas →</a>
      </p>
      {error && <p style={{ color: '#dc2626' }}>{error}</p>}
      {locales.length === 0 && <p>No hay locales pendientes.</p>}
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {locales.map((local) => (
          <li
            key={local.id}
            style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16, marginBottom: 12 }}
          >
            <strong>{local.nombre}</strong>
            <div style={{ color: '#666', fontSize: 14 }}>{local.direccionTexto}</div>
            <div style={{ fontSize: 14 }}>
              lat: {local.lat}, lng: {local.lng}
            </div>
            <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
              <button onClick={() => resolver(local.id, 'aprobado')}>Aprobar</button>
              <button onClick={() => resolver(local.id, 'rechazado')}>Rechazar</button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
