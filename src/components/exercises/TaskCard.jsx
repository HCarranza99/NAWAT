import { Footprints } from 'lucide-react'

import AveEnElHueco from '../ui/AveEnElHueco'

/**
 * La tarea cierra la lección y saca la lengua de la pantalla.
 *
 * Es lo que distingue un curso de un juego de vocabulario: el estudiante tiene
 * que hacer algo con el náhuat en el mundo. No se corrige ni se puntúa —no hay
 * forma de verificarla y fingir que la hay sería peor que no pedirla.
 */
export default function TaskCard({ item, onContinue }) {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <p className="text-2xs font-black uppercase tracking-[0.14em] text-ink-muted">
        Antes de cerrar
      </p>

      <div className="rounded-lg border border-brand-pine/25 bg-pine-wash p-4">
        <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.08em] text-brand-pine">
          <Footprints className="h-4 w-4" />
          Tu tarea
        </h3>
        <p className="mt-2.5 text-base leading-relaxed text-brand-forest-2">{item.body}</p>
      </div>

      <p className="px-1 text-xs leading-relaxed text-ink-muted">
        Nadie la va a revisar. La lengua se sostiene por quien la usa, no por quien la aprueba.
      </p>

      <AveEnElHueco gesto="saludar" />

      <button
        onClick={onContinue}
        className="btn-3d btn-3d-primary shrink-0"
      >
        Terminar la lección
      </button>
    </div>
  )
}
