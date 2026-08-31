'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

interface Local {
  id: string;
  nombre: string;
  direccionTexto: string;
  estadoAprobacion: string;
  lat: number;
  lng: number;
}

const ESTADO_LABEL: Record<string, string> = {
  pendiente: 'Pendiente de aprobación',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
};

export default function MisLocalesPage() {
  const [locales, setLocales] = useState<Local[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    api
      .misLocales()
      .then(setLocales)
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  return (
    <main style={{ maxWidth: 640, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Mis locales</h1>
        <Link href="/propietario/locales/nuevo">+ Nuevo local</Link>
      </div>
      <p>
        <Link href="/propietario/solicitudes">Ver solicitudes de cancelación →</Link>
      </p>

      {cargando && <p>Cargando...</p>}
      {error && <p style={{ color: '#dc2626' }}>{error}</p>}

      {!cargando && locales.length === 0 && <p>Todavía no tienes locales registrados.</p>}

      <ul style={{ listStyle: 'none', padding: 0 }}>
        {locales.map((local) => (
          <li
            key={local.id}
            style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16, marginBottom: 12 }}
          >
            <strong>{local.nombre}</strong>
            <div style={{ color: '#666', fontSize: 14 }}>{local.direccionTexto}</div>
            <div style={{ fontSize: 14 }}>Estado: {ESTADO_LABEL[local.estadoAprobacion] ?? local.estadoAprobacion}</div>
          </li>
        ))}
      </ul>
    </main>
  );
}
