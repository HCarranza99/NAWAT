// Web Audio API — no external files needed, works offline (PWA)
let ctx = null

const getCtx = () => {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
  return ctx
}

const tone = (freq, startTime, duration, gain = 0.28, type = 'sine') => {
  const ac = getCtx()
  const osc = ac.createOscillator()
  const g = ac.createGain()
  osc.connect(g)
  g.connect(ac.destination)
  osc.type = type
  osc.frequency.value = freq
  g.gain.setValueAtTime(gain, startTime)
  g.gain.exponentialRampToValueAtTime(0.001, startTime + duration)
  osc.start(startTime)
  osc.stop(startTime + duration)
}

/**
 * Acierto: arpegio Do–Mi–Sol. Con racha, el arpegio sube un semitono por cada
 * acierto seguido (hasta 5), para que la racha "se oiga" crecer.
 */
export const playCorrect = (combo = 0) => {
  try {
    const ac = getCtx()
    const t = ac.currentTime
    const up = Math.pow(2, Math.min(Math.max(combo - 1, 0), 5) / 12)
    tone(523.25 * up, t, 0.12)           // C5
    tone(659.25 * up, t + 0.08, 0.14)   // E5
    tone(783.99 * up, t + 0.16, 0.18)   // G5
  } catch {
    // Ignore error
  }
}

/**
 * Error: un "tum" grave y suave, de dos notas que bajan. Antes era un zumbido
 * de sierra que sonaba a castigo; un error es parte de aprender.
 */
export const playWrong = () => {
  try {
    const ac = getCtx()
    const t = ac.currentTime
    tone(233.08, t, 0.16, 0.22, 'triangle')        // Bb3
    tone(174.61, t + 0.11, 0.26, 0.2, 'triangle')  // F3
  } catch {
    // Ignore error
  }
}

/** Vibración corta en Android (iPhone no la permite desde la web). */
export const buzz = (pattern) => {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern)
    }
  } catch {
    // Ignore error
  }
}

export const playComplete = () => {
  try {
    const ac = getCtx()
    const t = ac.currentTime
    const notes = [523.25, 659.25, 783.99, 1046.5] // C5 E5 G5 C6
    notes.forEach((freq, i) => tone(freq, t + i * 0.1, 0.22))
  } catch {
    // Ignore error
  }
}

/** Nota de cada estrella del fin de lección: Do, Mi, Sol. */
export const playStar = (index = 0) => {
  try {
    const ac = getCtx()
    const t = ac.currentTime
    const notas = [523.25, 659.25, 783.99]
    tone(notas[index % 3], t, 0.22, 0.24)
    tone(notas[index % 3] * 2, t + 0.02, 0.18, 0.08)
  } catch {
    // Ignore error
  }
}

/** Fanfarria corta al subir de nivel. */
export const playLevelUp = () => {
  try {
    const ac = getCtx()
    const t = ac.currentTime
    ;[523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, t + i * 0.08, 0.26, 0.22, 'triangle'))
  } catch {
    // Ignore error
  }
}
