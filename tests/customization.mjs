import assert from 'node:assert/strict'
import {filterProjects} from '../dashboard.mjs'
import {spokenPT,pronunciationMap} from '../dist/pronuncia.mjs'
import {phrases} from '../dist/ana-engine.mjs'
import {paintCue,safeStyle,styles} from '../captions.mjs'
assert.equal(spokenPT('R$ 25,50 às 14:30 com 15%'), '25 reais e 50 centavos às 14 horas e 30 minutos com 15 por cento')
assert.equal(spokenPT('R$ 1,01 às 01:01'),'1 real e 1 centavo às 1 hora e 1 minuto')
assert.equal(spokenPT('R$ 1.234,56'),'1234 reais e 56 centavos')
assert.deepEqual(phrases('Dra. Ana chegou. Tudo bem?'),['Dra. Ana chegou.','Tudo bem?'])
assert.equal(spokenPT('Fio desafio C++',pronunciationMap('Fio = fí o\nC++ = cê mais mais')),'fí o desafio cê mais mais')
assert.throws(()=>pronunciationMap('sem ajuste'))
const rows=[{name:'Z',updated:1,store:'library',list:[{name:'Café'}]},{name:'Água',updated:2,store:'drafts'}]
assert.deepEqual(filterProjects(rows,'cafe','',''),[rows[0]])
assert.equal(filterProjects(rows,'','','')[0],rows[1])
assert.deepEqual(filterProjects(rows,'','drafts','name'),[rows[1]])
assert.equal(safeStyle({capFont:'abc',capSize:400}).capSize,76)
const cues=[{text:'um dia de sol',start:1,end:3}]
let words=[]
const ctx={save(){},restore(){},measureText:t=>({width:t.length*28}),fillRect(){},strokeText(){},fillText(t,x,y){words.push([t,x,y,this.fillStyle])}}
for(const capStyle of styles)for(const [w,h] of [[720,1280],[1280,720],[720,720]]){
 words=[]
 paintCue(ctx,cues,2,w,h,{capStyle,capSize:76,capY:90,capBox:false})
 assert.equal(words.length,capStyle==='Palavra a palavra'?1:capStyle==='Digitação'?3:4)
 assert(words.every(([,x,y])=>x>0&&x<w&&y>0&&y<h))
 if(capStyle==='Pulso')assert.equal(words.filter(v=>v[3]==='#99f4ce').length,1)
 paintCue(ctx,cues,3,w,h,{capStyle})
 assert.equal(words.length,capStyle==='Palavra a palavra'?1:capStyle==='Digitação'?3:4)
}
console.log('OK • projetos, pronúncia e oito estilos em três formatos')
