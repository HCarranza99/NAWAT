/**
 * Mezcla del avance entre dispositivos (lib/mezclaDeProgreso.js).
 *
 * Regresión del 14-dic-2026: con la misma cuenta en una tablet y un teléfono,
 * en uno se veía el avance y en el otro todo en cero, porque cada dispositivo
 * elegía una copia entera y la subía encima de la otra.
 */
import { describe, it, expect } from 'vitest'
import { mezclarProgreso, diaJugado, difiereDeLaNube } from '../lib/mezclaDeProgreso'

const tablet = {
  xp: 120,
  streak: 3,
  lastPlayedDate: 20800,
  lessonProgress: { 'm1-l1': { completed: true, score: 0.9, stars: 3 } },
  sectionProgress: { m1: { lessonsCompleted: { 'm1-l1': { completed: true, score: 0.9, stars: 3 } }, bossCompleted: false } },
  srs: { tukey: { halfLife: 4, last: 1000, reps: 3, lapses: 0 } },
}
const telefono = {
  xp: 40,
  streak: 1,
  lastPlayedDate: 20802,
  lessonProgress: { 'm1-l2': { completed: true, score: 0.8, stars: 2 }, 'm1-l1': { completed: false, score: 0.5, stars: 1 } },
  sectionProgress: { m1: { lessonsCompleted: { 'm1-l2': { completed: true, score: 0.8, stars: 2 } }, bossCompleted: false } },
  srs: { tukey: { halfLife: 1, last: 2000, reps: 4, lapses: 1 }, nemi: { halfLife: 2, last: 1500, reps: 1, lapses: 0 } },
}
const vacio = { xp: 0, streak: 0, lastPlayedDate: null, lessonProgress: {}, sectionProgress: {}, srs: {} }

describe('mezclarProgreso', () => {
  it('un dispositivo en cero no borra el avance de la cuenta', () => {
    const m = mezclarProgreso(vacio, tablet)
    expect(m.xp).toBe(120)
    expect(m.lessonProgress['m1-l1'].completed).toBe(true)
    expect(m.sectionProgress.m1.lessonsCompleted['m1-l1'].stars).toBe(3)
    expect(m.srs.tukey.reps).toBe(3)
  })

  it('junta las lecciones de los dos y de cada una se queda con lo mejor', () => {
    const m = mezclarProgreso(tablet, telefono)
    expect(Object.keys(m.lessonProgress).sort()).toEqual(['m1-l1', 'm1-l2'])
    expect(m.lessonProgress['m1-l1']).toMatchObject({ completed: true, score: 0.9, stars: 3 })
    expect(Object.keys(m.sectionProgress.m1.lessonsCompleted).sort()).toEqual(['m1-l1', 'm1-l2'])
  })

  it('de cada tarjeta de repaso se queda con la repasada más recientemente', () => {
    const m = mezclarProgreso(tablet, telefono)
    expect(m.srs.tukey.last).toBe(2000)
    expect(m.srs.nemi).toBeDefined()
  })

  it('XP: el mayor, sin sumar; racha: la del que jugó más recientemente', () => {
    const m = mezclarProgreso(tablet, telefono)
    expect(m.xp).toBe(120)
    expect(m.lastPlayedDate).toBe(20802)
    expect(m.streak).toBe(1)
  })

  it('da lo mismo en cualquier orden y mezclar dos veces no cambia nada', () => {
    const ab = mezclarProgreso(tablet, telefono)
    const ba = mezclarProgreso(telefono, tablet)
    expect(ab.xp).toBe(ba.xp)
    expect(ab.lessonProgress).toEqual(ba.lessonProgress)
    expect(ab.srs).toEqual(ba.srs)
    const otraVez = mezclarProgreso(ab, telefono)
    expect(otraVez).toEqual(ab)
  })

  it('entiende la fecha de juego que viene de la nube como texto', () => {
    expect(diaJugado('20800')).toBe(20800)
    expect(diaJugado(20800)).toBe(20800)
    expect(diaJugado(null)).toBeNull()
    const m = mezclarProgreso({ ...vacio, streak: 2, lastPlayedDate: 20800 }, { ...vacio, streak: 5, lastPlayedDate: '20800' })
    expect(m.streak).toBe(5)
    expect(m.lastPlayedDate).toBe(20800)
  })

  it('sabe si la mezcla cambió algo respecto de la nube', () => {
    const m = mezclarProgreso(tablet, tablet)
    expect(difiereDeLaNube(m, tablet)).toBe(false)
    expect(difiereDeLaNube(mezclarProgreso(tablet, telefono), tablet)).toBe(true)
  })
})
