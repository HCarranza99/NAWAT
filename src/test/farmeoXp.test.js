import { describe, it, expect, beforeEach } from 'vitest'
import useGameStore from '../store/useGameStore'

const base = { sectionId: 'm0', lessonId: 'm0-l1', xpBruto: 80, sinPerder: true, mejorSeguidilla: 4 }

beforeEach(() => {
  useGameStore.setState({ xp: 0, sectionProgress: {}, recompensas: null })
})

describe('Repetir una lección ya no farmea XP', () => {
  it('la primera aprobación suma y repetirla igual no suma', () => {
    const primera = useGameStore.getState().terminarLeccion({ ...base, score: 1 })
    expect(primera.xp).toBe(80)
    const repetida = useGameStore.getState().terminarLeccion({ ...base, score: 1 })
    expect(repetida).toMatchObject({ xp: 0, motivo: 'sin-mejora' })
    expect(useGameStore.getState().xp).toBe(80)
  })

  it('mejorar estrellas suma una vez al día', () => {
    useGameStore.getState().terminarLeccion({ ...base, score: 0.75 })
    const mejora = useGameStore.getState().terminarLeccion({ ...base, score: 1 })
    expect(mejora.xp).toBeGreaterThan(0)
    expect(useGameStore.getState().sectionProgress.m0.lessonsCompleted['m0-l1'].stars).toBe(3)
  })

  it('los retos avanzan y guardan cacao', () => {
    useGameStore.getState().terminarLeccion({ ...base, score: 1 })
    const rec = useGameStore.getState().recompensas
    expect(rec.semanales.progreso.tramo).toBe(1)
    expect(rec.semanales.progreso.perfectas).toBe(1)
  })
})
