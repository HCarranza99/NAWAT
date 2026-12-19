/**
 * verificar-sw.mjs
 *
 * Corre después de `vite build`. Revisa que el service worker generado tome el
 * control solo (skipWaiting + clientsClaim). Si no lo hace, cada versión nueva
 * se queda en espera en los teléfonos con la app abierta y la gente sigue con
 * la vieja durante meses (ago-dic 2026). Es fácil perderlo sin darse cuenta:
 * basta cambiar `injectRegister` en vite.config.js.
 */
import { readFileSync } from 'node:fs'

const sw = readFileSync(new URL('../dist/sw.js', import.meta.url), 'utf8')

const faltan = []
// La línea del mensaje SKIP_WAITING también llama a self.skipWaiting(), así
// que se busca la llamada suelta que workbox pone al instalarse.
if (!/self\.skipWaiting\(\)\s*[,;]/.test(sw.replace(/"SKIP_WAITING"===e\.data\.type&&self\.skipWaiting\(\)/g, ''))) {
  faltan.push('skipWaiting')
}
if (!/clientsClaim\(\)/.test(sw)) faltan.push('clientsClaim')

if (faltan.length) {
  console.error(`dist/sw.js no tiene ${faltan.join(' ni ')}: las versiones nuevas no llegarían a los teléfonos.`)
  process.exit(1)
}
console.log('dist/sw.js toma el control solo (skipWaiting + clientsClaim).')
