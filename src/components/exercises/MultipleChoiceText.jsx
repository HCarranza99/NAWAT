import { useState } from 'react'
import { CheckCircle2, Volume2, XCircle } from 'lucide-react'

import { useTextToSpeech, isTtsSafe } from '../../hooks/useTextToSpeech'
import AveEnElHueco from '../ui/AveEnElHueco'
import AudioPendingButton from '../ui/AudioPendingButton'
import WordHint from '../ui/WordHint'

const optionBase =
  'option-3d group min-h-[68px] px-4 py-3 text-base leading-snug'

export default function MultipleChoiceText({ item, onCorrect, onWrong }) {
  const [selected, setSelected] = useState(null)
  const { speak, isSpeaking, isSupported } = useTextToSpeech(item.pronunciationText || item.nahuat_word)
  const ttsSafe = isTtsSafe(item.nahuat_word)

  const handleSelect = (option) => {
    if (selected) return
    setSelected(option)
    if (option.correct) {
      onCorrect()
    } else {
      onWrong()
    }
  }

  const getOptionClass = (option) => {
    if (!selected) return optionBase
    if (option.correct) return `${optionBase} is-correct animate-bounce-in`
    if (option.id === selected.id) return `${optionBase} is-wrong animate-shake`
    return `${optionBase} is-dimmed`
  }

  const getOptionIcon = (option) => {
    if (!selected) return null
    if (option.correct) return <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-pine" />
    if (option.id === selected.id) return <XCircle className="h-5 w-5 shrink-0 text-wrong-ink" />
    return null
  }

  return (
    <div className="flex flex-1 flex-col">
      <p className="exercise-instruction">{item.instruction || '¿Qué significa en español?'}</p>

      <AveEnElHueco />

      <section className="mb-5 mt-4 rounded-lg border border-hairline bg-white p-5 text-center shadow-[0_12px_32px_rgba(37,48,42,0.06)]">
        <div className="word-with-speaker">
          <h2 className="word-nahuat text-ink">
            <WordHint word={item.nahuat_word} translation={item.spanish_translation} />
          </h2>
          {isSupported && (ttsSafe ? (
            <div className="flex gap-2">
              <button
                className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-edge bg-white text-brand-pine shadow-sm transition hover:bg-pine-wash active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${isSpeaking ? 'animate-pulse-speak' : ''}`}
                onClick={() => speak(false)}
                disabled={isSpeaking}
                aria-label="Escuchar pronunciación normal"
                title="Escuchar pronunciación normal"
              >
                <Volume2 className="h-5 w-5" />
              </button>
              <button
                className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-edge bg-gold-wash text-ember shadow-sm transition hover:bg-gold-wash-strong active:scale-95 disabled:cursor-not-allowed disabled:opacity-60`}
                onClick={() => speak(true)}
                disabled={isSpeaking}
                aria-label="Escuchar pronunciación lenta"
                title="Escuchar pronunciación lenta (despacio)"
              >
                <span className="text-lg">🐢</span>
              </button>
            </div>
          ) : (
            <AudioPendingButton />
          ))}
        </div>
        {item.pronunciation && (
          <span className="word-pronunciation">/{item.pronunciation}/</span>
        )}
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {item.options.map((option) => (
          <button
            key={option.id}
            className={getOptionClass(option)}
            onClick={() => handleSelect(option)}
            disabled={!!selected}
          >
            <span className="flex items-center justify-between gap-3">
              <span>{option.text}</span>
              {getOptionIcon(option)}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
