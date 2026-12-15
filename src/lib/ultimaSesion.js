/**
 * ultimaSesion.js
 *
 * El store guarda `lastPlayedDate` como número de día local (días desde el
 * 1-ene-1970 en la hora del dispositivo; ver recordPlay en useGameStore). El
 * perfil lo pasaba directo a `new Date(...)`, que lo toma como milisegundos:
 * 20 437 ms después de la fecha 0 es el miércoles 31 de diciembre de 1969 en
 * la hora de El Salvador, y eso veía todo el mundo (reportado por Hugo el
 * 14-dic-2026).
 *
 * Aquí se convierte el día guardado (número, texto numérico o 'AAAA-MM-DD',
 * igual que diaJugado) a la fecha local real. Si el dato falta, no se puede
 * leer o cae fuera de lo posible (antes de que existiera la app o en el
 * futuro), devuelve null para que el perfil no muestre una fecha falsa.
 */
import { diaJugado } from './mezclaDeProgreso'

const MS_POR_DIA = 86400000
// 1-ene-2024: ninguna sesión real puede ser anterior a la app.
const PRIMER_DIA_POSIBLE = 19723

function diaDe(fecha) {
  return Math.floor((fecha.getTime() - fecha.getTimezoneOffset() * 60000) / MS_POR_DIA)
}

/** Fecha local (a medianoche) del día guardado, o null si no es válido. */
export function fechaDeUltimaSesion(valor, ahora = new Date()) {
  const dia = diaJugado(valor)
  if (dia == null || !Number.isInteger(dia)) return null
  if (dia < PRIMER_DIA_POSIBLE || dia > diaDe(ahora) + 1) return null
  const utc = new Date(dia * MS_POR_DIA)
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate())
}

/** Texto para el perfil: "hoy", "ayer" o la fecha; null si no hay dato válido. */
export function textoDeUltimaSesion(valor, ahora = new Date()) {
  const fecha = fechaDeUltimaSesion(valor, ahora)
  if (!fecha) return null
  const diferencia = diaDe(ahora) - diaDe(fecha)
  if (diferencia <= 0) return 'hoy'
  if (diferencia === 1) return 'ayer'
  const opciones = { weekday: 'long', day: 'numeric', month: 'long' }
  if (fecha.getFullYear() !== ahora.getFullYear()) opciones.year = 'numeric'
  return fecha.toLocaleDateString('es', opciones)
}
