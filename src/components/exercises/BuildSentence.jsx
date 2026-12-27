import { useState } from 'react'
import { HelpCircle } from 'lucide-react'

import AveEnElHueco from '../ui/AveEnElHueco'

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5)
}

const tokenBase =
  'option-3d w-auto rounded-xl px-3.5 py-2.5 text-sm disabled:opacity-60'

function BankToken({ token, hint, onAdd }) {
  const [showHint, setShowHint] = useState(false)

  return (
    <div className="relative flex items-center gap-1">
      {showHint && hint && (
        <span className="absolute bottom-[calc(100%+8px)] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md bg-brand-forest px-3 py-2 text-xs font-bold text-white shadow-lg pointer-events-none animate-hint-pop after:absolute after:left-1/2 after:top-full after:-translate-x-1/2 after:border-[6px] after:border-transparent after:border-t-brand-forest after:content-['']">
          {hint}
        </span>
      )}
      <button
        className={tokenBase}
        onClick={() => onAdd(token)}
      >
        {token.w}
      </button>
      {hint && (
        <button
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-edge bg-surface-raise text-brand-pine transition active:scale-95"
          onClick={() => setShowHint((value) => !value)}
          aria-label={`Pista: ${hint}`}
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

export default function BuildSentence({ item, hints = {}, onCorrect, onWrong }) {
  const [bank, setBank] = useState(() =>
    shuffle(item.word_bank.map((word, index) => ({ w: word, key: `bank-${index}` })))
  )
  const [sentence, setSentence] = useState([])
  const [verified, setVerified] = useState(false)
  const [isCorrect, setIsCorrect] = useState(null)

  const addWord = (token) => {
    if (verified) return
    setSentence((current) => [...current, token])
    setBank((current) => current.filter((item) => item.key !== token.key))
  }

  const removeWord = (token) => {
    if (verified) return
    setBank((current) => [...current, token])
    setSentence((current) => current.filter((item) => item.key !== token.key))
  }

  const verify = () => {
    const built = sentence.map((token) => token.w).join(' ')
    const target = item.correct_order.join(' ')
    const correct = built === target
    setIsCorrect(correct)
    setVerified(true)
    if (correct) {
      onCorrect()
    } else {
      onWrong()
    }
  }

  const areaTone = !verified
    ? 'border-hairline bg-white'
    : isCorrect
      ? 'animate-bounce-in border-correct bg-correct-wash'
      : 'animate-shake border-wrong bg-wrong-wash'

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div>
        <p className="exercise-instruction">{item.instruction}</p>
        <p className="mt-3 rounded-lg border border-hairline bg-white px-4 py-3 text-center text-lg font-black italic text-ink-soft shadow-sm">
          "{item.spanish_translation}"
        </p>
      </div>

      <div
        className={`min-h-[106px] rounded-lg border border-dashed p-3 transition-colors ${areaTone}`}
      >
        {sentence.length === 0 ? (
          <span className="flex h-full min-h-[78px] items-center justify-center text-center text-sm font-semibold text-ink-faint">
            Toca las palabras para ordenarlas
          </span>
        ) : (
          <div className="flex flex-wrap gap-2">
            {sentence.map((token) => (
              <button
                key={token.key}
                className={`${tokenBase} is-selected`}
                onClick={() => removeWord(token)}
              >
                {token.w}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-lg border border-hairline bg-surface-raise p-3">
        <p className="mb-3 text-2xs font-black uppercase tracking-[0.14em] text-ink-muted">Banco de palabras</p>
        <div className="flex min-h-[52px] flex-wrap gap-2">
          {bank.map((token) => (
            <BankToken
              key={token.key}
              token={token}
              hint={hints[token.w]}
              onAdd={addWord}
            />
          ))}
        </div>
      </div>

      <AveEnElHueco />

      <button
        className="btn-3d btn-3d-primary shrink-0"
        onClick={verify}
        disabled={sentence.length === 0 || verified}
      >
        Verificar
      </button>
    </div>
  )
}
