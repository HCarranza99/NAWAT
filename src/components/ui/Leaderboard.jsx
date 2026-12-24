import { useEffect, useState } from 'react'
import { Crown, Medal, Trophy, Users } from 'lucide-react'

import { fetchTop10, fetchMiPosicion } from '../../services/leaderboard'
import useGameStore from '../../store/useGameStore'

/**
 * Leaderboard.jsx — el top 10 por XP.
 *
 * SOBRE EL NÚMERO QUE MUESTRA
 * El XP viene del servidor (suma de `lesson_attempts.xp_earned`), no del store.
 * Por eso NO coincide con el "XP total" que la persona ve arriba en esta misma
 * pantalla: el local incluye XP de las secciones jubiladas y de los días en que
 * el registro de intentos estuvo roto. Se rotula «XP de lecciones» justamente
 * para que la diferencia no parezca un error.
 *
 * Nunca bloquea la pantalla: si la red falla, se muestra el estado vacío y los
 * logros de abajo siguen funcionando.
 *
 * CUÁNDO SE REFRESCA
 * Al montar, cada minuto mientras la pantalla está a la vista, y al volver al
 * frente. No es tiempo real —eso pediría websockets para algo que no los
 * necesita— pero sí lo bastante seguido para que terminar una lección y venir a
 * ver la tabla muestre el número nuevo.
 *
 * El sondeo solo corre en esta pantalla, porque el componente solo vive acá; y
 * solo con la pestaña visible, para no gastarle datos a quien la dejó abierta
 * en segundo plano.
 */
/** Cada cuánto se vuelve a pedir la tabla, con la pantalla a la vista. */
const REFRESCO_MS = 60 * 1000

export default function Leaderboard() {
  const participantId = useGameStore((s) => s.participantId)
  const [top, setTop] = useState(null) // null = cargando
  const [mi, setMi] = useState(null)

  useEffect(() => {
    let cancelado = false

    const traer = () => {
      fetchTop10().then((filas) => { if (!cancelado) setTop(filas) })
      if (participantId) {
        fetchMiPosicion(participantId).then((p) => { if (!cancelado) setMi(p) })
      }
    }

    traer()
    const reloj = setInterval(() => {
      // Sin esto, una pestaña olvidada en segundo plano sigue consultando toda
      // la noche a costa de los datos de quien la dejó abierta.
      if (document.visibilityState === 'visible') traer()
    }, REFRESCO_MS)

    // Volver al frente es justo cuando la persona quiere ver el número nuevo.
    const alVolver = () => { if (document.visibilityState === 'visible') traer() }
    document.addEventListener('visibilitychange', alVolver)

    return () => {
      cancelado = true
      clearInterval(reloj)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [participantId])

  // Si ya sale en el top no hace falta repetir su posición abajo.
  const estoyEnElTop = mi && top?.some((f) => f.posicion === mi.posicion)

  return (
    <section>
      <div className="mb-3 flex items-center gap-2">
        <Trophy className="h-5 w-5 text-ember" />
        <h2 className="text-sm font-black uppercase tracking-[0.12em] text-ink">
          Tabla de clasificación
        </h2>
      </div>

      <div className="surface-card overflow-hidden p-0">
        {top === null && (
          <p className="px-4 py-6 text-center text-sm font-semibold text-ink-muted">
            Cargando…
          </p>
        )}

        {top?.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-4 py-7 text-center">
            <Users className="h-6 w-6 text-ink-faint" />
            <p className="text-sm font-bold text-ink-soft">Todavía no hay tabla</p>
            <p className="text-xs font-medium leading-snug text-ink-muted">
              En cuanto haya gente completando lecciones, aparecen acá los diez primeros.
            </p>
          </div>
        )}

        {top && top.length > 0 && (
          <ul>
            {top.map((fila) => (
              <Fila key={fila.posicion} {...fila} />
            ))}
          </ul>
        )}

        {/* Mi puesto, si no estoy entre los diez */}
        {mi && !estoyEnElTop && (
          <div className="flex items-center gap-3 border-t border-hairline bg-correct-wash px-4 py-3">
            <span className="w-7 shrink-0 text-center text-sm font-black tabular-nums text-brand-pine">
              {mi.posicion}
            </span>
            <span className="min-w-0 flex-1 text-sm font-black text-ink">
              Vos
              <span className="ml-1.5 font-semibold text-ink-muted">
                de {mi.total}
              </span>
            </span>
            <span className="shrink-0 text-sm font-black tabular-nums text-brand-pine">
              {mi.xp}
            </span>
          </div>
        )}
      </div>

      <p className="mt-2 px-1 text-label font-medium leading-snug text-ink-muted">
        XP de lecciones completadas. Podés salir de la tabla desde Perfil.
      </p>
    </section>
  )
}

/* ── Una fila del podio ─────────────────────────────────────────── */
function Fila({ posicion, nombre, xp }) {
  const podio = posicion <= 3
  const colorPodio = { 1: '#d89a1d', 2: '#9aa39c', 3: '#c77918' }[posicion]

  return (
    <li className="flex items-center gap-3 border-b border-hairline px-4 py-3 last:border-b-0">
      <span className="flex w-7 shrink-0 justify-center">
        {podio ? (
          posicion === 1
            ? <Crown className="h-5 w-5" style={{ color: colorPodio }} />
            : <Medal className="h-5 w-5" style={{ color: colorPodio }} />
        ) : (
          <span className="text-sm font-black tabular-nums text-ink-muted">{posicion}</span>
        )}
      </span>

      <span className="min-w-0 flex-1 truncate text-sm font-black text-ink">
        {nombre}
      </span>

      <span className="shrink-0 text-sm font-black tabular-nums text-brand-pine">
        {xp}
      </span>
    </li>
  )
}
