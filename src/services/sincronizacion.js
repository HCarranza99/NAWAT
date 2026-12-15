/**
 * sincronizacion.js
 *
 * Una sola forma de sincronizar el avance con la cuenta: primero se lee lo que
 * hay en la nube, se mezcla con lo de este dispositivo (lib/mezclaDeProgreso.js)
 * y solo después se sube el resultado.
 *
 * Así dos dispositivos con la misma cuenta terminan con el mismo avance, en vez
 * de pisarse uno al otro. Reglas:
 *   - si la lectura falla (sin red, error del servidor), no se sube nada;
 *   - si la mezcla no cambia lo que ya está en la nube, tampoco se sube;
 *   - si ya hay una sincronización en curso, se reutiliza en vez de lanzar otra.
 */

import useGameStore from '../store/useGameStore'
import { leerProgresoDeLaNube, saveProgressToCloud } from './auth'
import { difiereDeLaNube } from '../lib/mezclaDeProgreso'
import { logError } from '../lib/logger'

let enCurso = null

async function sincronizar(userId) {
  const lectura = await leerProgresoDeLaNube(userId)
  if (!lectura?.ok) return { ok: false, motivo: 'lectura' }

  // La cuenta pudo cambiar mientras se leía (cerrar sesión, otra cuenta).
  if (useGameStore.getState().authUserId !== userId) return { ok: false, motivo: 'cuenta' }

  const nube = lectura.progreso
  if (nube) {
    const store = useGameStore.getState()
    store.adoptCloudIdentity(nube)
    store.mergeCloudProgress(nube)
  }

  const estado = useGameStore.getState()
  if (nube && !difiereDeLaNube(estado, nube)) return { ok: true, subio: false }

  const subio = await saveProgressToCloud(estado)
  return { ok: subio !== false, subio: subio !== false }
}

/**
 * Lee, mezcla y sube el avance de la cuenta `userId`.
 * @returns {Promise<{ ok: boolean, subio?: boolean, motivo?: string }>}
 */
export function sincronizarConLaNube(userId) {
  if (!userId) return Promise.resolve({ ok: false, motivo: 'sin-cuenta' })
  if (enCurso) return enCurso
  enCurso = sincronizar(userId)
    .catch((e) => {
      logError('sincronizarConLaNube', e)
      return { ok: false, motivo: 'error' }
    })
    .finally(() => { enCurso = null })
  return enCurso
}
