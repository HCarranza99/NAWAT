/**
 * Barra de avance de la lección. Se rellena con un rebote y un brillo que la
 * recorre; con racha de 3 o más aciertos seguidos se vuelve dorada.
 */
export default function ProgressBar({ value, hot = false }) {
  const pct = Math.min(100, Math.max(0, Math.round(value * 100)))
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className="relative h-3 flex-1 overflow-hidden rounded-full bg-track shadow-[inset_0_1px_2px_rgba(16,47,41,0.12)]"
    >
      <div
        className={`progress-fill relative h-full overflow-hidden rounded-full ${hot ? 'bg-brand-gold' : 'bg-brand-pine'}`}
        style={{ width: `${Math.max(pct, pct > 0 ? 6 : 0)}%` }}
      >
        <span className="absolute inset-x-1.5 top-[2px] h-[35%] rounded-full bg-white/40" />
        <span className="progress-shine absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
      </div>
    </div>
  )
}
