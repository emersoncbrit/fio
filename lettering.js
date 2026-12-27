import {fonts,styles,safeStyle,paint} from './captions.mjs'
export function lettering({$,show,node,cfg,save,size}){
 const c=safeStyle(cfg)
 const select=(key,label,items)=>'<label>'+label+'<select id="'+key+'">'+items.map(v=>'<option>'+v+'</option>').join('')+'</select></label>'
 show('Estilo das legendas','<canvas id="capPreview"></canvas><div id="typeControls">'+
 select('capStyle','Efeito',styles)+select('capFont','Fonte',fonts)+
 '<label>Tamanho <output id="px"></output><input id="capSize" type="range" min="24" max="76"></label><label>Posição <output id="pos"></output><input id="capY" type="range" min="12" max="90"></label>'+
 '<label>Texto <input type="color" id="capInk"></label><label>Destaque <input type="color" id="capAccent"></label><label><input type="checkbox" id="capBox"> Fundo</label><label><input type="checkbox" id="capUpper"> Maiúsculas</label></div>'+
 '<p>Vale para esta saída. Pulso e Karaokê estimam o ritmo das palavras pela duração de cada trecho.</p><button id="setType" class="green full">Aplicar estilo</button>','lettering')
 const canvas=$('capPreview'),g=canvas.getContext('2d'),src=(node?.cover||node?.a)?.el
 size(canvas)
 function update(){
  $('px').value=c.capSize+' px';$('pos').value=c.capY+'%'
  $('capAccent').disabled=!['Pulso','Karaokê'].includes(c.capStyle)
 }
 for(const k of Object.keys(c)){
  const el=$(k),prop=el.type==='checkbox'?'checked':'value'
  el[prop]=c[k]
  el.oninput=()=>{c[k]=el.type==='range'?+el.value:el[prop];update()}
 }
 update()
 $('setType').onclick=()=>save(c)
 const begin=performance.now()
 function tick(now){
  if(!canvas.isConnected||!$('modal').open)return
  const w=canvas.width,h=canvas.height
  g.fillStyle='#214441';g.fillRect(0,0,w,h)
  if(src){
   const sw=src.videoWidth||src.naturalWidth||src.width,sh=src.videoHeight||src.naturalHeight||src.height,k=Math.max(w/sw,h/sh)
   if(sw&&sh)g.drawImage(src,(w-sw*k)/2,(h-sh*k)/2,sw*k,sh*k)
  }
  paint(g,node?.captions?.[0]?.text||'Cada palavra tem seu ritmo.',w,h,c,Math.max(0,now-begin)%3200/3200)
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
