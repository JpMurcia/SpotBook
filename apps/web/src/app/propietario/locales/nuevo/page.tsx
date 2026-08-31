'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

const SERVICIOS_DISPONIBLES = ['iluminacion_nocturna', 'parqueadero', 'vestidores', 'cafeteria', 'wifi'];
const DEPORTES = ['futbol_5', 'futbol_7', 'futbol_11', 'voleibol'];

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

  async function guardarServicios() {
    if (!localId) return;
    await api.actualizarServicios(localId, servicios);
    setMensaje('Servicios guardados.');
  }

  async function agregarFoto() {
    if (!localId || !fotoUrl) return;
    await api.agregarFoto(localId, fotoUrl);
    setFotoUrl('');
    setMensaje('Foto agregada.');
  }

  async function crearCancha(e: FormEvent) {
    e.preventDefault();
    if (!localId) return;
    await api.crearCancha(localId, {
      tipoDeporte,
      tarifaDiurna: Number(tarifaDiurna),
      tarifaNocturna: Number(tarifaNocturna),
    });
    setMensaje('Cancha creada. Puedes agregar otra o terminar.');
    setTarifaDiurna('');
    setTarifaNocturna('');
  }

  if (paso === 'datos') {
    return (
      <main style={{ maxWidth: 480, margin: '2rem auto', fontFamily: 'sans-serif' }}>
        <h1>Nuevo local</h1>
        <form onSubmit={crearLocal} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input placeholder="Nombre del local" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
          <input
            placeholder="Dirección"
            value={direccionTexto}
            onChange={(e) => setDireccionTexto(e.target.value)}
            required
          />
          <input placeholder="Latitud" value={lat} onChange={(e) => setLat(e.target.value)} required />
          <input placeholder="Longitud" value={lng} onChange={(e) => setLng(e.target.value)} required />
          {error && <p style={{ color: '#dc2626' }}>{error}</p>}
          <button type="submit">Crear local</button>
        </form>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 480, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>{nombre}</h1>
      <p style={{ color: '#666' }}>
        Local creado en estado <strong>pendiente</strong>. Ahora agrega servicios, fotos y canchas.
      </p>
      {mensaje && <p style={{ color: '#16a34a' }}>{mensaje}</p>}

      <section style={{ marginTop: 24 }}>
        <h2>Servicios</h2>
        {SERVICIOS_DISPONIBLES.map((s) => (
          <label key={s} style={{ display: 'block' }}>
            <input type="checkbox" checked={servicios.includes(s)} onChange={() => toggleServicio(s)} />
            {' ' + s}
          </label>
        ))}
        <button type="button" onClick={guardarServicios}>
          Guardar servicios
        </button>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Fotos</h2>
        <input placeholder="URL de la foto" value={fotoUrl} onChange={(e) => setFotoUrl(e.target.value)} />
        <button type="button" onClick={agregarFoto}>
          Agregar foto
        </button>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Canchas</h2>
        <form onSubmit={crearCancha} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <select value={tipoDeporte} onChange={(e) => setTipoDeporte(e.target.value)}>
            {DEPORTES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <input
            placeholder="Tarifa diurna"
            value={tarifaDiurna}
            onChange={(e) => setTarifaDiurna(e.target.value)}
            required
          />
          <input
            placeholder="Tarifa nocturna"
            value={tarifaNocturna}
            onChange={(e) => setTarifaNocturna(e.target.value)}
            required
          />
          <button type="submit">Agregar cancha</button>
        </form>
      </section>

      <button style={{ marginTop: 24 }} onClick={() => router.push('/propietario/locales')}>
        Terminar
      </button>
    </main>
  );
}
