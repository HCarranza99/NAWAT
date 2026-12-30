import cansado from '../../assets/mascota/webp/CANSADO.webp'
import celebrando from '../../assets/mascota/webp/CELEBRANDO.webp'
import explicando from '../../assets/mascota/webp/EXPLICANDO.webp'
import feliz from '../../assets/mascota/webp/FELIZ.webp'
import idle from '../../assets/mascota/webp/IDLE.webp'
import leyendo from '../../assets/mascota/webp/LEYENDO.webp'
import logo from '../../assets/mascota/webp/LOGO.webp'
import logroDesbloqueado from '../../assets/mascota/webp/LOGRO_DESBLOQUEADO.webp'
import orgulloso from '../../assets/mascota/webp/ORGULLOSO.webp'
import pensando from '../../assets/mascota/webp/PENSANDO.webp'
import saludando from '../../assets/mascota/webp/SALUDANDO.webp'
import sorprendido from '../../assets/mascota/webp/SORPRENDIDO.webp'
import triste from '../../assets/mascota/webp/TRISTE.webp'

export const MASCOT_IMAGES = {
  achievement: logroDesbloqueado,
  celebrate: celebrando,
  celebrating: celebrando,
  confused: sorprendido,
  explaining: explicando,
  greeting: saludando,
  happy: feliz,
  idle,
  logo,
  proud: orgulloso,
  reading: leyendo,
  sad: triste,
  surprised: sorprendido,
  thinking: pensando,
  tired: cansado,
}

/** Ruta de una pose, para precargar las que aparecen de golpe (acierto, error, festejo). */
export const torogozSrc = (emotion) => MASCOT_IMAGES[emotion] || MASCOT_IMAGES.idle
