import { Flame, Mountain, Sparkles } from 'lucide-react'

import useGameStore from '../../store/useGameStore'
import { GAME_CONFIG } from '../../data/gameConfig'

/**
 * Barra de cifras del juego (racha, XP y nivel), arriba del camino (el inicio).
 * Antes mostraba vidas siempre llenas, pero las vidas son por lección y fuera de
 * una lección ese número no significaba nada.
 */
export default function StatsChips({ dark = false, className = '' }) {
  const { xp, streak } = useGameStore()
  const level = Math.floor(xp / GAME_CONFIG.xp.perLevel) + 1
  const sep = dark ? 'bg-white/15' : 'bg-hairline'
  return (
    <div
      className={`flex items-center gap-2 rounded-2xl border px-3 py-2 ${
        dark ? 'border-white/12 bg-white/10 text-white' : 'border-hairline bg-white text-ink shadow-[0_3px_0_var(--hairline)]'
      } ${className}`}
    >
      <Chip icon={Flame} value={streak} iconClass={streak > 0 ? 'fill-ember text-ember' : dark ? 'text-white/45' : 'text-ink-faint'} label={`Racha de ${streak} días`} />
      <span className={`h-4 w-px ${sep}`} />
      <Chip icon={Sparkles} value={xp} iconClass="text-brand-gold" label={`${xp} XP`} tutorial="progreso" />
      <span className={`h-4 w-px ${sep}`} />
      <Chip icon={Mountain} value={level} iconClass={dark ? 'text-brand-mint' : 'text-brand-pine'} label={`Nivel ${level}`} tutorial="progreso" />
    </div>
  )
}

function Chip({ icon: Icon, value, iconClass, label, tutorial }) {
  return (
    <span className="flex items-center gap-1" aria-label={label} title={label} data-tutorial={tutorial}>
      <Icon className={`h-4 w-4 ${iconClass}`} strokeWidth={2.5} />
      <span className="text-sm font-black tabular-nums">{value}</span>
    </span>
  )
}
