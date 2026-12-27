import {analyzePost,cleanPost,evidence,limits,publicationText} from './seo.mjs'
const names={title:'Título',description:'Descrição',target:'Busca de referência',tags:'Palavras-chave',hashes:'Hashtags'}
const field=(k,placeholder)=>`<label class="sf"><span>${names[k]} <small id="len-${k}"></small></span>${k==='description'?'<textarea rows="4"':'<input type="text"'} id="post-${k}" maxlength="${limits[k]}" placeholder="${placeholder}">${k==='description'?'</textarea>':''}</label>`
function action(title,fn){
 const btn=document.createElement('button')
 btn.type='button';btn.className='outline';btn.textContent=title;btn.onclick=fn
 return btn
}
export function studio(dialog,{project,url,ext,poster,size,levels,save,download}){
 const $=id=>dialog.querySelector('#'+id)
 const post=cleanPost(project.post),ev=evidence(project.list),ignored=new Set(),history=[]
 let thumb='',frame=poster
 dialog.className='studio'
 dialog.innerHTML=`<h2>Vídeo pronto <button id="done" aria-label="Fechar">×</button></h2>
 <div class="sbar"><span>Fio SEO Studio</span><small>Simulação local · sem publicação</small></div>
 <div class="sgrid"><div class="sform">
 ${field('title','Qual é o assunto principal?')}
 ${field('description','Resuma o que a pessoa vai encontrar no vídeo.')}
 ${field('target','O que seu público pesquisaria?')}
 <div class="sduo">${field('tags','Separe por vírgulas')}${field('hashes','#tema #tutorial')}</div>
 <div class="sbar"><b>Revisão local</b><strong id="rating"></strong></div>
 <progress id="postScore" max="100" aria-label="Critérios atendidos"></progress>
 <details><summary id="checksTitle"></summary><div id="checks"></div><p>Percentual de critérios atendidos, com pesos iguais. Os limites são regras editoriais do Fio. Comparação por palavras, sem dados de busca, previsão de cliques ou garantia de posição.</p></details>
 <p id="coverage"></p><div id="terms"></div>
 <div class="sbar"><b>Sugestões</b><button id="backEdit">Desfazer sugestão</button></div>
 <div id="proposals"></div></div>
 <div class="sview"><video controls playsinline preload="metadata" aria-label="Vídeo final"></video>
 <div class="sbar"><small id="fileInfo"></small><button id="choose">Trocar miniatura</button></div>
 <input type="file" accept="image/png,image/jpeg,image/webp" hidden id="thumbFile">
 <button hidden id="removeThumb">Voltar ao quadro do vídeo</button>
 <div class="sbar"><b>Na busca</b><div class="smodes"><button id="desk">Computador</button><button id="phone">Celular</button></div></div>
 <div id="result"><div id="cover"><img alt="Miniatura da simulação" hidden><span id="length"></span></div><div><b id="exampleTitle"></b><small>Seu canal</small><p id="exampleDesc"></p></div></div>
 <small>Miniatura apenas para a simulação.</small>
 <details><summary>Áudio antes da codificação</summary>${levels}</details>
 </div></div>
 <div class="sactions"><small id="msg" role="status">O texto é opcional.</small><button class="outline" id="copyText">Copiar texto</button><button class="outline" id="txt">Baixar .txt</button><button class="green" id="download">Baixar vídeo</button></div>`
 dialog.scrollTop=0
 const video=dialog.querySelector('video'),img=dialog.querySelector('#cover img')
 const message=s=>$('msg').textContent=s
 $('done').onclick=()=>dialog.close()
 $('download').onclick=download
 $('fileInfo').textContent=ext.toUpperCase()+' · '+size+' MB · '+project.cfg.ratio
 function cover(){img.hidden=!(thumb||frame);if(!img.hidden)img.src=thumb||frame;$('removeThumb').hidden=!thumb}
 function capture(){
  if(frame||!video.videoWidth)return
  try{
   const c=document.createElement('canvas');c.width=480;c.height=Math.round(480*video.videoHeight/video.videoWidth)
   c.getContext('2d').drawImage(video,0,0,c.width,c.height);frame=c.toDataURL('image/jpeg',.82);cover()
  }catch{}
 }
 cover();video.onloadeddata=capture;video.onplaying=capture
 video.src=url
 function remove(){if(thumb)URL.revokeObjectURL(thumb);thumb='';cover()}
 $('choose').onclick=()=>$('thumbFile').click()
 $('removeThumb').onclick=remove
 $('thumbFile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  e.target.value=''
  if(!/^image\/(png|webp|jpeg)$/.test(f.type))return message('Use uma imagem PNG, JPG ou WebP.')
  const src=URL.createObjectURL(f),test=new Image();test.src=src
  try{await test.decode();if(!video.isConnected||!dialog.open){URL.revokeObjectURL(src);return}remove();thumb=src;cover()}
  catch{URL.revokeObjectURL(src);message('Imagem inválida.')}
 }
 const cleanup=()=>{video.pause();video.removeAttribute('src');video.load();remove()}
 const duration=Math.floor(project.list.reduce((v,n)=>v+n.len,0))
 $('length').textContent=Math.floor(duration/60)+':'+String(duration%60).padStart(2,'0')
 function mode(mobile){
  $('result').classList.toggle('phone',mobile)
  $('desk').setAttribute('aria-pressed',String(!mobile));$('phone').setAttribute('aria-pressed',String(mobile))
 }
 $('desk').onclick=()=>mode(false);$('phone').onclick=()=>mode(true);mode(false)
 $('coverage').textContent=ev.spoken.size?'Legendas em '+ev.covered+' de '+ev.audio+' blocos com áudio ativo. A contagem usa apenas os trechos mantidos.':'Sem termos nas legendas ativas. Gere legendas em Bloco para comparar com a fala.'
 const key=s=>JSON.stringify([s.field,s.from,s.to])
 function apply(k,value){
  history.push([k,post[k],value]);post[k]=value;$('post-'+k).value=value
  revise(true)
 }
 for(const t of ev.top){
  const b=action(t.text+' · '+t.count+'×',()=>apply('target',t.text.slice(0,limits.target)))
  b.title='Usar como busca de referência';$('terms').append(b)
 }
 $('backEdit').onclick=()=>{
  const [k,old]=history.pop();post[k]=old;$('post-'+k).value=old;revise(true)
 }
 function revise(changed=false){
  if(changed){save({...post});message(project.demo?'Texto nesta sessão · salve o projeto para manter.':'Texto atualizado · confira o salvamento ao fechar.')}
  for(const k of Object.keys(post))$('len-'+k).textContent=post[k].length+'/'+limits[k]
  $('exampleTitle').textContent=post.title.trim()||'Título do vídeo'
  $('exampleDesc').textContent=[post.description.trim(),post.hashes.trim()].filter(Boolean).join(' ')||'A prévia da descrição aparecerá aqui.'
  $('copyText').disabled=$('txt').disabled=!publicationText(post)
  const {score,checks,suggestions}=analyzePost(post,ev)
  $('rating').textContent=score+' / 100';$('postScore').value=score
  $('checksTitle').textContent=checks.filter(c=>c.ok).length+' de '+checks.length+' critérios atendidos · ver cálculo'
  $('checks').replaceChildren()
  for(const c of checks){
   const line=document.createElement('div');line.textContent=(c.ok?'✓ ':'○ ')+c.text
   if(c.ok)line.className='good'
   $('checks').append(line)
  }
  $('backEdit').disabled=!history.length
  const box=$('proposals');box.replaceChildren()
  for(const s of suggestions){
   if(ignored.has(key(s)))continue
   const row=document.createElement('div');row.className='proposal'
   const title=document.createElement('b'),why=document.createElement('p')
   title.textContent=names[s.field]+' · '+s.from+' → '+s.to;why.textContent=s.why
   row.append(title,why,action('Aplicar',()=>apply(s.field,s.after)),action('Ignorar',()=>{ignored.add(key(s));revise()}))
   box.append(row)
  }
  if(!box.children.length)box.textContent=post.target.trim()?'Sem substituições adicionais. Confira os critérios acima.':'Defina uma busca de referência para comparar termos.'
 }
 for(const k of Object.keys(post)){
  const input=$('post-'+k);input.value=post[k]
  input.oninput=()=>{post[k]=input.value;history.length=0;ignored.clear();revise(true)}
 }
 $('txt').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([publicationText(post)],{type:'text/plain;charset=utf-8'}))
  a.download=project.name+'-'+(project.label||'Principal')+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 $('copyText').onclick=async()=>{
  try{await navigator.clipboard.writeText(publicationText(post));message('Texto copiado.')}
  catch{message('Cópia indisponível. Use Baixar .txt.')}
 }
 revise()
 return cleanup
}
