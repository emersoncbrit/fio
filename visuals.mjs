export const looks={
 Original:'none',Quente:'sepia(.28) saturate(1.22) contrast(1.07)',Frio:'saturate(.84) hue-rotate(13deg) contrast(1.13)','P&B':'grayscale(1) contrast(1.15)',
 Cinema:'contrast(1.18) saturate(.8) sepia(.15)',Retrô:'sepia(.55) contrast(.9) brightness(1.06)',Vivo:'saturate(1.65) contrast(1.08)',Fosco:'contrast(.78) brightness(1.1) saturate(.85)',
 Noite:'brightness(.7) contrast(1.24) hue-rotate(24deg)',Solar:'brightness(1.16) sepia(.2) saturate(1.32)',Noir:'grayscale(1) contrast(1.55) brightness(.92)',Pastel:'saturate(.65) contrast(.86) brightness(1.18)'
}
export const filters=Object.values(looks)
const zooms=['Sem zoom','Aproximar','Afastar','Vai e volta','Pulso']
const gradients={'Pôr do sol':['#ffac48','#b72154'],Oceano:['#09b49c','#13275f'],Floresta:['#d1cf77','#064443'],Ameixa:['#db5780','#321655'],Grafite:['#78808b','#0e1013']}
const toggles={fade:'Fade',vignette:'Vinheta',shade:'Sombra inferior',panX:'Panorâmica',frameShadow:'Moldura com sombra'}
export const visualDefaults={zoom:zooms[0],zoomPower:12,fade:false,vignette:false,shade:false,panX:false,frameShadow:false,depth:60,gradA:'#ffac48',gradB:'#b72154',gradPower:0,gradAngle:90}
export function visualOptions(raw){
 const c={...visualDefaults}
 for(const k in toggles)if(typeof raw[k]==='boolean')c[k]=raw[k]
 if(zooms.includes(raw.zoom))c.zoom=raw.zoom
 for(const k of ['gradA','gradB'])if(typeof raw[k]==='string'&&/^#[a-f\d]{6}$/i.test(raw[k]))c[k]=raw[k]
 for(const [k,min,max] of [['zoomPower',1,60],['gradAngle',0,360],['gradPower',0,100],['depth',0,100]])if(Number.isFinite(raw[k]))c[k]=Math.min(max,Math.max(min,raw[k]))
 if(raw.fx==='Zoom suave')c.zoom=zooms[1]
 if(raw.fx==='Fade')c.fade=true
 if(raw.fx==='Vinheta')c.vignette=true
 return c
}
export function colorFilter(c){
 const look=filters[c.look]
 return (!look||look==='none'?'':look+' ')+'brightness('+c.light+'%) contrast('+c.contrast+'%) saturate('+c.color+'%)'
}
export function picture(g,src,t,len,w,h,raw){
 const c=visualOptions(raw),u=Math.min(1,Math.max(0,t/len)),power=c.zoomPower/100
 const motion=[0,u,1-u,Math.sin(Math.PI*u)**2,Math.sin(Math.PI*2*u)**2][zooms.indexOf(c.zoom)]
 const iw=src.videoWidth||src.naturalWidth||src.width,ih=src.videoHeight||src.naturalHeight||src.height
 const scale=(raw.fit==='Ajustar'?Math.min:Math.max)(w/iw,h/ih)*(1+power*motion)*(c.panX?1.12:1)
 const dw=iw*scale,dh=ih*scale,r=c.frameShadow?.88:1,d=c.depth/100
 g.save()
 g.fillStyle=c.frameShadow?'#30343b':'black';g.fillRect(0,0,w,h)
 if(c.fade)g.globalAlpha=Math.max(0,Math.min(1,t*3,(len-t)*3))
 g.save()
 if(c.frameShadow){
  g.translate(w*.06,h*.06);g.scale(r,r)
  g.shadowBlur=Math.min(w,h)*.065*d;g.shadowColor='rgba(0,0,0,'+d+')';g.shadowOffsetY=h*.025
  g.fillStyle='black';g.fillRect(0,0,w,h);g.shadowColor='transparent'
  g.beginPath();g.rect(0,0,w,h);g.clip()
 }
 g.filter=colorFilter(raw)
 g.drawImage(src,(w-dw)/2+(c.panX?(u-.5)*w*.11:0),(h-dh)/2,dw,dh)
 g.restore()
 function overlay(gradient,a,b,strength,start=0){
  g.save();g.globalAlpha*=strength;gradient.addColorStop(start,a);gradient.addColorStop(1,b)
  g.fillStyle=gradient;g.fillRect(0,0,w,h);g.restore()
 }
 if(c.gradPower){
  const angle=c.gradAngle*Math.PI/180,x=Math.cos(angle),y=Math.sin(angle),l=(Math.abs(w*x)+Math.abs(h*y))/2
  overlay(g.createLinearGradient(w/2-x*l,h/2-y*l,w/2+x*l,h/2+y*l),c.gradA,c.gradB,c.gradPower/100)
 }
 if(c.vignette)overlay(g.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.hypot(w,h)/2),'transparent','black',d,.35)
 if(c.shade)overlay(g.createLinearGradient(0,h*.45,0,h),'transparent','black',d)
 g.restore()
}
export function visualEditor({$,show,cfg,source,size,save}){
 const c=visualOptions(cfg)
 const options=items=>items.map(s=>'<option>'+s+'</option>').join('')
 const range=(k,title,min,max)=>'<label>'+title+' <output id="'+k+'Value"></output><input id="'+k+'" type="range" min="'+min+'" max="'+max+'"></label>'
 show('Gradientes e efeitos','<canvas id="fxScreen"></canvas><div class="fxGrid"><label>Gradiente<select id="gradient"><option>Sem gradiente</option>'+options(Object.keys(gradients))+'<option>Personalizado</option></select></label><div><label>Início <input type="color" id="gradA"></label> <label>Fim <input type="color" id="gradB"></label></div>'+
 range('gradPower','Opacidade',0,100)+range('gradAngle','Direção',0,360)+'<label>Zoom<select id="cameraZoom">'+options(zooms)+'</select></label>'+range('zoomPower','Intensidade',1,60)+
 Object.entries(toggles).map(([k,name])=>'<label><input id="'+k+'" type="checkbox"> '+name+'</label>').join('')+range('depth','Sombras',0,100)+'</div><button class="green full" id="applyFx">Aplicar à saída</button>','fxPanel')
 const control=k=>$(k==='zoom'?'cameraZoom':k)
 const canvas=$('fxScreen'),g=canvas.getContext('2d'),start=performance.now()
 size(canvas,360)
 let custom=false
 function sync(){
  for(const k in c){
   const el=control(k)
   el[el.type==='checkbox'?'checked':'value']=c[k]
   if(el.type==='range')$(k+'Value').value=c[k]+(k==='gradAngle'?'°':'%')
  }
  $('gradient').value=!c.gradPower?'Sem gradiente':custom?'Personalizado':Object.keys(gradients).find(k=>gradients[k].join()=== [c.gradA,c.gradB].join())||'Personalizado'
 }
 for(const k in c)control(k).oninput=({target:el})=>{
  c[k]=el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value
  if(k==='gradA'||k==='gradB'){custom=true;c.gradPower||=30}
  sync()
 }
 $('gradient').onchange=({target:{value}})=>{
  custom=value==='Personalizado'
  if(value==='Sem gradiente')c.gradPower=0
  else{if(gradients[value])[c.gradA,c.gradB]=gradients[value];c.gradPower||=30}
  sync()
 }
 sync()
 $('applyFx').onclick=()=>save({...c,fx:'Nenhum'})
 const img=source||new Image()
 if(!source)img.src='1.jpg'
 function tick(now){
  if(!canvas.isConnected||!$('modal').open)return
  if(img.width||img.videoWidth||img.naturalWidth)picture(g,img,Math.max(0,now-start)%4000/1000,4,canvas.width,canvas.height,{...cfg,...c,fx:'Nenhum'})
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
