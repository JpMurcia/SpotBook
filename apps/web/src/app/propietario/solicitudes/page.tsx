'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Solicitud {
  id: string;
  reservaId: string;
  estado: string;
  motivo: string | null;
  createdAt: string;
}

export default function SolicitudesCancelacionPage() {
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [error, setError] = useState<string | null>(null);

  function cargar() {
    api
      .solicitudesCancelacion('pendiente')
      .then(setSolicitudes)
      .catch((err: Error) => setError(err.message));
  }

  useEffect(cargar, []);

  async function resolver(id: string, estado: 'aprobada' | 'rechazada') {
    await api.resolverSolicitud(id, estado);
    cargar();
  }

  return (
    <main style={{ maxWidth: 640, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Solicitudes de cancelación pendientes</h1>
      {error && <p style={{ color: '#dc2626' }}>{error}</p>}
      {solicitudes.length === 0 && <p>No hay solicitudes pendientes.</p>}
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {solicitudes.map((s) => (
          <li key={s.id} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16, marginBottom: 12 }}>
            <div>Reserva: {s.reservaId}</div>
            <div style={{ color: '#666', fontSize: 14 }}>Motivo: {s.motivo ?? '(sin motivo)'}</div>
            <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
              <button onClick={() => resolver(s.id, 'aprobada')}>Aprobar (libera el turno)</button>
              <button onClick={() => resolver(s.id, 'rechazada')}>Rechazar</button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
