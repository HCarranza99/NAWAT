/**
 * tutorApagado.test.jsx — TUTOR_ACTIVO en false (ver data/funciones.js).
 *
 * El tutor de IA se apagó el 14-dic-2026 hasta que existan la confirmación de
 * edad y un limitador de uso: se usa sin cuenta, llegan menores por búsqueda y
 * lo que escriben sale hacia Anthropic, en EE. UU. Estas pruebas usan el
 * interruptor REAL y cuidan que ninguna lección muestre el tutor y que, aunque
 * algo llamara a askTutor, no salga nada hacia la edge function.
 *
 * El panel en sí (TutorChat) sigue probado en tutorPrivacidad.test.jsx, para
 * cuando se vuelva a encender.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

const invoke = vi.fn()
vi.mock('../lib/supabase', () => ({
  supabase: {
    functions: { invoke: (...a) => invoke(...a) },
    from: () => ({ insert: vi.fn().mockResolvedValue({ error: null }) }),
    rpc: vi.fn().mockResolvedValue({ error: null }),
  },
}))

const { TUTOR_ACTIVO } = await import('../data/funciones')
const { askTutor } = await import('../services/tutor')
const { default: CurriculumLessonScreen } = await import('../screens/CurriculumLessonScreen')

beforeEach(() => {
  invoke.mockReset().mockResolvedValue({ data: { reply: 'hola' }, error: null })
})

describe('tutor apagado', () => {
  it('el interruptor está apagado', () => {
    // Encenderlo exige antes publicar la función del repo y devolver al aviso
    // de privacidad el envío a Anthropic.
    expect(TUTOR_ACTIVO).toBe(false)
  })

  it('una lección no muestra el botón del tutor', async () => {
    render(
      <MemoryRouter initialEntries={['/curriculo/m0-l1']}>
        <Routes>
          <Route path="/curriculo/:lessonId" element={<CurriculumLessonScreen />} />
        </Routes>
      </MemoryRouter>,
    )

    // Pasa la introducción: el botón del tutor vive en la barra de los ejercicios.
    fireEvent.click(await screen.findByText('Empezar lección'))
    // La lección sí arrancó: está el botón para salir de ella.
    expect(await screen.findByLabelText('Salir de la lección')).toBeInTheDocument()
    expect(screen.queryByLabelText('Abrir el tutor')).not.toBeInTheDocument()
    expect(screen.queryByText('Tutor Nawat')).not.toBeInTheDocument()
  })

  it('askTutor no llama a la edge function', async () => {
    await expect(
      askTutor({ title: 'Los saludos', items: [] }, [{ role: 'user', content: 'hola' }]),
    ).rejects.toThrow(/desactivado/)
    expect(invoke).not.toHaveBeenCalled()
  })
})
