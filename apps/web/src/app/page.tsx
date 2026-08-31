import Link from 'next/link';

const DEPORTES = ['Fútbol 5', 'Fútbol 7', 'Fútbol 11', 'Voleibol'];

export default function HomePage() {
  return (
    <main style={{ fontFamily: 'sans-serif', color: '#111' }}>
      <section
        style={{
          padding: '4rem 1.5rem',
          textAlign: 'center',
          background: 'linear-gradient(180deg, #eef2ff 0%, #ffffff 100%)',
        }}
      >
        <h1 style={{ fontSize: '2.25rem', margin: '0 0 0.75rem' }}>
          Reserva tu cancha en minutos
        </h1>
        <p style={{ fontSize: '1.1rem', color: '#444', maxWidth: 560, margin: '0 auto 1.5rem' }}>
          Busca canchas sintéticas de fútbol y voleibol cerca de ti, elige tu turno y confirma —
          te contactamos por WhatsApp con el local.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          {DEPORTES.map((d) => (
            <span
              key={d}
              style={{
                background: '#fff',
                border: '1px solid #dbeafe',
                borderRadius: 999,
                padding: '4px 14px',
                fontSize: 14,
              }}
            >
              {d}
            </span>
          ))}
        </div>
      </section>

      <section style={{ maxWidth: 720, margin: '0 auto', padding: '2.5rem 1.5rem' }}>
        <h2 style={{ fontSize: '1.25rem' }}>¿Tienes un local deportivo?</h2>
        <p style={{ color: '#444' }}>
          Publica tus canchas, define tarifas diurnas y nocturnas, y administra tus reservas desde
          un solo panel.
        </p>
        <Link
          href="/login"
          style={{
            display: 'inline-block',
            marginTop: 8,
            padding: '10px 20px',
            background: '#1d4ed8',
            color: '#fff',
            borderRadius: 8,
            textDecoration: 'none',
          }}
        >
          Ingresar como propietario o administrador
        </Link>
      </section>

      <footer style={{ textAlign: 'center', padding: '2rem', color: '#888', fontSize: 13 }}>
        SpotBook — la app para Jugadores está disponible en iOS y Android.
      </footer>
    </main>
  );
}
