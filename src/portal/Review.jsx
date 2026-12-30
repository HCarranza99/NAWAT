import { useState } from 'react'
import { Check, ArrowRight } from 'lucide-react'
import { kinds, weeks, line, reviews, status } from './model'

function Card({data,x,save,busy,next}){
  const [note,setNote]=useState('')
  const [edit,setEdit]=useState(false)
  const [body,setBody]=useState(x.body)
  const admin=data.me.role==='admin'
  const blocked=x.refs.filter(id=>!data.byId[id]?.accepted)
  const votes=reviews(data,x)
  async function act(action,decision){
    if(action==='edit'&&!confirm('¿Abrir una nueva versión y reabrir todos los contenidos vinculados?'))return
    if(await save(action,{id:x.id,rev:x.rev,decision,note:action==='edit'?body:note},action==='release'?'Texto fijado para el piloto':'Revisión guardada')){
      setNote('');setEdit(false)
      if(action!=='edit')next()
    }
  }
  return <section className="wp-card">
    <div className="wp-row"><small>{x.id} · Semana {x.week} · v{x.rev}</small><span className="wp-pill">{status(data,x)}</span></div>
    {x.info.individual&&<p className="wp-alert">Consulta individual · Revisá la fuente y el uso local.</p>}
    <p className={x.kind==='forma'?'wp-word':'wp-script'}>{line(x,data.byId)}</p>
    <h3>{x.info.title}</h3><p>{x.info.context}</p>
    <details><summary>Consulta, fuentes y dependencias</summary>
      <p>{x.info.ask}</p><p>{x.info.source}</p><p>{x.info.impact}</p>
      {x.refs.map(id=><p key={id}>{id} · {data.byId[id]?.body}</p>)}
    </details>
    {!!votes.length&&<details open={admin}><summary>Dictámenes de esta versión ({votes.length})</summary>
      {votes.map(v=><p key={v.seq}><b>{v.author} · {v.decision}</b> · {new Date(v.stamp).toLocaleDateString()}<br/>{v.note}</p>)}
    </details>}
    {!x.accepted&&!edit&&<>
      <label>{admin?'Resolución de diferencias':'Comentario, variante o corrección'}<textarea rows="2" value={note} onChange={e=>setNote(e.target.value)} placeholder={admin?'Explicá cómo se resolvieron las diferencias':'Opcional al aceptar. Escribí la línea completa si cambia.'}/></label>
      {admin?<>{!!blocked.length&&<p>Falta fijar {blocked.join(', ')}</p>}
       <button disabled={busy||!!blocked.length||!votes.some(v=>v.decision==='Aceptar'&&v.lane!=='hablante')} onClick={()=>act('release')}>Fijar versión para el piloto</button></>:
       <><button className="wide" disabled={busy} onClick={()=>act('review','Aceptar')}><Check/>Aceptar y continuar</button>
       <div className="wp-grid">{['Corregir','Variante','Consultar','Omitir'].map(d=><button className="plain" disabled={busy||!note.trim()} key={d} onClick={()=>act('review',d)}>{d}</button>)}</div></>}
    </>}
    {admin && <>{edit&&x.kind!=='escena'&&<label>Texto nuevo<textarea rows={5} value={body} onChange={e=>setBody(e.target.value)}/></label>}
      <div className="wp-row"><button className="plain" onClick={()=>setEdit(!edit)}>{edit?'Cancelar':'Corregir o reabrir'}</button>
      {edit&&<button disabled={busy||!body.trim()} onClick={()=>act('edit')}>Nueva versión</button>}</div>
      {edit&&x.kind==='escena'&&<p>Para cambiar el diálogo corregí sus expresiones. Reabrirlo solo solicita otro dictamen.</p>}</>}
    <button className="link" disabled={busy} onClick={next}>Siguiente <ArrowRight size={17}/></button>
  </section>
}

export default function Review(props){
  const {data,busy}=props
  const admin=data.me.role==='admin'
  const [kind,setKind]=useState(data.me.role==='pedagogia'?'ejercicio':'forma')
  const [week,setWeek]=useState('')
  const [mode,setMode]=useState(admin?'Por fijar':'Pendiente')
  const [id,setId]=useState('')
  const [query,setQuery]=useState('')
  const all=data.items.filter(x=>x.kind===kind&&(!week||x.week===+week))
  const rows=all.filter(x=>(!mode||status(data,x)===mode||mode==='Individual'&&x.info.individual)&&
    (x.id+' '+x.body+' '+x.info.title).toLowerCase().includes(query.toLowerCase()))
  const x=rows.find(r=>r.id===id)||rows[0]
  const done=all.filter(r=>!['Pendiente','Por fijar','Consultar','Dependencias'].includes(status(data,r))||!admin&&status(data,r)!=='Pendiente').length
  return <>
    <fieldset disabled={busy} className="wp-grid">
      <select aria-label="Material" value={kind} onChange={e=>setKind(e.target.value)}>
      {Object.entries(kinds).filter(([k])=>data.items.some(r=>r.kind===k)&&(data.me.role!=='pedagogia'||['ejercicio','prueba'].includes(k))).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select>
      <select aria-label="Semana" value={week} onChange={e=>setWeek(e.target.value)}><option value="">Todas las semanas</option>{weeks.map(n=><option key={n} value={n}>Semana {n}</option>)}</select>
      <select aria-label="Estado" value={mode} onChange={e=>setMode(e.target.value)}><option value="">Todos los estados</option>
      {['Pendiente','Individual','Consultar','Fijado',...(admin?['Por fijar','Dependencias']:['Aceptar','Variante','Corregir','Omitir'])].map(t=><option key={t}>{t}</option>)}</select>
      <input type="search" aria-label="Buscar" placeholder="Código o palabra" value={query} onChange={e=>setQuery(e.target.value)}/>
    </fieldset>
    <small>{done} de {all.length} {admin?'fijados':'revisados'} · {rows.length} en la selección</small>
    <progress value={done} max={all.length||1}/>
    {x?<><select aria-label="Elegir tarjeta" value={x.id} disabled={busy} onChange={e=>setId(e.target.value)}>
      {rows.map(t=><option key={t.id} value={t.id}>{t.id} · {t.body.slice(0,48)}</option>)}</select>
      <Card key={x.id+'-'+x.rev} x={x} {...props} next={()=>setId(rows[(rows.indexOf(x)+1)%rows.length]?.id||'')}/></>:
      <section>Sin tarjetas en esta selección. <button className="link" onClick={()=>{setMode('');setQuery('');setWeek('')}}>Ver todas</button></section>}
  </>
}

