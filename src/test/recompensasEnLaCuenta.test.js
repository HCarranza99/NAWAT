/**
 * Cacao y retos guardados en la cuenta.
 *
 * Mezcla entre dispositivos (nadie pierde lo cobrado) y guardado seguro
 * mientras la columna `recompensas` todavía no existe en Supabase.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mezclarRecompensas, mezclarProgreso, difiereDeLaNube } from '../lib/mezclaDeProgreso'

const HOY = 20817
const SEMANA = Math.floor((HOY + 3) / 7)

const telefono = {
  cacao: 40,
  diarios: { dia: HOY, ids: ['nueva', 'nota90', 'repaso10'], progreso: { nueva: 1, repaso10: 4 }, cobrados: ['nueva'], bono: false },
  semanales: { semana: SEMANA, progreso: { tramo: 2, constancia: 2 }, cobrados: [], dias: [HOY - 1, HOY] },
  bolsaXp: { dia: HOY, xp: 30 },
}
const tablet = {
  cacao: 25,
  diarios: { dia: HOY, ids: ['nueva', 'nota90', 'repaso10'], progreso: { nota90: 1, repaso10: 10 }, cobrados: ['nota90', 'repaso10'], bono: false },
  semanales: { semana: SEMANA, progreso: { tramo: 1, memoria: 10, constancia: 2 }, cobrados: [], dias: [HOY - 2, HOY] },
  bolsaXp: { dia: HOY, xp: 60 },
}

describe('mezclarRecompensas', () => {
  it('mismo día y semana: avance mayor de cada reto y unión de lo cobrado', () => {
    const m = mezclarRecompensas(telefono, tablet)
    expect(m.cacao).toBe(40)
    expect(m.diarios.progreso).toEqual({ nueva: 1, nota90: 1, repaso10: 10 })
    expect(m.diarios.cobrados.sort()).toEqual(['nota90', 'nueva', 'repaso10'])
    expect(m.semanales.dias).toEqual([HOY - 2, HOY - 1, HOY])
    expect(m.semanales.progreso).toEqual({ tramo: 2, memoria: 10, constancia: 3 })
    expect(m.bolsaXp).toEqual({ dia: HOY, xp: 60 })
  })

  it('días distintos: quedan los retos del día más reciente', () => {
    const ayer = { ...tablet, diarios: { ...tablet.diarios, dia: HOY - 1 }, bolsaXp: { dia: HOY - 1, xp: 150 } }
    const m = mezclarRecompensas(ayer, telefono)
    expect(m.diarios).toEqual(telefono.diarios)
    expect(m.bolsaXp).toEqual(telefono.bolsaXp)
  })

  it('da lo mismo en cualquier orden y al repetirla', () => {
    const ab = mezclarRecompensas(telefono, tablet)
    const ba = mezclarRecompensas(tablet, telefono)
    expect(ab.cacao).toBe(ba.cacao)
    expect(ab.diarios.progreso).toEqual(ba.diarios.progreso)
    expect(ab.semanales.dias).toEqual(ba.semanales.dias)
    expect(mezclarRecompensas(ab, ab)).toEqual(ab)
  })

  it('si un lado no tiene nada, queda el otro', () => {
    expect(mezclarRecompensas(null, tablet)).toBe(tablet)
    expect(mezclarRecompensas(telefono, null)).toBe(telefono)
    expect(mezclarRecompensas(null, null)).toBeNull()
  })

  it('mezclarProgreso incluye las recompensas', () => {
    expect(mezclarProgreso({ recompensas: telefono }, { recompensas: tablet }).recompensas.cacao).toBe(40)
  })

  it('sin la columna en la nube, el cacao no cuenta como diferencia', () => {
    const local = { xp: 10, recompensas: telefono }
    expect(difiereDeLaNube(local, { xp: 10, recompensas: undefined })).toBe(false)
    expect(difiereDeLaNube(local, { xp: 10, recompensas: null })).toBe(true)
  })
})

const upsert = vi.fn()
vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }) },
    from: () => ({ upsert: (...a) => upsert(...a) }),
  },
}))

describe('saveProgressToCloud sin la columna', () => {
  beforeEach(() => { upsert.mockReset(); vi.resetModules() })

  it('reintenta sin recompensas y no las vuelve a mandar', async () => {
    const { saveProgressToCloud } = await import('../services/auth')
    upsert
      .mockResolvedValueOnce({ error: { code: 'PGRST204', message: "Could not find the 'recompensas' column of 'user_profiles' in the schema cache" } })
      .mockResolvedValue({ error: null })
    const estado = { xp: 5, recompensas: telefono, sectionProgress: {}, srs: {} }
    expect(await saveProgressToCloud(estado)).toBe(true)
    expect(upsert).toHaveBeenCalledTimes(2)
    expect(upsert.mock.calls[0][0]).toHaveProperty('recompensas')
    expect(upsert.mock.calls[1][0]).not.toHaveProperty('recompensas')
    expect(upsert.mock.calls[1][0].xp).toBe(5)

    expect(await saveProgressToCloud(estado)).toBe(true)
    expect(upsert).toHaveBeenCalledTimes(3)
    expect(upsert.mock.calls[2][0]).not.toHaveProperty('recompensas')
  })

  it('con la columna, guarda el cacao', async () => {
    const { saveProgressToCloud } = await import('../services/auth')
    upsert.mockResolvedValue({ error: null })
    expect(await saveProgressToCloud({ xp: 5, recompensas: telefono })).toBe(true)
    expect(upsert.mock.calls[0][0].recompensas).toEqual(telefono)
  })
})
