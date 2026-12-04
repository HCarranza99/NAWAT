/**
 * datosPersonales.js
 *
 * Quita de un texto los datos de contacto que se pueden reconocer con
 * seguridad —correos, teléfonos, DUI y cualquier tira larga de dígitos— antes
 * de mandarlo al tutor de IA, que lo reenvía a Anthropic (EE. UU.).
 *
 * POR QUÉ: el tutor se usa sin cuenta, y por búsqueda llega cualquiera, menores
 * incluidos. Lo que escriben sale del país. No se puede impedir que alguien
 * escriba su nombre (no hay forma confiable de reconocerlo), pero sí que un
 * teléfono o un correo viajen. Por eso además el chat pide no escribir datos
 * personales y el prompt del tutor le dice que no los pida ni los repita.
 *
 * La misma lógica está duplicada en supabase/functions/nawat-tutor/index.ts,
 * por si alguien llama a la función sin pasar por la app. Si se cambia una,
 * cambiar la otra.
 */

export const MARCA_DATO_QUITADO = '[dato quitado]'

const CORREO = /[^\s@]+@[^\s@]+\.[^\s@]+/g
// DUI salvadoreño: 8 dígitos, guion, 1 dígito.
const DUI = /\b\d{8}-\d\b/g
// Teléfonos y cualquier tira de 7 o más dígitos, con o sin +, espacios o guiones
// entre ellos. Números cortos como "3 palabras" o "2026" no se tocan.
const TIRA_DE_DIGITOS = /\+?\d(?:[\s-]?\d){6,}/g

/**
 * @param {string} texto
 * @returns {string} el texto con los datos reconocidos cambiados por la marca
 */
export function quitarDatosPersonales(texto) {
  if (typeof texto !== 'string') return ''
  return texto
    .replace(CORREO, MARCA_DATO_QUITADO)
    .replace(DUI, MARCA_DATO_QUITADO)
    .replace(TIRA_DE_DIGITOS, MARCA_DATO_QUITADO)
}

/** Largo máximo de un mensaje al tutor. La función también lo recorta. */
export const MAX_CARACTERES_MENSAJE = 500
