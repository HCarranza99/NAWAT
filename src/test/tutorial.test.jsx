import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MascotTutorial from '../components/ui/MascotTutorial'
import HomeScreen from '../screens/HomeScreen'
import { GAME_CONFIG } from '../data/gameConfig'
import useGameStore, { PHASES } from '../store/useGameStore'

const siguiente = () => fireEvent.click(screen.getByText('Siguiente'))

describe('Tutorial del inicio', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
      const [x, y, w, h] = (this.dataset?.caja || '50,60,20,20').split(',').map(Number)
      return { left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, x, y }
    })
  })
  afterEach(() => vi.restoreAllMocks())

  it('el inicio tiene marcado todo lo que el tutorial señala', () => {
    useGameStore.setState({ studyPhase: PHASES.FREE, onboardingSeen: false })
    render(<MemoryRouter><HomeScreen /></MemoryRouter>)
    siguiente()
    expect(screen.queryByTestId('foco-tutorial')).toBeNull()
    expect(screen.getByLabelText(`${GAME_CONFIG.lives.max} vidas restantes`)).toBeInTheDocument()
    expect(screen.getByText(new RegExp(`Comienzas con ${GAME_CONFIG.lives.max} vidas`))).toBeInTheDocument()
    siguiente()
    expect(screen.getByTestId('foco-tutorial')).toBeInTheDocument()
    siguiente()
    expect(screen.getByTestId('foco-tutorial')).toBeInTheDocument()
  })

  it('el recuadro abarca todas las piezas de lo señalado', () => {
    render(
      <>
        <i data-tutorial="progreso" data-caja="100,20,40,20" />
        <i data-tutorial="progreso" data-caja="150,20,30,20" />
        <MascotTutorial onClose={() => {}} />
      </>
    )
    siguiente()
    siguiente()
    expect(screen.getByTestId('foco-tutorial')).toHaveStyle({ left: '90px', top: '10px', width: '100px', height: '40px' })
  })

  it('si no encuentra lo que señala, no dibuja ningún recuadro', () => {
    render(<MascotTutorial onClose={() => {}} />)
    siguiente()
    siguiente()
    expect(screen.queryByTestId('foco-tutorial')).toBeNull()
  })
})
