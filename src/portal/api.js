import { supabase } from '../lib/supabase'

export const bucket = supabase.storage.from('witzapan-privado')
export async function rpc(action, args = {}) {
  const { data, error } = await supabase.rpc('witzapan', { action, args })
  if (error) throw new Error(error.code === 'PGRST202'
    ? 'El portal aún requiere la instalación de la base de datos.'
    : error.code === 'P0001' ? error.message : 'No se pudo conectar al portal. Volvé a intentar.')
  return data
}

export async function load() {
  const data = await rpc('load')
  for (const field of ['items', 'history', 'jobs', 'takes', 'team']) data[field] ??= []
  data.byId = Object.fromEntries(data.items.map(x => [x.id, x]))
  return data
}

// No se guarda la sesión en esta cola. Cada consulta se limita al usuario actual.
export function queue(uid, method = 'list', value) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('witzapan-voces', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('audio', { keyPath: ['uid', 'id'] })
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      const tx = db.transaction('audio', 'readwrite')
      const store = tx.objectStore('audio')
      const op = method === 'list' ? store.getAll(IDBKeyRange.bound([uid,''], [uid,'~'])) :
        method === 'save' ? store.put({ ...value, uid }) : store.delete([uid, value])
      tx.oncomplete = () => { db.close(); resolve(op.result) }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  })
}

export async function sendTake(take) {
  const { blob, ...args } = take
  const { path, uploaded } = await rpc('reserve', args)
  if (!uploaded) {
    const { error } = await bucket.upload(path, blob, { contentType: blob.type.split(';')[0], upsert: false })
    if (error) throw new Error('No se completó la subida. Revisá la conexión y el formato.')
  }
  await rpc('finish', { id: args.id })
}

