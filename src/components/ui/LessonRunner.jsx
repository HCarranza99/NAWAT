import { useState, useRef, useMemo, useEffect, useLayoutEffect } from 'react'
import { ArrowRight, BookOpen, Crown, Flame, Heart, RotateCcw, Sparkles, X } from 'lucide-react'

import { GAME_CONFIG } from '../../data/gameConfig'
import useGameStore from '../../store/useGameStore'
import { srsKeyForItem } from '../../lib/srs'
import { buildExercises, correctAnswerFor } from '../../lib/exerciseEngine'
import { isLessonUnverified } from '../../lib/verification'
import { playCorrect, playWrong, playComplete, buzz } from '../../lib/sounds'
import { logExerciseResponse } from '../../services/analytics'

import ProgressBar from './ProgressBar'
import LivesBar from './LivesBar'
import FeedbackModal from './FeedbackModal'
import TutorChat from './TutorChat'
import { TUTOR_ACTIVO } from '../../data/funciones'
import Torogoz from './Torogoz'
import TorogozAnimado from './TorogozAnimado'
import { cargarMotor } from '../../lib/motorTorogoz'
import { torogozSrc } from './torogozPoses'
import ReviewBadge from './ReviewBadge'
import MultipleChoiceText from '../exercises/MultipleChoiceText'
import Flashcard from '../exercises/Flashcard'
import DialogueCard from '../exercises/DialogueCard'
import NoteCard from '../exercises/NoteCard'
import TaskCard from '../exercises/TaskCard'
import TrueFalse from '../exercises/TrueFalse'
import LightningRound from '../exercises/LightningRound'
import Matching from '../exercises/Matching'
import BuildSentence from '../exercises/BuildSentence'
import ActiveRecall from '../exercises/ActiveRecall'
import MultipleChoiceImage from '../exercises/MultipleChoiceImage'

/**
 * Tipos que se MUESTRAN pero no se responden: el diálogo, las tarjetas de
 * vocabulario, la nota teórica y la tarea final del currículo v2. No pueden
 * contar en la precisión —una lección con un diálogo y ocho tarjetas daría 8%
 * aunque el estudiante no fallara nada— ni quitar vidas.
 */
const TIPOS_INFORMATIVOS = new Set(['dialogue', 'note', 'task', 'flashcard'])
const esEvaluable = (item) => !TIPOS_INFORMATIVOS.has(item?.type)

/** Elogios que rotan al acertar, para que no se lea siempre la misma frase. */
const ELOGIOS = ['¡Correcto!', '¡Muy bien!', '¡Eso es!', '¡Excelente!', '¡Bien hecho!', '¡Tal cual!']
const elogioAlAzar = (anterior) => {
  const opciones = ELOGIOS.filter((e) => e !== anterior)
  return opciones[Math.floor(Math.random() * opciones.length)]
}

export default function LessonRunner({
  lesson,
  isBoss = false,
  sectionWords = [],
  orderedItems = null,
  sinIntro = false,
  onStart = async () => null,
  onComplete = () => {},
  onExit = () => {},
}) {
  const { recordReview, participantId, currentSessionId } = useGameStore()

  // Vidas POR INTENTO: arrancan llenas en cada montaje del runner (cada intento).
  // No tocan el estado global; al agotarse, el intento termina y se reintenta.
  const [lives, setLives] = useState(GAME_CONFIG.lives.max)

  const [phase, setPhase] = useState(sinIntro ? 'playing' : 'intro')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [score, setScore] = useState({ correct: 0, xp: 0 })
  const [feedback, setFeedback] = useState(null)

  const [failedItems, setFailedItems] = useState([])
  const [retryMode, setRetryMode] = useState(false)
  const [tutorOpen, setTutorOpen] = useState(false)

  // Sensación de juego: racha de aciertos seguidos, elogio del momento y el
  // "+XP" que sube por la pantalla al acertar.
  const [combo, setCombo] = useState(0)
  const [praise, setPraise] = useState(ELOGIOS[0])
  const [lastXp, setLastXp] = useState(0)
  const [xpFly, setXpFly] = useState(null)

  // El Torogoz animado se pide ya, para que aparezca junto con el panel y no un
  // instante después. Si no carga, se precargan las imágenes que lo reemplazan.
  useEffect(() => {
    cargarMotor().catch(() => {
      ;['happy', 'sad', 'celebrate', 'tired'].forEach((pose) => {
        const img = new Image()
        img.src = torogozSrc(pose)
      })
    })
  }, [])

  // El panel de respuesta sale sobre la parte de abajo, donde están las
  // opciones: se le hace lugar para que se siga viendo cuál era la correcta.
  const panelRef = useRef(null)
  const mainRef = useRef(null)
  useLayoutEffect(() => {
    const main = mainRef.current
    if (!main || !feedback) return undefined
    main.style.paddingBottom = `${(panelRef.current?.offsetHeight ?? 0) + 8}px`
    main.scrollTop = main.scrollHeight
    return () => { main.style.paddingBottom = '' }
  }, [feedback])

  // Para los retos: mejor seguidilla del intento y palabras acertadas (el repaso
  // da XP solo por las que tocaba repasar).
  const mejorSeguidillaRef = useRef(0)
  const aciertosRef = useRef([])

  const attemptIdRef = useRef(null)
  const lessonStartRef = useRef(null)
  const exerciseStartRef = useRef(null)

  // Secuencia de ejercicios generada POR INTENTO (semilla nueva en cada montaje):
  // distinta mezcla de tipos y distinto orden cada vez que se repite la lección.
  // Sin la pantalla previa (primera lección de todas), el intento se abre solo.
  const abiertoRef = useRef(false)
  useEffect(() => {
    if (!sinIntro || abiertoRef.current) return
    abiertoRef.current = true
    lessonStartRef.current = Date.now()
    exerciseStartRef.current = Date.now()
    onStart().then((id) => { attemptIdRef.current = id })
  }, [sinIntro, onStart])

  const [seed] = useState(() => (Date.now() >>> 0) ^ Math.floor(Math.random() * 0xffffffff))
  const exercises = useMemo(() => {
    // Currículo v2: el orden ES el contenido (diálogo → vocabulario → nota →
    // práctica → tarea). Se respeta tal cual y no pasa por el motor, que baraja.
    if (orderedItems?.length) return orderedItems
    const built = buildExercises(lesson, { seed, sectionWords })
    return built.length ? built : lesson.items
  }, [lesson, seed, sectionWords, orderedItems])

  const items = retryMode ? failedItems : exercises
  const current = items[currentIndex]

  // Contenido generado que ningún hablante revisó todavía: se avisa en la intro.
  const unverified = isLessonUnverified(lesson)

  // Solo vocabulario limpio (flashcards) y sin duplicados: evita mostrar los ítems
  // "invertidos" (español en nahuat_word) y las palabras repetidas.
  const previewSeen = new Set()
  const previewWords = lesson.items
    .filter((item) => item.type === 'flashcard' && item.nahuat_word && item.spanish_translation)
    .filter((item) => {
      const k = item.nahuat_word.toLowerCase().trim()
      if (previewSeen.has(k)) return false
      previewSeen.add(k)
      return true
    })
    .slice(0, 5)

  const xpForType = (type) => GAME_CONFIG.itemTypes[type]?.xp ?? 10

  const recordExerciseResponse = (exercise, isCorrect) => {
    logExerciseResponse(
      participantId,
      currentSessionId,
      attemptIdRef.current,
      exercise,
      isCorrect,
      exerciseStartRef.current
    )
  }

  const hints = Object.fromEntries(
    lesson.items
      .filter((item) => item.nahuat_word && item.spanish_translation)
      .map((item) => [item.nahuat_word, item.spanish_translation])
  )

  if (phase === 'intro') {
    return (
      <div className="screen bg-surface-cream px-5 py-5 lg:mx-auto lg:w-full lg:max-w-[660px] lg:px-0">
        <div className="flex justify-end">
          <button
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-edge bg-white text-ink-soft shadow-sm transition active:scale-95"
            onClick={onExit}
            aria-label="Salir"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <main className="flex flex-1 flex-col justify-between gap-5">
          <section className="pt-4">
            <div className="surface-card-lg overflow-hidden">
              <div className="relative h-40" style={{ background: 'linear-gradient(165deg, #16463a 0%, #102f29 70%)' }}>
                <div
                  className="absolute inset-0 opacity-25"
                  style={{ background: `radial-gradient(circle at 24% 20%, ${lesson.color || '#f4a261'} 0, transparent 40%)` }}
                />
                <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                <div className="relative flex h-full flex-col justify-between p-5 text-white">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 rounded-md border border-white/12 bg-white/10 px-3 py-2 text-label font-black uppercase tracking-[0.14em] text-white/72">
                      {isBoss ? <Crown className="h-4 w-4 text-brand-gold" /> : <BookOpen className="h-4 w-4 text-brand-mint" />}
                      {isBoss ? 'Repaso final' : 'Lección'}
                    </span>
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-brand-gold text-brand-forest">
                      {isBoss ? <Crown className="h-7 w-7" /> : <BookOpen className="h-7 w-7" />}
                    </div>
                  </div>
                  <div>
                    <h1 className="text-3xl font-black leading-none tracking-normal">{lesson.title}</h1>
                    <p className="mt-2 max-w-[320px] text-sm font-medium leading-snug text-white/68">{lesson.description}</p>
                    {unverified && <ReviewBadge variant="light" className="mt-3" />}
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-4">
                <div className="grid grid-cols-[1fr_112px] items-center gap-3 rounded-lg border border-brand-mint/35 bg-pine-wash p-3">
                  <div>
                    <p className="text-2xs font-black uppercase tracking-[0.14em] text-brand-pine">
                      Tu guía
                    </p>
                    <p className="mt-1 text-sm font-bold leading-snug text-brand-forest">
                      {isBoss
                        ? 'Respira, revisa con calma y demuestra todo lo que aprendiste.'
                        : 'Te acompaño en esta lección. Lee, escucha y responde a tu ritmo.'}
                    </p>
                  </div>
                  <div className="relative flex h-24 items-end justify-center">
                    <div className="absolute bottom-1 h-9 w-20 rounded-full bg-brand-forest/10 blur-md" />
                    {isBoss ? (
                      <Torogoz emotion="proud" size={108} />
                    ) : (
                      <TorogozAnimado gesto="saludar" emotion="greeting" size={92} />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-md border border-hairline bg-surface-raise p-3">
                    <p className="text-2xs font-black uppercase tracking-[0.14em] text-ink-muted">Ejercicios</p>
                    <p className="mt-2 text-2xl font-black leading-none text-ink">{exercises.length}</p>
                  </div>
                  <div className="rounded-md border border-hairline bg-surface-raise p-3">
                    <p className="text-2xs font-black uppercase tracking-[0.14em] text-ink-muted">Vidas</p>
                    <p className="mt-2 flex items-center gap-1.5 text-2xl font-black leading-none text-ink">
                      <Heart className="h-5 w-5 fill-heart text-heart" />
                      {lives}
                    </p>
                  </div>
                </div>

                {isBoss && (
                  <div className="rounded-md border border-gold-line bg-gold-wash p-3 text-sm font-semibold leading-snug text-gold-ink">
                    Repasa todo lo aprendido en esta sección y confirma que ya dominas las palabras clave.
                  </div>
                )}

                {unverified && <ReviewBadge variant="note" />}

                {!isBoss && previewWords.length > 0 && (
                  <div className="rounded-lg border border-hairline bg-surface-raise p-4">
                    <p className="mb-3 text-label font-black uppercase tracking-[0.16em] text-ink-muted">
                      Vas a practicar
                    </p>
                    <div className="space-y-2">
                      {previewWords.map((word) => (
                        <div key={`${word.nahuat_word}-${word.spanish_translation}`} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-md bg-white px-3 py-2 text-sm shadow-sm">
                          <span className="font-black text-ink">{word.nahuat_word}</span>
                          <ArrowRight className="h-4 w-4 text-ink-faint" />
                          <span className="text-right font-semibold text-ink-muted">{word.spanish_translation}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          <button
            className="btn-3d btn-3d-primary"
            onClick={async () => {
              lessonStartRef.current = Date.now()
              exerciseStartRef.current = Date.now()
              attemptIdRef.current = await onStart()
              setPhase('playing')
            }}
          >
            {isBoss ? 'Comenzar repaso' : 'Empezar lección'}
            <ArrowRight className="h-5 w-5" />
          </button>
        </main>
      </div>
    )
  }

  const finishLesson = (finalScore) => {
    // Solo lo que se puede acertar o fallar entra en la precisión.
    const evaluables = exercises.filter(esEvaluable).length
    const totalItems = evaluables || exercises.length
    const ratio = totalItems > 0 ? Math.min(1, finalScore.correct / totalItems) : 0
    playComplete()
    onComplete(ratio, finalScore.xp, attemptIdRef.current, lessonStartRef.current, {
      sinPerder: lives === GAME_CONFIG.lives.max,
      mejorSeguidilla: mejorSeguidillaRef.current,
      aciertos: aciertosRef.current,
    })
  }

  const goNext = (finalScore) => {
    const nextIndex = currentIndex + 1
    if (nextIndex >= items.length) {
      if (isBoss && !retryMode && failedItems.length > 0) {
        setRetryMode(true)
        setCurrentIndex(0)
        return
      }
      finishLesson(finalScore)
    } else {
      exerciseStartRef.current = Date.now()
      setCurrentIndex(nextIndex)
    }
  }

  /** Lo que se ve y se oye al acertar: sonido que sube con la racha, +XP, elogio. */
  const celebrateCorrect = (xp) => {
    const nextCombo = combo + 1
    setCombo(nextCombo)
    mejorSeguidillaRef.current = Math.max(mejorSeguidillaRef.current, nextCombo)
    playCorrect(nextCombo)
    buzz(15)
    setLastXp(xp)
    setPraise((prev) => elogioAlAzar(prev))
    setXpFly({ key: Date.now(), xp })
  }

  const handleCorrect = () => {
    const xp = xpForType(current.type)
    celebrateCorrect(xp)
    const updated = { correct: score.correct + 1, xp: score.xp + xp }
    setScore(updated)
    recordExerciseResponse(current, true)
    recordReview(srsKeyForItem(current), true)
    aciertosRef.current.push(srsKeyForItem(current))
    setFeedback('correct')
  }

  const handleWrong = () => {
    playWrong()
    buzz([30, 50, 30])
    setCombo(0)
    setLives((n) => Math.max(0, n - 1))
    recordExerciseResponse(current, false)
    recordReview(srsKeyForItem(current), false)
    if (isBoss && !retryMode) {
      setFailedItems((prev) => {
        if (prev.find((item) => item.id === current.id)) return prev
        return [...prev, current]
      })
    }
    setFeedback('wrong')
  }

  const handleContinue = () => {
    setFeedback(null)
    if (lives === 0) {
      finishLesson(score)
      return
    }
    goNext(score)
  }

  const handleLightningComplete = (passed, results) => {
    if (passed) {
      playComplete()
      setCombo((n) => n + 1)
      mejorSeguidillaRef.current = Math.max(mejorSeguidillaRef.current, combo + 1)
    } else {
      playWrong()
      setCombo(0)
    }
    const xp = passed ? xpForType('lightning') : 0
    const updated = passed ? { correct: score.correct + 1, xp: score.xp + xp } : score
    // Registra cada pregunta de la ronda en el SRS. No cuesta vidas (es un reto de ritmo).
    results?.forEach((r) => recordReview(srsKeyForItem({ nahuat_word: r.nahuat_word }), r.correct))
    recordExerciseResponse(current, passed)
    setScore(updated)
    goNext(updated)
  }

  /**
   * Avance de las tarjetas que se muestran pero no se responden (currículo v2).
   * No suma ni resta: no toca vidas ni puntaje. Si la tarjeta trae una palabra,
   * la autoevaluación sí alimenta el repaso espaciado — es información útil
   * sobre qué recuerda el estudiante, aunque no sea una calificación.
   */
  const handlePresented = (recordaba = null) => {
    if (recordaba !== null && current?.nahuat_word) {
      recordReview(srsKeyForItem(current), recordaba)
    }
    goNext(score)
  }

  // Antes el emparejamiento terminaba y pasaba al siguiente sin decir nada.
  // Ahora festeja igual que cualquier acierto y muestra el panel de "Continuar".
  const handleMatchingComplete = () => {
    const xp = xpForType('matching')
    celebrateCorrect(xp)
    const updated = { correct: score.correct + 1, xp: score.xp + xp }
    recordExerciseResponse(current, true)
    setScore(updated)
    setFeedback('correct')
  }

  const renderExercise = () => {
    switch (current.type) {
      case 'true_false':
        return <TrueFalse item={current} onCorrect={handleCorrect} onWrong={handleWrong} />
      case 'lightning':
        return <LightningRound item={current} onComplete={handleLightningComplete} />
      case 'multiple_choice_text':
        return <MultipleChoiceText item={current} onCorrect={handleCorrect} onWrong={handleWrong} />
      case 'matching':
        return <Matching item={current} onComplete={handleMatchingComplete} />
      case 'build_sentence':
        return <BuildSentence item={current} hints={hints} onCorrect={handleCorrect} onWrong={handleWrong} />
      case 'active_recall':
        return <ActiveRecall item={current} onCorrect={handleCorrect} onWrong={handleWrong} />
      case 'multiple_choice_image':
        return <MultipleChoiceImage item={current} onCorrect={handleCorrect} onWrong={handleWrong} />
      // ── Currículo v2: se muestran, no se responden ──
      case 'dialogue':
        return <DialogueCard item={current} onContinue={() => handlePresented()} />
      case 'flashcard':
        return (
          <Flashcard
            item={current}
            onKnew={() => handlePresented(true)}
            onDidntKnow={() => handlePresented(false)}
          />
        )
      case 'note':
        return <NoteCard item={current} onContinue={() => handlePresented()} />
      case 'task':
        return <TaskCard item={current} onContinue={() => handlePresented()} />
      default:
        return (
          <div className="rounded-lg border border-hairline bg-white p-5 text-center text-sm font-semibold text-ink-muted">
            Tipo de ejercicio no soportado: {current.type}
          </div>
        )
    }
  }

  const progress = currentIndex / items.length

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-surface-cream lg:mx-auto lg:h-svh lg:w-full lg:max-w-[660px]">
      <header className="sticky top-0 z-20 border-b border-hairline bg-surface-cream/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <button
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-edge bg-white text-ink-soft shadow-sm transition active:scale-95"
            onClick={onExit}
            aria-label="Salir de la lección"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex-1">
            <ProgressBar value={progress} hot={combo >= 3} />
            <p className="mt-1.5 text-2xs font-black uppercase tracking-[0.14em] text-ink-muted">
              {currentIndex + 1}/{items.length} ejercicios
            </p>
          </div>
          {/* Tutor apagado por ahora (ver TUTOR_ACTIVO en data/funciones.js) */}
          {TUTOR_ACTIVO && (
            <button
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md border border-brand-pine/25 bg-pine-wash px-2.5 text-brand-pine shadow-sm transition active:scale-95"
              onClick={() => setTutorOpen(true)}
              aria-label="Abrir el tutor"
            >
              <Sparkles className="h-4 w-4" />
              <span className="text-label font-black uppercase tracking-[0.08em]">Tutor</span>
            </button>
          )}
          {combo >= 2 && (
            <span
              key={combo}
              className="animate-combo-pop inline-flex h-10 shrink-0 items-center gap-1 rounded-md bg-ember px-2.5 text-sm font-black text-white shadow-[0_3px_0_var(--gold-ink)]"
              aria-label={`${combo} aciertos seguidos`}
            >
              <Flame className="h-4 w-4" />
              {combo}
            </span>
          )}
          <LivesBar lives={lives} max={GAME_CONFIG.lives.max} />
        </div>
      </header>

      {retryMode && (
        <div className="mx-5 mt-4 flex items-center gap-2 rounded-md border border-gold-line bg-gold-wash px-3 py-2 text-sm font-bold text-gold-ink">
          <RotateCcw className="h-4 w-4" />
          Repasando los ejercicios que fallaste
        </div>
      )}

      <main key={`${retryMode ? 'retry' : 'main'}-${currentIndex}`} ref={mainRef} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-4">
        {renderExercise()}
      </main>

      {feedback && (
        <FeedbackModal
          panelRef={panelRef}
          type={feedback}
          correctAnswer={correctAnswerFor(current)}
          onContinue={handleContinue}
          noLives={lives === 0}
          exampleSentence={current?.example_sentence}
          exampleTranslation={current?.example_translation}
          praise={praise}
          xpGained={lastXp}
          combo={combo}
        />
      )}

      {xpFly && (
        <span
          key={xpFly.key}
          className="animate-xp-fly pointer-events-none absolute bottom-56 left-1/2 z-[60] inline-flex items-center gap-1 rounded-full bg-brand-gold px-3 py-1.5 text-base font-black text-brand-forest shadow-[0_3px_0_var(--brand-gold-deep),0_10px_24px_rgba(244,162,97,0.4)]"
          onAnimationEnd={() => setXpFly(null)}
          aria-hidden="true"
        >
          <Sparkles className="h-4 w-4" /> +{xpFly.xp} XP
        </span>
      )}

      {TUTOR_ACTIVO && (
        <TutorChat lesson={lesson} open={tutorOpen} onClose={() => setTutorOpen(false)} />
      )}
    </div>
  )
}
