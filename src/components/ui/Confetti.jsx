import { useEffect, useRef } from 'react'

/**
 * Confeti de un solo disparo para el festejo de fin de lección. Canvas puro,
 * sin dependencias; se apaga solo y respeta "reducir movimiento".
 */
const COLORES = ['#f4a261', '#2fae7e', '#9ddfc6', '#e8743a', '#ffd34d', '#4a8fd6']

export default function Confetti({ active = true, duration = 2600 }) {
  const ref = useRef(null)

  useEffect(() => {
    if (!active) return undefined
    const canvas = ref.current
    if (!canvas || typeof window === 'undefined') return undefined
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const ctx = canvas.getContext?.('2d')
    if (!ctx) return undefined

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      canvas.width = canvas.offsetWidth * dpr
      canvas.height = canvas.offsetHeight * dpr
    }
    resize()
    const W = canvas.width
    const piezas = Array.from({ length: 130 }, () => ({
      x: W / 2 + (Math.random() - 0.5) * W * 0.3,
      y: canvas.height * 0.32,
      vx: (Math.random() - 0.5) * 14 * dpr,
      vy: (-8 - Math.random() * 10) * dpr,
      w: (6 + Math.random() * 6) * dpr,
      h: (8 + Math.random() * 8) * dpr,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      color: COLORES[Math.floor(Math.random() * COLORES.length)],
    }))
    const inicio = performance.now()
    let frame
    const paso = (t) => {
      const dt = t - inicio
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const alpha = Math.max(0, 1 - Math.max(0, dt - duration * 0.6) / (duration * 0.4))
      piezas.forEach((p) => {
        p.vy += 0.35 * dpr
        p.vx *= 0.99
        p.x += p.vx
        p.y += p.vy
        p.rot += p.vr
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.fillStyle = p.color
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)))
        ctx.restore()
      })
      if (dt < duration) frame = requestAnimationFrame(paso)
      else ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
    frame = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(frame)
  }, [active, duration])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 h-full w-full" />
}
