/**
 * limpiar-android.mjs
 *
 * Vacía `dist-android` y la copia que Capacitor deja dentro de `android/` antes
 * de construir. Vite y Capacitor lo intentan con `fs.rmSync`, que en Windows no
 * borra nada si la ruta lleva tildes (como la de este proyecto) y no avisa: los
 * archivos de versiones viejas terminarían dentro de la app.
 */
import { rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

for (const carpeta of ['../dist-android', '../android/app/src/main/assets/public']) {
  const ruta = fileURLToPath(new URL(carpeta, import.meta.url))
  await rm(ruta, { recursive: true, force: true })
  if (existsSync(ruta)) {
    console.error(`No se pudo vaciar ${ruta}`)
    process.exit(1)
  }
}
