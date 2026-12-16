/**
 * Sensación de juego en la lección (auditoría visual, dic 2026).
 *
 * El emparejamiento termina mostrando el panel de acierto. Antes de arreglarlo,
 * el ejercicio volvía a avisar "terminé" en cada repintado y la lección
 * festejaba en bucle: la racha y el XP subían solos.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent, screen, act } from '@testing-library/react'
import LessonRunner from '../components/ui/LessonRunner'

vi.mock('../lib/sounds', () => ({
  playCorrect: vi.fn(),
  playWrong: vi.fn(),
  playComplete: vi.fn(),
  buzz: vi.fn(),
}))

const matching = {
  id: 'mt-x',
  type: 'matching',
  instruction: 'Une los pares',
  pairs: [
    { nahuat: 'kal', spanish: 'casa' },
    { nahuat: 'at', spanish: 'agua' },
  ],
}
const lesson = { id: 'l-x', title: 'Prueba', description: '', items: [matching] }

describe('LessonRunner · festejo del emparejamiento', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('festeja una sola vez y la racha no sube sola', async () => {
    render(<LessonRunner lesson={lesson} orderedItems={[matching]} onStart={async () => null} />)
    await act(async () => {
      fireEvent.click(screen.getByText('Empezar lección'))
    })
    matching.pairs.forEach((p) => {
      fireEvent.click(screen.getByText(p.nahuat))
      fireEvent.click(screen.getByText(p.spanish))
    })
    act(() => {
      vi.advanceTimersByTime(600)
    })
    expect(screen.getByText('Continuar')).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    // Con un solo acierto no hay pastilla de racha (aparece desde 2 seguidos).
    expect(screen.queryByLabelText(/aciertos seguidos/)).not.toBeInTheDocument()
  })
})
