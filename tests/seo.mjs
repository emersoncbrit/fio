import assert from 'node:assert/strict'
import {evidence,analyzePost,emptyPost,publicationText} from '../seo.mjs'
import {fork,activate,snapshot,template} from '../flows.mjs'
import {archive,unpack} from '../portable.js'
const n={a:{buf:{duration:7},file:new File(['a'],'som.mp4',{type:'video/mp4'})},spans:[[0,2],[4,7]],duration:7,x:0,y:0,name:'clip',captions:[
 {start:0,end:2,text:'Hoje vamos aprender FL Studio'},
 {start:2,end:4,text:'oculto oculto'},
 {start:4,end:7,text:'Com FL Studio'}]}
const ev=evidence([n,{...n,mute:true}])
assert.equal(ev.top[0].text,'FL Studio')
assert.equal(ev.top[0].count,2)
assert(!ev.spoken.has('oculto'))
const blank=emptyPost(),empty=evidence([])
assert.equal(analyzePost(blank,empty).score,0)
assert.equal(analyzePost(blank,empty).checks.length,5)
const post={...blank,title:'Como usar isso',target:'FL Studio',description:'Descrição privada',hashes:'#teste'}
const result=analyzePost(post,ev)
const change=result.suggestions.find(s=>s.from==='isso')
assert.equal(change.after,'Como usar FL Studio')
assert(analyzePost({...post,title:change.after},ev).score>result.score)
assert.equal(analyzePost({...blank,title:'Edição edição de vídeo'},empty).suggestions[0].after,'Edição de vídeo')
assert(publicationText(post).includes('#teste'))
const cfg={cut:true,protect:true,threshold:-40,pause:500,clean:true,level:true,vol:-18,look:0,light:100,contrast:100,color:100,fx:'Nenhum',ratio:'16:9',fit:'Preencher'}
const p={post,cfg,list:[n],name:'Teste'}
fork(p,0,'B');assert(!p.post)
p.post={...blank,title:'Outro título'}
const q=snapshot(p)
activate(q,0);assert.deepEqual(q.post,post)
const model=JSON.stringify(template(p,'Modelo',cfg))
assert(!model.includes('privada')&&!model.includes('Outro título'))
const read=await unpack(archive(p),async file=>({file,dur:7}),cfg)
assert.equal(read.post.title,'Outro título')
activate(read,0);assert.deepEqual(read.post,post)
console.log('SEO local OK')
