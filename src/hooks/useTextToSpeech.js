import { useState, useCallback, useEffect, useRef } from 'react'
import { ES_ANDROID } from '../lib/plataforma'

const VOWELS = 'aeiouáéíóú'
const KW_MARK = '§'

function isVowel(char = '') {
  return char.length === 1 && VOWELS.includes(char)
}

function applyKRule(word) {
  return [...word].map((char, index, chars) => {
    if (char !== 'k') return char

    const prev = chars[index - 1] || ''
    const next = chars[index + 1] || ''
    const soundsLikeG =
      index === 0 ||
      prev === 'n' ||
      (isVowel(prev) && isVowel(next))

    return soundsLikeG ? 'g' : 'k'
  }).join('')
}

function toSpeechWord(word) {
  const lower = word.toLowerCase().replace(/[’']/g, '')
  const withProtectedKw = lower.replace(/kw/g, KW_MARK)
  const withKRule = applyKRule(withProtectedKw)

  return withKRule
    .replaceAll(KW_MARK, 'ku')
    .replace(/tz/g, 'ts')
    .replace(/w/g, 'u')
    .replace(/y/g, 'i')
}

export function toNahuatSpeechText(text = '') {
  return String(text)
    .normalize('NFC')
    .replace(/[A-Za-zÁÉÍÓÚáéíóúÑñÜü’']+/g, toSpeechWord)
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * ¿Es razonable sintetizar esta palabra con una voz española?
 *
 * Devuelve false para palabras con sonidos que el español NO puede producir y
 * que el motor termina deformando. Un audio equivocado es peor que el silencio:
 * en esos casos se oculta el botón y se muestra "audio próximamente" hasta tener
 * grabación de hablante.
 *
 *   tz  → africada /ts/. El motor la deletrea.
 *   tl  → lateral /tɬ/. Igual.
 *   sh  → /ʃ/. El español no lo tiene y el sintetizador lo resuelve como /s/.
 *         Se bloqueó el 28-jul-2026: la lección 1 enseña la SH como uno de los
 *         tres sonidos que distinguen al náhuat (diccionario, grafía #19:
 *         "similar a la SH en inglés"), y reproducirla como /s/ destruye
 *         justamente el contraste que se está enseñando. Afecta a 4 formas del
 *         núcleo artesanal: Sh, Shiwit, Shiawa, Padiush.
 *
 * Se evalúa sobre la ortografía náhuat ORIGINAL, no sobre la cadena ya
 * transcrita (donde `tz` ya se convirtió en `ts`). `kw` sí se mantiene: "cua" es
 * una aproximación fiel a lo que describe el diccionario (grafía #10).
 */
export function isTtsSafe(nahuatWord = '') {
  return !/tz|tl|sh/i.test(nahuatWord)
}

/**
 * useTextToSpeech(text)
 *
 * Wraps the Web Speech API (SpeechSynthesis) to pronounce a given text.
 * Uses a Spanish voice as a phonetic approximation for Náhuat words
 * while real audio recordings are not available.
 *
 * Returns { speak, isSpeaking, isSupported }
 */
function useVozNavegador(text) {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

  // Pick the best available Spanish voice.
  const getSpanishVoice = () => {
    const voices = window.speechSynthesis.getVoices()
    return (
      voices.find((v) => v.lang === 'es-SV') ||
      voices.find((v) => v.lang === 'es-MX') ||
      voices.find((v) => v.lang === 'es-US') ||
      voices.find((v) => v.lang === 'es-ES') ||
      voices.find((v) => v.lang.startsWith('es')) ||
      null
    )
  }

  const speak = useCallback((isSlow = false) => {
    if (!isSupported || !text) return

    // Cancel any ongoing speech first
    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(toNahuatSpeechText(text))
    utterance.lang  = 'es-SV'
    utterance.rate  = isSlow ? 0.52 : 0.78
    utterance.pitch = 1.0

    // Assign voice if already loaded; voices may load async on first call
    const voice = getSpanishVoice()
    if (voice) utterance.voice = voice

    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend   = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)

    window.speechSynthesis.speak(utterance)
  }, [text, isSupported])

  // Cancel speech if the component using this hook unmounts mid-speech
  useEffect(() => {
    return () => {
      if (isSupported) window.speechSynthesis.cancel()
    }
  }, [isSupported])

  return { speak, isSpeaking, isSupported }
}

/** Lo mismo con la voz del teléfono: ver lib/vozAndroid.js. */
function useVozAndroid(text) {
  const [isSpeaking, setIsSpeaking] = useState(false)
  // Optimista: casi todo teléfono habla español. Si no, el botón se apaga.
  const [isSupported, setIsSupported] = useState(true)
  const finRef = useRef(null)

  useEffect(() => {
    let vivo = true
    import('../lib/vozAndroid')
      .then((voz) => voz.buscarIdioma())
      .then((idioma) => { if (vivo) setIsSupported(Boolean(idioma)) })
      .catch(() => { if (vivo) setIsSupported(false) })
    return () => {
      vivo = false
      const fin = finRef.current
      if (fin) import('../lib/vozAndroid').then((voz) => voz.callar(fin))
    }
  }, [])

  const speak = useCallback(async (isSlow = false) => {
    if (!text) return
    const onFin = () => setIsSpeaking(false)
    finRef.current = onFin
    setIsSpeaking(true)
    const voz = await import('../lib/vozAndroid')
    if (finRef.current !== onFin) return
    voz.hablar({ text: toNahuatSpeechText(text), rate: isSlow ? 0.52 : 0.78, onFin })
  }, [text])

  return { speak, isSpeaking, isSupported }
}

// Se elige al construir, así que siempre se llama al mismo hook.
export const useTextToSpeech = ES_ANDROID ? useVozAndroid : useVozNavegador
