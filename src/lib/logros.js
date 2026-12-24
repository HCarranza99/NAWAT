import { BookOpen, Crown, Flame, Sparkles, Star, Trophy, Zap } from 'lucide-react'

import { GAME_CONFIG } from '../data/gameConfig'
import { seccionCompleta } from './lessonPath'

/**
 * Cifras del avance que usan Logros y Perfil. Vivía dentro de LogrosScreen; se
 * movió aquí para que el perfil muestre los mismos trofeos con las mismas reglas.
 */
export function resumenDeAvance(sections, sectionProgress, xp) {
  const level = Math.floor(xp / GAME_CONFIG.xp.perLevel) + 1
  const totalLessons = sections.reduce((acc, s) => {
    const prog = sectionProgress[s.id]
    if (!prog?.lessonsCompleted) return acc
    return acc + Object.values(prog.lessonsCompleted).filter((l) => l.completed).length
  }, 0)
  const totalStars = sections.reduce((acc, s) => {
    const prog = sectionProgress[s.id]
    if (!prog?.lessonsCompleted) return acc
    const ls = Object.values(prog.lessonsCompleted).reduce((sum, l) => sum + (l.stars || 0), 0)
    return acc + ls + (prog.bossStars || 0)
  }, 0)
  // Un módulo está completo cuando se terminan sus lecciones: el currículo v2 no
  // tiene examen final.
  const completedSections = sections.filter((s) => seccionCompleta(s, sectionProgress))
  return { level, totalLessons, totalStars, completedSections, totalSections: completedSections.length }
}

/**
 * Trofeos. Cada uno dice cuánto falta (`value` de `goal`) para que el trofeo
 * bloqueado muestre una barra de avance en vez de solo un candado.
 * `metal` elige el color de la medalla (ver components/ui/Medalla).
 */
export function buildAchievements({ xp, streak, totalLessons, totalStars, totalSections, level }) {
  const t = (id, icon, title, desc, value, goal, metal) => ({
    id, icon, title, desc, metal,
    value: Math.min(value, goal),
    goal,
    unlocked: value >= goal,
  })
  return [
    t('first', BookOpen, 'Primer paso', 'Completa tu primera lección', totalLessons, 1, 'pine'),
    t('five', Sparkles, 'En marcha', 'Completa 5 lecciones', totalLessons, 5, 'sky'),
    t('streak3', Flame, 'Constancia', 'Racha de 3 días', streak, 3, 'ember'),
    t('streak7', Flame, 'Imparable', 'Racha de 7 días', streak, 7, 'ember'),
    t('xp100', Zap, 'Centenario', 'Acumula 100 XP', xp, 100, 'pine'),
    // Se mide en XP (0 de 500) y no en niveles: "1/2" se leía como medio camino.
    t('level2', Trophy, 'Ascenso', 'Alcanza el nivel 2', level >= 2 ? GAME_CONFIG.xp.perLevel : xp, GAME_CONFIG.xp.perLevel, 'gold'),
    t('stars10', Star, 'Coleccionista', 'Reúne 10 estrellas', totalStars, 10, 'gold'),
    t('section1', Crown, 'Conquistador', 'Completa un módulo', totalSections, 1, 'violet'),
  ]
}
