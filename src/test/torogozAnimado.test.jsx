import { render, waitFor } from '@testing-library/react'
import TorogozAnimado from '../components/ui/TorogozAnimado'
import { cargarMotor, dibujoCon, GOLPES_LLEGADA } from '../lib/motorTorogoz'

const conMenosMovimiento = (activo) =>
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    matches: activo && query.includes('reduced-motion'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))

const montarAve = async () => {
  const motor = await cargarMotor()
  const caja = document.createElement('div')
  caja.innerHTML = motor.dibujo
  return { motor, svg: caja.firstElementChild, ave: motor.crear(caja.firstElementChild) }
}

describe('Torogoz animado', () => {
  afterEach(() => vi.restoreAllMocks())

  it('dibuja todos los gestos sin valores rotos, de principio a fin', async () => {
    const { motor, svg, ave } = await montarAve()
    for (const [nombre, gesto] of Object.entries(motor.gestos)) {
      // La pose es una función del tiempo: se revisa entera sin tener que dibujarla.
      for (let i = 0; i <= 100; i++) {
        const pose = gesto.f((gesto.dur * i) / 100)
        const rotos = Object.keys(pose).filter((canal) => !Number.isFinite(pose[canal]))
        expect(rotos, `${nombre} al ${i}%`).toEqual([])
      }
      ave.ir(nombre, Math.min(1, gesto.dur / 2))
      expect(svg.outerHTML, nombre).not.toMatch(/NaN|undefined|Infinity/)
    }
  })

  it('los aciertos seguidos nunca repiten la misma reacción', async () => {
    const { ave } = await montarAve()
    const racha = Array.from({ length: 40 }, () => ave.variar('feliz'))
    expect(racha.some((r, i) => r === racha[i - 1])).toBe(false)
    expect(new Set(racha)).toEqual(new Set(['feliz', 'guino', 'bailecito']))
  })

  it('las estrellas del resultado coinciden con las caídas de la llegada', async () => {
    const { motor } = await montarAve()
    motor.gestos.llegada.golpes.forEach((g, i) => expect(GOLPES_LLEGADA[i]).toBeCloseTo(g, 2))
  })

  it('dos torogoces en pantalla no comparten ids', async () => {
    const { dibujo } = await cargarMotor()
    const ids = (s) => [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    const a = dibujoCon(dibujo, 'a')
    expect(ids(a).filter((id) => ids(dibujoCon(dibujo, 'b')).includes(id))).toEqual([])
    for (const [, id] of a.matchAll(/url\(#([^)]+)\)/g)) expect(ids(a)).toContain(id)
  })

  it('se dibuja y se limpia al desmontar', async () => {
    const cancelar = vi.spyOn(window, 'cancelAnimationFrame')
    const { container, unmount } = render(<TorogozAnimado gesto="casi" size={82} />)
    await waitFor(() => expect(container.querySelector('svg')).toBeInTheDocument())
    unmount()
    expect(cancelar).toHaveBeenCalled()
  })

  it('en pausa espera quieto y arranca al quitarla', async () => {
    const cuadro = vi.spyOn(window, 'requestAnimationFrame')
    const { container, rerender } = render(<TorogozAnimado gesto="saludar" pausa />)
    await waitFor(() => expect(container.querySelector('svg')).toBeInTheDocument())
    expect(cuadro).not.toHaveBeenCalled()
    rerender(<TorogozAnimado gesto="saludar" />)
    expect(cuadro).toHaveBeenCalled()
  })

  it('al cambiar de gesto conserva el dibujo, sin parpadeo', async () => {
    const { container, rerender } = render(<TorogozAnimado gesto="saludar" />)
    await waitFor(() => expect(container.querySelector('svg')).toBeInTheDocument())
    const antes = container.querySelector('svg')
    rerender(<TorogozAnimado gesto="casi" />)
    expect(container.querySelector('svg')).toBe(antes)
  })

  it('con movimiento reducido queda quieto en una pose', async () => {
    conMenosMovimiento(true)
    const cuadro = vi.spyOn(window, 'requestAnimationFrame')
    const { container } = render(<TorogozAnimado gesto="llegada" />)
    await waitFor(() => expect(container.querySelector('svg')).toBeInTheDocument())
    expect(cuadro).not.toHaveBeenCalled()
  })
})
