import { useEffect, useRef, useState } from 'react'
import { Mic, Square, Upload, Play } from 'lucide-react'
import { bucket, queue, sendTake } from './api'
import { currentTakes, line, jobType } from './model'

function Audio({blob}){
  const ref=useRef()
  useEffect(()=>{
    const url=URL.createObjectURL(blob)
    ref.current.src=url
    return ()=>URL.revokeObjectURL(url)
  },[blob])
  return <audio controls ref={ref} preload="metadata"/>
}

function Recorder({job,item,data,run,busy,sync,started,setStarted,setLock}){
  const [blob,setBlob]=useState(null)
  const [error,setError]=useState('')
  const [sec,setSec]=useState(0)
  const [request,setRequest]=useState(false)
  const rec=useRef(null)
  const alive=useRef(false)
  useEffect(()=>{
    if(!blob&&!started&&!request)return
    function warn(e){e.preventDefault();e.returnValue=''}
    setLock(true)
    window.addEventListener('beforeunload',warn)
    return ()=>{setLock(false);window.removeEventListener('beforeunload',warn)}
  },[blob,started,request,setLock])
  useEffect(()=>{
    alive.current=true
    return ()=>{alive.current=false;rec.current?.stream.getTracks().forEach(t=>t.stop())}
  },[])
  useEffect(()=>{
    if(!started)return
    const timer=setInterval(()=>setSec(n=>n+1),1000)
    const limit=setTimeout(()=>{if(rec.current?.state==='recording')rec.current.stop()},120000)
    return ()=>{clearInterval(timer);clearTimeout(limit)}
  },[started])
  async function record(){
    setRequest(true);setError('')
    let stream
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      if(!alive.current){stream.getTracks().forEach(t=>t.stop());return}
      const chunks=[]
      const r=new MediaRecorder(stream)
      rec.current=r
      r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
      r.onstop=()=>{
        stream.getTracks().forEach(t=>t.stop())
        if(!alive.current)return
        setStarted(false)
        if(chunks.length)setBlob(new Blob(chunks,{type:r.mimeType||chunks[0].type}))
        else setError('No se recibió audio. Probá de nuevo.')
      }
      r.start(1000);setSec(0);setStarted(true)
    }catch{
      stream?.getTracks().forEach(t=>t.stop())
      setError('No se pudo abrir el micrófono. Revisá el permiso y HTTPS o elegí un archivo de audio.')
    }finally{setRequest(false)}
  }
  async function upload(){
    const ext={'audio/mp4':'mp4','audio/webm':'webm','audio/ogg':'ogg','audio/mpeg':'mp3','audio/wav':'wav','audio/x-wav':'wav','audio/x-m4a':'m4a','audio/aac':'aac'}[blob.type.split(';')[0]]
    if(!ext||!blob.size||blob.size>15728640){setError('Usá audio MP4, WAV, MP3, AAC, Ogg o WebM de hasta 15 MB.');return}
    const take={...sync.meta,job:job.id,rev:item.rev,blob,ext,id:crypto.randomUUID()}
    await run(async()=>{
      try{await queue(data.me.uid,'save',take)}
      catch{throw new Error('No se pudo proteger el borrador local. Revisá el espacio disponible o usá otro navegador.')}
      setBlob(null)
      await sync.submit(take)
    },'Toma recibida para control')
  }
  return <>
    <p className="wp-script">{line(item,data.byId)}</p>
    <p>{job.direction}</p>
    {started?<button className="wide stop" onClick={()=>rec.current.stop()}><Square/>Detener · {sec} s</button>:
    blob?<><Audio blob={blob}/><div className="wp-grid"><button className="plain" disabled={busy} onClick={()=>setBlob(null)}>Descartar y repetir</button><button disabled={busy||!sync.valid} onClick={upload}><Upload/>Guardar y subir</button></div></>:
    <><button className="wide" disabled={!sync.valid||request||busy} onClick={record}><Mic/>{request?'Esperando permiso…':'Grabar · máximo 2 min'}</button>
    <label>O elegir un audio<input type="file" accept="audio/*" disabled={!sync.valid||busy||request} onChange={e=>setBlob(e.target.files?.[0]||null)}/></label></>}
    {error&&<p role="alert">{error}</p>}
  </>
}

function Control({data,save,busy}){
  const [id,setId]=useState('')
  const [blob,setBlob]=useState(null)
  const [note,setNote]=useState('')
  const [err,setErr]=useState('')
  const [filter,setFilter]=useState('Recibida')
  const rows=data.takes.filter(t=>t.status!=='pendiente'&&(!filter||t.status===filter))
  const t=rows.find(t=>t.id===id)||rows[0]
  const job=data.jobs.find(j=>j.id===t?.job)
  const item=data.byId[job?.item]
  const ready=blob?.id===t?.id&&blob
  async function play(){
    setErr('')
    const res=await bucket.download(t.path)
    if(res.error)setErr('No se pudo recuperar la toma.')
    else setBlob({id:t.id,data:res.data})
  }
  async function decide(decision){
    if(await save('quality',{id:t.id,decision,note})){setBlob(null);setNote('');setId('')}
  }
  return <section>
    <select aria-label="Control" value={filter} onChange={e=>{setFilter(e.target.value);setNote('')}}>
      <option>Recibida</option><option>Repetir</option><option>Conforme</option><option value="">Todas</option>
    </select>
    {!t?<p>Sin tomas en esta selección.</p>:<>
      <select aria-label="Toma" value={t.id} onChange={e=>{setId(e.target.value);setNote('')}}>{rows.map(r=><option value={r.id} key={r.id}>{r.job} · {r.voice} · {new Date(r.stamp).toLocaleString()}</option>)}</select>
      <p>{t.scope} · v{t.rev} · {t.status}</p>
      {item?.rev===t.rev?<p className="wp-script">{line(item,data.byId)}</p>:<p>Versión anterior · no reutilizar</p>}
      {ready?<Audio blob={ready.data}/>:<button onClick={play}><Play/>Recuperar audio</button>}
      <p role="alert">{err}</p>
      <label>Naturalidad, intención y sonido<textarea value={note} onChange={e=>setNote(e.target.value)}/></label>
      <div className="wp-grid"><button disabled={!ready||busy||item?.rev!==t.rev} onClick={()=>decide('Conforme')}>Conforme</button>
      <button className="plain" disabled={!ready||busy||!note.trim()} onClick={()=>decide('Repetir')}>Pedir otra toma</button></div>
    </>}
  </section>
}

export default function Studio(props){
  const {data,busy,run}=props
  const [meta,setMeta]=useState({voice:'',scope:'Interno',consent:''})
  const [consented,agree]=useState(false)
  const [id,setId]=useState('')
  const [filter,setFilter]=useState('Escucha')
  const [more,setMore]=useState(false)
  const [started,setStarted]=useState(false)
  const [locked,setLocked]=useState(false)
  const setRecording=props.setRecording
  useEffect(()=>{setRecording?.(locked)},[locked,setRecording])
  const [pending,setPending]=useState([])
  const uid=data.me.uid
  useEffect(()=>{let ok=true;queue(uid).then(p=>{if(ok)setPending(p)}).catch(()=>{})
    return ()=>{ok=false}},[uid])
  if(props.active==='Escuchar')return <Control {...props}/>
  const rows=data.jobs.filter(j=>jobType(j)===filter&&data.byId[j.item]?.accepted&&
    (more||!currentTakes(data,j).some(t=>['Recibida','Conforme'].includes(t.status))&&!pending.some(t=>t.job===j.id)))
  const job=rows.find(j=>j.id===id)||rows[0],item=data.byId[job?.item]
  const valid=consented&&meta.voice.trim().length>=2&&meta.consent.trim().length>=2
  async function discard(t){
    await queue(uid,'delete',t.id)
    setPending(await queue(uid))
  }
  async function submit(t){
    try{await sendTake(t);await discard(t)}
    catch(e){setPending(await queue(uid));throw new Error('Guardado en este equipo. '+e.message)}
  }
  return <>
    <small>Al guardar, el audio queda temporalmente en este dispositivo hasta completar la subida. En un equipo compartido resolvé la cola antes de salir.</small>
    {pending.map(t=><section key={t.id}><strong>{t.job} · {t.voice} · v{t.rev} · subida pendiente</strong>
      <Audio blob={t.blob}/><div className="wp-row"><button disabled={busy||started} onClick={()=>run(()=>submit(t))}>Reintentar</button>
      <button className="plain" disabled={busy||started} onClick={()=>confirm('¿Descartar la copia local?')&&discard(t)}>Borrar copia local</button></div></section>)}
    <section>
    <fieldset disabled={locked||busy}>
      <select aria-label="Lote" value={filter} onChange={e=>setFilter(e.target.value)}>{['Escucha','Diálogos','Apoyo','Reserva'].map(n=><option key={n}>{n}</option>)}</select>
      <label><input type="checkbox" checked={more} onChange={e=>setMore(e.target.checked)}/> Incluir textos ya grabados</label>
      {job&&<select aria-label="Guion" value={job.id} onChange={e=>setId(e.target.value)}>{rows.map(j=><option key={j.id} value={j.id}>{j.id} · {j.direction}</option>)}</select>}
    </fieldset>
    {!job?<p>No hay textos fijados pendientes en este lote.</p>:<>
    <fieldset disabled={locked||busy} onChange={()=>agree(false)}>
      <div className="wp-grid">{[['voice','Código de voz o pareja'],['consent','Folio de autorización']].map(([key,title])=><label key={key}>{title}<input value={meta[key]} onChange={e=>setMeta({...meta,[key]:e.target.value})}/></label>)}</div>
      <label>Uso acordado<select value={meta.scope} onChange={e=>setMeta({...meta,scope:e.target.value})}>{['Interno','Aula','Evaluación','Aplicación'].map(t=><option key={t}>{t}</option>)}</select></label>
    </fieldset>
    <label><input type="checkbox" disabled={locked||busy} checked={consented} onChange={e=>agree(e.target.checked)}/> Confirmo permiso de cada participante para este uso.</label>
    <small>{rows.length} en el lote · {job.id} · v{item.rev}</small>
    {filter==='Reserva'&&<p className="wp-alert">Usá una voz distinta de la práctica y verificá el permiso de evaluación.</p>}
    <Recorder key={job.id+'-'+item.rev} {...props} job={job} item={item} sync={{valid,meta,submit}} started={started} setStarted={setStarted} setLock={setLocked}/>
    </>}
    </section>
  </>
}

