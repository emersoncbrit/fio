import {prepare,phrases,narrate} from './ana-engine.mjs'
import {pronunciationMap} from './pronuncia.mjs'
let engine
self.onmessage=async({data})=>{
 try{
  const lines=phrases(data.text),entries=pronunciationMap(data.pronunciation)
  if(!engine){
   self.postMessage({status:'Carregando a voz local…'})
   engine=await prepare(async path=>{
    const response=await fetch(new URL(path,import.meta.url))
    if(!response.ok)throw Error('Falha ao carregar a voz. Confira a conexão.')
    return response.arrayBuffer()
   })
  }
  const result=await narrate(lines,text=>engine(text,entries),(i,count)=>self.postMessage({status:'Narrando trecho '+i+' de '+count+'…'}))
  self.postMessage(result,[result.wav])
 }catch(e){self.postMessage({error:e.message})}
}
