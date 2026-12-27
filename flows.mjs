// The library stores only editing decisions and numbered input slots.
export function template(project,title,defaults){
 const slots=[],refs=new Map()
 function ref(a){
  if(!a)return null
  if(!refs.has(a)){refs.set(a,slots.length);slots.push(a.voice?'text':a.img?'image':'video')}
  return refs.get(a)
 }
 const config=c=>Object.fromEntries(Object.keys(defaults).map(k=>[k,c[k]??defaults[k]]))
 const block=n=>({x:n.x,y:n.y,sfx:n.sfx,sfxAt:n.sfxAt,sfxGain:n.sfxGain,cut:n.cut,mute:n.mute,protect:n.protect,sensitivity:n.sensitivity,
  duration:n.a.img?n.duration:undefined,a:ref(n.a),cover:ref(n.cover)})
 const g=graph(project)
 return {title,slots,cfg:config(project.cfg),list:g.nodes.map(block),count:g.count,label:g.label,
  routes:g.routes.map(r=>({label:r.label,path:r.path,cfg:config(r.cfg)}))}
}
export function instantiate(t,assets){
 function block(n){
  if(t.slots[n.a]==='text')return {...n,...assets[n.a],cover:n.cover==null?null:assets[n.cover]}
  const a=assets[n.a]
  return {...n,a,cover:n.cover==null?null:assets[n.cover],name:a.file.name.replace(/\.[^.]+$/,''),duration:a.img?n.duration:a.dur}
 }
 return hydrate({...metadata({...t,routes:t.routes||[]}),name:t.title,list:t.list.map(block),cfg:{...t.cfg}})
}

// Keep one object per shared block. The active path drives playback.
export function graph(p){
 const nodes=[...new Set([...p.list,...(p.routes||[]).flatMap(r=>r.list)])]
 const index=new Map(nodes.map((n,i)=>[n,i]))
 const routes=(p.routes||[]).map(r=>({label:r.label,post:r.post,cfg:r.cfg,path:r.list.map(n=>index.get(n))}))
 return {nodes,routes,post:p.post,count:p.list.length,label:p.label||'Principal'}
}
export function hydrate(v){
 if(!v.routes?.length)return v
 const nodes=v.list
 return {...v,list:nodes.slice(0,v.count),routes:v.routes.map(r=>({label:r.label,post:r.post,cfg:r.cfg,list:r.path.map(i=>nodes[i])}))}
}
export function snapshot(p){
 const g=graph(p)
 return hydrate({...p,...metadata(g),cfg:{...p.cfg},list:g.nodes.map(n=>({...n}))})
}
export function metadata({routes,count,label,post}){
 return {post,routes:routes.map(r=>({...r,cfg:{...r.cfg}})),count,label}
}
export function activate(p,i){
 const r=p.routes[i]
 p.routes[i]={post:p.post,label:p.label||'Principal',cfg:p.cfg,list:p.list}
 Object.assign(p,r)
}
export function fork(p,i,label){
 p.routes??=[]
 p.routes.push({label,post:undefined,cfg:{...p.cfg},list:p.list.slice(0,i+1)})
 activate(p,p.routes.length-1)
}
