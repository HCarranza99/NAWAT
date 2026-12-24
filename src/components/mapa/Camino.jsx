import useGameStore from '../../store/useGameStore'
import MapaModulo from './MapaModulo'
import { useSections } from '../../hooks/useSections'
import { findNextLesson, seccionCompleta } from '../../lib/lessonPath'

/**
 * El camino completo: un tramo por módulo, uno debajo del otro. Es la pantalla
 * de inicio. La lógica de desbloqueo es la de siempre (un módulo se abre al
 * terminar el anterior; una lección, al terminar la previa).
 *
 * Hoy cada tramo es un módulo. Cuando lleguen los grupos de clase, cada tramo
 * puede ser una semana del sílabo sin cambiar MapaModulo: basta con pasarle
 * otra lista de tramos.
 */
function estadoDelModulo(section, sectionProgress) {
  const prog = sectionProgress[section.id] || { lessonsCompleted: {}, bossCompleted: false }
  const totalLessons = section.lessons.length
  // Se cuentan SOLO las lecciones de esta sección: con contenido viejo guardado,
  // contar todas las claves daba más lecciones hechas que las que tiene.
  const completedLessons = section.lessons.filter(
    (l) => prog.lessonsCompleted?.[l.id]?.completed,
  ).length
  const allLessonsDone = completedLessons >= totalLessons
  const bossAvailable = allLessonsDone && Boolean(section.boss)
  const bossCompleted = prog.bossCompleted === true
  const sectionCompleted = seccionCompleta(section, sectionProgress)
  const pasos = totalLessons + (section.boss ? 1 : 0)
  const hechos = completedLessons + (section.boss && bossCompleted ? 1 : 0)
  const progressPct = pasos > 0 ? Math.round((hechos / pasos) * 100) : 0
  return { totalLessons, completedLessons, allLessonsDone, bossAvailable, bossCompleted, sectionCompleted, progressPct }
}

export default function Camino({ pausa = false }) {
  const sections = useSections()
  const sectionProgress = useGameStore((s) => s.sectionProgress)

  const next = findNextLesson(sections, sectionProgress)
  const nextLessonId = next?.lesson?.id ?? null

  return (
    <div className="space-y-4">
      {sections.map((section, i) => (
        <MapaModulo
          key={section.id}
          section={section}
          index={i}
          unlocked={i === 0 || seccionCompleta(sections[i - 1], sectionProgress)}
          stats={estadoDelModulo(section, sectionProgress)}
          progress={sectionProgress[section.id]}
          nextLessonId={nextLessonId}
          pausa={pausa}
        />
      ))}
    </div>
  )
}
