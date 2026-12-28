import { useState } from 'react'
import { currentTakes, exportJSON, kinds, roles, weeks } from './model'

function Team({data,save,busy}){
  async function submit(e){
    e.preventDefault()
    const form=e.currentTarget
    if(await save('member',Object.fromEntries(new FormData(form)),'Acceso habilitado. Compartí la dirección por separado.'))form.reset()
  }
  return <>
    <section><h2>Autorizar una cuenta</h2>
      <p>Usá el correo verificado del especialista. Su acceso se vincula al iniciar sesión. No se envía correo automáticamente.</p>
      <form onSubmit={submit}>
        <label>Correo<input type="email" required name="email"/></label>
        <label>Nombre o código<input name="alias" required maxLength={70}/></label>
        <label>Función<select name="decision">{Object.entries(roles).filter(([k])=>k!=='admin').map(([k,t])=><option key={k} value={k}>{t}</option>)}</select></label>
        <button disabled={busy}>Autorizar o cambiar función</button>
      </form>
      <p>{location.origin}/especialistas</p>
    </section>
    <section><h2>Equipo</h2>{data.team.map(m=><div className="wp-row" key={m.email}>
      <p><b>{m.alias}</b> · {roles[m.role]}<br/>{m.email}<br/><small>{!m.active?'Revocado':m.uid?'Vinculado':'Esperando ingreso'}</small></p>
      {m.active&&m.role!=='admin'&&<button className="plain" disabled={busy} onClick={()=>confirm('¿Quitar el acceso de '+m.alias+'?')&&save('member',{email:m.email,decision:'revocar'})}>Revocar</button>}
    </div>)}</section>
  </>
}

export default function Admin(props){
  const {data,active}=props
  const [week,setWeek]=useState('1')
  if(active==='Equipo')return <Team {...props}/>
  const materials=data.items.filter(x=>x.week===+week)
  const jobs=data.jobs.filter(j=>data.byId[j.item]?.week===+week)
  const approved=jobs.map(j=>currentTakes(data,j).find(t=>t.status==='Conforme'&&t.scope===(j.id.startsWith('R')?'Evaluación':'Aula')))
  const ready=materials.length>0&&materials.every(x=>x.accepted)&&approved.every(Boolean)
  const authorization=data.history.find(h=>h.item==='Semana '+week&&h.decision==='Autorizar aula')
  const snapshot=authorization&&JSON.parse(authorization.note)
  const valid=ready&&snapshot&&materials.every(x=>snapshot.versiones[x.id]===x.rev)&&approved.every(t=>snapshot.tomas?.includes(t.id))
  const progress=(label,n,total)=><div key={label}><b>{label}</b><p>{n} de {total}</p><progress value={n} max={total||1}/></div>
  return <>
    <section className="wp-hero"><small>Avance de ocho semanas</small>
      <h2>{data.items.filter(x=>x.accepted).length} / {data.items.length} contenidos fijados</h2>
      <p>{data.jobs.filter(j=>currentTakes(data,j).some(t=>t.status==='Conforme')).length} de {data.jobs.length} guiones con audio conforme · {data.takes.filter(t=>t.status==='Recibida').length} tomas por escuchar</p>
    </section>
    <section><div className="wp-row"><h2>Seguimiento</h2>
      <select aria-label="Semana" value={week} onChange={e=>setWeek(e.target.value)}>{weeks.map(n=><option key={n} value={n}>Semana {n}</option>)}</select></div>
      <div className="wp-grid">{Object.entries(kinds).map(([k,title])=>{
        const rows=materials.filter(x=>x.kind===k)
        return rows.length?progress(title,rows.filter(x=>x.accepted).length,rows.length):null
      })}{progress('Audios con el uso previsto',approved.filter(Boolean).length,jobs.length)}</div>
      <p>Asignación por semana de origen. Las pistas de reserva requieren alcance de evaluación. Las demás requieren alcance de aula.</p>
      <details><summary>Faltantes de la semana</summary>
        <p>{materials.filter(x=>!x.accepted).map(x=>x.id).join(' · ')||'Textos completos'}</p>
        <p>{jobs.filter((_,i)=>!approved[i]).map(j=>j.id).join(' · ')||'Audios completos'}</p>
      </details>
      <div className="wp-row">
        <button disabled={!ready||props.busy||valid} onClick={()=>confirm('¿Autorizar estas versiones y audios para aula?')&&props.save('authorize',{id:week})}>{valid?'Aula autorizada':'Autorizar aula'}</button>
        <button disabled={!valid} onClick={()=>exportJSON('expediente-semana-'+week,{week,materials,approved,authorization,at:new Date()})}>Exportar expediente de aula</button>
      </div>
      <small>El expediente es para coordinación. La publicación a estudiantes requiere una decisión aparte.</small>
    </section>
    <section><h2>Últimas decisiones</h2>{data.history.slice(0,12).map(h=><p key={h.seq}><b>{h.author}</b> · {h.item} · {h.decision}<br/><small>{new Date(h.stamp).toLocaleString()}</small></p>)}
      <button className="plain" onClick={()=>exportJSON('registro-privado',{items:data.items,history:data.history,takes:data.takes,jobs:data.jobs})}>Descargar registro completo</button>
    </section>
  </>
}

