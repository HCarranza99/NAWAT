/**
 * telemetriaApagada.test.jsx — TELEMETRIA_ACTIVA en false (ver data/funciones.js).
 *
 * Hasta el 14-dic-2026 (el cambio se escribió el 4-dic, pero producción siguió
 * con el build del 1-nov) quien tenía participante de antes de noviembre seguía
 * mandando sesiones, intentos y respuestas. Esa cohorte admitía desde 10 años y
 * ya no hay forma de saber quién es menor, así que se dejó de recoger para
 * todos. Estas pruebas usan el interruptor REAL y cuidan que, aun con un
 * participante guardado en el dispositivo:
 *   1. services/analytics no escribe nada;
 *   2. user_profiles no recibe participant_id (ni lo crea ni lo borra);
 *   3. error_log no liga el error a nadie;
 *   4. la encuesta de entrada no se ofrece.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

const insert = vi.fn()
const upsert = vi.fn()
const rpc = vi.fn()
const getUser = vi.fn()

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({ insert: (...a) => insert(...a), upsert: (...a) => upsert(...a) }),
    rpc: (...a) => rpc(...a),
    auth: { getUser: (...a) => getUser(...a) },
  },
}))

const { TELEMETRIA_ACTIVA } = await import('../data/funciones')
const analytics = await import('../services/analytics')
const { saveProgressToCloud } = await import('../services/auth')
const { logError, _resetTopes } = await import('../lib/logger')
const { default: useGameStore, PHASES, STORAGE_KEY } = await import('../store/useGameStore')
const { default: ResultScreen } = await import('../screens/ResultScreen')

const PARTICIPANTE = '11111111-2222-4333-8444-555555555555'

beforeEach(() => {
  for (const f of [insert, upsert, rpc, getUser]) f.mockReset()
  insert.mockResolvedValue({ error: null })
  upsert.mockResolvedValue({ error: null })
  rpc.mockResolvedValue({ error: null })
  getUser.mockResolvedValue({ data: { user: { id: 'auth-1' } }, error: null })
  _resetTopes()
  localStorage.clear()
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
  useGameStore.setState({
    studyPhase: PHASES.FREE,
    participantId: PARTICIPANTE,
    currentSessionId: 'sesion-1',
    entrySurveyCompletedAt: null,
    entrySurveyDismissed: false,
    sectionProgress: {},
    streak: 0,
  })
})

describe('telemetría apagada', () => {
  it('el interruptor está apagado', () => {
    // Si alguien lo enciende, esta prueba obliga a pasar antes por el aviso.
    expect(TELEMETRIA_ACTIVA).toBe(false)
  })

  it('analytics no escribe nada, ni siquiera con un participante guardado', async () => {
    const leccion = { id: 'l1', title: 'Los saludos' }
    const ejercicio = { id: 'e1', type: 'choice' }

    expect(await analytics.createParticipant(null, null, 'free')).toBeNull()
    expect(await analytics.startSession(PARTICIPANTE)).toBeNull()
    expect(await analytics.startLessonAttempt(PARTICIPANTE, 's', leccion)).toBeNull()
    await analytics.endSession('s', Date.now())
    await analytics.completeLessonAttempt('a', Date.now(), 1, 3, 10)
    await analytics.logExerciseResponse(PARTICIPANTE, 's', 'a', ejercicio, true, Date.now())
    await analytics.saveConsent(PARTICIPANTE, '1.0.0', 'texto')
    await analytics.saveQuestionnaireResponse(PARTICIPANTE, 's', 'entrada', 'ent_1', { valueText: 'x' })
    await analytics.markPretestCompleted(PARTICIPANTE)
    expect(await analytics.saveParticipantRegistration(PARTICIPANTE, { age: 20 })).toBe(false)

    expect(insert).not.toHaveBeenCalled()
    expect(rpc).not.toHaveBeenCalled()
  })

  it('la cuenta guarda el avance sin mandar participant_id', async () => {
    await saveProgressToCloud({ participantId: PARTICIPANTE, xp: 42 })

    expect(upsert).toHaveBeenCalledTimes(1)
    const fila = upsert.mock.calls[0][0]
    expect(fila.xp).toBe(42)
    // Ausente, no null: null borraría el enlace que ya existe, y eso es una
    // decisión sobre los datos que no se toma desde la app.
    expect(fila).not.toHaveProperty('participant_id')
  })

  it('error_log no liga el error al participante', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { participantId: PARTICIPANTE } }))

    logError('cualquierCosa', new Error('falló'))

    expect(insert).toHaveBeenCalledTimes(1)
    expect(insert.mock.calls[0][0].participant_id).toBeNull()
  })

  it('no ofrece la encuesta de entrada al aprobar la primera lección', async () => {
    render(
      <MemoryRouter initialEntries={[{
        pathname: '/result',
        state: { lessonTitle: 'Los saludos', score: 0.9, xpEarned: 40, returnTo: '/sections' },
      }]}>
        <Routes>
          <Route path="/result" element={<ResultScreen />} />
          <Route path="/encuesta" element={<div>Encuesta</div>} />
          <Route path="*" element={<div>Siguió de largo</div>} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByText('Volver al inicio'))

    await waitFor(() => expect(screen.getByText('Siguió de largo')).toBeInTheDocument())
    expect(screen.queryByText('Encuesta')).not.toBeInTheDocument()
  })
})
