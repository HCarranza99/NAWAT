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
 */
export default function TorogozAnimado({ gesto = 'reposo', emotion = 'idle', size = 132 }) {
  const caja = useRef(null)
  const sufijo = useId().replace(/[^\w-]/g, '')
  const [motor, setMotor] = useState(motorListo)
  const [fallo, setFallo] = useState(false)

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

  useEffect(() => {
    if (!motor || !caja.current) return undefined
    const nodo = caja.current
    nodo.innerHTML = dibujoCon(motor.dibujo, sufijo)
    const svg = nodo.firstElementChild
    svg.setAttribute('viewBox', `${ENCUADRE.x} ${ENCUADRE.y} ${ENCUADRE.lado} ${ENCUADRE.lado}`)
    Object.assign(svg.style, { display: 'block', width: '100%', height: '100%', overflow: 'visible' })

    const ave = motor.crear(svg)
    const vaciar = () => {
      nodo.innerHTML = ''
    }

    if (quiereMenosMovimiento()) {
      const fijo = gesto === 'llegada' ? 'celebrar' : gesto
      ave.ir(fijo, POSE_FIJA[fijo] ?? 0)
      return vaciar
    }

    if (gesto === 'llegada') {
      // Cuánto hay, en unidades del dibujo, hasta quedar fuera por la derecha.
      const r = nodo.getBoundingClientRect()
      const escala = r.width / ENCUADRE.lado || 1
      ave.ancho = Math.max(0, window.innerWidth - (r.left + r.width / 2)) / escala + 900
      ave.ir('llegada', 0)
    } else {
      ave.variar(gesto)
    }

    let cuadro
    let antes = performance.now()
    const animar = (ahora) => {
      // Tope de 50 ms: al volver de otra pestaña no salta al final del gesto.
      ave.avanzar(Math.min(0.05, Math.max(0, (ahora - antes) / 1000)))
      antes = ahora
      cuadro = requestAnimationFrame(animar)
    }
    cuadro = requestAnimationFrame(animar)
    return () => {
      cancelAnimationFrame(cuadro)
      vaciar()
    }
  }, [motor, gesto, sufijo])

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
