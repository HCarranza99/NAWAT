/**
 * Arreglos salidos de comparar la app publicada con el rediseño (dic 2026):
 * Logros y Perfil se abrían bajados, y la burbuja tapaba la lección anterior.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import App from '../App'
import MapaModulo from '../components/mapa/MapaModulo'
import { MemoryRouter } from 'react-router-dom'
import useGameStore, { PHASES } from '../store/useGameStore'

describe('Pestañas que abren desde arriba', () => {
  it.each(['Logros', 'Perfil'])('%s no hereda el desplazamiento del camino', async (nombre) => {
    window.history.pushState({}, '', '/')
    useGameStore.setState({
      studyPhase: PHASES.FREE, onboardingSeen: true, registrationCompletedAt: 1,
    })
    render(<App />)
    const pestana = (await screen.findAllByRole('link', { name: nombre }).catch(() => null))
      ?? screen.getAllByRole('button', { name: nombre })
    document.documentElement.scrollTop = 500
    fireEvent.click(pestana[0])
    expect(window.location.pathname).not.toBe('/')
    expect(document.documentElement.scrollTop).toBe(0)
  })
})

describe('Burbuja «Empezar»', () => {
  const lecciones = ['a', 'b', 'c'].map((id) => ({ id, title: id }))
  const tops = (nextLessonId, hechas) => {
    render(
      <MemoryRouter>
        <MapaModulo
          section={{ id: 's', title: 'S', lessons: lecciones }}
          index={0}
          unlocked
          stats={{ completedLessons: hechas.length, totalLessons: 3, progressPct: 0 }}
          progress={{ lessonsCompleted: Object.fromEntries(hechas.map((h) => [h, { completed: true }])) }}
          nextLessonId={nextLessonId}
        />
      </MemoryRouter>,
    )
    return lecciones.map((l) =>
      parseFloat(screen.getByLabelText(new RegExp(`^${l.id}(,|$)`)).parentElement.style.top))
  }

  it('deja más espacio solo sobre la lección que toca', () => {
    const [a, b, c] = tops('b', ['a'])
    expect(b - a).toBeGreaterThan(c - b)
  })

  it('si toca la primera, las paradas quedan parejas', () => {
    const [a, b, c] = tops('a', [])
    expect(b - a).toBe(c - b)
  })
})
