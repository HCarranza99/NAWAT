/**
 * ¿Esta es la app de Android (Capacitor) y no el sitio web?
 *
 * Se decide al construir (`vite build --mode android`), no al abrir: así el
 * sitio web no carga nada de Capacitor y la app no lleva lo que solo sirve en
 * un navegador (service worker, invitación a instalar, donación por PayPal).
 */
export const ES_ANDROID = import.meta.env.MODE === 'android'
