import { useState, useEffect, useRef } from 'react'
import { CheckCircle2 } from 'lucide-react'

import AveEnElHueco from '../ui/AveEnElHueco'

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5)
}

const matchBase =
  'option-3d rounded-xl px-3 py-3 text-center leading-snug'

export default function Matching({ item, onComplete }) {
  const [nahuatWords] = useState(() => shuffle(item.pairs.map((pair) => pair.nahuat)))
  const [spanishWords] = useState(() => shuffle(item.pairs.map((pair) => pair.spanish)))

  const [selNahuat, setSelNahuat] = useState(null)
  const [selSpanish, setSelSpanish] = useState(null)
  const [matched, setMatched] = useState([])
  const [wrongFlash, setWrongFlash] = useState(false)

  const resolvePair = (nahuat, spanish) => {
    const pair = item.pairs.find((p) => p.nahuat === nahuat)
    if (pair?.spanish === spanish) {
      setMatched((current) => [...current, nahuat])
      setSelNahuat(null)
      setSelSpanish(null)
    } else {
      setSelNahuat(nahuat)
      setSelSpanish(spanish)
      setWrongFlash(true)
      setTimeout(() => {
        setWrongFlash(false)
        setSelNahuat(null)
        setSelSpanish(null)
      }, 750)
    }
  }

  const handleNahuatClick = (word) => {
    if (isMatchedNahuat(word) || wrongFlash) return
    if (selSpanish) {
      resolvePair(word, selSpanish)
    } else {
      setSelNahuat(word)
    }
  }

  const handleSpanishClick = (word) => {
    if (isMatchedSpanish(word) || wrongFlash) return
    if (selNahuat) {
      resolvePair(selNahuat, word)
    } else {
      setSelSpanish(word)
    }
  }

  // Avisa UNA sola vez al terminar. Antes, si el padre se volvía a pintar
  // (por ejemplo al mostrar el panel de acierto), el efecto se repetía con el
  // nuevo onComplete y la lección festejaba en bucle.
  const avisado = useRef(false)
  useEffect(() => {
    if (matched.length === item.pairs.length && !avisado.current) {
      avisado.current = true
      setTimeout(onComplete, 500)
    }
  }, [matched, item.pairs.length, onComplete])

  const isMatchedNahuat = (word) => matched.includes(word)
  const isMatchedSpanish = (word) =>
    matched.some((m) => item.pairs.find((pair) => pair.nahuat === m)?.spanish === word)

  const tone = (selected, done, wrong) => {
    if (done) return 'is-correct opacity-75'
    if (wrong) return 'is-wrong animate-shake'
    if (selected) return 'is-selected'
    return ''
  }

  // Con pocos pares sobra alto: fichas más grandes, más fáciles de tocar.
  const talla = item.pairs.length <= 4 ? 'min-h-[72px] text-base' : 'min-h-[56px] text-sm'

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <p className="exercise-instruction">{item.instruction}</p>
        <p className="mt-1 text-sm font-medium text-ink-muted">Selecciona una palabra de cada columna para formar pares.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2.5">
          <p className="text-2xs font-black uppercase tracking-[0.14em] text-ink-muted">{item.left_label || 'Náhuat'}</p>
          {nahuatWords.map((word) => (
            <button
              key={word}
              className={`${matchBase} ${talla} ${tone(
                selNahuat === word,
                isMatchedNahuat(word),
                wrongFlash && selNahuat === word,
              )}`}
              onClick={() => handleNahuatClick(word)}
              disabled={isMatchedNahuat(word)}
            >
              {word}
            </button>
          ))}
        </div>
        <div className="space-y-2.5">
          <p className="text-2xs font-black uppercase tracking-[0.14em] text-ink-muted">{item.right_label || 'Español'}</p>
          {spanishWords.map((word) => (
            <button
              key={word}
              className={`${matchBase} ${talla} ${tone(
                selSpanish === word,
                isMatchedSpanish(word),
                wrongFlash && selSpanish === word,
              )}`}
              onClick={() => handleSpanishClick(word)}
              disabled={isMatchedSpanish(word)}
            >
              {word}
            </button>
          ))}
        </div>
      </div>

      <AveEnElHueco />

      <div className="flex shrink-0 items-center justify-between rounded-lg border border-hairline bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-brand-pine" />
          <p className="text-sm font-black text-ink">{matched.length}/{item.pairs.length} pares encontrados</p>
        </div>
        <div className="h-2 w-20 overflow-hidden rounded-full bg-muted-wash">
          <div
            className="h-full rounded-full bg-brand-pine transition-[width] duration-300"
            style={{ width: `${(matched.length / item.pairs.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  )
}
