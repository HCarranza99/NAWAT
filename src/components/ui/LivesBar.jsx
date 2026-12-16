import { useState } from 'react'
import { Heart } from 'lucide-react'

/**
 * Vidas del intento. Cuando se pierde una, ese corazón se agranda, se rompe y
 * queda gris, para que la pérdida se vea y no solo cambie un número.
 */
export default function LivesBar({ lives, max = 5 }) {
  // Se compara con el valor anterior durante el render (patrón de React para
  // estado derivado de props): si bajó, ese corazón es el que se rompe.
  const [prevLives, setPrevLives] = useState(lives)
  const [breaking, setBreaking] = useState(null)
  if (lives !== prevLives) {
    setPrevLives(lives)
    setBreaking(lives < prevLives ? lives : null)
  }

  return (
    <div
      className="flex shrink-0 items-center gap-1.5 rounded-md border border-hairline bg-white px-3 py-2 shadow-sm"
      aria-label={`${lives} vidas restantes`}
    >
      {Array.from({ length: max }, (_, index) => {
        const isBreaking = index === breaking
        const full = index < lives
        return (
          <Heart
            key={isBreaking ? `break-${index}` : index}
            className={`h-4 w-4 ${full ? 'fill-heart text-heart' : 'text-edge'} ${
              isBreaking ? 'animate-heart-break fill-heart text-heart' : ''
            }`}
            onAnimationEnd={isBreaking ? () => setBreaking(null) : undefined}
          />
        )
      })}
    </div>
  )
}
