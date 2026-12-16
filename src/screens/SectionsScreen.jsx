import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Lock,
  Map,
  Play,
  Sprout,
} from 'lucide-react'

import useGameStore from '../store/useGameStore'
import TorogozBadge from '../components/ui/TorogozBadge'
import Torogoz from '../components/ui/Torogoz'
import ReviewBadge from '../components/ui/ReviewBadge'
import { isLessonUnverified } from '../lib/verification'
import { useIsDesktop } from '../hooks/useMediaQuery'
import { useSections } from '../hooks/useSections'
import { rutaDeLaLeccion, seccionCompleta } from '../lib/lessonPath'

/**
 * Recibe el ÍNDICE, no el id. Antes hacía `sectionId - 1` para elegir el ícono,
 * lo cual funcionaba mientras los ids eran 1..5. Con los ids del currículo
 * ('m0'…'m5') esa resta da NaN, `icons[NaN]` es undefined y React revienta con
 * "Element type is invalid" — que se lee como un problema de imports y no lo es.
 */
function SectionGlyph({ index, color }) {
  const icons = [Sprout, Map, Play, Crown, Check]
  const Icon = icons[index % icons.length]

  return (
    <div
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border"
      style={{ color, backgroundColor: `${color}14`, borderColor: `${color}30` }}
    >
      <Icon className="h-5 w-5" strokeWidth={2.4} />
    </div>
  )
}

function ProgressBar({ value, color }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-muted-wash">
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={{ width: `${value}%`, backgroundColor: color }}
      />
    </div>
  )
}

export default function SectionsScreen() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const sections = useSections()
  const { sectionProgress } = useGameStore()
  const [expandedSection, setExpandedSection] = useState(() => sections[0]?.id ?? null)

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

  const isLessonUnlocked = (section, lessonIndex) => {
    if (lessonIndex === 0) return true
    const prevLesson = section.lessons[lessonIndex - 1]
    const prog = sectionProgress[section.id]
    return prog?.lessonsCompleted?.[prevLesson.id]?.completed === true
  }

  return (
    <div className="screen bg-surface-cream pb-28 lg:pb-12">
      {!isDesktop && (
      <header className="brand-header px-5 pb-6 pt-5">
        <div className="relative z-10 flex items-center gap-3">
          <TorogozBadge size={48} />
          <div>
            <p className="text-label font-bold uppercase tracking-[0.18em] text-brand-mint">Ruta de aprendizaje</p>
            <h1 className="mt-1 text-3xl font-black leading-none tracking-normal">Módulos</h1>
            <p className="mt-2 text-sm font-medium text-white/65">Tu camino para aprender náhuat</p>
          </div>
        </div>
      </header>

      )}
      <main className="space-y-3 px-5 pt-5 lg:mx-auto lg:max-w-[820px] lg:px-8 lg:pt-9">
        {isDesktop && (
        <div className="mb-3">
          <p className="text-label font-black uppercase tracking-[0.2em] text-ink-muted">Ruta de aprendizaje</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-ink">Módulos</h1>
          <p className="mt-1.5 text-sm font-medium text-ink-muted">Tu camino para aprender el idioma</p>
        </div>
        )}
        {sections.map((section, sectionIndex) => {
          const unlocked = isSectionUnlocked(sectionIndex)
          const stats = getSectionStats(section)
          const isExpanded = expandedSection === section.id

          return (
            <section
              key={section.id}
              data-testid="section-card"
              className={`overflow-hidden rounded-lg border border-hairline bg-white shadow-[0_12px_32px_rgba(37,48,42,0.06)] transition-all duration-300 ${
                !unlocked ? 'opacity-35 saturate-[0.25] scale-[0.98]' : ''
              }`}
            >
              <button
                className="grid w-full grid-cols-[72px_1fr_auto] items-center gap-3 px-3 py-3 text-left disabled:cursor-not-allowed"
                onClick={() => {
                  if (!unlocked) return
                  setExpandedSection(isExpanded ? null : section.id)
                }}
                disabled={!unlocked}
              >
                <div className="h-16 w-16 overflow-hidden rounded-md bg-[#f0ede5]">
                  <img src={section.image} alt="" className="h-full w-full object-cover" />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <SectionGlyph index={sectionIndex} color={section.color} />
                    <div className="min-w-0">
                      {/* El nombre náhuat va primero: es el nombre del módulo,
                          no un adorno. El español queda como apoyo. */}
                      <p className="truncate text-base font-black leading-tight text-ink">
                        {section.nawatTitle || section.title}
                      </p>
                      {section.nawatTitle && (
                        <p className="truncate text-xs font-bold text-ink-soft">{section.title}</p>
                      )}
                      <p className="mt-0.5 line-clamp-1 text-xs font-medium text-ink-muted">{section.description}</p>
                    </div>
                  </div>
                  {unlocked && (
                    <div className="mt-3">
                      <ProgressBar value={stats.progressPct} color={section.color} />
                      <p className="mt-1.5 text-label font-bold uppercase tracking-[0.12em] text-ink-muted">
                        {stats.completedLessons}/{stats.totalLessons} lecciones
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-surface-cream text-ink-soft">
                  {!unlocked ? (
                    <Lock className="h-4 w-4" />
                  ) : stats.sectionCompleted ? (
                    <Check className="h-5 w-5 text-brand-pine" />
                  ) : isExpanded ? (
                    <ChevronUp className="h-5 w-5" />
                  ) : (
                    <ChevronDown className="h-5 w-5" />
                  )}
                </div>
              </button>
              {isExpanded && unlocked && (
                <div className="space-y-3 border-t border-[#eee9de] bg-surface-raise px-3 py-4">
                  {section.lessons.map((lesson, lessonIndex) => {
                    const lessonUnlocked = isLessonUnlocked(section, lessonIndex)
                    const lessonProgress = sectionProgress[section.id]?.lessonsCompleted?.[lesson.id]
                    const lessonCompleted = lessonProgress?.completed === true
                    const isActive = lessonUnlocked && !lessonCompleted
                    const disabled = !lessonUnlocked

                    // Clases dinámicas de alto contraste para las lecciones
                    const getLessonCardClass = () => {
                      if (isActive) {
                        return "relative grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl border-2 border-brand-pine bg-gradient-to-r from-white to-[#f4fbf8] px-3.5 py-4 text-left shadow-[0_12px_28px_rgba(31,122,87,0.18),0_0_20px_rgba(31,122,87,0.1)] transition active:scale-[0.99] scale-[1.01] z-10"
                      }
                      if (lessonCompleted) {
                        return "grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl border border-correct/20 bg-[#f4fbf7] px-3.5 py-3.5 text-left transition active:scale-[0.99] opacity-80"
                      }
                      return "grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl border border-edge/60 bg-[#f4f3ee]/40 px-3.5 py-3 text-left opacity-35 cursor-not-allowed"
                    }

                    const getLessonIconClass = () => {
                      if (isActive) {
                        return "flex h-10 w-10 items-center justify-center rounded-lg bg-brand-pine text-white shadow-[0_6px_14px_rgba(31,122,87,0.25)] animate-pulse"
                      }
                      if (lessonCompleted) {
                        return "flex h-10 w-10 items-center justify-center rounded-lg bg-correct-pale text-brand-pine border border-correct/20"
                      }
                      return "flex h-10 w-10 items-center justify-center rounded-lg bg-muted-wash text-ink-faint"
                    }

                    return (
                      <button
                        key={lesson.id}
                        className={getLessonCardClass()}
                        onClick={() => !disabled && navigate(rutaDeLaLeccion(section, lesson))}
                        disabled={disabled}
                      >
                        <div className={getLessonIconClass()}>
                          {!lessonUnlocked ? (
                            <Lock className="h-4.5 w-4.5" />
                          ) : lessonCompleted ? (
                            <Check className="h-5.5 w-5.5" strokeWidth={3} />
                          ) : (
                            <Play className="h-4.5 w-4.5 fill-current" />
                          )}
                        </div>
                        
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className={`truncate text-sm font-black ${isActive ? 'text-brand-forest' : 'text-ink'}`}>
                              {lesson.title}
                            </p>
                            {isActive && (
                              <span className="rounded-full bg-brand-gold px-2 py-0.5 text-2xs font-black uppercase tracking-[0.12em] text-brand-forest shadow-xs">
                                JUGAR
                              </span>
                            )}
                            {isLessonUnverified(lesson) && <ReviewBadge />}
                          </div>
                          <p className="mt-1 line-clamp-1 text-xs font-semibold leading-relaxed text-ink-muted">
                            {lesson.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-black uppercase tracking-[0.1em] ${isActive ? 'text-brand-pine' : 'text-ink-muted'}`}>
                            +{lesson.xpReward}
                          </span>
                          <ArrowRight className={`h-4.5 w-4.5 ${isActive ? 'text-brand-pine translate-x-0.5' : 'text-ink-faint'}`} />
                        </div>

                        {/* Mini-Torogoz 3D Guía flotando sobre la lección activa */}
                        {isActive && (
                          <div className="absolute -top-3.5 -right-2.5 z-20 pointer-events-none drop-shadow-[0_6px_10px_rgba(0,0,0,0.18)] animate-bounce" style={{ animationDuration: '3s' }}>
                            <Torogoz emotion="explaining" size={42} />
                          </div>
                        )}
                      </button>
                    )
                  })}

                  {/* Rediseño del Boss/Reto Final con contraste radical */}
                  {section.boss && (() => {
                    const bossAvailable = stats.bossAvailable
                    const bossCompleted = stats.bossCompleted
                    const isBossActive = bossAvailable && !bossCompleted
                    const disabled = !bossAvailable

                    const getBossCardClass = () => {
                      if (isBossActive) {
                        return "relative grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl border-2 border-ember bg-gradient-to-r from-white to-[#fffbf4] px-3.5 py-4 text-left shadow-[0_12px_28px_rgba(199,121,24,0.2),0_0_20px_rgba(199,121,24,0.12)] transition active:scale-[0.99] scale-[1.01] z-10"
                      }
                      if (bossCompleted) {
                        return "grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl border border-correct/20 bg-[#f4fbf7] px-3.5 py-3.5 text-left transition active:scale-[0.99] opacity-80"
                      }
                      return "grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl border border-hairline/60 bg-[#f4f3ee]/40 px-3.5 py-3 text-left opacity-35 cursor-not-allowed"
                    }

                    const getBossIconClass = () => {
                      if (isBossActive) {
                        return "flex h-10 w-10 items-center justify-center rounded-lg bg-ember text-white shadow-[0_6px_14px_rgba(199,121,24,0.25)] animate-bounce"
                      }
                      if (bossCompleted) {
                        return "flex h-10 w-10 items-center justify-center rounded-lg bg-correct-pale text-brand-pine border border-correct/20"
                      }
                      return "flex h-10 w-10 items-center justify-center rounded-lg bg-[#f0ede5] text-ink-faint"
                    }

                    return (
                      <button
                        className={getBossCardClass()}
                        onClick={() => stats.bossAvailable && navigate(`/section/${section.id}/boss`)}
                        disabled={disabled}
                      >
                        <div className={getBossIconClass()}>
                          {!bossAvailable ? (
                            <Lock className="h-4.5 w-4.5" />
                          ) : bossCompleted ? (
                            <Check className="h-5.5 w-5.5" strokeWidth={3} />
                          ) : (
                            <Crown className="h-5 w-5" />
                          )}
                        </div>
                        
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-black text-ink">{section.boss.title}</p>
                            {isBossActive && (
                              <span className="rounded-full bg-[#e65100] px-2 py-0.5 text-2xs font-black uppercase tracking-[0.12em] text-white shadow-xs animate-pulse">
                                RETO FINAL
                              </span>
                            )}
                          </div>
                          <p className="mt-1 line-clamp-1 text-xs font-semibold leading-relaxed text-ink-muted">
                            {section.boss.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-black uppercase tracking-[0.1em] ${isBossActive ? 'text-ember' : 'text-ink-muted'}`}>
                            +{section.boss.xpReward}
                          </span>
                          <ArrowRight className={`h-4.5 w-4.5 ${isBossActive ? 'text-ember translate-x-0.5' : 'text-ink-faint'}`} />
                        </div>

                        {/* Mini-Torogoz 3D Guía flotando sobre el boss activo */}
                        {isBossActive && (
                          <div className="absolute -top-3.5 -right-2.5 z-20 pointer-events-none drop-shadow-[0_6px_10px_rgba(0,0,0,0.18)] animate-bounce" style={{ animationDuration: '3.0s' }}>
                            <Torogoz emotion="achievement" size={42} />
                          </div>
                        )}
                      </button>
                    )
                  })()}
                </div>
              )}
            </section>
          )
        })}
      </main>
    </div>
  )
}
