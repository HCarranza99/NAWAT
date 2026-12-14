/**
 * tutorPrivacidad.test.jsx — lo que se le manda al tutor de IA.
 *
 * El tutor se usa sin cuenta y lo que se escribe viaja a Anthropic (EE. UU.).
 * Llega gente por búsqueda, menores incluidos. Estas pruebas cuidan que correos,
 * teléfonos y DUI no salgan del teléfono, que los números normales de una
 * pregunta sí pasen, y que el chat avise antes de que la persona escriba.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import { MARCA_DATO_QUITADO, quitarDatosPersonales } from '../lib/datosPersonales'

const askTutor = vi.fn()
vi.mock('../services/tutor', () => ({ askTutor: (...a) => askTutor(...a) }))

const { default: TutorChat } = await import('../components/ui/TutorChat')

describe('quitarDatosPersonales', () => {
  it.each([
    ['mi correo es ana.lopez@gmail.com', 'mi correo es [dato quitado]'],
    ['llamame al 7123-4567', 'llamame al [dato quitado]'],
    ['mi número +503 7123 4567 gracias', 'mi número [dato quitado] gracias'],
    ['mi DUI es 01234567-8', 'mi DUI es [dato quitado]'],
    ['teléfono 22223333', 'teléfono [dato quitado]'],
  ])('quita "%s"', (entrada, salida) => {
    expect(quitarDatosPersonales(entrada)).toBe(salida)
  })

  it.each([
    '¿Cómo se dice 3 en náhuat?',
    'Estoy en la lección 12 del módulo 2',
    'Lo aprendí en 2026',
    '¿Qué significa Kwawit?',
  ])('deja intacto "%s"', (texto) => {
    expect(quitarDatosPersonales(texto)).toBe(texto)
  })

  it('aguanta lo que no es texto', () => {
    expect(quitarDatosPersonales(undefined)).toBe('')
  })
})

describe('el chat del tutor', () => {
  beforeEach(() => {
    askTutor.mockReset().mockResolvedValue('¡Claro!')
  })

  const abrir = () => render(
    <MemoryRouter>
      <TutorChat lesson={{ title: 'Los saludos', items: [] }} open onClose={() => {}} />
    </MemoryRouter>,
  )

  it('avisa que no se escriban datos personales y a dónde va el mensaje', () => {
    abrir()
    const aviso = screen.getByRole('note')
    expect(aviso).toHaveTextContent(/no escribas tu nombre/i)
    expect(aviso).toHaveTextContent(/Anthropic/)
    expect(aviso).toHaveTextContent(/Estados Unidos/)
  })

  it('manda el mensaje sin el teléfono, y muestra lo que de verdad se mandó', async () => {
    abrir()
    const campo = screen.getByLabelText('Tu pregunta para el tutor')
    fireEvent.change(campo, { target: { value: 'Soy Ana, mi cel es 7123-4567. ¿Qué es Kwawit?' } })
    fireEvent.click(screen.getByLabelText('Enviar'))

    await waitFor(() => expect(askTutor).toHaveBeenCalledTimes(1))
    const enviados = askTutor.mock.calls[0][1]
    expect(enviados[0].content).not.toContain('7123')
    expect(enviados[0].content).toContain(MARCA_DATO_QUITADO)
    expect(screen.getByText(/mi cel es \[dato quitado\]/)).toBeInTheDocument()
  })

  it('no deja escribir mensajes larguísimos', () => {
    abrir()
    expect(screen.getByLabelText('Tu pregunta para el tutor')).toHaveAttribute('maxLength', '500')
  })
})
