import { useEffect, useState } from 'react'
import { BookOpenCheck, RefreshCw, LogOut, Mic, Users, ChartNoAxesCombined, Headphones, Leaf } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { load, rpc } from './api'
import { roles } from './model'
import Review from './Review'
import Studio from './Studio'
import Admin from './Admin'
import './portal.css'

function Login({problem, logged, retry}) {
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  async function login(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const form = new FormData(e.currentTarget)
      const res = form.has('email') ? await supabase.auth.signInWithPassword(Object.fromEntries(form))
        : await supabase.auth.signInWithOAuth({provider:'google', options:{redirectTo:location.origin+location.pathname}})
      if(res.error) setError('No pudimos iniciar sesión. Verificá tu cuenta y la conexión.')
    } catch { setError('Revisá la conexión y volvé a intentar.') }
    finally { setBusy(false) }
  }
  return <div className="wp-login"><section>
    <Leaf size={44}/><div className="wp-kicker">Sistema Náhuat · Witzapan</div>
    <h1>Portal de especialistas</h1>
    <p>Revisá las lecciones y grabá tu voz para el piloto de ocho semanas.</p>
    {problem && <p role="alert">{problem}</p>}
    {logged ? <><button onClick={retry}>Volver a comprobar acceso</button>
      <button className="plain" onClick={()=>supabase.auth.signOut({scope:'local'})}>Cambiar de cuenta</button></> :
    <><form onSubmit={login}>
      <label>Correo invitado<input name="email" type="email" autoComplete="email" required/></label>
      <label>Contraseña<input name="password" type="password" autoComplete="current-password" required/></label>
      <button disabled={busy}>Entrar al portal</button>
    </form><form onSubmit={login}><button className="plain" disabled={busy}>Continuar con Google</button></form></>}
    {error && <p role="alert">{error}</p>}
    <small>Acceso por invitación · Usá la cuenta autorizada por coordinación.</small>
  </section></div>
}

function Workspace({user}) {
  const [data,setData]=useState(null)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [busy,setBusy]=useState(false)
  const [tab,setTab]=useState('')
  const [recording,setRecording]=useState(false)
  const [reload,setReload]=useState(0)
  useEffect(()=>{
    let live=true
    load().then(d=>{if(live && d.me.uid===user)setData(d)}).catch(e=>{if(live)setError(e.message)})
    return ()=>{live=false}
  },[user,reload])
  useEffect(()=>{
    if(!notice)return
    const t=setTimeout(()=>setNotice(''),3700)
    return ()=>clearTimeout(t)
  },[notice])
  async function run(task,text='Guardado') {
    setBusy(true);setNotice('')
    try {
      await task()
      const next=await load()
      if(next.me.uid!==user) throw new Error('Acceso restringido')
      setData(next);setNotice(text)
      return true
    } catch(e) {
      if(e.message==='Acceso restringido'){setError(e.message);setData(null)}
      else setNotice(e.message || 'No se completó la operación.')
      return false
    } finally {setBusy(false)}
  }
  if(!data) return error ? <Login logged problem={error} retry={()=>{setError('');setReload(n=>n+1)}}/> : <p>Comprobando acceso…</p>
  const role=data.me.role, admin=role==='admin'
  if(!admin && location.pathname.startsWith('/administracion'))return <div className="wp-login"><section>
    <h2>Administración reservada</h2><a href="/especialistas">Abrir mi espacio de especialista</a>
  </section></div>
  const tabs=[
    ...admin?[['Resumen',ChartNoAxesCombined],['Equipo',Users]]:[],
    ['Revisión',BookOpenCheck],
    ...['admin','hablante'].includes(role)?[['Grabar',Mic]]:[],
    ...['admin','linguista'].includes(role)?[['Escuchar',Headphones]]:[]
  ]
  const active=tabs.some(([t])=>t===tab)?tab:tabs[0][0]
  const props={data,busy,run,active,setRecording,save:(action,args,text)=>run(()=>rpc(action,args),text)}
  return <>
    <header><div><Leaf/><strong>Náhuat</strong><span>{data.me.alias} · {roles[role]}</span>
    <button aria-label="Actualizar" disabled={busy||recording} onClick={()=>run(async()=>{},'Actualizado')}><RefreshCw/></button>
    <button aria-label="Cerrar sesión" disabled={busy||recording} onClick={()=>supabase.auth.signOut({scope:'local'})}><LogOut/></button></div></header>
    <main><div className="wp-kicker">Witzapan · Piloto 01–08</div>
    <h1>{active==='Resumen'?'Panel administrativo':active==='Grabar'?'Estudio de voz':active==='Escuchar'?'Control de audio':active}</h1>
    <nav>{tabs.map(([t,Icon])=><button key={t} disabled={busy||recording} aria-pressed={active===t} onClick={()=>setTab(t)}><Icon size={19}/>{t}</button>)}</nav>
    {active==='Revisión'?<Review {...props}/>:['Grabar','Escuchar'].includes(active)?
      <Studio key={active} {...props}/>:admin?<Admin {...props}/>:null}
    </main>{(notice||busy)&&<div role="status" className="wp-toast">{busy?'Sincronizando…':notice}</div>}
  </>
}

export default function Portal(){
  const [user,setUser]=useState(undefined)
  useEffect(()=>{
    document.title='Especialistas · Sistema Náhuat'
    const {data}=supabase.auth.onAuthStateChange((_e,s)=>setUser(s?.user.id||null))
    return ()=>data.subscription.unsubscribe()
  },[])
  return <div className="wp">{user===undefined?<p>Iniciando…</p>:user?<Workspace key={user} user={user}/>:<Login/>}</div>
}

