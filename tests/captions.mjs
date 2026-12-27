import assert from 'node:assert/strict'
import {captionAt,validate,splitCues,paint} from '../captions.mjs'
import {analyzeBlock} from '../cuts.mjs'
const items=[{timestamp:[0,2.32],text:' Olá pessoal, tudo bem com vocês?'},{timestamp:[2.32,5.12],text:' Hoje vamos aprender como fazer a edição de vídeo.'}]
const cues=validate(splitCues({chunks:items},0,5.15),5.15)
assert.equal(cues.length,2)
assert.equal(captionAt(cues,2.32),items[1].text.trim())
assert.equal(captionAt(cues,5.12),'')
assert.throws(()=>validate([...cues,...cues],6))
assert.throws(()=>validate([{start:0,end:9,text:'erro'}],5))
assert.equal(splitCues({chunks:[{timestamp:[1,null],text:'Oi'}]},28,3)[0].end,31)
const n={duration:5.15,cut:true,a:{peaks:Array.from({length:258},(_,i)=>i<55||i>150?.5:0)}}
analyzeBlock(n,{threshold:-40,cut:true,pause:500})
assert.equal(n.spans.length,2)
assert.equal(captionAt(cues,n.spans[1][0]),cues[1].text)
const lines=[]
paint({save(){},restore(){},measureText:t=>({width:t.length*20}),fillRect(){},fillText:t=>lines.push(t)},cues[1].text,720,1280)
assert.equal(lines.join(' '),cues[1].text)
console.log('OK • captions, silence, validation, line breaks')
