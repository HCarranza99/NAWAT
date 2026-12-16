import { useState } from 'react'
import { Bean, CalendarCheck, Check, Flame, Heart, RotateCcw, Sparkles, Sprout, Target, Trophy, Zap } from 'lucide-react'

import useGameStore from '../../store/useGameStore'
import { diaLocal, vistaDeRetos, BONO_DIARIO } from '../../lib/recompensas'
import { findNextLesson } from '../../lib/lessonPath'
import { useSections } from '../../hooks/useSections'

const ICONOS = {
  nota90: Target,
  sinPerder: Heart,
  seguidas8: Zap,
  repaso10: RotateCcw,
  nueva: Sprout,
  tramo: Trophy,
  constancia: Flame,
  perfectas: Sparkles,
  memoria: CalendarCheck,
}

/**
 * Retos de hoy y de la semana, encima del camino. Cada uno con su barra: se
 * ven las metas antes de empezar, no solo el premio al final.
 */
export default function TarjetaRetos() {
  const [pestana, setPestana] = useState('hoy')
  const recompensas = useGameStore((s) => s.recompensas)
  const sectionProgress = useGameStore((s) => s.sectionProgress)
  const sections = useSections()
  const hoy = diaLocal()
  const vista = vistaDeRetos(recompensas, hoy, {
    quedanLecciones: Boolean(findNextLesson(sections, sectionProgress)),
  })
  const filas = pestana === 'hoy' ? vista.diarios : vista.semanales
  const hechosHoy = vista.diarios.filter((r) => r.hecho).length

  return (
    <section className="surface-card p-3" data-testid="tarjeta-retos">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex rounded-xl bg-muted-wash p-1" role="tablist">
          {[['hoy', `Hoy ${hechosHoy}/${vista.diarios.length}`], ['semana', 'Semana']].map(([id, texto]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={pestana === id}
              onClick={() => setPestana(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-black transition ${
                pestana === id ? 'bg-white text-ink shadow-[0_2px_0_var(--hairline)]' : 'text-ink-muted'
              }`}
            >
              {texto}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-1 rounded-full border border-gold-line bg-gold-wash px-2.5 py-1 text-sm font-black text-gold-ink" aria-label={`${vista.cacao} semillas de cacao`}>
          <Bean className="h-4 w-4 text-ember" />
          {vista.cacao}
        </span>
      </div>

      <ul className="space-y-2">
        {filas.map((r) => {
          const Icono = ICONOS[r.id] || Target
          const pct = Math.round((r.avance / r.meta) * 100)
          return (
            <li key={r.id} className="flex items-center gap-2.5" data-reto={r.id} data-hecho={r.hecho ? 'true' : 'false'}>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 ${
                r.hecho ? 'border-correct bg-correct text-white' : 'border-hairline bg-white text-brand-pine'
              }`}>
                {r.hecho ? <Check className="h-4 w-4" strokeWidth={3} /> : <Icono className="h-4 w-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={`truncate text-sm font-bold ${r.hecho ? 'text-ink-muted line-through' : 'text-ink'}`}>{r.texto}</p>
                  <span className="shrink-0 text-2xs font-black tabular-nums text-ink-muted">{r.avance}/{r.meta}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-track">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ${r.hecho ? 'bg-correct' : 'bg-brand-gold'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
              <span className={`flex w-12 shrink-0 items-center justify-end gap-0.5 text-xs font-black ${r.hecho ? 'text-ink-faint' : 'text-gold-ink'}`}>
                <Bean className="h-3.5 w-3.5" />{r.premio}
              </span>
            </li>
          )
        })}
      </ul>

      <p className="mt-2.5 text-2xs font-semibold text-ink-muted">
        {pestana === 'hoy'
          ? vista.bono
            ? '¡Retos de hoy completos! Mañana salen otros.'
            : `Cumple los ${vista.diarios.length} y ganas ${BONO_DIARIO} semillas más.`
          : `Cambian en ${vista.diasParaLunes} ${vista.diasParaLunes === 1 ? 'día' : 'días'}, el lunes.`}
      </p>
    </section>
  )
}
