import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Flame, RotateCcw } from 'lucide-react'

import useGameStore from '../../store/useGameStore'
import TorogozAnimado from '../ui/TorogozAnimado'
import { textoDeUltimaSesion } from '../../lib/ultimaSesion'
import { buildItemsByKey, reviewStats } from '../../lib/srs'
import { useSections } from '../../hooks/useSections'

/**
 * Meta de hoy, encima del camino: una lección al día, que es lo mismo que
 * mantiene viva la racha. No guarda nada nuevo: "hecha" sale de lastPlayedDate,
 * que ya marcan las lecciones y el repaso.
 */
export default function MetaDelDia({ greeting, pausa = false }) {
  const navigate = useNavigate()
  const sections = useSections()
  const { streak, lastPlayedDate, srs } = useGameStore()

  const hecha = textoDeUltimaSesion(lastPlayedDate) === 'hoy'
  const itemsByKey = useMemo(() => buildItemsByKey(sections), [sections])
  const { seen: repasoVisto, due: repasoPendiente } = reviewStats(itemsByKey, srs)

  const titulo = hecha ? 'Meta de hoy cumplida' : 'Meta de hoy: 1 lección'
  const detalle = hecha
    ? `Tu racha va en ${streak} ${streak === 1 ? 'día' : 'días'}. ¡Mañana otra!`
    : streak > 0
      ? `Haz una lección para que tu racha de ${streak} ${streak === 1 ? 'día' : 'días'} siga.`
      : 'Una lección al día enciende tu racha.'

  return (
    <section
      data-testid="meta-del-dia"
      data-hecha={hecha ? 'true' : 'false'}
      className={`flex items-center gap-3 rounded-2xl border-2 p-3 ${
        hecha ? 'border-correct/40 bg-correct-wash shadow-[0_4px_0_var(--correct-pale)]' : 'border-gold-line bg-gold-wash shadow-[0_4px_0_var(--gold-line)]'
      }`}
    >
      <div className="relative shrink-0">
        {/* Sin la lección hecha solo espera: quien saluda es el del camino. */}
        <TorogozAnimado gesto={hecha ? 'feliz' : 'reposo'} emotion={hecha ? 'happy' : 'greeting'} size={56} pausa={pausa} />
        <span className={`absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white ${
          hecha ? 'bg-correct text-white' : 'bg-ember text-white'
        }`}>
          {hecha ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <Flame className="h-3.5 w-3.5 fill-white/40" />}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        {greeting?.nahuat && (
          <p className="truncate text-2xs font-black uppercase tracking-[0.12em] text-brand-pine">
            {greeting.nahuat} <span className="font-bold normal-case tracking-normal text-ink-muted">· {greeting.spanish}</span>
          </p>
        )}
        <p className="mt-0.5 text-base font-black leading-tight text-ink">{titulo}</p>
        <p className="mt-0.5 text-xs font-semibold leading-snug text-ink-muted">{detalle}</p>
      </div>

      {repasoVisto > 0 && (
        <button
          type="button"
          onClick={() => navigate('/review')}
          className="btn-3d btn-3d-soft w-auto shrink-0 rounded-xl px-3 py-2 text-xs"
          aria-label={repasoPendiente > 0 ? `Repasar ${repasoPendiente} palabras` : 'Repasar'}
        >
          <RotateCcw className="h-4 w-4" />
          {repasoPendiente > 0 ? repasoPendiente : 'Repaso'}
        </button>
      )}
    </section>
  )
}
