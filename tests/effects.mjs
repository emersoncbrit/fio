import assert from 'node:assert/strict'
import {mixBed,sounds,samples} from '../soundtrack.mjs'
import {picture,filters,visualDefaults,visualOptions} from '../visuals.mjs'
import {archive,unpack} from '../portable.js'
import {fork,activate,template,snapshot} from '../flows.mjs'
import {serialize} from '../storage.js'
import {chunks} from '../audio.js'
const cfg={...visualDefaults,look:11,fx:'Nenhum',zoom:'Afastar',frameShadow:true,panX:true,shade:true,vignette:true,gradPower:30,gradB:'#ffccaa',fade:true,cut:true,protect:true,threshold:-40,pause:500,clean:true,level:true,vol:-18,light:100,contrast:100,color:100,ratio:'16:9',fit:'Preencher'}
assert.equal(filters.length,12)
assert.equal(visualOptions({fx:'Zoom suave'}).zoom,'Aproximar')
assert(visualOptions({fx:'Fade'}).fade)
assert(visualOptions({fx:'Vinheta'}).vignette)
assert.equal(visualOptions({gradPower:900}).gradPower,100)
const gradient={addColorStop(){}}
let rectangles=0,draws=0
const g={globalAlpha:1,save(){},restore(){},fillRect(){rectangles++},beginPath(){},rect(){},clip(){},translate(){},scale(){},drawImage(src,...args){assert(args.every(Number.isFinite));draws++},createLinearGradient:()=>gradient,createRadialGradient:()=>gradient}
picture(g,{width:800,height:600},1,3,720,1280,cfg)
assert.equal(draws,1);assert.equal(rectangles,5)
const music={asset:{file:new File(['song'],'demo.mp3',{type:'audio/mpeg'})},loop:true,volume:30}
const n={a:{file:new File(['img'],'test.jpg',{type:'image/jpeg'}),img:true},sfx:'Sino',sfxAt:.5,sfxGain:50,x:0,y:0,name:'Foto',duration:4,len:4}
const p={id:'A',list:[n],cfg,music,name:'Teste'}
fork(p,0,'vertical')
const backed=await unpack(archive(p),async file=>({file,img:true}),cfg,async file=>({file}))
assert.equal(await backed.music.asset.file.text(),'song')
assert.equal(backed.list[0].sfx,'Sino')
assert.equal(serialize(p).assets.size,2)
assert.equal(backed.cfg.zoom,'Afastar')
assert.equal(backed.cfg.gradB,'#ffccaa')
assert.equal(backed.cfg.look,11)
activate(backed,0)
assert.equal(backed.music.volume,30)
assert.equal(snapshot(backed).music.asset,backed.music.asset)
const model=template(p,'A',cfg)
assert.equal(model.list[0].sfx,'Sino')
assert(!JSON.stringify(model).includes('demo.mp3'))
globalThis.AudioBuffer=class {
 constructor({length}){this.length=length;this.data=[new Float32Array(length),new Float32Array(length)]}
 getChannelData(i){return this.data[i]}
}
const track=Float32Array.from({length:72000},(_,i)=>Math.sin(i*.0023))
const audio=()=>({decodeAudioData:async()=>({sampleRate:48000,length:track.length,numberOfChannels:1,getChannelData:()=>track})})
const bed={music,base:4,total:8}
const all=[]
for await(const b of chunks(n,cfg,audio,0,bed))all.push(...[b.getChannelData(0)])
const wave=Float32Array.from(all.flatMap(a=>Array.from(a)))
assert.equal(wave.length,192000)
assert(Math.abs(wave[5000]-.3*track[(192000+5000)%72000])<1e-6)
assert(wave.every(v=>Number.isFinite(v)&&Math.abs(v)<1))
const seek=(await chunks(n,cfg,audio,2.2,bed).next()).value
assert.deepEqual(seek.getChannelData(0),wave.slice(105600))
const silent=new AudioBuffer({length:48000})
mixBed(silent,{len:1},0,4,5,{...music,loop:false},[track,track],true)
assert(silent.data[0].every(x=>x===0))
for(const sfx of sounds.slice(1)){
 assert(samples(sfx).some(x=>x>.1))
 const out=new AudioBuffer({length:48000})
 mixBed(out,{...n,sfx},0,0,4,null,null,true)
 assert(out.data[0].slice(0,24000).every(v=>v===0))
 assert(out.data[0].slice(24000).some(v=>v>.01))
}
console.log('OK • filtros, camadas, seis sons, música contínua, busca, loop e backup')
// The workspace has a separate zoom toolbar that must never receive camera events.
import {visualEditor} from '../visuals.mjs'
const controls={zoom:{},fxScreen:{getContext:()=>g}}
const $=id=>controls[id]??={}
globalThis.requestAnimationFrame=()=>{}
let saved
visualEditor({$,show(){},cfg,source:{},size(){},save:c=>saved=c})
assert.equal($('cameraZoom').value,'Afastar')
assert.equal($('zoom').oninput,undefined)
$('cameraZoom').oninput({target:{value:'Pulso'}})
$('applyFx').onclick()
assert.equal(saved.zoom,'Pulso')
assert(saved.shade&&saved.frameShadow&&saved.vignette)
