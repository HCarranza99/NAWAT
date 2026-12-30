/**
 * Recompensas: reglas de XP contra el farmeo y retos diarios y semanales.
 *
 * Todo es puro (entra un estado, sale otro) para poder probarlo sin montar
 * pantallas. Hasta que exista la columna `recompensas` en Supabase (espera el
 * sí de Hugo, ver la propuesta de dic 2026), los retos y el cacao viven solo
 * en el dispositivo. El XP sí viaja como siempre.
 */
import { computeStars, GAME_CONFIG } from '../data/gameConfig'

const MS_POR_DIA = 86400000

/** Número de día local (días desde 1-ene-1970 en la hora del dispositivo). */
export function diaLocal(fecha = new Date()) {
  return Math.floor((fecha.getTime() - fecha.getTimezoneOffset() * 60000) / MS_POR_DIA)
}

/** Semana que empieza el lunes. El día 0 (1-ene-1970) fue jueves. */
export function semanaDe(dia) {
  return Math.floor((dia + 3) / 7)
}

// ── XP ────────────────────────────────────────────────────────────────

/**
 * Tope diario del XP "de repetición": repasos, intentos fallidos y mejoras de
 * lecciones ya aprobadas. Las lecciones aprobadas por primera vez no tienen tope.
 */
export const TOPE_XP_EXTRA_DIA = 150

/**
 * Cuánto XP da terminar una lección, según lo que ya se había hecho con ella.
 *
 * - Aprobarla por primera vez: todo el XP del intento.
 * - Repetir una aprobada: solo si sube las estrellas, y una vez al día.
 * - Intento fallido de una que aún no se aprueba: una vez al día.
 *
 * `previa` es la entrada guardada de esa lección (puede no existir).
 * `motivo` dice por qué, para explicarlo en el resultado.
 */
export function xpDeLeccion({ previa, score, xpBruto, hoy }) {
  const aprobada = score >= GAME_CONFIG.lesson.minScoreToPass
  const yaHoy = previa?.xpDia === hoy
  if (previa?.completed) {
    const mejora = computeStars(score) > (previa.stars || 0)
    if (!mejora) return { xp: 0, motivo: 'sin-mejora', conTope: false }
    if (yaHoy) return { xp: 0, motivo: 'ya-hoy', conTope: false }
    return { xp: xpBruto, motivo: 'mejora', conTope: true }
  }
  if (aprobada) return { xp: xpBruto, motivo: 'primera', conTope: false }
  if (yaHoy) return { xp: 0, motivo: 'ya-hoy', conTope: false }
  return { xp: xpBruto, motivo: 'intento', conTope: true }
}

/**
 * XP de un repaso: solo cuentan los aciertos de palabras que de verdad tocaba
 * repasar. El relleno (palabras que aún no vencen) sirve para practicar.
 */
export function xpDeRepaso({ xpBruto, aciertosVencidos, aciertosTotales }) {
  if (!aciertosTotales || !aciertosVencidos) return 0
  return Math.round(xpBruto * Math.min(1, aciertosVencidos / aciertosTotales))
}

/** Aplica el tope diario. Devuelve el XP que entra y la bolsa actualizada. */
export function aplicarTope(xp, bolsa, hoy) {
  const usado = bolsa?.dia === hoy ? bolsa.xp || 0 : 0
  const entra = Math.max(0, Math.min(xp, TOPE_XP_EXTRA_DIA - usado))
  return { xp: entra, bolsa: { dia: hoy, xp: usado + entra } }
}

// ── Retos ─────────────────────────────────────────────────────────────

export const RETOS_DIARIOS = [
  { id: 'nota90', texto: 'Saca 90 % o más en una lección', meta: 1, premio: 10 },
  { id: 'sinPerder', texto: 'Termina una lección sin perder corazones', meta: 1, premio: 15 },
  { id: 'seguidas8', texto: 'Acierta 8 seguidas en una lección', meta: 8, premio: 10 },
  { id: 'repaso10', texto: 'Repasa 10 palabras pendientes', meta: 10, premio: 10 },
  { id: 'nueva', texto: 'Empieza una lección que nunca hiciste', meta: 1, premio: 10 },
]

export const RETOS_SEMANALES = [
  { id: 'tramo', texto: 'Aprueba 4 lecciones nuevas', meta: 4, premio: 60 },
  { id: 'constancia', texto: 'Cumple la meta de hoy 5 días', meta: 5, premio: 40 },
  { id: 'perfectas', texto: 'Saca 100 % en 3 lecciones', meta: 3, premio: 40 },
  { id: 'memoria', texto: 'Repasa 50 palabras a tiempo', meta: 50, premio: 30 },
]

/** Premio por cumplir los tres retos del día. */
export const BONO_DIARIO = 10

const PORDIA = Object.fromEntries(RETOS_DIARIOS.map((r) => [r.id, r]))
const PORSEMANA = Object.fromEntries(RETOS_SEMANALES.map((r) => [r.id, r]))

/** Generador con semilla: los mismos retos para todos en el mismo día. */
function azarConSemilla(semilla) {
  let s = semilla >>> 0 || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/**
 * Los tres retos del día. Sin lecciones por hacer, solo queda el de repaso
 * (los de lección no se podrían cumplir).
 */
export function retosDelDia(dia, { quedanLecciones = true } = {}) {
  if (!quedanLecciones) return ['repaso10']
  const azar = azarConSemilla(dia * 2654435761)
  const ids = RETOS_DIARIOS.map((r) => r.id)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  return ids.slice(0, 3)
}

export const ESTADO_INICIAL = { cacao: 0, diarios: null, semanales: null, bolsaXp: null }

/** Pone al día el estado: retos nuevos si cambió el día o la semana. */
export function alDia(estado, hoy, opciones = {}) {
  const e = { ...ESTADO_INICIAL, ...(estado || {}) }
  if (!e.diarios || e.diarios.dia !== hoy) {
    e.diarios = { dia: hoy, ids: retosDelDia(hoy, opciones), progreso: {}, cobrados: [], bono: false }
  }
  const semana = semanaDe(hoy)
  if (!e.semanales || e.semanales.semana !== semana) {
    e.semanales = { semana, progreso: {}, cobrados: [], dias: [] }
  }
  return e
}

/**
 * Registra lo que pasó y devuelve los retos que se cumplieron con esto.
 *
 * evento de lección: { tipo: 'leccion', score, sinPerder, mejorSeguidilla, nueva, aprobadaNueva }
 * evento de repaso:  { tipo: 'repaso', vencidos }  (palabras vencidas respondidas)
 */
export function registrar(estado, evento, hoy, opciones = {}) {
  const e = alDia(estado, hoy, opciones)
  const diarios = { ...e.diarios, progreso: { ...e.diarios.progreso }, cobrados: [...e.diarios.cobrados] }
  const semanales = {
    ...e.semanales,
    progreso: { ...e.semanales.progreso },
    cobrados: [...e.semanales.cobrados],
    dias: e.semanales.dias.includes(hoy) ? e.semanales.dias : [...e.semanales.dias, hoy],
  }

  const sumar = (prog, id, n) => { prog[id] = (prog[id] || 0) + n }
  const maximo = (prog, id, n) => { prog[id] = Math.max(prog[id] || 0, n) }

  if (evento.tipo === 'leccion') {
    if (evento.score >= 0.9) sumar(diarios.progreso, 'nota90', 1)
    if (evento.sinPerder) sumar(diarios.progreso, 'sinPerder', 1)
    maximo(diarios.progreso, 'seguidas8', evento.mejorSeguidilla || 0)
    if (evento.nueva) sumar(diarios.progreso, 'nueva', 1)
    if (evento.aprobadaNueva) sumar(semanales.progreso, 'tramo', 1)
    if (evento.score >= 1) sumar(semanales.progreso, 'perfectas', 1)
  } else if (evento.tipo === 'repaso') {
    sumar(diarios.progreso, 'repaso10', evento.vencidos || 0)
    sumar(semanales.progreso, 'memoria', evento.vencidos || 0)
  }
  semanales.progreso.constancia = semanales.dias.length

  const cumplidos = []
  for (const id of diarios.ids) {
    const reto = PORDIA[id]
    if (!diarios.cobrados.includes(id) && (diarios.progreso[id] || 0) >= reto.meta) {
      diarios.cobrados.push(id)
      cumplidos.push({ id, texto: reto.texto, premio: reto.premio })
    }
  }
  if (!diarios.bono && diarios.ids.every((id) => diarios.cobrados.includes(id))) {
    diarios.bono = true
    cumplidos.push({ id: 'bono', texto: 'Los retos de hoy, completos', premio: BONO_DIARIO })
  }
  for (const reto of RETOS_SEMANALES) {
    if (!semanales.cobrados.includes(reto.id) && (semanales.progreso[reto.id] || 0) >= reto.meta) {
      semanales.cobrados.push(reto.id)
      cumplidos.push({ id: reto.id, texto: reto.texto, premio: reto.premio, semanal: true })
    }
  }

  const cacao = e.cacao + cumplidos.reduce((n, c) => n + c.premio, 0)
  return { estado: { ...e, cacao, diarios, semanales }, cumplidos }
}

/** Lista para pintar: cada reto con su avance. */
export function vistaDeRetos(estado, hoy, opciones = {}) {
  const e = alDia(estado, hoy, opciones)
  const fila = (reto, progreso, cobrados) => ({
    ...reto,
    avance: Math.min(reto.meta, progreso[reto.id] || 0),
    hecho: cobrados.includes(reto.id),
  })
  return {
    cacao: e.cacao,
    diarios: e.diarios.ids.map((id) => fila(PORDIA[id], e.diarios.progreso, e.diarios.cobrados)),
    bono: e.diarios.bono,
    semanales: RETOS_SEMANALES.map((r) => fila(r, { ...e.semanales.progreso, constancia: e.semanales.dias.length }, e.semanales.cobrados)),
    // Días que faltan para que cambien los retos de la semana (lunes).
    diasParaLunes: 7 - (((hoy + 3) % 7) + 7) % 7,
  }
}

export { PORDIA as RETO_DIARIO_POR_ID, PORSEMANA as RETO_SEMANAL_POR_ID }
