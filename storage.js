import {graph,metadata} from './flows.mjs'
export const uid=()=>crypto.randomUUID()
export function transact(stores,mode,run){
 return new Promise((resolve,reject)=>{
 let r=indexedDB.open('fio-v1',3)
 r.onupgradeneeded=()=>{for(let key of ['projects','library','assets','previous','drafts'])if(!r.result.objectStoreNames.contains(key))r.result.createObjectStore(key)}
 r.onblocked=()=>reject(Error('Feche as outras abas do Fio e tente novamente.'))
 r.onerror=()=>reject(r.error)
 r.onsuccess=()=>{
 const db=r.result
 try{let tx=db.transaction(stores,mode),query=run(key=>tx.objectStore(key),tx)
 tx.oncomplete=()=>resolve(typeof query==='function'?query():query?.result)
 tx.onabort=()=>reject(tx.error||Error('Projeto alterado em outra aba. Salve uma cópia.'))
 }catch(e){reject(e)}finally{db.close()}
 }
 })
}
export const read=(store,key)=>transact([store],'readonly',o=>key===undefined?o(store).getAll():o(store).get(key))
export const legacy=()=>transact(['projects'],'readonly',o=>o('projects').getAllKeys())
export function serialize(project){
 let assets=new Map()
 function ref(a){if(!a)return null;a.key??=uid();assets.set(a.key,a.file);return a.key}
 const g=graph(project),list=g.nodes.map(({name,duration,x,y,cut,mute,sensitivity,kept,captions,sfx,sfxAt,sfxGain,script,pronunciation,protect,a,cover})=>({name,duration,x,y,cut,mute,sensitivity,kept,captions,sfx,sfxAt,sfxGain,script,pronunciation,protect,a:ref(a),cover:ref(cover)}))
 return {assets,v:{...metadata(g),music:project.music?{...project.music,asset:ref(project.music.asset)}:null,id:project.id,name:project.name,cfg:{...project.cfg},list,updated:Date.now(),revision:project.revision||0}}
}
function consume(store,source){
 if(!source)return
 const check=store.get(source.key)
 check.onsuccess=()=>{if(check.result?.updated===source.updated)store.delete(source.key)}
}
function thumbnail(project){
 const first=project.list[0],src=(first?.cover||first?.a)?.el
 if(!src)return
 try{
  const canvas=document.createElement('canvas')
  canvas.width=320;canvas.height=180
  const w=src.videoWidth||src.naturalWidth||src.width,h=src.videoHeight||src.naturalHeight||src.height
  const k=Math.max(320/w,180/h)
  canvas.getContext('2d').drawImage(src,(320-w*k)/2,(180-h*k)/2,w*k,h*k)
  return canvas.toDataURL('image/jpeg',.65)
 }catch{return undefined}
}
export function persist(project,draftKey,source){
 const {assets,v}=serialize(project)
 v.image=thumbnail(project)
 return transact(['library','assets','previous','drafts'],'readwrite',(o,tx)=>{
 let get=o('library').get(v.id)
 get.onsuccess=()=>{
 let prior=get.result
 if((prior?.revision||0)!==v.revision){tx.abort();return}
 if(prior)o('previous').put(prior,v.id)
 for(let [id,file] of assets){let req=o('assets').count(id);req.onsuccess=()=>{if(!req.result)o('assets').add(file,id)}}
 consume(o('drafts'),source);if(draftKey)o('drafts').delete(draftKey);v.revision++;o('library').put(v,v.id)
 }
 return ()=>v.revision
 })
}
export function draft(project,key,source){
 const {assets,v}=serialize(project)
 v.image=thumbnail(project)
 return transact(['drafts','assets'],'readwrite',o=>{
 for(let [id,file] of assets){let req=o('assets').count(id);req.onsuccess=()=>{if(!req.result)o('assets').add(file,id)}}
 consume(o('drafts'),source);return o('drafts').put({...v,key},key)
 })
}
// Scan references and reclaim orphans in one transaction so no concurrent
// save can add a reference between checking an asset and removing it.
export function inventory(active=[],remove=false){
 const stores=['library','previous','drafts']
 return transact([...stores,'assets'],remove?'readwrite':'readonly',o=>{
  let stats={bytes:0,free:0,count:0},used=new Set(active),left=stores.length
  for(const name of stores){
   const req=o(name).getAll()
   req.onsuccess=()=>{
    for(const project of req.result){used.add(project.music?.asset);for(const n of project.list){used.add(n.a);used.add(n.cover)}}
    if(--left)return
    const scan=o('assets').openCursor()
    scan.onsuccess=()=>{
     let row=scan.result
     if(!row)return
     stats.bytes+=row.value.size
     if(!used.has(row.key)&&(!Array.isArray(remove)||remove.includes(row.key))){
      stats.free+=row.value.size;stats.count++
      if(remove)row.delete()
     }
     row.continue()
    }
   }
  }
  return ()=>stats
 })
}
