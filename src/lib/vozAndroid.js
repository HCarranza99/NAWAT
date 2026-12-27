/**
 * vozAndroid.js
 *
 * La voz del teléfono. Dentro de una app de Android el navegador embebido no
 * ofrece `speechSynthesis`, así que se le habla directo al motor del sistema.
 */
import { TextToSpeech } from '@capacitor-community/text-to-speech'

// El mismo orden de preferencia que la voz del navegador.
const IDIOMAS = ['es-SV', 'es-MX', 'es-US', 'es-ES']

let idioma = null
let avisarFin = null

const esperar = (ms) => new Promise((listo) => { setTimeout(listo, ms) })

/** El motor arranca en segundo plano; recién abierta la app puede no estar. */
async function sabeHablar(lang) {
  for (let intento = 0; ; intento++) {
    try {
      return (await TextToSpeech.isLanguageSupported({ lang })).supported
    } catch (e) {
      if (intento === 5) throw e
      await esperar(400)
    }
  }
}

/** El primer español que el teléfono sabe hablar, o null si no tiene ninguno. */
export async function buscarIdioma() {
  if (idioma) return idioma
  for (const lang of IDIOMAS) {
    if (await sabeHablar(lang)) {
      idioma = lang
      return lang
    }
  }
  return null
}

function terminar() {
  const fin = avisarFin
  avisarFin = null
  fin?.()
}

/**
 * Dice `text`. `onFin` se llama una sola vez: al terminar, si falla o si otra
 * frase la interrumpe. Esto último hay que avisarlo a mano, porque la promesa
 * del plugin no se resuelve nunca cuando la frase se corta.
 */
export async function hablar({ text, rate, onFin }) {
  terminar()
  avisarFin = onFin
  try {
    const lang = await buscarIdioma()
    if (avisarFin !== onFin) return
    if (lang) await TextToSpeech.speak({ text, lang, rate, pitch: 1 })
  } catch {
    // Sin motor de voz: se queda en silencio, como en un navegador sin voces.
  }
  if (avisarFin === onFin) terminar()
}

/** Calla lo que empezó `onFin`; si ya habla otro, no lo interrumpe. */
export function callar(onFin) {
  if (!onFin || avisarFin !== onFin) return
  terminar()
  TextToSpeech.stop().catch(() => {})
}
