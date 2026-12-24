import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Award, BookOpen, Heart, Sparkles, X } from 'lucide-react'
import FocoTutorial from './FocoTutorial'
import LivesBar from './LivesBar'
import TorogozAnimado from './TorogozAnimado'
import { GAME_CONFIG } from '../../data/gameConfig'

export default function MascotTutorial({ onClose }) {
  const [step, setStep] = useState(0)
  const tarjetaRef = useRef(null)

  const steps = [
    {
      // Decía "¡Yek peykan!" para "bienvenido". Esa forma no existe en el
      // diccionario: cero coincidencias. «Padiush» sí (p.160), y agradecerle a
      // alguien que llegó dice lo mismo con una palabra que sí se usa.
      title: '¡Padiush! (¡Gracias por venir!)',
      text: 'Soy tu guía en este hermoso viaje de aprendizaje. Juntos rescataremos y mantendremos viva la lengua Náhuat de nuestros ancestros en El Salvador.',
      gesto: 'saludar',
      emotion: 'greeting',
      icon: Sparkles,
      iconColor: 'text-brand-gold',
    },
    {
      title: 'Tus Vidas y Práctica',
      text: `Comienzas con ${GAME_CONFIG.lives.max} vidas. Si te equivocas en un ejercicio, perderás una. ¡Pero no te preocupes! Si te quedas sin vidas, podrás tomar una Práctica Correctiva Rápida para recuperar vidas de inmediato sin esperar horas.`,
      // Las vidas son de cada lección y en el inicio no hay dónde señalarlas:
      // se muestran en la tarjeta, igual que se verán al jugar.
      vidas: true,
      gesto: 'casi',
      emotion: 'explaining',
      icon: Heart,
      iconColor: 'text-heart',
    },
    {
      title: 'Nivel y Progreso',
      text: 'Aquí verás tu nivel actual y tu XP (puntos de experiencia) acumulados. Responde correctamente para acumular XP y desbloquear insignias y estrellas de honor.',
      objetivo: 'progreso',
      borde: 'border-brand-gold',
      gesto: 'celebrar',
      emotion: 'achievement',
      icon: Award,
      iconColor: 'text-brand-gold',
    },
    {
      title: 'Tu Próxima Lección',
      text: '¡Esta es tu meta de hoy! Toca la lección activa para iniciar tu aprendizaje con flashcards, audios nativos y retos interactivos. ¡Disfruta el proceso!',
      objetivo: 'leccion',
      borde: 'border-brand-mint',
      gesto: 'feliz',
      emotion: 'happy',
      icon: BookOpen,
      iconColor: 'text-brand-pine',
    },
  ]

  const currentStep = steps[step]
  const Icon = currentStep.icon

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep((s) => s + 1)
    } else {
      onClose()
    }
  }

  return (
    <div className={`fixed inset-0 z-[100] flex flex-col items-center justify-end p-5 ${
      // Con algo señalado, la sombra la pone el foco: el desenfoque lo taparía.
      currentStep.objetivo ? '' : 'bg-black/60 backdrop-blur-xs'
    }`}>
      {currentStep.objetivo && (
        <FocoTutorial
          key={currentStep.objetivo}
          objetivo={currentStep.objetivo}
          borde={currentStep.borde}
          tarjetaRef={tarjetaRef}
        />
      )}

      {/* Tarjeta del Diálogo del Avatar */}
      <motion.div
        ref={tarjetaRef}
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 100 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative z-20 w-full max-w-[440px] rounded-2xl border border-white/20 bg-white/95 p-6 shadow-[0_24px_60px_rgba(0,0,0,0.3)] backdrop-blur-md"
      >
        {/* Botón de cerrar */}
        <button
          className="absolute top-5 right-5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-white text-ink-muted shadow-sm transition active:scale-90"
          onClick={onClose}
          aria-label="Cerrar tutorial"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        {/* Contenedor del Avatar y Título */}
        <div className="flex flex-col items-center">
          <div className="relative -mt-20 mb-3 flex justify-center">
            <div className="absolute inset-0 -z-10 h-36 w-36 scale-110 rounded-full bg-gradient-to-tr from-brand-forest/10 to-brand-mint/40 blur-lg animate-pulse" />
            <TorogozAnimado gesto={currentStep.gesto} emotion={currentStep.emotion} size={150} />
          </div>

          <div className="flex items-center gap-2">
            <Icon className={`h-5 w-5 ${currentStep.iconColor}`} />
            <h2 className="text-xl font-black text-brand-forest">{currentStep.title}</h2>
          </div>

          {currentStep.vidas && (
            <div className="mt-3">
              <LivesBar lives={GAME_CONFIG.lives.max} max={GAME_CONFIG.lives.max} />
            </div>
          )}

          <p className="mt-3.5 text-center text-sm font-semibold leading-relaxed text-[#5f6b63] min-h-[72px]">
            {currentStep.text}
          </p>
        </div>

        {/* Indicadores de progreso (dots) y botón de avanzar */}
        <div className="mt-6 flex items-center justify-between gap-4">
          <div className="flex gap-2">
            {steps.map((_, idx) => (
              <div
                key={idx}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  idx === step ? 'w-6 bg-brand-pine' : 'w-2.5 bg-hairline'
                }`}
              />
            ))}
          </div>

          <button
            className="btn-3d btn-3d-primary w-auto px-6 py-3 text-sm"
            onClick={handleNext}
          >
            {step === steps.length - 1 ? '¡Comenzar!' : 'Siguiente'}
          </button>
        </div>
      </motion.div>
    </div>
  )
}
