import assert from 'node:assert/strict'
import {template,instantiate} from '../flows.mjs'
const a={img:false,dur:6,file:{name:'PRIVATE.mp4'}},cover={img:true,file:{name:'PRIVATE.jpg'}}
const n={a,cover,x:100,y:8,cut:true,kept:['PRIVATE'],captions:['PRIVATE'],name:'PRIVATE',duration:6}
const cfg={ratio:'9:16',cut:true}
const t=JSON.parse(JSON.stringify(template({cfg,list:[n,{...n,a:cover,cover:null,duration:3}]},'Teste',cfg)))
assert(!JSON.stringify(t).includes('PRIVATE'))
assert.deepEqual(t.slots,['video','image'])
const p=instantiate(t,[{...a,dur:17,file:{name:'Nova.mp4'}},cover])
assert.equal(p.list[0].duration,17)
assert.equal(p.list[0].name,'Nova')
assert.equal(p.list[1].duration,3)
assert.equal(p.list[0].cover,p.list[1].a)
assert.deepEqual(p.cfg,cfg)
import {snapshot,activate,fork} from '../flows.mjs'
import {archive,unpack} from '../portable.js'
const def={cut:true,protect:true,threshold:-40,pause:500,clean:true,level:true,vol:-18,look:0,light:100,contrast:100,color:100,fx:'Nenhum',ratio:'16:9',fit:'Preencher'}
const image=i=>({a:{file:new File(['img'+i],i+'.jpg',{type:'image/jpeg'}),img:true},x:i,y:0,name:'item '+i,duration:4})
let project={cfg:{...def},list:[image(1),image(2)],name:'A'}
const read=blob=>unpack(blob,async file=>({img:true,file}),def)
const old=await read(archive(project))
assert.equal(old.list.length,2)
fork(project,0,'Vertical')
project.cfg.ratio='9:16';project.list.push(image(3))
const snap=snapshot(project)
project.list[0].name='shared'
assert.equal(project.routes[0].list[0].name,'shared')
assert.equal(snap.list[0].name,'item 1')
assert.equal(snap.list[0],snap.routes[0].list[0])
const restored=await read(archive(project))
assert.equal(restored.list[0],restored.routes[0].list[0])
assert.equal(restored.list[1].name,'item 3')
activate(restored,0)
assert.equal(restored.cfg.ratio,'16:9')
assert.equal(restored.list[1].name,'item 2')
const model=template(project,'X',def)
assert.equal(model.slots.length,3)
const clone=instantiate(model,[image(4).a,image(5).a,image(6).a])
assert.equal(clone.list[0],clone.routes[0].list[0])
assert.equal(clone.routes[0].list[1].name,'6')
console.log('OK • model, fork, workspace snapshot, .fio, switch')
const video={...a,dur:6,file:new File(['video'],'video.webm',{type:'video/webm'})}
const data={...project,list:[{...n,a:video,cover:null,captions:[{start:1,end:3,text:'Correção'}]}],routes:[]}
const backed=await unpack(archive(data),async file=>({...video,file}),def)
assert.deepEqual(backed.list[0].captions,data.list[0].captions)
assert(!JSON.stringify(template(data,'a',def)).includes('Correção'))
// Read a pre-branch archive that has no route metadata.
const oldBlob=archive(data),bytes=await oldBlob.arrayBuffer()
const end=8+new DataView(bytes).getUint32(4)
const meta=JSON.parse(new TextDecoder().decode(bytes.slice(8,end)))
for(const k of ['count','label','routes'])delete meta.v[k]
delete meta.v.list[0].captions
const content=new TextEncoder().encode(JSON.stringify(meta)),header=new DataView(new ArrayBuffer(4))
header.setUint32(0,content.length)
const legacy=await unpack(new Blob(['FIO1',header,content,bytes.slice(end)]),async file=>({...video,file}),def)
assert.equal(legacy.list.length,1)
assert.deepEqual(legacy.list[0].captions,[])
