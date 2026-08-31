'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Analiticas {
  totalReservas: number;
  localesActivos: number;
  localesPendientes: number;
}

export default function AdminAnaliticasPage() {
  const [datos, setDatos] = useState<Analiticas | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.adminAnaliticas().then(setDatos).catch((err: Error) => setError(err.message));
  }, []);

  return (
    <main style={{ maxWidth: 480, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Analíticas</h1>
      <p>
        <a href="/admin/locales">← Locales pendientes</a>
      </p>
      {error && <p style={{ color: '#dc2626' }}>{error}</p>}
      {datos && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginTop: 16 }}>
          <Stat label="Reservas totales" value={datos.totalReservas} />
          <Stat label="Locales activos" value={datos.localesActivos} />
          <Stat label="Locales pendientes" value={datos.localesPendientes} />
        </div>
      )}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16, textAlign: 'center' }}>
      <div style={{ fontSize: 28, fontWeight: 'bold' }}>{value}</div>
      <div style={{ fontSize: 13, color: '#666' }}>{label}</div>
    </div>
  );
}
