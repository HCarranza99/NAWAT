import { useLayoutEffect, useState } from 'react'
import { motion } from 'motion/react'

const AIRE = 10 // px entre lo señalado y el borde del recuadro
const AVE = 64 // px que el torogoz sobresale por encima de la tarjeta

/** Rectángulo que abarca todas las piezas marcadas con data-tutorial={objetivo}. */
function medir(objetivo) {
  const cajas = [...document.querySelectorAll(`[data-tutorial="${objetivo}"]`)]
    .map((n) => n.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0)
  if (!cajas.length) return null
  const left = Math.min(...cajas.map((r) => r.left)) - AIRE
  const top = Math.min(...cajas.map((r) => r.top)) - AIRE
  return {
    left,
    top,
    width: Math.max(...cajas.map((r) => r.right)) + AIRE - left,
    height: Math.max(...cajas.map((r) => r.bottom)) + AIRE - top,
  }
}

/** Lo que se desplaza: la ventana en el teléfono, el panel central en computadora. */
function contenedor(nodo) {
  for (let n = nodo?.parentElement; n && n !== document.body; n = n.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight) return n
  }
  return document.scrollingElement || document.documentElement
}

/** Deja lo señalado en el espacio libre que queda por encima de la tarjeta. */
function acomodar(objetivo, tarjeta) {
  const caja = medir(objetivo)
  if (!caja) return
  // offsetHeight y no la posición: al abrirse, la tarjeta todavía viene subiendo.
  const libre = window.innerHeight - 20 - (tarjeta?.offsetHeight || 0) - AVE
  const arriba = document.querySelector('[data-tutorial-barra]')?.offsetHeight || 0
  // Si está en la barra fija de arriba ya se ve, y desplazar no la movería.
  if (caja.top >= 0 && caja.top + caja.height <= Math.max(arriba, 0) + AIRE) return
  const medio = arriba + Math.max(0, libre - arriba - caja.height) / 2
  contenedor(document.querySelector(`[data-tutorial="${objetivo}"]`)).scrollTop += caja.top - medio
}

/**
 * Recuadro de luz del tutorial. Busca en pantalla lo que tiene que señalar, así
 * que sigue acertando aunque cambie el diseño o el tamaño de la pantalla. Si no
 * lo encuentra solo oscurece: mejor nada que señalar cualquier cosa.
 */
export default function FocoTutorial({ objetivo, borde, tarjetaRef }) {
  const [caja, setCaja] = useState(null)

  useLayoutEffect(() => {
    const actualizar = () => setCaja(medir(objetivo))
    const ubicar = () => {
      acomodar(objetivo, tarjetaRef.current)
      actualizar()
    }
    ubicar()
    window.addEventListener('resize', ubicar)
    // Con captura: el desplazamiento del panel central no llega a la ventana.
    window.addEventListener('scroll', actualizar, true)
    return () => {
      window.removeEventListener('resize', ubicar)
      window.removeEventListener('scroll', actualizar, true)
    }
  }, [objetivo, tarjetaRef])

  if (!caja) return <div className="pointer-events-none absolute inset-0 bg-black/60" />

  return (
    <motion.div
      data-testid="foco-tutorial"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`pointer-events-none fixed z-10 rounded-2xl border-2 shadow-[0_0_0_9999px_rgba(0,0,0,0.65)] ${borde}`}
      style={caja}
    />
  )
}
