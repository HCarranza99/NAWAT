import { useEffect, useState } from 'react'
import { useLocation, useNavigate, Navigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Bean, Flame, Medal, Mountain, RotateCcw, Star, Target, Trophy, Zap } from 'lucide-react'

import useGameStore, { DEMO_MODE } from '../store/useGameStore'
import TorogozAnimado from '../components/ui/TorogozAnimado'
import { GOLPES_LLEGADA } from '../lib/motorTorogoz'
import Confetti from '../components/ui/Confetti'
import { computeStars, GAME_CONFIG, MIN_SCORE_TO_PASS } from '../data/gameConfig'
import { playLevelUp, playStar } from '../lib/sounds'
import { useSections } from '../hooks/useSections'
import { findNextLesson, rutaDeLaLeccion } from '../lib/lessonPath'
import { debeOfrecerCuenta } from '../lib/ofertaDeCuenta'
import { TELEMETRIA_ACTIVA } from '../data/funciones'

function ResultStat({ icon: Icon, value, label, tone = 'text-brand-pine' }) {
  return (
    <div className="surface-card p-4 text-left">
      <Icon className={`h-5 w-5 ${tone}`} />
      <p className="mt-3 text-2xl font-black leading-none text-ink">{value}</p>
      <p className="mt-1 text-2xs font-black uppercase tracking-[0.14em] text-ink-muted">{label}</p>
    </div>
  )
}

/** Por qué esta vez entró menos XP (o nada): se dice para que no parezca un error. */
const AVISOS_XP = {
  'sin-mejora': 'Esta lección ya la tenías con estas estrellas: repetirla da XP solo si mejoras.',
  'ya-hoy': 'Hoy ya ganaste XP con esta lección. Mañana vuelve a contar.',
  tope: 'Llegaste al tope de XP de hoy por repasos y repeticiones. Las lecciones nuevas siguen sumando.',
  'sin-vencidas': 'No tenías palabras pendientes: este repaso fue práctica, sin XP.',
}

export default function ResultScreen() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const sections = useSections()
  const streak = useGameStore((store) => store.streak)
  const sectionProgress = useGameStore((store) => store.sectionProgress)
  const participantId = useGameStore((store) => store.participantId)
  const entrySurveyDismissed = useGameStore((store) => store.entrySurveyDismissed)
  const authUserId = useGameStore((store) => store.authUserId)
  const accountPromptDismissed = useGameStore((store) => store.accountPromptDismissed)
  const xpTotal = useGameStore((store) => store.xp)

  /**
   * Festejo en tiempo (como en el Figma): el Torogoz llega volando y cada vez
   * que cae se enciende una estrella con su nota; en la última caída sale el
   * confeti. Con movimiento reducido o sin aprobar, las estrellas van a 0,6 /
   * 0,8 / 1,0 s. Además, el XP que cuenta hacia arriba a 1,2 s, la
   * barra de nivel a 1,9 s, el trofeo si subió de nivel a 3,1 s y los botones a
   * 2,7 s. Tocar la pantalla salta al final.
   */
  const [saltar, setSaltar] = useState(false)
  const [xpVisible, setXpVisible] = useState(0)
  const [barraLista, setBarraLista] = useState(false)
  const [confeti, setConfeti] = useState(false)
  const menosMovimiento = useReducedMotion()
  const scoreDelEstado = state?.score ?? 0
  const xpDelEstado = state?.xpEarned ?? 0
  const aprobado = scoreDelEstado >= MIN_SCORE_TO_PASS
  const estrellas = computeStars(scoreDelEstado)
  const llegaVolando = aprobado && !menosMovimiento
  const tiempoEstrella = (i) => (llegaVolando ? GOLPES_LLEGADA[i] : 0.6 + i * 0.2)
  const perLevel = GAME_CONFIG.xp.perLevel
  const xpAntes = Math.max(0, xpTotal - xpDelEstado)
  const subioDeNivel = aprobado && Math.floor(xpAntes / perLevel) < Math.floor(xpTotal / perLevel)

  useEffect(() => {
    if (!state) return undefined
    const timers = []
    const at = (ms, fn) => timers.push(setTimeout(fn, saltar ? 0 : ms))
    if (!saltar) {
      for (let i = 0; i < estrellas; i += 1) {
        at((llegaVolando ? GOLPES_LLEGADA[i] : 0.6 + i * 0.2) * 1000, () => playStar(i))
      }
      if (subioDeNivel) at(3100, playLevelUp)
    }
    if (aprobado) at(llegaVolando ? GOLPES_LLEGADA[2] * 1000 : 0, () => setConfeti(true))
    // Cuenta del XP: 12 pasos en 0,7 s.
    const pasos = 12
    for (let k = 1; k <= pasos; k += 1) {
      at(1200 + k * 58, () => setXpVisible(Math.round((xpDelEstado * k) / pasos)))
    }
    at(1900, () => setBarraLista(true))
    return () => timers.forEach(clearTimeout)
  }, [state, saltar, estrellas, subioDeNivel, xpDelEstado, aprobado, llegaVolando])

  const d = (s) => (saltar ? 0 : s) // retraso de cada pieza, en segundos

  if (!state) {
    return <Navigate to="/" replace />
  }

  const { lessonTitle, score, xpEarned, review, retryTo, motivoXp, retosCumplidos = [] } = state
  const avisoXp = AVISOS_XP[motivoXp]
  const pct = Math.round(score * 100)
  const stars = computeStars(score)
  const passed = score >= MIN_SCORE_TO_PASS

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
    <div className="screen justify-between bg-surface-cream px-5 py-5 lg:mx-auto lg:w-full lg:max-w-[560px] lg:py-10">
      {passed && <Confetti active={confeti} />}
      <main className={`flex flex-1 flex-col items-center justify-center text-center ${retosCumplidos.length > 0 ? 'gap-3' : 'gap-5'}`} onClick={() => setSaltar(true)}>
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
          <div className="absolute inset-x-0 bottom-2 mx-auto h-12 w-36 rounded-full bg-brand-forest/10 blur-xl" />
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
                transition={{ delay: d(tiempoEstrella(index)), type: 'spring', stiffness: 320, damping: 14 }}
                className={`flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-white ${
                  earned
                    ? 'bg-gradient-to-b from-brand-gold-light to-brand-gold text-white shadow-[0_5px_0_var(--brand-gold-deep),0_10px_22px_rgba(244,162,97,0.4)]'
                    : 'bg-[#e6e3da] text-white shadow-[0_5px_0_#c9c5b9]'
                } ${index === 1 ? '-translate-y-2' : ''}`}
              >
                <Star className="h-7 w-7 fill-current" />
              </motion.span>
            )
          })}
        </div>

        <span className="inline-flex max-w-full items-center gap-2 rounded-md border border-hairline bg-white px-3 py-2 text-xs font-black uppercase tracking-[0.06em] text-ink-muted shadow-sm">
          <Medal className="h-4 w-4 shrink-0 text-brand-pine" />
          <span className="text-balance">{lessonTitle}</span>
        </span>

        <div>
          <h1 className="text-3xl font-black leading-tight tracking-normal text-ink">
            {passed ? 'Lección completada' : 'Sigue practicando'}
          </h1>
          <p className="mx-auto mt-2 max-w-[300px] text-sm font-medium leading-snug text-ink-muted">
            {passed
              ? 'Vas sumando bases sólidas para entender y usar el náhuat.'
              : 'Repasa los ejercicios y vuelve a intentarlo con calma.'}
          </p>
        </div>

        <section className="grid w-full grid-cols-3 gap-3">
          <ResultStat icon={Target} value={`${pct}%`} label="Precisión" tone="text-[#2f6fb2]" />
          <ResultStat icon={Zap} value={`+${saltar ? xpEarned : xpVisible}`} label="XP ganado" tone="text-brand-pine" />
          <ResultStat icon={Star} value={`${stars}/3`} label="Estrellas" tone="text-ember" />
        </section>

        {avisoXp && (
          <p className="-mt-2 max-w-[320px] text-xs font-semibold leading-snug text-ink-muted" data-testid="aviso-xp">
            {avisoXp}
          </p>
        )}

        {passed && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: d(1.8), duration: 0.35 }}
            className="w-full rounded-2xl border border-hairline bg-white p-3.5 text-left shadow-[0_4px_0_var(--hairline)]"
          >
            <div className="flex items-center justify-between text-xs font-black text-ink-muted">
              <span className="flex items-center gap-1.5 uppercase tracking-[0.12em]">
                <Mountain className="h-4 w-4 text-brand-pine" /> Nivel {Math.floor((barraLista || saltar ? xpTotal : xpAntes) / perLevel) + 1}
              </span>
              <span className="tabular-nums">{(barraLista || saltar ? xpTotal : xpAntes) % perLevel}/{perLevel} XP</span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-track">
              <div
                className="h-full rounded-full bg-brand-pine transition-[width] duration-700 ease-out"
                style={{ width: `${Math.round((((barraLista || saltar ? xpTotal : xpAntes) % perLevel) / perLevel) * 100)}%` }}
              />
            </div>
          </motion.div>
        )}

        {subioDeNivel && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: d(3.1), type: 'spring', stiffness: 300, damping: 14 }}
            className="flex items-center gap-2 rounded-2xl bg-gradient-to-b from-brand-gold-light to-brand-gold px-4 py-3 text-sm font-black text-brand-forest shadow-[0_4px_0_var(--brand-gold-deep)]"
          >
            <Trophy className="h-5 w-5" />
            ¡Subiste al nivel {Math.floor(xpTotal / perLevel) + 1}!
          </motion.div>
        )}

        {retosCumplidos.length > 0 && (
          <motion.ul
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: d(2.1), duration: 0.35 }}
            className="w-full space-y-1.5"
            data-testid="retos-cumplidos"
          >
            {retosCumplidos.map((r) => (
              <li
                key={r.id}
                className="flex items-center gap-2.5 rounded-2xl border-2 border-correct/40 bg-correct-wash px-3 py-2 text-left"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-correct text-white">
                  <Trophy className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-2xs font-black uppercase tracking-[0.12em] text-brand-pine">
                    {r.semanal ? 'Reto de la semana' : r.id === 'bono' ? 'Bono del día' : 'Reto de hoy'}
                  </span>
                  <span className="block text-sm font-black leading-tight text-ink">{r.texto}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-gold-wash px-2.5 py-1 text-sm font-black text-gold-ink">
                  <Bean className="h-4 w-4 text-ember" /> +{r.premio}
                </span>
              </li>
            ))}
          </motion.ul>
        )}

        {streak > 0 && (
          <div className="flex items-center gap-2 rounded-md border border-gold-line bg-gold-wash px-4 py-3 text-sm font-black text-gold-ink">
            <Flame className="h-5 w-5 text-ember" />
            {streak === 1 ? 'Primer día de racha' : `${streak} días seguidos`}
          </div>
        )}
      </main>

      {/* Fijo abajo: con retos cumplidos el contenido no cabe en la pantalla y
          los botones quedaban fuera de la vista. */}
      <motion.footer
        className="sticky bottom-0 z-10 -mx-5 -mb-5 space-y-3 bg-surface-cream px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-6 before:bg-gradient-to-t before:from-surface-cream before:to-transparent"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: d(2.7), duration: 0.35 }}
      >
        {!passed ? (
          <>
          <button
            className="btn-3d btn-3d-primary"
            onClick={() => navigate(review ? '/review' : retryTo || '/')}
          >
            <RotateCcw className="h-5 w-5" />
            Intentar de nuevo
          </button>
          <button
            className="w-full py-2 text-sm font-bold text-ink-muted transition active:scale-[0.99]"
            onClick={() => salir('/')}
          >
            Volver al inicio
          </button>
          </>
        ) : nextLesson ? (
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
              className="w-full py-2 text-sm font-bold text-ink-muted transition active:scale-[0.99]"
              onClick={() => salir('/')}
            >
              Volver al inicio
            </button>
          </>
        ) : (
          <>
            <button
              className="btn-3d btn-3d-primary"
              onClick={() => salir('/')}
            >
              Volver al inicio
              <ArrowRight className="h-5 w-5" />
            </button>
          </>
        )}
      </motion.footer>
    </div>
  )
}
