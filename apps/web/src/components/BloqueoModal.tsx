const MOTIVOS_SUGERIDOS = ['Mantenimiento', 'Reserva presencial', 'Uso personal'];

/** Modal de bloqueo manual de turno, compartido entre la vista de turnos de una cancha y la
 * agenda del dashboard (008-paridad-diseno-mockup, US4 — antes vivía duplicado, Principio VI). */
export function BloqueoModal({
  contexto,
  motivo,
  onMotivoChange,
  onCancelar,
  onConfirmar,
  accionEnCurso,
}: {
  contexto: string;
  motivo: string;
  onMotivoChange: (motivo: string) => void;
  onCancelar: () => void;
  onConfirmar: () => void;
  accionEnCurso: boolean;
}) {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">
        <h2 className="text-lg font-bold text-slate-900">Bloquear horario manualmente</h2>
        <p className="mt-1 text-sm text-ink-muted">{contexto}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          {MOTIVOS_SUGERIDOS.map((sugerido) => (
            <button
              key={sugerido}
              type="button"
              onClick={() => onMotivoChange(sugerido)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                motivo === sugerido
                  ? 'border-brand bg-brand/10 text-brand-dark'
                  : 'border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              {sugerido}
            </button>
          ))}
        </div>

        <input
          value={motivo}
          onChange={(e) => onMotivoChange(e.target.value)}
          placeholder="Motivo (opcional)"
          className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
        />

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancelar}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={accionEnCurso}
            onClick={onConfirmar}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-surface-dark transition-colors hover:bg-brand-dark hover:text-white disabled:opacity-60"
          >
            Bloquear
          </button>
        </div>
      </div>
    </div>
  );
}
