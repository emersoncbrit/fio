import {capDefaults} from '../captions.mjs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {prepare,phrases,narrate} from '../dist/ana-engine.mjs'
import {template,instantiate,fork} from '../flows.mjs'
import {archive,unpack} from '../portable.js'
import {validate} from '../captions.mjs'
globalThis.require=createRequire(import.meta.url)
globalThis.__dirname=process.cwd()
globalThis.__filename=import.meta.filename
const script='Olá, eu sou a Ana! Vamos aprender a editar vídeos?'
assert.throws(()=>phrases('   '))
assert.throws(()=>phrases('palavras '.repeat(400)))
assert(phrases('palavras '.repeat(30)).every(t=>t.length<=82))
const fn=await prepare(async f=>new Uint8Array(await readFile('dist/'+f)).buffer)
const {wav,cues}=await narrate(phrases(script),fn,()=>{})
const dur=(wav.byteLength-44)/44100
assert(dur>1&&dur<15)
assert.equal(cues.length,2)
assert.equal(cues.at(-1).end,dur)
assert.equal(cues.map(c=>c.text).join(' '),script)
assert.equal(validate(cues,dur).length,2)
const samples=new Int16Array(wav,44)
assert.equal(samples.reduce((x,y)=>Math.max(x,Math.abs(y)),0),29000)
const a={file:new File([wav],'Ana.wav',{type:'audio/wav'}),dur,voice:true}
const cover={file:new File(['abc'],'cover.jpg',{type:'image/jpeg'}),img:true}
const cfg={...capDefaults,capStyle:"Pulso",capFont:"Anton",cut:true,protect:true,threshold:-40,pause:500,clean:true,level:true,vol:-18,look:0,light:100,contrast:100,color:100,fx:'Nenhum',ratio:'16:9',fit:'Preencher'}
const p={list:[{a,cover,script,pronunciation:"Ana = Âna",captions:cues,x:1,y:2,name:script,duration:dur}],name:'Teste',cfg}
fork(p,0,'Saída')
p.routes[0].cfg.capStyle='Editorial'
const copy=await unpack(archive(p),async file=>file.type==='audio/wav'?{...a,file}:{...cover,file},cfg)
assert.equal(copy.list[0],copy.routes[0].list[0])
assert.equal(copy.list[0].script,script)
assert.equal(copy.list[0].pronunciation,'Ana = Âna')
assert.equal(copy.cfg.capStyle,'Pulso')
assert.equal(copy.cfg.capFont,'Anton')
assert.equal(copy.routes[0].cfg.capStyle,'Editorial')
assert.deepEqual(copy.list[0].captions,cues)
assert.deepEqual(new Uint8Array(await copy.list[0].a.file.arrayBuffer()),new Uint8Array(wav))
const model=template(p,'Modelo',cfg)
assert.deepEqual(model.slots,['text','image'])
assert(!JSON.stringify(model).includes('Olá'))
const next=instantiate(model,[{a,script:'Outro',captions:[],duration:dur},cover])
assert.equal(next.list[0].script,'Outro')
assert.equal(next.list[0].cover,cover)
console.log('Ana OK',dur)
