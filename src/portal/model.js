export const roles = { linguista:'Lingüista', hablante:'Hablante', pedagogia:'Pedagogía', admin:'Administración' }
export const kinds = { forma:'Expresiones', escena:'Diálogos', ejercicio:'Ejercicios', prueba:'Evaluación' }
export const weeks = [1,2,3,4,5,6,7,8]
export function line(item, byId) {
  return item.info.turns?.map(t => t.voice + ' · ' + byId[t.code].body).join('\n') ?? item.body
}

export function reviews(data, x) {
  return data.history.filter(h => h.item === x.id && h.rev === x.rev && ['linguista','hablante','pedagogia'].includes(h.lane))
}

export function status(data, x) {
  if (x.accepted) return 'Fijado'
  const votes = reviews(data,x)
  if (data.me.role !== 'admin') return votes.find(h => h.actor === data.me.uid)?.decision || 'Pendiente'
  const latest = [...new Map([...votes].reverse().map(h => [h.actor,h])).values()]
  if (latest.some(h => h.decision !== 'Aceptar')) return 'Consultar'
  if (!latest.some(h => h.lane === (['forma','escena'].includes(x.kind) ? 'linguista' : 'pedagogia'))) return 'Pendiente'
  return x.refs.every(id => data.byId[id].accepted) ? 'Por fijar' : 'Dependencias'
}

export function currentTakes(data,job) {
  return data.takes.filter(t => t.job === job.id && t.rev === data.byId[job.item]?.rev && t.status !== 'pendiente')
}
export function jobType(job) {
  if (job.id.startsWith('R')) return 'Reserva'
  if (job.id.startsWith('G')) return 'Diálogos'
  return job.priority < 16 ? 'Escucha' : 'Apoyo'
}
export function exportJSON(name, payload) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)], {type:'application/json'}))
  const a = document.createElement('a')
  a.href = url
  a.download = name + '-' + Date.now() + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url),1500)
}

