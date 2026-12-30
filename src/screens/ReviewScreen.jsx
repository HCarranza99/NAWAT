import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'

import useGameStore from '../store/useGameStore'
import { buildItemsByKey, buildReviewQueue, DUE_THRESHOLD, recallProbability, srsKeyForItem } from '../lib/srs'
import { findNextLesson } from '../lib/lessonPath'
import { computeStars } from '../data/gameConfig'
import { useSectionsReady } from '../hooks/useSections'
import Torogoz from '../components/ui/Torogoz'
import LessonRunner from '../components/ui/LessonRunner'

const REVIEW_SIZE = 12

export default function ReviewScreen() {
  const navigate = useNavigate()
  const { sections, ready } = useSectionsReady()

  // Esperamos a que cargue el vocabulario generado para que el repaso cubra
  // TODAS las palabras vistas (no solo las artesanales).
  if (!ready) {
    return (
      <div className="screen items-center justify-center bg-surface-cream">
        <Loader2 className="h-8 w-8 animate-spin text-brand-pine" />
      </div>
    )
  }

  return <ReviewSession sections={sections} navigate={navigate} />
}

function ReviewSession({ sections, navigate }) {
  const { srs, terminarRepaso, recordPlay, sectionProgress } = useGameStore()

  const itemsByKey = useMemo(() => buildItemsByKey(sections), [sections])
  // La cola se fija al montar para que no cambie mientras el SRS se actualiza.
  const [queue] = useState(() => buildReviewQueue(itemsByKey, srs, { size: REVIEW_SIZE }))
  // Qué palabras de la cola de verdad tocaba repasar, fijado al empezar: solo
  // esas dan XP y cuentan para los retos. El resto es práctica de relleno.
  const [vencidas] = useState(() => new Set(
    queue
      .map((it) => srsKeyForItem(it))
      .filter((k) => k && srs[k] && recallProbability(srs[k]) < DUE_THRESHOLD),
  ))

  // Pool global de distractores (solo flashcards): sin él, un repaso con pocas
  // palabras vistas generaría opciones múltiples de 1–2 opciones.
  const reviewWords = useMemo(() => {
    const seen = new Set()
    const words = []
    for (const sec of sections) {
      for (const l of sec.lessons) {
        for (const it of l.items || []) {
          if (it.type === 'flashcard' && it.nahuat_word && it.spanish_translation) {
            const k = it.nahuat_word.toLowerCase().trim()
            if (!seen.has(k)) { seen.add(k); words.push(it) }
          }
        }
      }
    }
    return words
  }, [sections])

  if (queue.length === 0) {
    return (
      <div className="screen items-center justify-center gap-4 bg-surface-cream px-8 text-center lg:mx-auto lg:w-full lg:max-w-[560px]">
        <Torogoz emotion="thinking" size={120} eager />
        <h1 className="text-2xl font-black text-ink">Nada que repasar todavía</h1>
        <p className="max-w-[320px] text-sm font-medium leading-snug text-ink-muted">
          Completa algunas lecciones y aquí aparecerán las palabras que conviene reforzar en el momento justo.
        </p>
        <button className="btn-3d btn-3d-primary mt-2" onClick={() => navigate('/')}>
          Volver al inicio
        </button>
      </div>
    )
  }

  const lesson = {
    id: 'review',
    title: 'Repaso',
    icon: '🔁',
    description: 'Refuerza lo que ya viste, justo antes de olvidarlo',
    color: '#1f7a57',
    xpReward: queue.length * 5,
    items: queue,
  }

  return (
    <LessonRunner
      lesson={lesson}
      isBoss={false}
      sectionWords={reviewWords}
      onStart={async () => null}
      onComplete={(ratio, xpBruto, _attemptId, _start, stats = {}) => {
        recordPlay()
        const aciertos = stats.aciertos || []
        const aciertosVencidos = aciertos.filter((k) => vencidas.has(k)).length
        const { xp: xpEarned, motivo: motivoXp, cumplidos } = terminarRepaso({
          xpBruto,
          aciertosTotales: aciertos.length,
          aciertosVencidos,
          // Para los retos cuentan las palabras pendientes que se acertaron.
          vencidosRespondidos: aciertosVencidos,
          quedanLecciones: Boolean(findNextLesson(sections, sectionProgress)),
        })
        navigate('/result', {
          state: {
            lessonId: 'review',
            lessonTitle: 'Repaso',
            lessonIcon: '🔁',
            score: ratio,
            stars: computeStars(ratio),
            xpEarned,
            totalItems: queue.length,
            isBoss: false,
            returnTo: '/',
            review: true,
            motivoXp,
            retosCumplidos: cumplidos,
          },
        })
      }}
      onExit={() => navigate('/')}
    />
  )
}
