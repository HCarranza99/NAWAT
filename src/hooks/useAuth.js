/**
 * useAuth.js
 *
 * Hook que:
 * 1. Observa cambios de sesión de Supabase Auth en tiempo real.
 * 2. Al detectar login: lee el progreso de la nube, lo mezcla con el local
 *    campo por campo y sube el resultado (services/sincronizacion.js).
 * 3. Si el postest ya estaba completado → salta directo a modo 'free'.
 * 4. Al detectar logout: limpia el authUserId del store.
 * 5. Expone { user, isLoggedIn, isLoading } para usar en componentes.
 */

import { useEffect, useState } from 'react'
import useGameStore, { PHASES, DEMO_MODE } from '../store/useGameStore'
import { onAuthStateChange } from '../services/auth'
import { sincronizarConLaNube } from '../services/sincronizacion'

export function useAuth() {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(!DEMO_MODE)

  const setAuthUser = useGameStore((s) => s.setAuthUser)
  const goFree = useGameStore((s) => s.goFree)

  useEffect(() => {
    if (DEMO_MODE) return
    let cancelled = false
    const unsubscribe = onAuthStateChange(async (authUser) => {
      if (cancelled) return
      setUser(authUser)

      if (authUser) {
        // ── Usuario inició sesión ──────────────────────────────
        setAuthUser(authUser.id)
        // La app se muestra con el avance de este dispositivo sin esperar a la
        // red; la mezcla con la nube llega después.
        setIsLoading(false)

        // Leer, mezclar y recién después subir (services/sincronizacion.js).
        // Antes se subía lo local en paralelo con la lectura y un teléfono
        // nuevo, en cero, podía pisar el avance de la cuenta.
        await sincronizarConLaNube(authUser.id)
        if (cancelled) return

        const despues = useGameStore.getState()
        if (despues.posttestCompletedAt || despues.studyPhase === PHASES.FREE) {
          goFree()
        }
      } else {
        // ── Usuario cerró sesión ───────────────────────────────
        setAuthUser(null)
      }

      setIsLoading(false)
    })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return {
    user,
    isLoggedIn: user !== null,
    isLoading,
  }
}
