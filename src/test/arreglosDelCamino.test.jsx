/**
 * Arreglos salidos de comparar la app publicada con el rediseño (dic 2026):
 * Logros y Perfil se abrían bajados, y la burbuja tapaba la lección anterior.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import App from '../App'
import CurriculumLessonScreen from '../screens/CurriculumLessonScreen'
import ResultScreen from '../screens/ResultScreen'
import TarjetaRetos from '../components/mapa/TarjetaRetos'
import MapaModulo from '../components/mapa/MapaModulo'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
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

describe('Retos en una línea', () => {
  it('empieza cerrada y al tocarla muestra los de hoy y los de la semana', () => {
    render(<TarjetaRetos />)
    const linea = screen.getByRole('button', { name: /Retos de hoy: \d de 3/ })
    expect(linea).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    fireEvent.click(linea)
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    fireEvent.click(screen.getByRole('tab', { name: 'Semana' }))
    expect(screen.getByText(/el lunes/)).toBeInTheDocument()
    fireEvent.click(linea)
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })
})

describe('Entrada y salida de una lección', () => {
  const abrir = (sectionProgress) => {
    useGameStore.setState({ sectionProgress })
    render(
      <MemoryRouter initialEntries={['/curriculo/m0-l1']}>
        <Routes><Route path="/curriculo/:lessonId" element={<CurriculumLessonScreen />} /></Routes>
      </MemoryRouter>,
    )
  }

  it('la primera de todas entra directo al ejercicio', () => {
    abrir({})
    expect(screen.queryByText('Empezar lección')).toBeNull()
    expect(screen.getByLabelText('Salir de la lección')).toBeInTheDocument()
  })

  it('las siguientes conservan la pantalla previa', () => {
    abrir({ m0: { lessonsCompleted: { otra: { completed: true } } } })
    expect(screen.getByText('Empezar lección')).toBeInTheDocument()
  })

  it('al reprobar, el botón principal es intentar de nuevo', () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/result', state: { lessonTitle: 'L', score: 0.2, xpEarned: 0, retryTo: '/x' } }]}>
        <ResultScreen />
      </MemoryRouter>,
    )
    expect(screen.getByRole('button', { name: 'Intentar de nuevo' })).toHaveClass('btn-3d-primary')
    expect(screen.getByRole('button', { name: 'Volver al inicio' })).not.toHaveClass('btn-3d-primary')
  })
})
