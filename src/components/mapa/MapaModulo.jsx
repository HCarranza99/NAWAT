import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Crown, Lock, Play, Star } from 'lucide-react'

import paisaje from '../../assets/mapa/paisaje.svg'
import TorogozAnimado from '../ui/TorogozAnimado'
import { rutaDeLaLeccion } from '../../lib/lessonPath'

/**
 * Un módulo como tramo del camino: estandarte arriba y las lecciones como
 * paradas sobre un paisaje (volcán, río, cafetal, milpa). El Torogoz se posa
 * en la lección que toca y el cofre del final se abre al terminar el módulo.
 */

const PASO = 104 // separación vertical entre paradas, en px
const ARRIBA = 128 // espacio sobre la primera parada (cabe la burbuja)
const AIRE_BURBUJA = 80 // espacio extra para que la burbuja no tape la parada anterior
const ZIGZAG = [50, 28, 50, 72] // posición horizontal de cada parada, en %
// Cada módulo muestra otra franja del paisaje y alterna su orientación, para
// que el camino no se vea igual de un módulo a otro.
const FRANJAS = ['50% 0%', '50% 52%', '50% 100%']

export default function MapaModulo({ section, index, unlocked, stats, progress, nextLessonId, pausa = false }) {
  const navigate = useNavigate()
  const actualRef = useRef(null)
  const prog = progress || { lessonsCompleted: {} }

  const paradas = section.lessons.map((lesson, i) => {
    const lp = prog.lessonsCompleted?.[lesson.id]
    const completed = lp?.completed === true
    const prevDone = i === 0 || prog.lessonsCompleted?.[section.lessons[i - 1].id]?.completed === true
    const abierta = unlocked && prevDone
    return {
      key: lesson.id,
      lesson,
      completed,
      stars: lp?.stars || 0,
      current: lesson.id === nextLessonId,
      locked: !abierta,
      onClick: abierta ? () => navigate(rutaDeLaLeccion(section, lesson)) : null,
    }
  })
  if (section.boss) {
    paradas.push({
      key: 'boss',
      lesson: section.boss,
      boss: true,
      completed: stats.bossCompleted,
      stars: prog.bossStars || 0,
      current: stats.bossAvailable && !stats.bossCompleted && nextLessonId === section.boss.id,
      locked: !stats.bossAvailable,
      onClick: stats.bossAvailable ? () => navigate(rutaDeLaLeccion(section, section.boss, true)) : null,
    })
  }
  const total = paradas.length + 1 // + cofre
  const actual = paradas.findIndex((p) => p.current)
  const pos = (i) => ({
    x: ZIGZAG[(i + index) % ZIGZAG.length],
    y: ARRIBA + i * PASO + (actual > 0 && i >= actual ? AIRE_BURBUJA : 0),
  })
  const alto = pos(total - 1).y + 70
  const hechas = paradas.filter((p) => p.completed).length

  // Al entrar, la lección que toca queda a la vista. Solo se desplaza si no
  // se ve: en el inicio, arriba están la meta y los retos, y no deben quedar
  // fuera de la pantalla cuando la lección ya cabe debajo.
  useEffect(() => {
    actualRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [])

  const tramos = []
  for (let i = 0; i < total - 1; i += 1) {
    const a = pos(i)
    const b = pos(i + 1)
    const my = (a.y + b.y) / 2
    tramos.push({ d: `M${a.x} ${a.y} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`, lit: i < hechas })
  }

  return (
    <section className="relative">
      {/* Estandarte del módulo */}
      <div
        data-testid="section-card"
        data-locked={unlocked ? 'false' : 'true'}
        className={`relative z-10 mx-4 overflow-hidden rounded-2xl p-4 text-white ${unlocked ? '' : 'grayscale-[0.7]'}`}
        style={{
          background: unlocked
            ? `radial-gradient(circle at 88% 10%, ${section.color || '#f4a261'}55 0, transparent 52%), linear-gradient(160deg, var(--brand-forest-2) 0%, var(--brand-forest) 75%)`
            : 'linear-gradient(160deg, #6d756e 0%, #4c544e 80%)',
          boxShadow: unlocked ? '0 5px 0 #0a1f1b, 0 14px 30px rgba(16,47,41,0.25)' : '0 5px 0 #3b413c',
        }}
      >
        <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 shrink-0 overflow-hidden max-[359px]:hidden rounded-xl border-2 border-white/20 bg-white/10">
            <img src={section.image} alt="" className={`h-full w-full object-cover ${unlocked ? '' : 'opacity-60'}`} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-2xs font-black uppercase tracking-[0.16em] text-brand-mint">Módulo {index + 1}</p>
            <p className="truncate text-lg font-black leading-tight">{section.nawatTitle || section.title}</p>
            {section.nawatTitle && <p className="truncate text-xs font-bold text-white/70">{section.title}</p>}
          </div>
          {unlocked ? (
            <span className="flex h-11 min-w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-white/12 px-2 text-center">
              <span className="text-sm font-black leading-none tabular-nums">{stats.completedLessons}/{stats.totalLessons}</span>
              <span className="mt-0.5 text-2xs font-bold text-white/60">lecciones</span>
            </span>
          ) : (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/12" aria-label="Módulo bloqueado">
              <Lock className="h-5 w-5" />
            </span>
          )}
        </div>
        {unlocked && (
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-brand-gold transition-[width] duration-700" style={{ width: `${stats.progressPct}%` }} />
          </div>
        )}
        {!unlocked && <p className="mt-2 text-xs font-bold text-white/75">Termina el módulo anterior para abrirlo.</p>}
      </div>

      {/* Camino */}
      <div className="relative -mt-6 overflow-hidden" style={{ height: alto + 24 }}>
        <img
          src={paisaje}
          alt=""
          aria-hidden="true"
          className={`absolute inset-0 h-full w-full object-cover ${unlocked ? '' : 'opacity-45 grayscale'}`}
          style={{ objectPosition: FRANJAS[index % FRANJAS.length], transform: index % 2 ? 'scaleX(-1)' : undefined }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-surface-cream to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-surface-cream to-transparent" />

        <svg className="absolute left-0 top-6 w-full" style={{ height: alto }} viewBox={`0 0 100 ${alto}`} preserveAspectRatio="none" aria-hidden="true">
          {tramos.map((t, i) => (
            <path key={`b${i}`} d={t.d} className="mapa-tramo" style={{ animationDelay: `${i * 90}ms` }} fill="none" stroke="rgba(255,255,255,0.92)" strokeWidth="16" strokeLinecap="round" vectorEffect="non-scaling-stroke" pathLength="1" />
          ))}
          {tramos.map((t, i) => (
            <path key={`d${i}`} d={t.d} fill="none" stroke={t.lit ? 'var(--brand-gold)' : 'rgba(109,117,110,0.35)'} strokeWidth={t.lit ? 8 : 4} strokeDasharray={t.lit ? undefined : '2 10'} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>

        <div className="absolute inset-x-0 top-6" style={{ height: alto }}>
          {paradas.map((p, i) => {
            const { x, y } = pos(i)
            const estado = p.completed ? 'hecha' : p.current ? 'actual' : p.locked ? 'cerrada' : 'abierta'
            const Icono = p.completed ? Check : p.locked ? Lock : p.boss ? Crown : Play
            return (
              <div key={p.key} className="absolute" style={{ left: `${x}%`, top: y }}>
                <button
                  ref={p.current ? actualRef : null}
                  data-tutorial={p.current ? 'leccion' : undefined}
                  type="button"
                  onClick={p.onClick || undefined}
                  disabled={!p.onClick}
                  aria-label={`${p.lesson.title}${p.completed ? ', completada' : p.locked ? ', bloqueada' : ''}`}
                  className={`mapa-parada mapa-parada-${estado} ${p.boss ? 'mapa-parada-jefe' : ''}`}
                  // Margen para que la burbuja de arriba y la barra de abajo no la tapen.
                  style={{ animationDelay: `${120 + i * 90}ms`, scrollMarginTop: 180, scrollMarginBottom: 130 }}
                >
                  <Icono className="h-7 w-7" strokeWidth={p.completed ? 3.2 : 2.6} fill={estado === 'actual' || estado === 'abierta' ? 'currentColor' : 'none'} />
                </button>
                {p.completed && (
                  <span className="pointer-events-none absolute left-1/2 top-[34px] flex -translate-x-1/2 gap-0.5" aria-hidden="true">
                    {[0, 1, 2].map((s) => (
                      <Star key={s} className={`h-3.5 w-3.5 ${s < p.stars ? 'fill-brand-gold text-brand-gold-deep' : 'fill-white text-edge'}`} strokeWidth={2} />
                    ))}
                  </span>
                )}
                {p.current && (
                  <>
                    <div
                      data-tutorial="leccion"
                      className="mapa-torogoz pointer-events-none absolute"
                      style={x > 50 ? { right: 26, top: -44 } : { left: 26, top: -44 }}
                    >
                      <TorogozAnimado gesto="saludar" emotion="greeting" size={78} pausa={pausa} />
                    </div>
                    <button
                      type="button"
                      onClick={p.onClick || undefined}
                      data-tutorial="leccion"
                      className="mapa-burbuja absolute bottom-[50px] left-1/2 -translate-x-1/2"
                    >
                      <span className="line-clamp-2 w-max max-w-[190px] whitespace-normal text-balance text-xs leading-tight font-bold text-ink-soft">{p.lesson.title}</span>
                      <span className="mt-0.5 block text-sm font-black uppercase tracking-[0.08em] text-brand-pine">Empezar</span>
                    </button>
                  </>
                )}
              </div>
            )
          })}

          {/* Cofre del final del módulo */}
          {(() => {
            const { x, y } = pos(total - 1)
            const abierto = stats.sectionCompleted
            return (
              <div className="absolute" style={{ left: `${x}%`, top: y }}>
                <span
                  className={`mapa-parada mapa-cofre ${abierto ? 'mapa-cofre-abierto' : ''} ${unlocked ? '' : 'grayscale'}`}
                  style={{ animationDelay: `${120 + (total - 1) * 90}ms` }}
                  role="img"
                  aria-label={abierto ? 'Módulo completo' : 'Cofre del módulo, se abre al terminarlo'}
                >
                  <Cofre abierto={abierto} />
                </span>
              </div>
            )
          })()}
        </div>
      </div>
    </section>
  )
}

function Cofre({ abierto }) {
  return (
    <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
      {abierto && <circle cx="24" cy="18" r="13" fill="#fff3c4" opacity="0.9" />}
      <rect x="7" y="22" width="34" height="18" rx="3" fill="#b4642a" />
      <rect x="7" y="22" width="34" height="5" fill="#8f4a1c" />
      {abierto ? (
        <path d="M7 22 L12 8 L36 8 L41 22 Z" fill="#cf7a36" />
      ) : (
        <path d="M7 22 Q7 10 24 10 Q41 10 41 22 Z" fill="#cf7a36" />
      )}
      <rect x="21" y="20" width="6" height="9" rx="1.5" fill="#f4c25b" stroke="#8a4b12" strokeWidth="1.2" />
      <rect x="11" y="22" width="3" height="18" fill="#f4c25b" />
      <rect x="34" y="22" width="3" height="18" fill="#f4c25b" />
      {abierto && (
        <g fill="#ffd34d">
          <circle cx="18" cy="15" r="2.2" />
          <circle cx="29" cy="12" r="2.6" />
          <circle cx="24" cy="17" r="1.8" />
        </g>
      )}
    </svg>
  )
}
