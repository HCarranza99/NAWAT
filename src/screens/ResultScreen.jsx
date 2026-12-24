import { useLocation, useNavigate, Navigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Flame, Medal, RotateCcw, Star, Target, Zap } from 'lucide-react'

import useGameStore, { DEMO_MODE } from '../store/useGameStore'
import TorogozAnimado from '../components/ui/TorogozAnimado'
import { GOLPES_LLEGADA } from '../lib/motorTorogoz'
import { computeStars, MIN_SCORE_TO_PASS } from '../data/gameConfig'
import { useSections } from '../hooks/useSections'
import { findNextLesson, rutaDeLaLeccion } from '../lib/lessonPath'
import { debeOfrecerCuenta } from '../lib/ofertaDeCuenta'
import { TELEMETRIA_ACTIVA } from '../data/funciones'

function ResultStat({ icon: Icon, value, label, tone = 'text-[#1f7a57]' }) {
  return (
    <div className="surface-card p-4 text-left">
      <Icon className={`h-5 w-5 ${tone}`} />
      <p className="mt-3 text-2xl font-black leading-none text-[#17211d]">{value}</p>
      <p className="mt-1 text-[0.62rem] font-black uppercase tracking-[0.14em] text-[#6d756e]">{label}</p>
    </div>
  )
}

export default function ResultScreen() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const sections = useSections()
  const menosMovimiento = useReducedMotion()
  const streak = useGameStore((store) => store.streak)
  const sectionProgress = useGameStore((store) => store.sectionProgress)
  const participantId = useGameStore((store) => store.participantId)
  const entrySurveyDismissed = useGameStore((store) => store.entrySurveyDismissed)
  const authUserId = useGameStore((store) => store.authUserId)
  const accountPromptDismissed = useGameStore((store) => store.accountPromptDismissed)

  if (!state) {
    return <Navigate to="/" replace />
  }

  const { lessonTitle, score, xpEarned, returnTo, review, retryTo } = state
  const pct = Math.round(score * 100)
  const stars = computeStars(score)
  const passed = score >= MIN_SCORE_TO_PASS

  // Al aprobar, el torogoz llega volando y cada vez que cae se enciende una estrella.
  const llegaVolando = passed && !menosMovimiento
  const esperaEstrella = (i) => (llegaVolando ? GOLPES_LLEGADA[i] : 0.25 + i * 0.16)

  /**
   * La encuesta de entrada se ofrece al salir de la PRIMERA lección aprobada:
   * hubo recompensa antes de pedir nada, y quien llegó hasta aquí es el que
   * vale la pena describir. `entrySurveyDismissed` queda puesto al pasar por
   * ella, así que no vuelve a aparecer. Sin participante no se ofrece: las
   * respuestas cuelgan de participant_id y quedarían huérfanas. Con la
   * telemetría apagada tampoco (ver data/funciones.js): no se guardaría.
   */
  const encuestaPendiente =
    TELEMETRIA_ACTIVA && passed && !entrySurveyDismissed && Boolean(participantId) && !DEMO_MODE

  /**
   * ¿Acaba de completar su primer módulo de peso? Es cuando perder el avance
   * empieza a doler de verdad, y por eso es cuando se ofrece la cuenta — no en
   * el registro, donde la persona todavía no ha invertido nada. Ver
   * lib/ofertaDeCuenta para la regla y el porqué del tamaño mínimo.
   */
  const cuentaPendiente = !DEMO_MODE && debeOfrecerCuenta(sections, {
    sectionProgress,
    authUserId,
    accountPromptDismissed,
  })

  /**
   * Salida única de la pantalla. Puede interponer DOS cosas, y el orden importa:
   * primero la encuesta (que llega al aprobar la primera lección) y después la
   * cuenta (al cerrar el primer módulo). Nunca coinciden —el primer módulo con
   * dos o más lecciones llega bastante después de la primera— pero si algún día
   * lo hicieran, la encuesta va antes y la cuenta espera al módulo siguiente.
   */
  const salir = (destino) => {
    if (encuestaPendiente) navigate('/encuesta', { state: { volverA: destino } })
    else if (cuentaPendiente) navigate('/cuenta', { state: { volverA: destino } })
    else navigate(destino)
  }

  // Acá vivía una segunda copia de findNextLesson, igual a la de lib/lessonPath
  // pero con su propia versión del desbloqueo. Se usa la compartida: con dos, la
  // corrección del boss habría quedado aplicada en una sola y la pantalla de
  // resultado mandaría a una lección distinta de la que ofrece el inicio.
  const nextLesson = findNextLesson(sections, sectionProgress)

  return (
    <div className="screen justify-between bg-[#f7f5ef] px-5 py-5 lg:mx-auto lg:w-full lg:max-w-[560px] lg:py-10">
      <main className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <div className="relative flex items-center justify-center">
          {passed && (
            <>
              <motion.span
                aria-hidden
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="absolute h-52 w-52 rounded-full bg-[radial-gradient(circle,rgba(244,162,97,0.28),transparent_62%)]"
              />
              <motion.span
                aria-hidden
                initial={{ rotate: 0, opacity: 0 }}
                animate={{ rotate: 360, opacity: 0.5 }}
                transition={{ rotate: { duration: 22, repeat: Infinity, ease: 'linear' }, opacity: { duration: 0.8 } }}
                className="absolute h-44 w-44 rounded-full"
                style={{ background: 'conic-gradient(from 0deg, transparent, rgba(157,223,198,0.35), transparent 40%)' }}
              />
            </>
          )}
          <div className="absolute inset-x-0 bottom-2 mx-auto h-12 w-36 rounded-full bg-[#102f29]/10 blur-xl" />
          <motion.div
            initial={llegaVolando ? false : { scale: 0.7, y: 8, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 16 }}
            className="relative"
          >
            <TorogozAnimado
              gesto={passed ? 'llegada' : 'triste'}
              emotion={passed ? 'celebrate' : 'sad'}
              size={132}
            />
          </motion.div>
        </div>

        <div className="flex gap-2.5">
          {Array.from({ length: 3 }, (_, index) => {
            const earned = index < stars
            return (
              <motion.span
                key={index}
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: esperaEstrella(index), type: 'spring', stiffness: 320, damping: 14 }}
                className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
                  earned
                    ? 'border-[#f4a261]/45 bg-gradient-to-b from-[#fff8ec] to-[#ffeccf] text-[#c77918] shadow-[0_8px_18px_rgba(244,162,97,0.28)]'
                    : 'border-[#e3ded2] bg-white text-[#cfd6d1]'
                }`}
              >
                <Star className={`h-6 w-6 ${earned ? 'fill-current' : ''}`} />
              </motion.span>
            )
          })}
        </div>

        <span className="inline-flex max-w-full items-center gap-2 rounded-md border border-[#e3ded2] bg-white px-3 py-2 text-xs font-black uppercase tracking-[0.12em] text-[#6d756e] shadow-sm">
          <Medal className="h-4 w-4 text-[#1f7a57]" />
          <span className="truncate">{lessonTitle}</span>
        </span>

        <div>
          <h1 className="text-3xl font-black leading-tight tracking-normal text-[#17211d]">
            {passed ? 'Lección completada' : 'Sigue practicando'}
          </h1>
          <p className="mx-auto mt-2 max-w-[300px] text-sm font-medium leading-snug text-[#6d756e]">
            {passed
              ? 'Vas sumando bases sólidas para entender y usar el náhuat.'
              : 'Repasa los ejercicios y vuelve a intentarlo con calma.'}
          </p>
        </div>

        <section className="grid w-full grid-cols-3 gap-3">
          <ResultStat icon={Target} value={`${pct}%`} label="Precisión" tone="text-[#2f6fb2]" />
          <ResultStat icon={Zap} value={`+${xpEarned}`} label="XP ganado" tone="text-[#1f7a57]" />
          <ResultStat icon={Star} value={`${stars}/3`} label="Estrellas" tone="text-[#c77918]" />
        </section>

        {streak > 0 && (
          <div className="flex items-center gap-2 rounded-md border border-[#f4d7ad] bg-[#fff8ec] px-4 py-3 text-sm font-black text-[#8a4b12]">
            <Flame className="h-5 w-5 text-[#c77918]" />
            {streak === 1 ? 'Primer día de racha' : `${streak} días seguidos`}
          </div>
        )}
      </main>

      <footer className="space-y-3">
        {!passed && (
          <button
            className="btn-3d btn-3d-soft"
            onClick={() => navigate(review ? '/review' : retryTo || '/sections')}
          >
            <RotateCcw className="h-5 w-5" />
            Intentar de nuevo
          </button>
        )}

        {passed && nextLesson ? (
          <>
            <button
              className="btn-3d btn-3d-primary"
              onClick={() =>
                salir(rutaDeLaLeccion(nextLesson.section, nextLesson.lesson, nextLesson.isBoss))
              }
            >
              Siguiente lección
              <ArrowRight className="h-5 w-5" />
            </button>
            <button
              className="w-full py-2 text-sm font-bold text-[#6d756e] transition active:scale-[0.99]"
              onClick={() => salir('/')}
            >
              Volver al inicio
            </button>
          </>
        ) : (
          <>
            {returnTo === '/sections' && (
              <button
                className="btn-3d btn-3d-soft"
                onClick={() => salir('/sections')}
              >
                Ver módulos
                <ArrowRight className="h-5 w-5" />
              </button>
            )}
            <button
              className="btn-3d btn-3d-primary"
              onClick={() => salir('/')}
            >
              Volver al inicio
              <ArrowRight className="h-5 w-5" />
            </button>
          </>
        )}
      </footer>
    </div>
  )
}
