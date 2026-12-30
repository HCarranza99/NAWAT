/**
 * mezclaDeProgreso.js
 *
 * Mezcla el avance de este dispositivo con el que está guardado en la cuenta.
 *
 * Antes se elegía uno de los dos entero ("gana quien tenga más XP"), y cada
 * dispositivo subía su copia cada 60 s sin mirar la nube. Con la misma cuenta
 * en dos teléfonos, cada uno pisaba al otro: en uno se veía el avance y en el
 * otro todo en cero (reportado por Hugo el 14-dic-2026).
 *
 * Ahora se mezcla campo por campo, de forma que mezclar dos veces da lo mismo
 * y ningún dispositivo puede borrar lo que el otro ganó:
 *   - lecciones y secciones: unión; de cada una, lo mejor de las dos
 *     (aprobada si lo está en alguna, puntaje y estrellas máximos);
 *   - repaso espaciado (srs): por tarjeta, la que se repasó más recientemente;
 *   - XP: el mayor de los dos (no se suma: sería contar dos veces lo mismo);
 *   - racha: la del dispositivo que jugó más recientemente;
 *   - cacao y retos: el cacao mayor; los retos del día y de la semana más
 *     recientes, y si son del mismo día o semana, el avance mayor de cada reto
 *     y la unión de lo cobrado.
 */

/** Número de día local, venga como número, texto numérico o 'AAAA-MM-DD'. */
export function diaJugado(valor) {
  if (valor == null || valor === '') return null
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null
  const texto = String(valor).trim()
  if (/^\d+$/.test(texto)) return Number(texto)
  const partes = texto.split('-')
  if (partes.length === 3) {
    const d = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]))
    if (Number.isNaN(d.getTime())) return null
    return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000)
  }
  return null
}

function mejorResultado(a = {}, b = {}) {
  return {
    ...a,
    ...b,
    completed: Boolean(a.completed || b.completed),
    score: Math.max(a.score || 0, b.score || 0),
    stars: Math.max(a.stars || 0, b.stars || 0),
  }
}

function mezclarLecciones(a = {}, b = {}) {
  const salida = { ...a }
  for (const [id, resultado] of Object.entries(b || {})) {
    salida[id] = salida[id] ? mejorResultado(salida[id], resultado) : resultado
  }
  return salida
}

function mezclarSecciones(a = {}, b = {}) {
  const salida = { ...a }
  for (const [id, sb] of Object.entries(b || {})) {
    const sa = salida[id]
    if (!sa) { salida[id] = sb; continue }
    salida[id] = {
      ...sa,
      ...sb,
      lessonsCompleted: mezclarLecciones(sa.lessonsCompleted, sb.lessonsCompleted),
      bossCompleted: Boolean(sa.bossCompleted || sb.bossCompleted),
      bossScore: Math.max(sa.bossScore || 0, sb.bossScore || 0),
      bossStars: Math.max(sa.bossStars || 0, sb.bossStars || 0),
    }
  }
  return salida
}

function mezclarSrs(a = {}, b = {}) {
  const salida = { ...a }
  for (const [clave, tb] of Object.entries(b || {})) {
    const ta = salida[clave]
    if (!ta) { salida[clave] = tb; continue }
    const la = ta.last || 0
    const lb = tb.last || 0
    if (lb > la || (lb === la && (tb.reps || 0) > (ta.reps || 0))) salida[clave] = tb
  }
  return salida
}

function maximos(a = {}, b = {}) {
  const salida = { ...a }
  for (const [k, v] of Object.entries(b || {})) salida[k] = Math.max(salida[k] || 0, v || 0)
  return salida
}

const union = (a = [], b = []) => [...new Set([...(a || []), ...(b || [])])]

/**
 * Cacao y retos (lib/recompensas.js). Como con el XP, el cacao no se suma: si
 * dos dispositivos ganaron por separado, queda el mayor de los dos. Cuando
 * exista la tienda habrá que llevar lo gastado aparte.
 */
export function mezclarRecompensas(a, b) {
  if (!a) return b ?? null
  if (!b) return a
  let diarios = a.diarios ?? b.diarios ?? null
  if (a.diarios && b.diarios) {
    if (a.diarios.dia === b.diarios.dia) {
      diarios = {
        ...a.diarios,
        ids: union(a.diarios.ids, b.diarios.ids),
        progreso: maximos(a.diarios.progreso, b.diarios.progreso),
        cobrados: union(a.diarios.cobrados, b.diarios.cobrados),
        bono: Boolean(a.diarios.bono || b.diarios.bono),
      }
    } else {
      diarios = (b.diarios.dia ?? 0) > (a.diarios.dia ?? 0) ? b.diarios : a.diarios
    }
  }
  let semanales = a.semanales ?? b.semanales ?? null
  if (a.semanales && b.semanales) {
    if (a.semanales.semana === b.semanales.semana) {
      const dias = union(a.semanales.dias, b.semanales.dias).sort((x, y) => x - y)
      semanales = {
        ...a.semanales,
        progreso: { ...maximos(a.semanales.progreso, b.semanales.progreso), constancia: dias.length },
        cobrados: union(a.semanales.cobrados, b.semanales.cobrados),
        dias,
      }
    } else {
      semanales = (b.semanales.semana ?? 0) > (a.semanales.semana ?? 0) ? b.semanales : a.semanales
    }
  }
  let bolsaXp = a.bolsaXp ?? b.bolsaXp ?? null
  if (a.bolsaXp && b.bolsaXp) {
    bolsaXp = a.bolsaXp.dia === b.bolsaXp.dia
      ? { dia: a.bolsaXp.dia, xp: Math.max(a.bolsaXp.xp || 0, b.bolsaXp.xp || 0) }
      : (b.bolsaXp.dia ?? 0) > (a.bolsaXp.dia ?? 0) ? b.bolsaXp : a.bolsaXp
  }
  return { ...a, ...b, cacao: Math.max(a.cacao || 0, b.cacao || 0), diarios, semanales, bolsaXp }
}

/**
 * Devuelve solo los campos de avance mezclados. No toca identidad ni fases
 * del estudio: de eso se encargan adoptCloudIdentity y el propio store.
 */
export function mezclarProgreso(local = {}, nube = {}) {
  const diaLocal = diaJugado(local.lastPlayedDate)
  const diaNube = diaJugado(nube.lastPlayedDate)
  let streak = local.streak ?? 0
  let lastPlayedDate = diaLocal
  if (diaNube != null && (diaLocal == null || diaNube > diaLocal)) {
    streak = nube.streak ?? 0
    lastPlayedDate = diaNube
  } else if (diaNube != null && diaNube === diaLocal) {
    streak = Math.max(local.streak ?? 0, nube.streak ?? 0)
  }

  return {
    xp: Math.max(local.xp ?? 0, nube.xp ?? 0),
    streak,
    lastPlayedDate,
    lessonProgress: mezclarLecciones(local.lessonProgress, nube.lessonProgress),
    sectionProgress: mezclarSecciones(local.sectionProgress, nube.sectionProgress),
    srs: mezclarSrs(local.srs, nube.srs),
    recompensas: mezclarRecompensas(local.recompensas ?? null, nube.recompensas ?? null),
  }
}

function estable(valor) {
  if (Array.isArray(valor)) return valor.map(estable)
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(Object.keys(valor).sort().map((k) => [k, estable(valor[k])]))
  }
  return valor
}

/**
 * ¿La mezcla tiene algo que la nube no tiene? Se compara contra la nube pasada
 * por la misma mezcla, para que diferencias de forma (orden de claves, campos
 * en cero) no cuenten como cambios.
 */
export function difiereDeLaNube(mezcla, nube = {}) {
  const deLaNube = mezclarProgreso(nube, nube)
  const propio = mezclarProgreso(mezcla, mezcla)
  // Sin la columna de recompensas en la cuenta (undefined), el cacao no cuenta
  // como diferencia: subirlo no serviría de nada.
  if (nube.recompensas === undefined) {
    delete deLaNube.recompensas
    delete propio.recompensas
  }
  return JSON.stringify(estable(propio)) !== JSON.stringify(estable(deLaNube))
}
