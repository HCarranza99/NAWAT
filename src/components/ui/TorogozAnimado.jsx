import { useEffect, useId, useRef, useState } from 'react'
import Torogoz from './Torogoz'
import { cargarMotor, dibujoCon, motorListo, POSE_FIJA } from '../../lib/motorTorogoz'

// Mismo encuadre que las imágenes: el torogoz de pie llena el cuadro y las alas,
// los saltos y el confeti se salen de él.
const ENCUADRE = { x: -10, y: -20, lado: 1200 }

const quiereMenosMovimiento = () =>
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)

/**
 * Torogoz vectorial con los gestos nuevos.
 *
 * - `gesto`: saludar, feliz, casi, triste, celebrar, llegada, reposo. `feliz`
 *   alterna solo entre salto, guiño y bailecito. Al terminar vuelve a reposo.
 * - `emotion`: la imagen de siempre, por si el motor no se puede cargar.
 * - `pausa`: espera quieto y arranca el gesto al quitarla.
 */
export default function TorogozAnimado({ gesto = 'reposo', emotion = 'idle', size = 132, pausa = false }) {
  const caja = useRef(null)
  const ave = useRef(null)
  const sufijo = useId().replace(/[^\w-]/g, '')
  const [motor, setMotor] = useState(motorListo)
  const [fallo, setFallo] = useState(false)
  const [aLaVista, setALaVista] = useState(true)

  useEffect(() => {
    if (motor) return undefined
    let vivo = true
    cargarMotor().then(
      (m) => vivo && setMotor(m),
      () => vivo && setFallo(true)
    )
    return () => {
      vivo = false
    }
  }, [motor])

  // Fuera de la pantalla no se anima: el camino es largo y sería gastar batería.
  useEffect(() => {
    if (!caja.current || !window.IntersectionObserver) return undefined
    const ojo = new IntersectionObserver((vistos) => setALaVista(vistos.at(-1).isIntersecting))
    ojo.observe(caja.current)
    return () => ojo.disconnect()
  }, [fallo])

  useEffect(() => {
    if (!motor || !caja.current) return undefined
    const nodo = caja.current
    nodo.innerHTML = dibujoCon(motor.dibujo, sufijo)
    const svg = nodo.firstElementChild
    svg.setAttribute('viewBox', `${ENCUADRE.x} ${ENCUADRE.y} ${ENCUADRE.lado} ${ENCUADRE.lado}`)
    Object.assign(svg.style, { display: 'block', width: '100%', height: '100%', overflow: 'visible' })
    ave.current = motor.crear(svg)
    ave.current.ir('reposo', 0)
    return () => {
      ave.current = null
      nodo.innerHTML = ''
    }
  }, [motor, sufijo])

  // El dibujo se conserva al cambiar de gesto, así uno se funde con el otro.
  useEffect(() => {
    if (!ave.current) return
    if (quiereMenosMovimiento()) {
      const fijo = gesto === 'llegada' ? 'celebrar' : gesto
      ave.current.ir(fijo, POSE_FIJA[fijo] ?? 0)
    } else if (gesto === 'llegada') {
      // Cuánto hay, en unidades del dibujo, hasta quedar fuera por la derecha.
      const r = caja.current.getBoundingClientRect()
      const escala = r.width / ENCUADRE.lado || 1
      ave.current.ancho = Math.max(0, window.innerWidth - (r.left + r.width / 2)) / escala + 900
      ave.current.ir('llegada', 0)
    } else {
      ave.current.variar(gesto)
    }
  }, [motor, gesto, sufijo])

  const andando = aLaVista && !pausa
  useEffect(() => {
    if (!motor || !andando || quiereMenosMovimiento()) return undefined
    let cuadro
    let antes = performance.now()
    const animar = (ahora) => {
      // Tope de 50 ms: al volver de otra pestaña no salta al final del gesto.
      ave.current?.avanzar(Math.min(0.05, Math.max(0, (ahora - antes) / 1000)))
      antes = ahora
      cuadro = requestAnimationFrame(animar)
    }
    cuadro = requestAnimationFrame(animar)
    return () => cancelAnimationFrame(cuadro)
  }, [motor, andando])

  if (fallo) return <Torogoz emotion={emotion} size={size} />

  return (
    <div
      ref={caja}
      aria-hidden="true"
      data-gesto={gesto}
      className="pointer-events-none"
      style={{ width: size, height: size }}
    />
  )
}
