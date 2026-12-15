/**
 * Última sesión en el perfil.
 *
 * REGRESIÓN QUE FIJA ESTO
 * `lastPlayedDate` se guarda como número de día local, y el perfil lo pasaba a
 * `new Date(...)` como si fueran milisegundos: todo el mundo veía "miércoles,
 * 31 de diciembre" (la fecha 0 en la hora de El Salvador), jugara cuando jugara
 * (reportado por Hugo el 14-dic-2026).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import useGameStore, { PHASES } from '../store/useGameStore'
import { fechaDeUltimaSesion, textoDeUltimaSesion } from '../lib/ultimaSesion'

vi.mock('../services/analytics', () => ({
  createParticipant: vi.fn().mockResolvedValue('participante-nuevo'),
  saveParticipantRegistration: vi.fn().mockResolvedValue(true),
  startSession: vi.fn().mockResolvedValue('sesion'),
  endSession: vi.fn(),
  logExerciseResponse: vi.fn(),
  startLessonAttempt: vi.fn().mockResolvedValue('intento'),
  completeLessonAttempt: vi.fn(),
  saveQuestionnaireResponse: vi.fn(),
  markPretestCompleted: vi.fn(),
  markPosttestUnlocked: vi.fn(),
  markPosttestCompleted: vi.fn(),
}))

vi.mock('../services/auth', () => ({
  onAuthStateChange: (cb) => { queueMicrotask(() => cb(null)); return () => {} },
  loadProgressFromCloud: vi.fn().mockResolvedValue(null),
  leerProgresoDeLaNube: vi.fn().mockResolvedValue({ ok: true, progreso: null }),
  saveProgressToCloud: vi.fn().mockResolvedValue(true),
  signOut: vi.fn().mockResolvedValue({ error: null }),
  signInWithEmail: vi.fn(),
  signInWithGoogle: vi.fn(),
  signUpWithEmail: vi.fn(),
  getCurrentUser: vi.fn().mockResolvedValue(null),
}))

vi.mock('../data/questionnaires', () => ({
  INTERVENTION_MS: 999999999,
  INTERVENTION_MINUTES: 999999999,
  PRETEST_ITEMS: [], POSTTEST_ITEMS: [], ENTRY_SURVEY_ITEMS: [],
  PRACTICE_ITEM: { code: 'p', item_type: 'likert_5', question_text: 'q', polarity: 'positive', is_required: true, order_index: 0 },
  CONSENT_VERSION: '1.0.0', CONSENT_TEXT: '',
  LIKERT_5_LABELS: {}, LIKERT_5_SHORT_LABELS: {},
}))

const { default: App } = await import('../App')

// Igual que recordPlay en el store.
const diaDe = (d) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000)

describe('fechaDeUltimaSesion', () => {
  const ahora = new Date(2026, 11, 14, 18, 30)

  it('convierte el número de día guardado en la fecha local real', () => {
    const fecha = fechaDeUltimaSesion(diaDe(new Date(2026, 11, 10, 9)), ahora)
    expect([fecha.getFullYear(), fecha.getMonth(), fecha.getDate()]).toEqual([2026, 11, 10])
  })

  it('acepta el día como texto numérico o AAAA-MM-DD, como llega de la nube', () => {
    const dia = diaDe(new Date(2026, 11, 10, 9))
    expect(fechaDeUltimaSesion(String(dia), ahora)?.getDate()).toBe(10)
    expect(fechaDeUltimaSesion('2026-12-10', ahora)?.getDate()).toBe(10)
  })

  it('no inventa una fecha si falta el dato o no tiene sentido', () => {
    expect(fechaDeUltimaSesion(null, ahora)).toBeNull()
    expect(fechaDeUltimaSesion('', ahora)).toBeNull()
    expect(fechaDeUltimaSesion(0, ahora)).toBeNull()
    expect(fechaDeUltimaSesion('basura', ahora)).toBeNull()
    // Milisegundos de una fecha real: no es un número de día.
    expect(fechaDeUltimaSesion(ahora.getTime(), ahora)).toBeNull()
    // En el futuro.
    expect(fechaDeUltimaSesion(diaDe(ahora) + 30, ahora)).toBeNull()
  })
})

describe('textoDeUltimaSesion', () => {
  const ahora = new Date(2026, 11, 14, 18, 30)

  it('dice "hoy" y "ayer" cuando toca', () => {
    expect(textoDeUltimaSesion(diaDe(ahora), ahora)).toBe('hoy')
    expect(textoDeUltimaSesion(diaDe(ahora) - 1, ahora)).toBe('ayer')
  })

  it('da la fecha real para días anteriores, nunca 1969', () => {
    const texto = textoDeUltimaSesion(diaDe(new Date(2026, 11, 10, 9)), ahora)
    expect(texto).toMatch(/10 de diciembre/)
    expect(texto).not.toMatch(/31/)
  })

  it('agrega el año si la sesión fue otro año', () => {
    expect(textoDeUltimaSesion('2025-11-03', ahora)).toMatch(/2025/)
  })
})

describe('Perfil: última sesión', () => {
  function enPerfil(lastPlayedDate) {
    useGameStore.setState({
      studyPhase: PHASES.FREE,
      authUserId: null,
      isGuestMode: true,
      participantId: 'participante-1',
      participantName: 'María',
      participantAge: 24,
      participantResidence: 'sonsonate',
      participantDistrict: 'sonsonate-nahuizalco',
      registrationCompletedAt: '2026-08-16T00:00:00.000Z',
      registrationPromptDismissed: true,
      onboardingSeen: true,
      enrolledInStudy: false,
      xp: 340,
      streak: 3,
      lastPlayedDate,
    })
    window.history.replaceState({}, '', '/')
    render(<App />)
  }

  async function irAPerfil() {
    await waitFor(() => {
      expect(screen.queryByLabelText('Navegación principal')).toBeInTheDocument()
    })
    fireEvent.click(within(screen.getByLabelText('Navegación principal')).getByLabelText('Perfil'))
  }

  beforeEach(() => {
    window.history.replaceState({}, '', '/')
  })

  it('muestra "hoy" si jugó hoy, no el 31 de diciembre', async () => {
    enPerfil(diaDe(new Date()))
    await irAPerfil()
    await waitFor(() => expect(screen.getByText('Última sesión: hoy')).toBeInTheDocument())
    expect(screen.queryByText(/31 de diciembre/)).not.toBeInTheDocument()
  })

  it('no muestra la línea si no hay una sesión válida', async () => {
    enPerfil(null)
    await irAPerfil()
    await waitFor(() => expect(screen.getByTestId('sesion-local')).toBeInTheDocument())
    expect(screen.queryByText(/Última sesión/)).not.toBeInTheDocument()
  })
})
