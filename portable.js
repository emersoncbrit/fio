import {soundSettings} from './soundtrack.mjs'
import {visualOptions,filters} from './visuals.mjs'
import {cleanPost} from './seo.mjs'
import {safeStyle,validate} from './captions.mjs'
import {hydrate} from './flows.mjs'
import {serialize,uid} from './storage.js'
export function archive(p){
 const {v,assets}=serialize(p)
 const index=[...assets].map(([key,file])=>({key,type:file.type,name:file.name,size:file.size}))
 const data=new TextEncoder().encode(JSON.stringify({v,index}))
 const header=new DataView(new ArrayBuffer(4));header.setUint32(0,data.length)
 return new Blob(['FIO1',header,data,...assets.values()],{type:'application/octet-stream'})
}
export async function unpack(file,media,defaults,loadMusic){
 const check=ok=>{if(!ok)throw Error('Cópia incompleta ou incompatível.')}
 check(await file.slice(0,4).text()==='FIO1')
 let end=8+new DataView(await file.slice(4,8).arrayBuffer()).getUint32(0)
 check(end<=file.size&&end<16777216)
 const {v,index}=JSON.parse(await file.slice(8,end).text())
 check(Array.isArray(index)&&Array.isArray(v.list)&&typeof v.name==='string'&&index.length<=v.list.length*2+(v.music?1:0))
 function options(raw){
 const cfg={...defaults}
 for(const key of Object.keys(cfg))if(typeof raw[key]===typeof cfg[key]&&typeof cfg[key]!=='string')cfg[key]=raw[key]
 for(const [k,set] of Object.entries({ratio:['16:9','9:16','1:1'],fit:['Preencher','Ajustar'],fx:['Nenhum','Zoom suave','Fade','Vinheta']}))if(set.includes(raw[k]))cfg[k]=raw[k]
 for(const [k,l,h] of [['look',0,filters.length-1],['vol',-30,-12],['pause',250,1500],['threshold',-80,-20],['light',40,160],['contrast',40,160],['color',0,200]])check(Number.isInteger(cfg[k])&&cfg[k]>=l&&cfg[k]<=h)
 if("capFont" in defaults)Object.assign(cfg,safeStyle(raw))
 if("zoom" in defaults)Object.assign(cfg,visualOptions(raw))
 return cfg
 }
 const cfg=options(v.cfg),data=new Map()
 const routes=v.routes??[]
 check(Array.isArray(routes))
 if(routes.length){
  check(Number.isInteger(v.count)&&v.count>=0&&v.count<=v.list.length&&typeof v.label==='string')
  for(const r of routes){
   check(typeof r.label==='string'&&Array.isArray(r.path)&&new Set(r.path).size===r.path.length&&r.path.every(i=>Number.isInteger(i)&&i>=0&&i<v.list.length))
   r.cfg=options(r.cfg);r.post=cleanPost(r.post)
  }
 }
 let music=null
 if(v.music)check(typeof v.music.asset==='string'&&Number.isFinite(v.music.volume)&&v.music.volume>=0&&v.music.volume<=100&&typeof v.music.loop==='boolean'&&typeof loadMusic==='function')
 for(let item of index){
  const isMusic=!!v.music&&item.key===v.music.asset
  check(Number.isSafeInteger(item.size)&&item.size>0&&end+item.size<=file.size&&typeof item.key==='string'&&!data.has(item.key)&&(isMusic||item.type==='audio/wav'||/^(video|image)\//.test(item.type)))
  let f=new File([file.slice(end,end+item.size)],item.name,{type:item.type})
  if(isMusic){
   music={asset:await loadMusic(f),volume:v.music.volume,loop:v.music.loop}
   data.set(item.key,null)
  }else data.set(item.key,await media(f))
  end+=item.size
 }
 check(end===file.size&&(!v.music||music))
 const list=v.list.map(n=>{
  const a=data.get(n.a),cover=data.get(n.cover)
  check(a&&(!n.cover||cover?.img)&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&typeof n.name==='string')
  if(a.img)check(Number.isFinite(n.duration)&&n.duration>=.2&&n.duration<=600)
  if(a.voice)check(typeof n.script==='string'&&n.script.length<=3000)
  return {...soundSettings(n),pronunciation:a.voice&&typeof n.pronunciation==="string"?n.pronunciation.slice(0,1500):undefined,script:a.voice?n.script:undefined,captions:validate(n.captions??[],Math.max(a.dur||0,a.buf?.duration||0)),name:n.name,x:n.x,y:n.y,duration:a.img?n.duration:a.dur,cut:!!n.cut,mute:!!n.mute,a,cover,
    protect:typeof n.protect==='boolean'?n.protect:undefined,sensitivity:Number.isInteger(n.sensitivity)&&n.sensitivity>=-80&&n.sensitivity<=-20?n.sensitivity:null,
    kept:Array.isArray(n.kept)?n.kept.filter(t=>typeof t==='string'&&/^\d+-\d+$/.test(t)):[]}
 })
 return hydrate({id:uid(),music,name:v.name+' (cópia)',demo:false,list,cfg,post:cleanPost(v.post),routes,count:v.count,label:v.label})
}
