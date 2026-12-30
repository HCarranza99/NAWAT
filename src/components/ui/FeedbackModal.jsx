import { ArrowRight, CheckCircle2, Flame, HeartCrack, Sparkles, XCircle } from 'lucide-react'
import TorogozAnimado from './TorogozAnimado'

/**
 * Frase de ejemplo bajo el veredicto: muestra la palabra USADA de verdad, en el
 * momento de máxima atención. Viene del diccionario a través del ejercicio (ver
 * exampleOf en src/lib/exerciseEngine.js), nunca se inventa.
 */
function ExampleUsage({ sentence, translation }) {
  // En la lección de sonidos el ejemplo es una palabra sola (Kw → "Kwawit"), no
  // una frase; "Así se usa" sonaría raro ahí.
  const isPhrase = /\s/.test(sentence.trim())

  return (
    <div className="mt-3 rounded-2xl border border-edge bg-white/70 px-3.5 py-2.5">
      <p className="text-2xs font-black uppercase tracking-[0.14em] text-ink-faint">
        {isPhrase ? 'Así se usa' : 'Ejemplo'}
      </p>
      <p className="mt-1 text-sm font-black leading-snug text-ink">{sentence}</p>
      {translation && (
        <p className="mt-0.5 text-xs font-semibold leading-snug text-ink-muted">
          {translation}
        </p>
      )}
    </div>
  )
}

export default function FeedbackModal({
  type,
  panelRef,
  correctAnswer,
  onContinue,
  noLives = false,
  exampleSentence = null,
  exampleTranslation = null,
  praise = '¡Correcto!',
  xpGained = 0,
  combo = 0,
}) {
  const isCorrect = type === 'correct'
  const showNoLives = noLives && !isCorrect

  const tone = isCorrect
    ? {
        icon: CheckCircle2,
        title: praise,
        text: combo >= 3 ? `${combo} seguidas. ¡Vas con todo!` : 'Muy bien. Sigamos con la siguiente.',
        mascot: combo >= 3 ? 'celebrate' : 'happy',
        // Cada tres seguidas festeja en grande; entre medio alterna salto, guiño y baile.
        gesto: combo > 0 && combo % 3 === 0 ? 'celebrar' : 'feliz',
        panel: 'border-correct/35 bg-correct-wash',
        iconWrap: 'bg-correct-pale text-brand-pine',
        button: 'btn-3d-primary',
      }
    : showNoLives
      ? {
          icon: HeartCrack,
          title: 'Sin vidas',
          text: 'No pasa nada: puedes reintentar la lección al instante.',
          mascot: 'tired',
          gesto: 'casi',
          panel: 'border-wrong/30 bg-wrong-wash',
          iconWrap: 'bg-wrong-pale text-wrong-ink',
          button: 'btn-3d-danger',
        }
      : {
          icon: XCircle,
          // Antes el título decía "Respuesta correcta" en el panel de ERROR, y se
          // leía como si hubiera acertado. Ahora el título dice que falló, con
          // calma, y la respuesta va debajo con su etiqueta.
          title: 'Casi…',
          label: 'La respuesta era',
          text: correctAnswer,
          mascot: 'sad',
          gesto: 'casi',
          panel: 'border-wrong/30 bg-wrong-wash',
          iconWrap: 'bg-wrong-pale text-wrong-ink',
          button: 'btn-3d-danger',
        }

  const Icon = tone.icon

  return (
    <div ref={panelRef} className="fixed bottom-0 left-1/2 z-50 w-full max-w-[480px] -translate-x-1/2 px-4 pb-4">
      <div className={`animate-feedback-slide-up rounded-2xl border p-4 shadow-[0_-2px_0_rgba(255,255,255,0.6)_inset,0_24px_60px_rgba(37,48,42,0.28)] ${tone.panel}`}>
        <div className="flex items-start gap-3">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tone.iconWrap}`}>
            <Icon className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-black leading-tight text-ink">{tone.title}</p>
              {isCorrect && xpGained > 0 && (
                <span className="animate-pop-in inline-flex items-center gap-1 rounded-full bg-brand-gold px-2 py-0.5 text-xs font-black text-brand-forest shadow-[0_2px_0_var(--brand-gold-deep)]">
                  <Sparkles className="h-3 w-3" /> +{xpGained} XP
                </span>
              )}
              {isCorrect && combo >= 3 && (
                <span className="animate-pop-in inline-flex items-center gap-1 rounded-full bg-ember px-2 py-0.5 text-xs font-black text-white">
                  <Flame className="h-3 w-3" /> ×{combo}
                </span>
              )}
            </div>
            {tone.label && (
              <p className="mt-1 text-2xs font-black uppercase tracking-[0.14em] text-wrong-ink/80">{tone.label}</p>
            )}
            <p className={`mt-1 leading-snug ${tone.label ? 'text-base font-black text-ink' : 'text-sm font-semibold text-ink-soft'}`}>{tone.text}</p>
          </div>
          <div className="-mt-7 -mr-1 shrink-0 drop-shadow-[0_8px_16px_rgba(37,48,42,0.18)]">
            <TorogozAnimado gesto={tone.gesto} emotion={tone.mascot} size={82} />
          </div>
        </div>

        {/* No se muestra cuando se quedó sin vidas: ahí el foco es salir, no aprender. */}
        {exampleSentence && !showNoLives && (
          <ExampleUsage sentence={exampleSentence} translation={exampleTranslation} />
        )}

        <button
          className={`btn-3d mt-4 py-3.5 ${tone.button}`}
          onClick={onContinue}
        >
          {showNoLives ? 'Ver mi resultado' : 'Continuar'}
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  )
}
