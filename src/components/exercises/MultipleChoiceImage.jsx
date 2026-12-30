import { useState } from 'react'
import { CheckCircle2, Volume2, XCircle } from 'lucide-react'
import { useTextToSpeech, isTtsSafe } from '../../hooks/useTextToSpeech'
import AudioPendingButton from '../ui/AudioPendingButton'

const optionBase =
  'option-3d group min-h-[74px] px-4 py-4 text-sm leading-snug'

export default function MultipleChoiceImage({ item, onCorrect, onWrong }) {
  const [selected, setSelected] = useState(null)
  
  // TTS para la palabra correcta de la imagen (se reproduce al acertar)
  const { speak, isSpeaking, isSupported } = useTextToSpeech(item.pronunciationText || item.nahuat_word)
  const ttsSafe = isTtsSafe(item.nahuat_word)

  const handleSelect = (option) => {
    if (selected) return
    setSelected(option)
    if (option.correct) {
      onCorrect()
      // Hablar la palabra correcta al seleccionar para reforzar aprendizaje auditivo
      // (solo si el TTS puede reproducirla de forma fiable; ver isTtsSafe)
      if (ttsSafe) {
        setTimeout(() => {
          speak(false)
        }, 100)
      }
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
      <p className="exercise-instruction">{item.instruction || '¿Cómo se dice esta imagen en Náhuat?'}</p>

      {/* Contenedor central premium de la imagen 3D */}
      <section className="my-5 flex flex-col items-center justify-center rounded-2xl border border-hairline bg-surface-raise p-5 shadow-inner">
        <div className="relative flex min-h-[170px] w-full items-center justify-center overflow-hidden">
          <img
            src={item.image_url}
            alt="Ilustración del ejercicio"
            className="max-h-[160px] w-auto object-contain drop-shadow-[0_8px_20px_rgba(0,0,0,0.12)] transition-transform duration-300 hover:scale-105"
          />
        </div>
        
        {/* Si ya respondió correcto, mostrar botón de pronunciación y texto del IPA */}
        {selected?.correct && (
          <div className="mt-4 flex items-center gap-3 rounded-lg border border-correct/20 bg-white px-4 py-2 shadow-xs animate-fade-in">
            <span className="text-sm font-black text-brand-forest">{item.nahuat_word}</span>
            {item.pronunciation && (
              <span className="text-xs font-semibold text-ink-muted">/{item.pronunciation}/</span>
            )}
            {isSupported && (ttsSafe ? (
              <button
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md border border-edge bg-white text-brand-pine transition hover:bg-pine-wash active:scale-95 disabled:cursor-not-allowed ${isSpeaking ? 'animate-pulse' : ''}`}
                onClick={() => speak(false)}
                disabled={isSpeaking}
                aria-label="Escuchar pronunciación"
                title="Escuchar pronunciación"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            ) : (
              <AudioPendingButton className="h-8 w-8" iconClassName="h-4 w-4" />
            ))}
          </div>
        )}
      </section>

      {/* Opciones de respuesta en Náhuat */}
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
