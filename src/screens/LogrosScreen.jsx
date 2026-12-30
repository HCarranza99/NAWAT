import { motion } from 'motion/react'
import { Award, BookOpen, Crown, Medal, Star, Trophy, Zap } from 'lucide-react'

import useGameStore from '../store/useGameStore'
import Leaderboard from '../components/ui/Leaderboard'
import { CLASIFICACION_VISIBLE } from '../data/funciones'
import { useSections } from '../hooks/useSections'
import { buildAchievements, resumenDeAvance } from '../lib/logros'
import Medalla from '../components/ui/Medalla'
import { torogozSrc } from '../components/ui/torogozPoses'

function SummaryStat({ icon: Icon, value, label, tone }) {
  return (
    <div className="surface-card flex items-center gap-3 p-3.5">
      <Icon className={`h-5 w-5 shrink-0 ${tone}`} />
      <div className="min-w-0">
        <p className="text-xl font-black leading-none text-ink tabular-nums">{value}</p>
        <p className="mt-1 text-2xs font-bold uppercase tracking-[0.12em] text-ink-muted">{label}</p>
      </div>
    </div>
  )
}

export default function LogrosScreen() {
  const sections = useSections()
  const { xp, streak, sectionProgress } = useGameStore()

  const { level, totalLessons, totalStars, completedSections, totalSections } = resumenDeAvance(sections, sectionProgress, xp)

  const achievements = buildAchievements({ xp, streak, totalLessons, totalStars, totalSections, level })
  const unlockedCount = achievements.filter((a) => a.unlocked).length

  return (
    <div className="screen bg-surface-cream pb-28 lg:pb-12">
      {/* Vitrina: cuántos trofeos hay y el Torogoz con la medalla. */}
      <header className="relative overflow-hidden px-5 pb-6 pt-5 text-white lg:mx-auto lg:mt-9 lg:max-w-[1000px] lg:rounded-3xl"
        style={{ background: 'radial-gradient(circle at 85% 20%, rgba(244,162,97,0.35) 0, transparent 50%), linear-gradient(160deg, var(--brand-forest-2) 0%, var(--brand-forest) 75%)' }}
      >
        <div className="relative z-10 flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-label font-black uppercase tracking-[0.18em] text-brand-mint">Tus trofeos</p>
            <h1 className="mt-1 text-3xl font-black leading-none tracking-tight">Logros</h1>
            <p className="mt-2 text-sm font-semibold text-white/70">{unlockedCount} de {achievements.length} desbloqueados</p>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-gradient-to-r from-brand-gold-light to-brand-gold" style={{ width: `${Math.round((unlockedCount / achievements.length) * 100)}%` }} />
            </div>
          </div>
          <img src={torogozSrc('achievement')} alt="" aria-hidden="true" className="torogoz torogoz-achievement w-28 shrink-0 drop-shadow-[0_12px_20px_rgba(0,0,0,0.35)]" />
        </div>
      </header>

      <main className="space-y-6 px-5 pt-5 lg:mx-auto lg:max-w-[1000px] lg:px-10 lg:pt-9">
        {/* Resumen */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryStat icon={Zap} value={xp} label="XP total" tone="text-brand-pine" />
          <SummaryStat icon={Star} value={totalStars} label="Estrellas" tone="text-ember" />
          <SummaryStat icon={BookOpen} value={totalLessons} label="Lecciones" tone="text-[#2f6fb2]" />
          <SummaryStat icon={Crown} value={totalSections} label="Módulos" tone="text-[#8d4ac3]" />
        </section>

        {/* Tabla de clasificación. Va acá arriba a propósito: es lo que más
            invita a volver, y debajo de los trofeos quedaría enterrada.
            Oculta mientras no tenga alias: ver data/funciones.js. */}
        {CLASIFICACION_VISIBLE && <Leaderboard />}

        {/* Insignias por sección */}
        {totalSections > 0 && (
          <section>
            <div className="mb-3 flex items-center gap-2">
              <Award className="h-5 w-5 text-brand-pine" />
              <h2 className="text-sm font-black uppercase tracking-[0.12em] text-ink">Insignias</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {completedSections.map((section) => (
                <div
                  key={section.id}
                  className="flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-extrabold text-ink"
                  style={{ borderColor: `${section.color}55`, backgroundColor: `${section.color}12` }}
                >
                  <Medal className="h-4 w-4" style={{ color: section.color }} />
                  {section.title}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Trofeos */}
        <section>
          <div className="mb-3 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-ember" />
            <h2 className="text-sm font-black uppercase tracking-[0.12em] text-ink">Trofeos</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {achievements.map((a, i) => (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, y: 12, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: i * 0.05, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className={`relative flex flex-col items-center rounded-2xl border-2 bg-white px-3 pb-3.5 pt-4 text-center ${
                  a.unlocked ? 'border-gold-line shadow-[0_4px_0_var(--gold-line)]' : 'border-hairline shadow-[0_4px_0_var(--hairline)]'
                }`}
              >
                <Medalla icon={a.icon} metal={a.metal} unlocked={a.unlocked} size={60} className={a.unlocked ? 'torogoz-happy' : ''} />
                <p className={`mt-2 text-sm font-black leading-tight ${a.unlocked ? 'text-ink' : 'text-ink-soft'}`}>{a.title}</p>
                <p className="mt-0.5 text-xs font-semibold leading-snug text-ink-muted">{a.desc}</p>
                {a.unlocked ? (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-gold-wash px-2 py-0.5 text-2xs font-black uppercase tracking-[0.1em] text-gold-ink">
                    <Star className="h-3 w-3 fill-brand-gold text-brand-gold" /> Ganado
                  </span>
                ) : (
                  <div className="mt-2 w-full">
                    <div className="h-2 overflow-hidden rounded-full bg-track">
                      <div className="h-full rounded-full bg-brand-pine" style={{ width: `${Math.round((a.value / a.goal) * 100)}%` }} />
                    </div>
                    <p className="mt-1 text-2xs font-black tabular-nums text-ink-muted">{a.value}/{a.goal}</p>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
