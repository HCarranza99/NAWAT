import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react'
import { afterEach, expect, vi, it } from 'vitest'
import { status, currentTakes, line } from '../portal/model'
import { queue, sendTake } from '../portal/api'
import Studio from '../portal/Studio'
import Review from '../portal/Review'
import Portal from '../portal/Portal'
import { load } from '../portal/api'

vi.mock('../portal/api',()=>({queue:vi.fn(async()=>[]),sendTake:vi.fn(),load:vi.fn()}))
vi.mock('../lib/supabase',()=>({supabase:{auth:{onAuthStateChange:cb=>{
  cb('INITIAL_SESSION',{user:{id:'a'}})
  return {data:{subscription:{unsubscribe:()=>{}}}}
}}}}))

afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.clearAllMocks()})
function sample(role='linguista'){
 const x={id:'V002',week:1,info:{title:'zapote'},refs:[],kind:'forma',body:'Tzaput',rev:1,accepted:false}
 return {me:{role,uid:'a',alias:'A'},items:[x],byId:{V002:x},takes:[],jobs:[{id:'V002',item:'V002',priority:0,direction:'zapote'}],team:[],history:[]}
}

it('bloquea contenido al denegar la membresía',async()=>{
 load.mockRejectedValueOnce(new Error('Acceso restringido'))
 render(<Portal/>)
 expect(await screen.findByRole('alert')).toHaveTextContent('Acceso restringido')
 expect(screen.queryByText('Tzaput')).toBeNull()
})
it('separa equipo y revisión',async()=>{
 load.mockResolvedValueOnce(sample())
 render(<Portal/>)
 expect(await screen.findByText('Tzaput')).toBeVisible()
 expect(screen.queryByText('Equipo')).toBeNull()
})
it('administra accesos sin crear un dictamen como administrador',async()=>{
 load.mockResolvedValueOnce(sample('admin'))
 render(<Portal/>)
 fireEvent.click(await screen.findByText('Equipo'))
 expect(screen.getByText('Autorizar o cambiar función')).toBeVisible()
 expect(screen.queryByText('Aceptar y continuar')).toBeNull()
})
it('exige justificar una corrección y guarda el código y la versión',async()=>{
 const save=vi.fn().mockResolvedValue(true)
 render(<Review data={sample()} save={save}/>)
 expect(screen.getByRole('button',{name:'Corregir'})).toBeDisabled()
 fireEvent.change(screen.getByRole('textbox'),{target:{value:'Revisar el referente'}})
 fireEvent.click(screen.getByRole('button',{name:'Corregir'}))
 await waitFor(()=>expect(save).toHaveBeenCalledWith('review',{id:'V002',rev:1,note:'Revisar el referente',decision:'Corregir'},expect.any(String)))
})
it('ignora votos y tomas antiguos y resuelve el texto del turno actual',()=>{
 const d=sample('admin')
 d.history=[{item:'V002',rev:0,lane:'linguista',decision:'Aceptar'}]
 d.takes=[{job:'V002',rev:0,status:'Conforme'}]
 expect(status(d,d.items[0])).toBe('Pendiente')
 expect(currentTakes(d,d.jobs[0])).toHaveLength(0)
 expect(line({info:{turns:[{voice:'A',code:'V002'}]}},d.byId)).toBe('A · Tzaput')
})
it('bloquea la grabación sin texto fijado',()=>{
 render(<Studio data={sample('hablante')} active="Grabar"/>)
 expect(screen.getByText(/No hay textos fijados/)).toBeVisible()
})
it('captura, escucha y protege la toma antes de subir. Conserva la cola al fallar',async()=>{
 const d=sample('hablante')
 d.items[0].accepted=true
 const stop=vi.fn()
 vi.stubGlobal('navigator',{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop}]})}})
 vi.stubGlobal('MediaRecorder',class{
   constructor(stream){this.stream=stream;this.mimeType='audio/webm'}
   start(){this.state='recording'}
   stop(){this.ondataavailable({data:new Blob(['voz'])});this.onstop()}
 })
 vi.stubGlobal('URL',{createObjectURL:()=> 'blob:test',revokeObjectURL:vi.fn()})
 let local=[]
 queue.mockImplementation(async(uid,mode,t)=>{if(mode==='save')local=[t];if(mode==='delete')local=[];return local})
 sendTake.mockRejectedValueOnce(new Error('Sin red'))
 const run=async task=>{try{await task()}catch(e){expect(e.message).toMatch(/Sin red/)}}
 render(<Studio data={d} active="Grabar" run={run}/>)
 expect(screen.getByText(/Grabar ·/)).toBeDisabled()
 for(const input of screen.getAllByRole('textbox'))fireEvent.change(input,{target:{value:'prueba'}})
 fireEvent.click(screen.getByLabelText(/Confirmo permiso/))
 fireEvent.click(screen.getByText(/Grabar ·/))
 fireEvent.click(await screen.findByText(/Detener/))
 expect(stop).toHaveBeenCalled()
 fireEvent.click(screen.getByText(/Guardar y subir/))
 fireEvent.click(await screen.findByText('Reintentar'))
 await waitFor(()=>expect(local.length).toBe(0))
 expect(sendTake).toHaveBeenCalledTimes(2)
})

