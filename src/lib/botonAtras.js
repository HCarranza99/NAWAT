/**
 * botonAtras.js
 *
 * El botón (o gesto) "atrás" de Android.
 *
 *   - Con un aviso abierto, lo cierra (el botón marcado con `data-atras`).
 *   - En el inicio, deja la app en segundo plano.
 *   - En una lección, un resultado o una pestaña, vuelve al inicio: retroceder
 *     por el historial reabriría una lección ya terminada.
 *   - En lo demás (créditos, privacidad…), vuelve a la pantalla anterior.
 */
import { App } from '@capacitor/app'
import { esModoEnfocado } from './modoEnfocado'

const VUELVEN_AL_INICIO = ['/logros', '/profile']

export function queHacerAlVolver({ ruta, hayAviso, hayAnterior }) {
  if (hayAviso) return 'cerrar'
  if (!ruta || ruta === '/') return 'minimizar'
  if (esModoEnfocado(ruta) || VUELVEN_AL_INICIO.includes(ruta) || !hayAnterior) return 'inicio'
  return 'anterior'
}

let router = null

/** El router activo se presenta aquí; antes de que haya uno, "atrás" minimiza. */
export function usarRouter(actual) {
  router = actual
}

export function iniciarBotonAtras() {
  App.addListener('backButton', () => {
    const aviso = [...document.querySelectorAll('[data-atras]')].at(-1)
    const accion = queHacerAlVolver({
      ruta: router?.ruta,
      hayAviso: Boolean(aviso),
      hayAnterior: (window.history.state?.idx ?? 0) > 0,
    })
    if (accion === 'cerrar') aviso.click()
    else if (accion === 'minimizar') App.minimizeApp()
    else if (accion === 'inicio') router.navigate('/', { replace: true })
    else router.navigate(-1)
  })
}
