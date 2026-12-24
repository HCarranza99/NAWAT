import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { Clock3, UserRoundPen, X } from 'lucide-react'

import useGameStore, { PHASES } from '../store/useGameStore'
import { INTERVENTION_MS } from '../data/questionnaires'
import { faltanDatosDeRegistro } from '../data/registro'
import { REGISTRO_ACTIVO } from '../data/funciones'
import MascotTutorial from '../components/ui/MascotTutorial'
import TorogozBadge from '../components/ui/TorogozBadge'
import StatsChips from '../components/ui/StatsChips'
import Camino from '../components/mapa/Camino'
import MetaDelDia from '../components/mapa/MetaDelDia'
import TarjetaRetos from '../components/mapa/TarjetaRetos'
import { TOROGOZ_GREETINGS } from '../data/saludos'

function formatClock(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}


function StudyTimerBubble({ msLeft }) {
  const [expanded, setExpanded] = useState(false)
  const minutesLeft = Math.max(1, Math.ceil(msLeft / 60000))

  return (
    <motion.button
      type="button"
      drag
      dragConstraints={{ left: -260, right: 0, top: -560, bottom: 0 }}
      dragElastic={0.08}
      dragMomentum={false}
      whileTap={{ scale: 0.96 }}
      onTap={() => setExpanded((value) => !value)}
      className="fixed bottom-24 right-4 z-40 max-w-[calc(100vw-32px)] touch-none rounded-full border border-brand-mint/40 bg-brand-forest px-3 py-2 text-left text-white shadow-[0_14px_34px_rgba(16,47,41,0.28)] lg:bottom-6"
      aria-label={`Tiempo restante de estudio: ${formatClock(msLeft)}`}
    >
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-mint/18 text-brand-mint">
          <Clock3 className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-2xs font-black uppercase leading-none tracking-[0.14em] text-white/55">
            Estudio 1/3
          </p>
          <p className="mt-1 text-sm font-black leading-none tabular-nums">{formatClock(msLeft)}</p>
        </div>
      </div>
      <AnimatePresence>
        {expanded && (
          <motion.p
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            className="max-w-[220px] overflow-hidden text-xs font-bold leading-snug text-white/80"
          >
            Sigue usando la app por {minutesLeft} min más. Al terminar se abrirá el cuestionario final.
          </motion.p>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

/**
 * Aviso para quien usa la app desde antes de que se pidieran estos datos —o
 * los omitió—. Es la única forma de que se enteren: casi nadie entra a Perfil
 * por su cuenta. Se puede cerrar, y cerrado no vuelve (registrationPromptDismissed).
 */
function CompletarPerfilBanner({ onDismiss }) {
  const navigate = useNavigate()

  return (
    <div className="px-4 pt-4 lg:px-8 lg:pt-6" data-testid="banner-completar-perfil">
      <div className="flex items-center gap-3 rounded-2xl border border-brand-pine/25 bg-pine-wash px-3.5 py-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-correct to-brand-pine text-white">
          <UserRoundPen className="h-[18px] w-[18px]" />
        </span>
        <button
          className="min-w-0 flex-1 text-left"
          onClick={() => navigate('/profile?completar=1')}
        >
          <span className="block text-sm font-black leading-tight text-ink">
            Cuéntanos quién eres
          </span>
          <span className="mt-0.5 block text-label font-semibold leading-snug text-ink-muted">
            Tres datos, menos de un minuto.
          </span>
        </button>
        <button
          className="shrink-0 rounded-lg p-1.5 text-ink-muted transition hover:bg-black/5"
          onClick={onDismiss}
          aria-label="Ahora no"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

/**
 * El inicio es el camino: barra con racha, XP y nivel arriba, la meta de hoy y
 * debajo los módulos como tramos de un mismo camino. Antes había un panel de
 * inicio y una pantalla de Módulos aparte que competían entre sí; las cifras
 * que vivían en el panel ahora están en la barra y en Perfil.
 */
export default function HomeScreen() {
  const onboardingSeen = useGameStore((s) => s.onboardingSeen)
  const setOnboardingSeen = useGameStore((s) => s.setOnboardingSeen)
  const studyPhase = useGameStore((s) => s.studyPhase)
  const pretestCompletedAt = useGameStore((s) => s.pretestCompletedAt)

  const [tutorialDismissed, setTutorialDismissed] = useState(false)
  const [greeting] = useState(() => TOROGOZ_GREETINGS[Math.floor(Math.random() * TOROGOZ_GREETINGS.length)])

  const participantName = useGameStore((s) => s.participantName)
  const participantAge = useGameStore((s) => s.participantAge)
  const participantResidence = useGameStore((s) => s.participantResidence)
  const participantDistrict = useGameStore((s) => s.participantDistrict)
  const participantCountry = useGameStore((s) => s.participantCountry)
  const registrationPromptDismissed = useGameStore((s) => s.registrationPromptDismissed)
  const dismissRegistrationPrompt = useGameStore((s) => s.dismissRegistrationPrompt)

  const activeLearningPhase = studyPhase === PHASES.PLAYING || studyPhase === PHASES.FREE
  const showTutorial = activeLearningPhase && !onboardingSeen && !tutorialDismissed
  // Nunca los dos a la vez: el tutorial de la mascota es lo primero.
  const showCompletarPerfil =
    REGISTRO_ACTIVO && activeLearningPhase && !showTutorial && !registrationPromptDismissed &&
    faltanDatosDeRegistro({
      participantName, participantAge, participantResidence,
      participantDistrict, participantCountry,
    })

  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (studyPhase !== PHASES.PLAYING) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [studyPhase])

  const msLeft =
    studyPhase === PHASES.PLAYING && pretestCompletedAt
      ? Math.max(0, INTERVENTION_MS - (now - Date.parse(pretestCompletedAt)))
      : null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-svh bg-surface-cream text-foreground"
    >
      {showCompletarPerfil && <CompletarPerfilBanner onDismiss={dismissRegistrationPrompt} />}

      <header data-tutorial-barra className="sticky top-0 z-30 border-b border-hairline bg-surface-cream/92 px-4 pb-3 pt-4 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:pt-9">
        <div className="mx-auto flex max-w-[480px] items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
            <TorogozBadge size={40} />
            <div className="min-w-0">
              <p className="text-2xs font-black uppercase tracking-[0.18em] text-brand-pine">Aprende</p>
              <h1 className="text-2xl font-black leading-none tracking-tight text-ink">Nawat</h1>
            </div>
          </div>
          <h1 className="hidden text-2xl font-black tracking-tight text-ink lg:block">Tu camino</h1>
          <StatsChips />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[480px] space-y-4 pb-28 pt-4 lg:pb-12">
        <div className="space-y-3 px-4">
          <MetaDelDia greeting={greeting} pausa={showTutorial} />
          <TarjetaRetos />
        </div>
        {/* Con el tutorial encima esperan: saludan cuando ya se los ve. */}
        <Camino pausa={showTutorial} />
      </main>

      {msLeft != null && <StudyTimerBubble msLeft={msLeft} />}

      <AnimatePresence>
        {showTutorial && (
          <MascotTutorial
            onClose={() => {
              setOnboardingSeen(true)
              setTutorialDismissed(true)
            }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  )
}
