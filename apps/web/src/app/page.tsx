import Link from 'next/link';

const DEPORTES = ['Fútbol 5', 'Fútbol 7', 'Fútbol 11', 'Voleibol', 'Pádel'];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white">
      <section className="bg-gradient-to-b from-surface-light to-white px-6 py-16 text-center sm:py-24">
        <span className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-4 py-1 text-sm font-medium text-brand-dark">
          <span className="h-2 w-2 rounded-full bg-brand" />
          Tu cancha, a un toque
        </span>
        <h1 className="mx-auto mt-4 max-w-2xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Reserva tu cancha en minutos
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">
          Busca canchas sintéticas de fútbol, voleibol y pádel cerca de ti, elige tu turno y
          confirma — te contactamos por WhatsApp con el local.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {DEPORTES.map((d) => (
            <span
              key={d}
              className="rounded-full border border-brand/30 bg-white px-4 py-1 text-sm font-medium text-slate-700"
            >
              {d}
            </span>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-2xl px-6 py-12">
        <div className="rounded-2xl bg-surface-dark px-8 py-10 text-center shadow-lg sm:text-left">
          <h2 className="text-xl font-semibold text-white">¿Tienes un local deportivo?</h2>
          <p className="mt-2 text-ink-subtle">
            Publica tus canchas, define tarifas diurnas y nocturnas, y administra tus
            reservas desde un solo panel.
          </p>
          <Link
            href="/registro"
            className="mt-6 mr-3 inline-block rounded-lg bg-brand px-6 py-3 font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white"
          >
            Registrar mi local
          </Link>
          <Link
            href="/login"
            className="mt-3 inline-block rounded-lg border border-white/20 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/10"
          >
            Ingresar como propietario o administrador
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-100 px-6 py-8 text-center text-sm text-slate-400">
        SpotBook — la app para Jugadores está disponible en iOS y Android.
      </footer>
    </main>
  );
}
