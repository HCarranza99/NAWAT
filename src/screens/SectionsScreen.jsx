import useGameStore from '../store/useGameStore'
import TorogozBadge from '../components/ui/TorogozBadge'
import StatsChips from '../components/ui/StatsChips'
import MapaModulo from '../components/mapa/MapaModulo'
import { useSections } from '../hooks/useSections'
import { findNextLesson, seccionCompleta } from '../lib/lessonPath'

/**
 * Módulos como un camino de juego: cada módulo es un tramo con su paisaje,
 * sus paradas y un cofre al final. La lógica de desbloqueo es la misma de
 * antes (un módulo se abre al terminar el anterior; una lección, al terminar
 * la previa), ahora repartida entre esta pantalla y MapaModulo.
 */
export default function SectionsScreen() {
  const sections = useSections()
  const { sectionProgress } = useGameStore()

  const isSectionUnlocked = (sectionIndex) => {
    if (sectionIndex === 0) return true
    return seccionCompleta(sections[sectionIndex - 1], sectionProgress)
  }

  const getSectionStats = (section) => {
    const prog = sectionProgress[section.id] || { lessonsCompleted: {}, bossCompleted: false }
    const totalLessons = section.lessons.length
    // Se cuentan SOLO las lecciones de esta sección. Antes se contaban todas las
    // claves completadas del objeto de progreso, que con contenido viejo guardado
    // podía dar más lecciones hechas que las que la sección tiene.
    const completedLessons = section.lessons.filter(
      (l) => prog.lessonsCompleted?.[l.id]?.completed,
    ).length
    const allLessonsDone = completedLessons >= totalLessons
    const bossAvailable = allLessonsDone && Boolean(section.boss)
    const bossCompleted = prog.bossCompleted === true
    const sectionCompleted = seccionCompleta(section, sectionProgress)
    // El boss cuenta como un paso más solo si la sección tiene uno.
    const pasos = totalLessons + (section.boss ? 1 : 0)
    const hechos = completedLessons + (section.boss && bossCompleted ? 1 : 0)
    const progressPct = pasos > 0 ? Math.round((hechos / pasos) * 100) : 0

    return { totalLessons, completedLessons, allLessonsDone, bossAvailable, bossCompleted, sectionCompleted, progressPct }
  }

  const next = findNextLesson(sections, sectionProgress)
  const nextLessonId = next?.lesson?.id ?? null

  return (
    <div className="screen bg-surface-cream pb-28 lg:pb-12">
      <header className="sticky top-0 z-30 border-b border-hairline bg-surface-cream/92 px-4 pb-3 pt-4 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:pt-9">
        <div className="mx-auto flex max-w-[480px] items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <TorogozBadge size={40} />
            <div className="min-w-0">
              <h1 className="text-2xl font-black leading-none tracking-tight text-ink">Módulos</h1>
              <p className="mt-1 truncate text-xs font-semibold text-ink-muted">Tu camino para aprender náhuat</p>
            </div>
          </div>
          <StatsChips />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[480px] space-y-4 pt-4">
        {sections.map((section, sectionIndex) => (
          <MapaModulo
            key={section.id}
            section={section}
            index={sectionIndex}
            unlocked={isSectionUnlocked(sectionIndex)}
            stats={getSectionStats(section)}
            progress={sectionProgress[section.id]}
            nextLessonId={nextLessonId}
          />
        ))}
      </main>
    </div>
  )
}
