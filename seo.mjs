// Local editorial checks only. No search volume, ranking or audience estimates.
const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const stop=new Set(('a o e os as um uma uns umas de da das do dos no na nos nas ao aos por pra para em com que se ou sem ate mais menos muito muito bem ja so todos toda todo tudo tambem eu ele ela meu sua minha seu voces voce gente pessoal aqui ai entao agora hoje vamos quais qual como isso essa esse este esta isto tem fazer vai foi ser e estar ta ne mas sobre falar mostrar aprendam aprender veja olá ola mesmo the in and of is to for you my on').split(' '))
function words(s){
 return [...s.matchAll(/[\p{L}\p{N}]+(?:[&+#.-][\p{L}\p{N}]+)*/gu)]
 .map(([raw])=>({raw,key:fold(raw)}))
}
const meaningful=k=>k.length>1&&!stop.has(k)
const terms=s=>new Set(words(s).map(w=>w.key).filter(meaningful))
const overlap=(a,b)=>[...a].filter(k=>b.has(k)).length
export function evidence(list){
 const counts=new Map(),spoken=new Set()
 let audio=0,covered=0
 for(const n of list){
  if(n.mute||!n.a?.buf)continue
  audio++
  let seen=false,span=0
  for(const cue of n.captions||[]){
   while(span<n.spans.length&&n.spans[span][1]<=cue.start)span++
   if(span===n.spans.length||n.spans[span][0]>=cue.end)continue
   seen=true
   const tokens=words(cue.text)
   for(let i=0;i<tokens.length;i++){
    if(!meaningful(tokens[i].key))continue
    spoken.add(tokens[i].key)
    for(let size=1;size<=3&&i+size<=tokens.length;size++){
     const seq=tokens.slice(i,i+size)
     if(!meaningful(seq.at(-1).key))continue
     if(size===3&&!['de','da','do','em','para'].includes(seq[1].key))continue
     const key=seq.map(t=>t.key).join(' ')
     const item=counts.get(key)||{text:seq.map(t=>t.raw).join(' '),count:0,size}
     item.count++;counts.set(key,item)
    }
   }
  }
  if(seen)covered++
 }
 const top=[]
 for(const item of [...counts.values()].filter(t=>t.count>=2)
  .sort((a,b)=>b.count*(1+.45*(b.size-1))-a.count*(1+.45*(a.size-1)))){
  const keys=terms(item.text)
  if(top.some(t=>overlap(keys,terms(t.text))===keys.size))continue
  top.push(item);if(top.length===6)break
 }
 return {audio,covered,spoken,top}
}
export const emptyPost=()=>({title:'',description:'',target:'',tags:'',hashes:''})
export const limits={title:100,description:5000,target:80,tags:500,hashes:250}
export function cleanPost(raw){
 const next=emptyPost()
 for(const k of Object.keys(next))if(typeof raw?.[k]==='string')next[k]=raw[k].slice(0,limits[k])
 return next
}
export function analyzePost(post,ev){
 const {title,description,target}=post
 const heading=title.trim(),desc=description.trim(),intro=desc.slice(0,180)
 const h=terms(heading),d=terms(intro),goal=terms(target)
 const checks=[],suggestions=[]
 const check=(text,ok)=>checks.push({text,ok:!!ok})
 const suggest=(field,from,to,why,after)=>{
  if(after&&after!==post[field]&&after.length<=limits[field]&&!suggestions.some(x=>x.after===after&&x.field===field))
   suggestions.push({field,from,to,why,after})
 }
 const loud=(heading.match(/\p{Lu}/gu)||[]).length/Math.max(1,(heading.match(/\p{L}/gu)||[]).length)>.8&&heading.length>12
 const repeated=/(^|\s)([\p{L}\p{N}]+)(?:\s+\2)+(?=\s|$|[.,!?])/iu
 const punctuation=/[!?]{2,}/u
 const vague=/\b(?:coisas?|negócio|algo|isso|conteúdo|assunto|tema|dicas? incríveis|dicas? legais)\b/iu
 check('Título com dois ou mais termos informativos',h.size>=2)
 check('Título conciso · até 70 caracteres',heading.length>0&&heading.length<=70)
 check('Sem caixa alta excessiva, repetições ou pontuação exagerada',heading&&!loud&&!repeated.test(heading)&&!punctuation.test(heading))
 check('Descrição com pelo menos cinco termos informativos',terms(desc).size>=5)
 check('O começo da descrição retoma o título',overlap(h,d)>0)
 if(goal.size){
  check('Termos da busca no início do título',overlap(terms(heading.slice(0,60)),goal)===goal.size)
  check('Termos da busca no início da descrição',overlap(d,goal)===goal.size)
 }
 if(ev.spoken.size)check('Título e legendas têm termos em comum',overlap(h,ev.spoken)>0)
 for(const [field,s] of [['title',title],['description',description]]){
  const rep=s.match(repeated)
  if(rep)suggest(field,rep[0].trim(),rep[2],'Remova a palavra duplicada.',s.replace(repeated,'$1$2'))
  const punct=s.match(punctuation)
  if(punct)suggest(field,punct[0],punct[0][0],'Reduza a pontuação repetida.',s.replace(punctuation,punct[0][0]))
 }
 const topics=ev.top.map(t=>({text:t.text,reason:'Aparece '+t.count+' vezes nas legendas da saída.'}))
 if(goal.size)topics.unshift({text:target.trim(),reason:'É a busca que você escolheu.'})
 const topic=topics.find(t=>overlap(terms(t.text),h)<terms(t.text).size)
 const weak=heading.match(vague)
 if(topic){
  const phrase=topic.text
  if(weak)suggest('title',weak[0],phrase,topic.reason+' Troque o termo genérico e confira a concordância.',heading.replace(vague,()=>phrase))
  else suggest('title','Início do título',phrase,topic.reason+' Destaque o assunto se ele for central.',heading?phrase+' — '+heading:phrase)
 }
 const lead=topics[0]?.text||heading
 if(lead&&overlap(terms(lead),d)===0&&terms(lead).size)
  suggest('description','Início da descrição',lead,'Explique o tema já na primeira linha.',lead+(desc?' — '+desc:''))
 return {checks,score:Math.round(100*checks.filter(c=>c.ok).length/checks.length),suggestions}
}
export function publicationText(p){
 return [['Título',p.title],['Descrição',p.description],['Hashtags',p.hashes],['Palavras-chave',p.tags],['Busca de referência',p.target]]
 .filter(([,v])=>v.trim()).map(([label,v])=>label+'\n'+v.trim()).join('\n\n')
}
