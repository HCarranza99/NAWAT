/**
 * Carga del torogoz animado (motor + dibujo vectorial).
 *
 * Va en un chunk aparte para no pesar en el arranque de la app. Se pide al
 * abrir una lección, así que cuando llega el primer acierto ya está listo y el
 * torogoz aparece sin esperar.
 *
 * Los dos archivos salen del laboratorio con `exportar.cjs`: no se editan acá.
 */
let listo = null
let pendiente = null

export const motorListo = () => listo

export function cargarMotor() {
  pendiente ??= Promise.all([
    import('../assets/mascota/torogoz/motor.js'),
    import('../assets/mascota/torogoz/dibujo.svg?raw'),
  ])
    .then(([motor, dibujo]) => (listo = { crear: motor.crear, gestos: motor.gestos, dibujo: dibujo.default }))
    .catch((error) => {
      // Sin conexión y sin caché: se podrá reintentar en la próxima aparición.
      pendiente = null
      throw error
    })
  return pendiente
}

/**
 * Los degradados y el recorte del ojo se citan con url(#id), que busca en TODO
 * el documento. Con dos torogoces en pantalla, el segundo parpadearía con los
 * ojos del primero: cada uno lleva sus propios ids.
 */
export const dibujoCon = (dibujo, sufijo) =>
  dibujo.replace(/ id="([^"]+)"/g, ` id="$1-${sufijo}"`).replace(/url\(#([^)]+)\)/g, `url(#$1-${sufijo})`)

/** Instante más expresivo de cada gesto, para quien pidió reducir el movimiento. */
export const POSE_FIJA = {
  saludar: 0.8,
  feliz: 1.2,
  casi: 1,
  triste: 2.3,
  celebrar: 1.8,
  reposo: 0,
}

/** Segundos en que el torogoz toca el piso al llegar: ahí se encienden las estrellas. */
export const GOLPES_LLEGADA = [1.13, 2.13, 2.65]
