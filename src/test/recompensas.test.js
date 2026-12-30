import { describe, it, expect } from 'vitest'
import {
  aplicarTope, alDia, registrar, retosDelDia, semanaDe, vistaDeRetos,
  xpDeLeccion, xpDeRepaso, TOPE_XP_EXTRA_DIA, BONO_DIARIO,
} from '../lib/recompensas'

const HOY = 20802 // martes 15-dic-2026

describe('XP contra el farmeo', () => {
  it('aprobar por primera vez da todo el XP, sin tope', () => {
    expect(xpDeLeccion({ previa: undefined, score: 0.9, xpBruto: 80, hoy: HOY }))
      .toEqual({ xp: 80, motivo: 'primera', conTope: false })
  })

  it('repetir una aprobada sin subir estrellas no da XP', () => {
    const previa = { completed: true, stars: 3 }
    expect(xpDeLeccion({ previa, score: 1, xpBruto: 80, hoy: HOY }).xp).toBe(0)
  })

  it('subir estrellas da XP una vez al día', () => {
    const previa = { completed: true, stars: 1 }
    expect(xpDeLeccion({ previa, score: 1, xpBruto: 80, hoy: HOY }).motivo).toBe('mejora')
    expect(xpDeLeccion({ previa: { ...previa, xpDia: HOY }, score: 1, xpBruto: 80, hoy: HOY }).xp).toBe(0)
  })

  it('un intento fallido da XP una sola vez al día', () => {
    expect(xpDeLeccion({ previa: undefined, score: 0.5, xpBruto: 40, hoy: HOY }).xp).toBe(40)
    expect(xpDeLeccion({ previa: { completed: false, xpDia: HOY }, score: 0.5, xpBruto: 40, hoy: HOY }).xp).toBe(0)
  })

  it('el repaso solo paga las palabras que tocaba repasar', () => {
    expect(xpDeRepaso({ xpBruto: 100, aciertosVencidos: 0, aciertosTotales: 10 })).toBe(0)
    expect(xpDeRepaso({ xpBruto: 100, aciertosVencidos: 5, aciertosTotales: 10 })).toBe(50)
  })

  it('el tope diario se renueva al cambiar de día', () => {
    const a = aplicarTope(TOPE_XP_EXTRA_DIA - 10, null, HOY)
    const b = aplicarTope(50, a.bolsa, HOY)
    expect(b.xp).toBe(10)
    expect(aplicarTope(50, b.bolsa, HOY + 1).xp).toBe(50)
  })
})

describe('Retos', () => {
  it('los mismos tres retos para todos en un día', () => {
    expect(retosDelDia(HOY)).toEqual(retosDelDia(HOY))
    expect(new Set(retosDelDia(HOY)).size).toBe(3)
  })

  it('sin lecciones por hacer solo queda el reto de repaso', () => {
    expect(retosDelDia(HOY, { quedanLecciones: false })).toEqual(['repaso10'])
  })

  it('la semana empieza el lunes', () => {
    // 14-dic-2026 es lunes y 20-dic domingo
    expect(semanaDe(HOY - 1)).toBe(semanaDe(HOY + 5))
    expect(semanaDe(HOY + 6)).toBe(semanaDe(HOY) + 1)
  })

  it('cumplir un reto paga una sola vez', () => {
    let e = alDia(null, HOY)
    e = { ...e, diarios: { ...e.diarios, ids: ['nota90', 'sinPerder', 'nueva'] } }
    const leccion = { tipo: 'leccion', score: 0.95, sinPerder: false, mejorSeguidilla: 3, nueva: false, aprobadaNueva: false }
    const r1 = registrar(e, leccion, HOY)
    expect(r1.cumplidos.map((c) => c.id)).toContain('nota90')
    const r2 = registrar(r1.estado, leccion, HOY)
    expect(r2.cumplidos.map((c) => c.id)).not.toContain('nota90')
    expect(r2.estado.cacao).toBe(r1.estado.cacao)
  })

  it('los tres del día dan el bono', () => {
    let e = alDia(null, HOY)
    e = { ...e, diarios: { ...e.diarios, ids: ['nota90', 'sinPerder', 'nueva'] } }
    const { estado, cumplidos } = registrar(e, {
      tipo: 'leccion', score: 1, sinPerder: true, mejorSeguidilla: 9, nueva: true, aprobadaNueva: true,
    }, HOY)
    expect(cumplidos.map((c) => c.id)).toContain('bono')
    expect(estado.cacao).toBe(10 + 15 + 10 + BONO_DIARIO)
  })

  it('la seguidilla cuenta la mejor, no la suma', () => {
    let e = alDia(null, HOY)
    e = { ...e, diarios: { ...e.diarios, ids: ['seguidas8', 'nota90', 'nueva'] } }
    const ev = (n) => ({ tipo: 'leccion', score: 0.5, mejorSeguidilla: n })
    const r = registrar(registrar(e, ev(5), HOY).estado, ev(5), HOY)
    expect(r.estado.diarios.progreso.seguidas8).toBe(5)
  })

  it('la constancia cuenta días distintos de la semana', () => {
    let estado = null
    for (const d of [HOY, HOY, HOY + 1]) {
      estado = registrar(estado, { tipo: 'repaso', vencidos: 0 }, d).estado
    }
    expect(vistaDeRetos(estado, HOY + 1).semanales.find((r) => r.id === 'constancia').avance).toBe(2)
  })

  it('un día nuevo trae retos nuevos y conserva el cacao', () => {
    const { estado } = registrar(null, { tipo: 'repaso', vencidos: 50 }, HOY)
    const manana = alDia(estado, HOY + 1)
    expect(manana.cacao).toBe(estado.cacao)
    expect(manana.diarios.progreso).toEqual({})
  })
})
