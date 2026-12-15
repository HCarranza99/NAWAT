/**
 * Sincronización del avance con la cuenta (services/sincronizacion.js).
 *
 * Simula dos dispositivos con la misma cuenta sobre una "nube" en memoria.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

const nube = { fila: null, fallaLectura: false, subidas: 0 }

vi.mock('../services/auth', () => ({
  leerProgresoDeLaNube: vi.fn(async () => {
    if (nube.fallaLectura) return { ok: false, progreso: null }
    return { ok: true, progreso: nube.fila ? structuredClone(nube.fila) : null }
  }),
  saveProgressToCloud: vi.fn(async (estado) => {
    nube.subidas += 1
    nube.fila = structuredClone({
      xp: estado.xp,
      streak: estado.streak,
      lastPlayedDate: estado.lastPlayedDate,
      lessonProgress: estado.lessonProgress,
      sectionProgress: estado.sectionProgress,
      srs: estado.srs,
    })
    return true
  }),
}))
vi.mock('../lib/logger', () => ({ logError: vi.fn() }))

const { default: useGameStore } = await import('../store/useGameStore')
const { sincronizarConLaNube } = await import('../services/sincronizacion')

const CUENTA = 'cuenta-1'
const base = { authUserId: CUENTA, xp: 0, streak: 0, lastPlayedDate: null, lessonProgress: {}, sectionProgress: {}, srs: {} }
const avanceTablet = {
  xp: 150, streak: 4, lastPlayedDate: 20800,
  lessonProgress: { 'm1-l1': { completed: true, score: 1, stars: 3 } },
  sectionProgress: { m1: { lessonsCompleted: { 'm1-l1': { completed: true, score: 1, stars: 3 } }, bossCompleted: false } },
  srs: { tukey: { halfLife: 4, last: 1000, reps: 3, lapses: 0 } },
}

/** Corre `fn` con el estado de un dispositivo y devuelve cómo quedó. */
async function enDispositivo(estado, fn) {
  useGameStore.setState(estado)
  await fn()
  const s = useGameStore.getState()
  return { ...base, xp: s.xp, streak: s.streak, lastPlayedDate: s.lastPlayedDate, lessonProgress: s.lessonProgress, sectionProgress: s.sectionProgress, srs: s.srs }
}

beforeEach(() => {
  nube.fila = null
  nube.fallaLectura = false
  nube.subidas = 0
  useGameStore.setState(base)
})

describe('sincronizarConLaNube', () => {
  it('un teléfono nuevo en cero recibe el avance de la cuenta y no lo pisa', async () => {
    nube.fila = structuredClone(avanceTablet)
    const telefono = await enDispositivo({ ...base }, () => sincronizarConLaNube(CUENTA))
    expect(telefono.xp).toBe(150)
    expect(telefono.lessonProgress['m1-l1'].completed).toBe(true)
    // La mezcla no cambió nada respecto de la nube: no se sube.
    expect(nube.subidas).toBe(0)
    expect(nube.fila.xp).toBe(150)
  })

  it('si no se puede leer la nube, no sube nada', async () => {
    nube.fila = structuredClone(avanceTablet)
    nube.fallaLectura = true
    await enDispositivo({ ...base }, () => sincronizarConLaNube(CUENTA))
    expect(nube.subidas).toBe(0)
    expect(nube.fila.xp).toBe(150)
  })

  it('dos dispositivos con avance distinto terminan con lo mismo', async () => {
    let tablet = { ...base, ...structuredClone(avanceTablet) }
    let telefono = {
      ...base, xp: 60, streak: 1, lastPlayedDate: 20801,
      lessonProgress: { 'm1-l2': { completed: true, score: 0.8, stars: 2 } },
      sectionProgress: { m1: { lessonsCompleted: { 'm1-l2': { completed: true, score: 0.8, stars: 2 } }, bossCompleted: false } },
      srs: { nemi: { halfLife: 2, last: 1500, reps: 1, lapses: 0 } },
    }
    tablet = await enDispositivo(tablet, () => sincronizarConLaNube(CUENTA))
    telefono = await enDispositivo(telefono, () => sincronizarConLaNube(CUENTA))
    tablet = await enDispositivo(tablet, () => sincronizarConLaNube(CUENTA))

    for (const d of [tablet, telefono]) {
      expect(Object.keys(d.lessonProgress).sort()).toEqual(['m1-l1', 'm1-l2'])
      expect(Object.keys(d.srs).sort()).toEqual(['nemi', 'tukey'])
      expect(d.xp).toBe(150)
    }
    expect(tablet.lessonProgress).toEqual(telefono.lessonProgress)
    expect(nube.fila.lessonProgress).toEqual(tablet.lessonProgress)
  })

  it('cuenta sin perfil todavía: sube el avance local', async () => {
    await enDispositivo({ ...base, ...structuredClone(avanceTablet) }, () => sincronizarConLaNube(CUENTA))
    expect(nube.subidas).toBe(1)
    expect(nube.fila.xp).toBe(150)
  })

  it('dos llamadas al mismo tiempo hacen una sola sincronización', async () => {
    useGameStore.setState({ ...base, ...structuredClone(avanceTablet) })
    const [a, b] = [sincronizarConLaNube(CUENTA), sincronizarConLaNube(CUENTA)]
    expect(a).toBe(b)
    await a
    expect(nube.subidas).toBe(1)
  })

  it('no sube si la cuenta cambió mientras se leía', async () => {
    nube.fila = structuredClone(avanceTablet)
    useGameStore.setState({ ...base, authUserId: 'otra-cuenta' })
    const r = await sincronizarConLaNube(CUENTA)
    expect(r.ok).toBe(false)
    expect(nube.subidas).toBe(0)
  })
})
