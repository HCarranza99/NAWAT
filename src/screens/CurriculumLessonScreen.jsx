import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import LessonRunner from '../components/ui/LessonRunner'
import useGameStore from '../store/useGameStore'
import { getLesson, toRunnerItems } from '../data/curriculum'
import { isLessonUnverified } from '../lib/verification'
import { buildResultState } from '../lib/resultState'
import { findNextLesson } from '../lib/lessonPath'
import { useSections } from '../hooks/useSections'
import { computeStars } from '../data/gameConfig'
import { startLessonAttempt, completeLessonAttempt } from '../services/analytics'

/**
 * Pantalla de lección. Desde el 14-ago-2026 es la ÚNICA: las secciones 1–5 y su
 * pantalla se jubilaron cuando el currículo v2 quedó completo y validado.
 *
 * Lo propio de acá es que NO se llama al motor de ejercicios: el orden de una
 * lección v2 es parte del contenido, no algo que se baraje.
 *
 * El progreso se guarda con `completeSectionLesson(moduleId, lessonId, …)`, la
 * misma función de siempre. La clave es el id del módulo ('m0'…'m5'), que no
 * choca con las claves numéricas del contenido viejo: quien ya jugó las
 * secciones conserva aquel progreso guardado, pero no le adelanta nada acá.
 */
export default function CurriculumLessonScreen() {
  const { lessonId } = useParams()
  const navigate = useNavigate()
  const {
    recordPlay, terminarLeccion, participantId, currentSessionId, sectionProgress,
  } = useGameStore()
  const sections = useSections()

  const lesson = getLesson(lessonId)
  const items = useMemo(() => toRunnerItems(lesson), [lesson])

  /**
   * La lección con la forma que espera el runner: título plano en español
   * (acá es `{nawat, es}`) y los ítems ya compilados.
   *
   * Se arma una sola vez porque va a DOS lugares que deben coincidir: el runner
   * y `startLessonAttempt`, que escribe `lesson_title` en la base. Si esa
   * función recibiera el objeto `{nawat, es}` guardaría "[object Object]".
   */
  const lessonParaRunner = useMemo(
    () => (lesson ? { ...lesson, title: lesson.title.es, items } : null),
    [lesson, items],
  )

  // La primera vez de todas se entra directo a jugar: el tutorial del inicio ya
  // dijo lo que diría la pantalla previa. Se mira una sola vez, al entrar.
  const [primeraVez] = useState(() => !Object.values(sectionProgress || {}).some(
    (s) => Object.values(s?.lessonsCompleted || {}).some((l) => l?.completed),
  ))

  if (!lesson) {
    return (
      <div className="flex h-[100dvh] flex-col items-center justify-center gap-4 bg-surface-cream px-6 text-center">
        <p className="text-sm font-bold text-ink-soft">No encontramos esa lección.</p>
        <button
          onClick={() => navigate('/')}
          className="btn-3d btn-3d-primary w-auto px-6 py-3 text-sm"
        >
          Volver al inicio
        </button>
      </div>
    )
  }

  return (
    <LessonRunner
      lesson={lessonParaRunner}
      orderedItems={items}
      // Lo que falta validar se avisa en la pantalla previa: esa no se salta.
      sinIntro={primeraVez && !isLessonUnverified(lessonParaRunner)}
      /**
       * Abre el intento en `lesson_attempts`. El runner guarda el id que esto
       * devuelve y se lo pasa de vuelta a `onComplete`, y de paso se lo cuelga
       * a cada respuesta de ejercicio para poder agruparlas por intento.
       *
       * Faltaba desde el 15-ago-2026: al jubilar las secciones 1-5 se perdió
       * esta llamada, y con ella el puntaje, las estrellas, el XP, la duración
       * y si la persona aprobó. Los ejercicios sueltos sí se guardaban, así que
       * la app parecía estar midiendo cuando no lo estaba.
       */
      onStart={() => startLessonAttempt(participantId, currentSessionId, lessonParaRunner)}
      onComplete={(ratio, xpBruto, attemptId, lessonStartMs, stats = {}) => {
        recordPlay()
        // Suma el XP y marca la lección con las reglas contra el farmeo
        // (repetir una aprobada solo da XP si sube las estrellas, una vez al
        // día) y anota el avance de los retos. Ver lib/recompensas.
        const { xp: xpEarned, motivo: motivoXp, cumplidos } = terminarLeccion({
          sectionId: lesson.moduleId,
          lessonId: lesson.id,
          score: ratio,
          xpBruto,
          sinPerder: stats.sinPerder,
          mejorSeguidilla: stats.mejorSeguidilla,
          quedanLecciones: Boolean(findNextLesson(sections, sectionProgress)),
        })

        // Sin attemptId no hay nada que cerrar: el intento nunca llegó a
        // abrirse (sin participante, o falló el insert). La lección igual
        // termina bien — la telemetría nunca bloquea a quien está aprendiendo.
        if (attemptId) {
          completeLessonAttempt(attemptId, lessonStartMs, ratio, computeStars(ratio), xpEarned)
        }

        navigate('/result', {
          state: { ...buildResultState(lesson, items, ratio, xpEarned), motivoXp, retosCumplidos: cumplidos },
        })
      }}
      onExit={() => navigate('/')}
    />
  )
}
