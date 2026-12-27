import {musicAsset,soundPanel} from './sound-panel.js'
import {looks,filters,colorFilter,picture,visualDefaults,visualEditor} from './visuals.mjs'
import {lettering} from './lettering.js'
import {dashboard} from './dashboard.mjs'
import {generate,backdrop} from './ana.js'
import {studio} from './studio.js'
import {validate,splitCues,paintCue,capDefaults,loadFont} from './captions.mjs'
import {template,instantiate,graph,hydrate,snapshot,activate,fork} from './flows.mjs'
import {Meter,db} from './meter.mjs'
import {archive,unpack} from './portable.js'
import {scan,chunks} from './audio.js'
import {destination} from './disk.js'
const loaded=new Set()
function releaseOld(){
 const retired=[],used=new Set()
 for(let v of [p,...undo,...redo])for(let n of graph(v).nodes){used.add(n.a);used.add(n.cover)}
 for(let a of loaded)if(!used.has(a)){
 if(a.key)retired.push(a.key);URL.revokeObjectURL(a.url);a.el.removeAttribute('src');if(!a.img&&!a.voice)a.el.load();loaded.delete(a)
 }
 if(retired.length)setTimeout(()=>inventory(activeKeys(),retired).catch(()=>{}),700)
}
function preset(){try{return JSON.parse(localStorage.getItem('fioPreset')||'{}')}catch{return {}}}
import {uid,read,persist,legacy,draft,inventory} from './storage.js'
import * as M from 'mediabunny'
import {createIcons,ChevronDown,Undo2,Redo2,Play,ArrowUpFromLine,MousePointer2,Hand,Plus,Network,Minus,Scan,CircleHelp,SlidersHorizontal,Maximize2,X,Film,Image as Photo,Ellipsis,Volume2,VolumeX,AudioLines,Palette,Frame,Pause,Trash2,Replace,Scissors,Save,FolderOpen} from 'lucide'
const $=s=>document.getElementById(s), board=$('board'),world=$('world'),modal=$('modal'),aside=document.querySelector('aside'),icons=()=>createIcons({icons:{ChevronDown,Undo2,Redo2,Play,ArrowUpFromLine,MousePointer2,Hand,Plus,Network,Minus,Scan,CircleHelp,SlidersHorizontal,Maximize2,X,Film,Image:Photo,Ellipsis,Volume2,VolumeX,AudioLines,Palette,Frame,Pause,Trash2,Replace,Scissors,Save,FolderOpen}}),ic=n=>'<i data-lucide="'+n+'"></i>',esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),num=i=>String(i).padStart(2,'0'),time=t=>num(Math.floor(t/60))+':'+num(Math.floor(t%60)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const defaults={...visualDefaults,...capDefaults,cut:true,protect:true,threshold:-40,pause:500,clean:true,level:true,vol:-18,look:0,light:100,contrast:100,color:100,fx:'Nenhum',ratio:'16:9',fit:'Preencher'}
let p={id:uid(),name:'Maré alta',demo:true,list:[],cfg:{...defaults,...preset()}},sel=0,detail=false,z=1,x=0,y=0,pan=false,drag,undo=[],redo=[],timer,ctx,stop=()=>{},busy=false
const current=()=>p.list[sel],cfg=()=>p.cfg,total=()=>p.list.reduce((t,n)=>t+n.len,0)
function toast(msg){clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=msg;timer=setTimeout(()=>$('toast').hidden=true,4200)}
function show(title,content,cls=''){modal.className=cls;modal.innerHTML='<h2>'+esc(title)+'<button id="close">'+ic('x')+'</button></h2>'+content;$('close').onclick=()=>{if(!busy)modal.close()};icons();modal.showModal()}
modal.oncancel=e=>{if(busy)e.preventDefault()};modal.onclose=()=>{stop();stop=()=>{}}
function copy(){return snapshot(p)}
let pending=false,flushTimer,serial=0,writing=Promise.resolve()
let branch=uid(),recovering=null
function newBranch(source=null){branch=uid();recovering=source}
const draftKey=()=>branch
function changed(){
 clearTimeout(flushTimer);serial++
 pending=!p.demo
 if(!pending)return
 $('saved').textContent='Salvando…'
 flushTimer=setTimeout(flush,350)
}
function flush(){
 clearTimeout(flushTimer)
 if(!pending||p.demo)return writing
 let key=draftKey(),snap=copy(),token=++serial
 writing=draft(snap,key,recovering).then(()=>{
 if(branch===key)recovering=null
 if(token===serial){pending=false;$('saved').textContent='Rascunho salvo'}
 },()=>{
 if(token===serial){$('saved').textContent='Falha ao salvar';toast('Rascunho não salvo. Verifique o espaço disponível antes de fechar.')}
 })
 return writing
}
window.addEventListener('beforeunload',e=>{if(pending||busy||importing){e.preventDefault();e.returnValue=''}})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending)flush()})
window.addEventListener('pagehide',()=>{if(pending)flush()})
async function offer(){
 if(busy||importing)return
 await flush()
 if(!busy&&!importing)dashboard({show,$,openProject,start,models,load:loadPortable})
}
$('dashboard').onclick=offer
async function start(){
 if(busy||importing)return
 await flush()
 if(pending)return
 newBranch();undo=[];redo=[];p=fresh();sel=0;ana=false;detail=false;dirty(false);modal.close();render();fit()
}
function checkpoint(){undo.push(copy());if(undo.length>20)undo.shift();redo=[];dirty()}
function dirty(track=true){if(track)queueMicrotask(changed);$('saved').textContent=p.demo?'Demonstração':'Não salvo';$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
function restore(a,b){if(!a.length||busy)return;b.push(copy());p=a.pop();sel=0;detail=false;dirty();render();fit()}
$('undo').onclick=()=>restore(undo,redo);$('redo').onclick=()=>restore(redo,undo)
function audio(){return ctx??=new AudioContext({sampleRate:48000})}
async function media(file){
if(file.type==='audio/wav'){
 const {buf,failed,peaks,maxima}=await scan(file,0,audio,()=>{})
 if(failed||!buf)throw Error('Falha ao ler a narração.')
 const el=backdrop(),url=URL.createObjectURL(file)
 const a={file,voice:true,img:false,el,dur:buf.duration,buf,failed,thumb:el.toDataURL('image/jpeg'),peaks,maxima,url}
 loaded.add(a);return a
}
let url=URL.createObjectURL(file),img=file.type.startsWith('image/'),el=document.createElement(img?'img':'video')
try{el.muted=true;el.playsInline=true;await new Promise((ok,no)=>{el[img?'onload':'onloadeddata']=ok;el.onerror=no;el.src=url})
let dur=img?4:el.duration,buf=null,failed=false,thumb=url,peaks=[],maxima=[]
if(!img){
if(!isFinite(dur)||dur<=0)throw Error()
await new Promise(ok=>{el.onseeked=ok;el.currentTime=Math.min(.35,dur/3);setTimeout(ok,1600)})
let c=document.createElement('canvas');c.width=480;c.height=Math.max(1,Math.round(480*el.videoHeight/el.videoWidth));c.getContext('2d').drawImage(el,0,0,c.width,c.height);thumb=c.toDataURL('image/jpeg',.84)
 ;({buf,failed,peaks,maxima}=await scan(file,dur,audio,pct=>toast('Analisando áudio · '+pct+'%')))
 el.preload='metadata'
}
const item={file,img,el,dur,buf,failed,thumb,peaks,maxima,url};loaded.add(item);return item
}catch{URL.revokeObjectURL(url);throw Error('Formato incompatível ou arquivo inválido • '+file.name)}}
import {analyzeBlock} from './cuts.mjs'
function analyze(n){analyzeBlock(n,cfg())}
function filter(){return colorFilter(cfg())}

let linking=null
const compact=()=>board.clientWidth<550,half=()=>compact()?61:116
function clearConnection(){
 linking=null;world.classList.remove('connecting')
 world.querySelectorAll('.out').forEach(el=>el.setAttribute('aria-pressed','false'))
}
function connect(i,j){
 if(i<0||j<0||i===j||!p.list[i]||!p.list[j])return
 const name=p.list[j].name,after=p.list[i].name,focus=p.list[j]
 clearConnection();move(j,i+(j>i?1:0))
 const pos=p.list.indexOf(focus)
 toast(name+' agora vem após '+after)
 world.querySelectorAll('.out')[pos]?.focus({preventScroll:true})
}
function arm(i){
 if(busy)return
 if(linking===p.list[i]){clearConnection();toast('Conexão cancelada.');return}
 clearConnection();linking=p.list[i];world.classList.add('connecting')
 world.querySelectorAll('.out')[i].setAttribute('aria-pressed','true')
 toast('Escolha a entrada ou o cartão de destino. Esc cancela.')
}
function bindPorts(el,i){
 let input=el.querySelector('.in'),output=el.querySelector('.out')
 input.setAttribute('aria-label','Entrada do bloco '+(i+1));output.setAttribute('aria-label','Conectar a partir do bloco '+(i+1))
 output.setAttribute('aria-pressed','false')
 output.onclick=()=>arm(i)
 input.onclick=()=>{if(linking)connect(p.list.indexOf(linking),i);else toast('Selecione primeiro a saída do bloco de origem.')}
 for(let b of [input,output]){
  b.onfocus=()=>{let r=b.getBoundingClientRect(),s=board.getBoundingClientRect()
   if(r.left<s.left||r.right>s.right||r.top<s.top+72||r.bottom>s.bottom-74){
    x=board.clientWidth/2-(p.list[i].x+129)*z;y=board.clientHeight/2-(p.list[i].y+half())*z;position()
   }
  }
  b.onkeydown=e=>{
   if(e.key==='Escape'){clearConnection();toast('Conexão cancelada.')}
   if(e.key.startsWith('Arrow')){
    e.preventDefault();let delta=['ArrowRight','ArrowDown'].includes(e.key)?1:-1
    world.querySelectorAll(linking?'.in':b===input?'.in':'.out')[(i+delta+p.list.length)%p.list.length].focus({preventScroll:true})
   }
  }
 }
}
$('connect').onclick=()=>{
 if(p.list.length<2)return toast('Adicione pelo menos dois blocos.')
 let choices=p.list.map((n,i)=>'<option value="'+i+'">'+num(i+1)+' · '+esc(n.name)+'</option>').join('')
 show('Conectar blocos','<label>Origem<select class="full" id="from">'+choices+'</select></label><p></p><label>Próximo bloco<select class="full" id="to">'+choices+'</select></label><button class="green full" id="applyOrder">Conectar</button>')
 $('from').value=sel;$('to').value=(sel+1)%p.list.length
 function syncOrder(){$('applyOrder').disabled=$('from').value===$('to').value}
 $('from').onchange=$('to').onchange=syncOrder
 $('applyOrder').onclick=()=>{let i=+$('from').value,j=+$('to').value;modal.close();connect(i,j)}
}
function position(){$('connect').classList.toggle('on',z<.58);world.style.setProperty('--hit',(44.2/z)+'px');world.style.setProperty('--inv',1/z);world.classList.toggle('compact',compact());world.classList.toggle('tiny',z<.58);world.style.transform='translate('+x+'px,'+y+'px) scale('+z+')';board.style.backgroundPosition=x+'px '+y+'px';board.style.backgroundSize=21*z+'px '+21*z+'px';$('pct').textContent=Math.round(z*100)+'%'}
function layout(){let cols=board.clientWidth<550?1:3;p.list.forEach((n,i)=>{let row=Math.floor(i/cols),col=i%cols;n.x=(row%2?cols-1-col:col)*356;n.y=row*(compact()?162:355)+(col%2?84:0)})}
function fit(){let l=p.list;if(!l.length)return;let a=Math.min(...l.map(n=>n.x)),b=Math.min(...l.map(n=>n.y)),w=Math.max(...l.map(n=>n.x))-a+309,h=Math.max(...l.map(n=>n.y))-b+half()*2;z=clamp(Math.min((board.clientWidth-54)/w,(board.clientHeight-156)/h),.15,1.15);x=(board.clientWidth-w*z)/2-a*z;y=(board.clientHeight-h*z)/2-b*z;position()}
function zoom(f,cx=board.clientWidth/2,cy=board.clientHeight/2){let k=clamp(z*f,.15,2.6)/z;x=cx-(cx-x)*k;y=cy-(cy-y)*k;z*=k;position()}
$('plus').onclick=()=>zoom(1.18);$('minus').onclick=()=>zoom(1/1.18);$('fit').onclick=fit
$('organize').onclick=()=>{checkpoint();layout();render();fit()}
board.onwheel=e=>{e.preventDefault();let r=board.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.001),e.clientX-r.left,e.clientY-r.top)}
window.onresize=()=>{fit();if(p.list.length)wires()}
function edge(a,b,i){let ax=a.x+258,ay=a.y+half(),bx=b.x,by=b.y+half(),k=Math.max(44,Math.abs(bx-ax)*.45),d=bx<ax&&i>=0?'M'+ax+' '+ay+' C'+(ax+90)+' '+ay+' '+(ax+90)+' '+((ay+by)/2)+' '+ax+' '+((ay+by)/2)+' H'+bx+' C'+(bx-90)+' '+((ay+by)/2)+' '+(bx-90)+' '+by+' '+bx+' '+by:'M'+ax+' '+ay+' C'+(ax+k)+' '+ay+' '+(bx-k)+' '+by+' '+bx+' '+by
if(compact()&&i>=0&&Math.abs(a.x-b.x)<2&&by>ay){
 const mid=(ay+by)/2,r=36
 d='M'+ax+' '+ay+' C'+(ax+r)+' '+ay+' '+(ax+r)+' '+mid+' '+ax+' '+mid+' H'+bx+' C'+(bx-r)+' '+mid+' '+(bx-r)+' '+by+' '+bx+' '+by
}
return '<svg class="edge" width="1" height="1"><path data-edge="'+i+'" d="'+d+'" fill="none" stroke="#87eac1" stroke-width="2.3" /><path d="M'+(bx-19)+' '+(by-5)+' l7 5 -7 5" stroke="#87eac1" stroke-width="2.4" fill="none"/></svg>'}
function wires(){let html='';p.list.forEach((n,i)=>{if(i)html+=edge(p.list[i-1],n,i-1);if(i===p.list.length-1)html+='<button class="next" title="Adicionar mídia" style="left:'+(n.x+304)+'px;top:'+(n.y+half())+'px">'+ic('plus')+'</button>'});if(drag?.kind==='link')html+=edge(p.list[drag.i],drag.end,-1);$('lines').innerHTML=html;drawBranches();if(document.querySelector('.next')){document.querySelector('.next').onclick=addMode;document.querySelector('.next').title=ana?'Adicionar texto':'Adicionar mídia';document.querySelector('.next').innerHTML='＋'}}
function render(panel=true){
clearConnection();if(!busy)releaseOld()
$('routes').textContent='⑂ '+(p.label||'Ramificar');$('routes').onclick=branches;let list=p.list;$('name').textContent=p.name;list.forEach(analyze);$('total').textContent=time(total())+'.'+Math.floor(total()*10)%10;$('count').textContent=list.length+(list.length===1?' bloco':' blocos');$('block').disabled=!list.length;for(let id of ['play','preview','wide','export'])$(id).disabled=!list.length
world.innerHTML='<div id="lines"></div>';wires();$('strip').innerHTML=''
if(!list.length){world.innerHTML='<button class="outline" id="first">'+ic('plus')+'Importar vídeo ou imagem</button>';x=board.clientWidth/2-105;y=board.clientHeight/2;z=1;position();$('first').onclick=addMode;detail=false}
list.forEach((n,i)=>{
let v=n.cover||n.a,el=document.createElement('article');el.className='node'+(sel===i?' selected':'');el.dataset.i=i;el.style.left=n.x+'px';el.style.top=n.y+'px'
el.innerHTML='<div class="head"><b class="num">'+num(i+1)+'</b><span>'+esc(n.name)+'</span><button title="Editar bloco" class="edit">'+ic('ellipsis')+'</button></div><div class="thumb"><img draggable="false" src="'+v.thumb+'" style="filter:'+filter()+'"><button class="watch" title="Ver bloco">'+ic('play')+'</button><b>'+time(n.len)+'.'+Math.floor(n.len*10)%10+'</b></div><div class="meta">'+ic(n.a.voice?'audio-lines':v.img?'image':'film')+(n.a.voice?'Ana':v.img?'Imagem':'Vídeo')+(n.a.buf?'<canvas width="270" height="48"></canvas>'+ic(n.mute?'volume-x':'volume-2'):'')+'</div><button title="Entrada" class="port in '+(!i?'free':'')+'"></button><button title="Arraste até o próximo bloco" class="port out"></button>'
world.append(el);bindPorts(el,i)
if(n.a.failed||(!n.a.img&&!n.a.buf)){
 let label=document.createElement('small');label.style.marginLeft='auto';label.textContent=n.a.failed?(n.mute?'Silenciado':'Falha no áudio'):'Sem faixa de áudio';if(n.a.failed&&!n.mute)label.className='danger';el.querySelector('.meta').append(label)
}
if(n.a.buf){let g=el.querySelector('canvas').getContext('2d'),pk=n.a.peaks,m=pk.reduce((a,b)=>Math.max(a,b),.001);g.fillStyle=n.mute?'#555':'#83ddbb';for(let j=0;j<54;j++){let h=3+39*(pk[Math.floor(j*pk.length/54)]/m);g.fillRect(5*j,24-h/2,2.8,h)}}
el.querySelector('.edit').onclick=()=>select(i,true);el.querySelector('.watch').onclick=()=>preview([n])
let btn=document.createElement('button');btn.textContent=num(i+1);btn.style.backgroundImage='linear-gradient(#0003,#0005),url('+v.thumb+')';btn.style.flex=n.len;btn.className=i===sel?'active':'';btn.onclick=()=>{select(i,true);x=board.clientWidth/2-(n.x+129)*z;y=board.clientHeight/2-(n.y+half())*z;position()};$('strip').append(btn)
});if(panel)settings();setAna(ana)}
function select(i,open){sel=i;if(z<.58&&open){z=.82;x=board.clientWidth/2-(current().x+129)*z;y=board.clientHeight/2-(current().y+half())*z;position()}if(open){detail=true;aside.classList.add('show')}render()}
function move(i,j){if(i===j)return;let auto=compact()&&p.list.every((n,k)=>n.x===0&&n.y===k*162);checkpoint();let n=p.list.splice(i,1)[0];p.list.splice(j,0,n);if(auto)layout();sel=j;render()}
$('arrow').onclick=$('hand').onclick=e=>{pan=e.currentTarget.id==='hand';$('hand').classList.toggle('on',pan);$('arrow').classList.toggle('on',!pan);board.style.cursor=pan?'grab':''}
board.onpointerdown=e=>{
if(busy||drag)return
let node=e.target.closest('.node'),link=e.target.closest('.out'),i=+node?.dataset.i
if(e.target.closest('button')&&!link)return
let n=p.list[i];drag={kind:pan||!node?'pan':link?'link':'node',i,sx:e.clientX,sy:e.clientY,x:n?.x,y:n?.y,ox:x,oy:y,node};if(link&&!pan)link.setPointerCapture(e.pointerId);else board.setPointerCapture(e.pointerId)}
board.onpointermove=e=>{if(!drag)return;let d=drag,dx=e.clientX-d.sx,dy=e.clientY-d.sy;if(!d.moved&&Math.hypot(dx,dy)<4)return
if(d.kind==='pan'){x=d.ox+dx;y=d.oy+dy;position()}
else if(d.kind==='node'){if(!d.moved)checkpoint();let n=p.list[d.i];n.x=d.x+dx/z;n.y=d.y+dy/z;d.node.style.left=n.x+'px';d.node.style.top=n.y+'px';wires()}
else{let r=board.getBoundingClientRect();d.end={x:(e.clientX-r.left-x)/z,y:(e.clientY-r.top-y)/z-half()};wires()}d.moved=true}
board.onpointerup=e=>{let d=drag;drag=null;if(!d)return
if(d.moved&&d.kind==='node')changed();if(d.kind==='link'){if(!d.moved)return;let dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('.node'),j=+dest?.dataset.i;if(dest&&j!==d.i){connect(d.i,j)}else toast('Puxe a saída até o bloco que deve vir em seguida.');render()}
else if(d.kind==='node'){if(linking&&!d.moved)connect(p.list.indexOf(linking),d.i);else select(d.i,!d.moved)}}
board.onpointercancel=()=>{drag=null;render()}
function meterLabel(b){
 const val=n=>Number.isFinite(n)?n.toFixed(1):'−∞'
 return '<p class="levels">Fonte estéreo · '+val(b.lufs)+' LUFS · '+val(db(b.peak))+' dBTP</p>'
}
function review(n){
 if(!cfg().cut||!n.cut)return meterLabel(n.a.buf)
 const protect=n.protect??cfg().protect
 const threshold=n.sensitivity??cfg().threshold
 return meterLabel(n.a.buf)+'<details class="cutOptions" '+(n.expanded?'open':'')+'><summary>Revisar pausas ('+n.cuts.length+')</summary>'+
 '<label class="row">Proteger voz baixa<input class="toggle" type="checkbox" data-k="protect" '+(protect?'checked':'')+'></label>'+
 '<label class="row">Limiar do bloco <small id="vsensitivity">'+threshold+' dB</small></label><input aria-label="Limiar do bloco" type="range" data-k="sensitivity" data-u=" dB" min="-80" max="-22" value="'+threshold+'">'+
 '<p>Limiar aplicado · '+(protect?Math.min(threshold,-62):threshold)+' dB. Reduza para preservar sons mais baixos.</p><button id="inherit" class="outline full">Usar ajustes do projeto</button>'+
 n.cuts.map((v,i)=>'<div class="pause"><small>'+v.left.toFixed(2)+' – '+v.right.toFixed(2)+' s</small><div><button data-listen="'+i+'">Ouvir</button><button class="outline" data-keep="'+i+'">'+(v.kept?'Cortar':'Restaurar')+'</button></div></div>').join('')+'</details>'
}
function bindReview(n){
 let el=document.querySelector('.cutOptions')
 if(!el)return
 el.ontoggle=()=>{if(el.isConnected)n.expanded=el.open}
 $('inherit').onclick=()=>{checkpoint();n.sensitivity=null;delete n.protect;n.expanded=true;render()}
 el.querySelectorAll('[data-keep]').forEach(b=>b.onclick=()=>{
  let cut=n.cuts[+b.dataset.keep];checkpoint()
  const kept=new Set(n.kept);if(cut.kept)kept.delete(cut.id);else kept.add(cut.id)
  n.kept=[...kept];n.expanded=true;render()
 })
 el.querySelectorAll('[data-listen]').forEach(b=>b.onclick=()=>{
  let {left,right}=n.cuts[+b.dataset.listen],a=Math.max(0,left-.35),z=Math.min(n.sourceLength,right+.35)
  preview([{...n,name:'Pausa original · '+n.name,len:z-a,spans:[[a,z]],mute:false}])
 })
}
function settings(){
let n=current(),s=detail?n:cfg(),box=$('settings')
$('global').className=detail?'':'active';$('block').className=detail?'active':''
const row=(label,html)=>'<label class="row"><span>'+label+'</span>'+html+'</label>',toggle=(key,label,sub='')=>row(label+(sub?'<small>'+sub+'</small>':''),'<input class="toggle" type="checkbox" data-k="'+key+'" '+((s[key]??cfg()[key])?'checked':'')+'>'),range=(key,label,a,b,u)=>row(label,'<small id="v'+key+'">'+(s[key]??cfg().threshold)+u+'</small>')+'<input aria-label="'+label+'" data-u="'+u+'" data-k="'+key+'" type="range" min="'+a+'" max="'+b+'" value="'+(s[key]??cfg().threshold)+'">',group=(ico,label,html)=>'<div class="group"><h3>'+ic(ico)+label+'</h3>'+html+'</div>',options=(key,label,values)=>row(label,'<select data-k="'+key+'">'+values.map(v=>'<option '+(s[key]===v?'selected':'')+'>'+v+'</option>').join('')+'</select>')
if(!detail){
box.innerHTML='<small id="available" style="display:block;margin-top:14px">Verificando formatos…</small>'+group('audio-lines','Áudio',toggle('cut','Cortar silêncios')+toggle('protect','Proteger voz baixa','Com proteção, o limiar fica limitado a −62 dB.')+toggle('clean','Melhorar áudio')+toggle('level','Nivelar volume')+'<details><summary>Ajustes de áudio</summary>'+range('threshold','Limiar',-80,-22,' dB')+range('pause','Pausa mínima',250,1500,' ms')+range('vol','Alvo integrado',-30,-12,' LUFS')+'<p>O ganho é limitado para evitar distorção. Pico estimado com amostragem 4×.</p>'+'</details>')+
group('palette','Cor e efeitos','<div class="filters">'+Object.keys(looks).map((v,i)=>'<button class="'+(i===s.look?'active':'')+'" data-look="'+i+'"><img src="1.jpg" style="filter:'+filters[i]+'">'+v+'</button>').join('')+'</div>'+range('light','Brilho',40,160,'%')+range('contrast','Contraste',40,160,'%')+range('color','Saturação',0,200,'%')+'<button class="full outline" id="effects">Gradientes e efeitos</button>')+
group('frame','Formato',options('ratio','Proporção',['16:9','9:16','1:1'])+options('fit','Encaixe',['Preencher','Ajustar']))+'<button class="full outline" id="preset">'+ic('save')+'Salvar como padrão</button><button class="full" id="reset">Restaurar ajustes</button>'
box.insertAdjacentHTML('afterbegin','<button class="full outline" id="flows">Fluxos reutilizáveis</button>');$('flows').onclick=models
$('effects').onclick=()=>visualEditor({$,show,cfg:s,source:(n?.cover||n?.a)?.el,size,save:v=>{
 checkpoint();Object.assign(s,v);modal.close();render()
}})
showFormats();$('preset').onclick=()=>{localStorage.setItem('fioPreset',JSON.stringify(cfg()));toast('Padrão salvo para novos projetos neste navegador.')}
$('reset').onclick=()=>{checkpoint();p.cfg={...defaults};render()}
box.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>{checkpoint();s.look=+b.dataset.look;render()})
}else{
box.innerHTML=group('film','Bloco '+num(sel+1),'<input type="text" data-k="name" value="'+esc(n.name)+'" maxlength="60" class="full" aria-label="Nome">'+row('Ordem','<select id="order">'+p.list.map((_,j)=>'<option '+(j===sel?'selected':'')+'>'+(j+1)+'</option>').join('')+'</select>')+row('Duração','<b>'+n.len.toFixed(2)+' s</b>')+(n.a.img?row('Segundos','<input data-k="duration" type="number" min=".2" max="600" step=".1" value="'+n.duration+'">'):'') )+
(!n.a.img?group('audio-lines','Áudio original',n.a.buf?toggle('mute','Silenciar')+toggle('cut','Corte automático',n.removed.toFixed(2)+' s removidos'+(cfg().cut?'':' · desativado no projeto'))+review(n):n.a.failed?'<p class="danger">Erro ao ler o áudio. A prévia e a exportação ficam bloqueadas até uma decisão.</p><button id="retry" class="full outline">Tentar novamente</button>'+toggle('mute','Continuar sem áudio'):'Sem faixa de áudio'):'')+
group('image','Imagem do bloco',(n.cover?'<small>Imagem sincronizada com o áudio · '+n.sourceLength.toFixed(2)+' s antes dos cortes.</small><button class="full outline" id="back">Restaurar vídeo</button>':'')+'<button class="full green" id="swap">'+ic('replace')+(n.a.img||n.cover?'Trocar imagem':'Usar imagem no lugar')+'</button>')+'<button id="delete" class="full danger">'+ic('trash-2')+'Remover bloco</button>'
box.insertAdjacentHTML('afterbegin','<button id="branchBlock" class="outline full">Ramificar a partir daqui</button>'+((p.routes||[]).some(r=>r.list.includes(n))?'<small>Bloco compartilhado · alterações afetam outras saídas. Remover afeta só esta saída.</small>':''))
$('branchBlock').onclick=branches
if(n.a.buf){
 $('branchBlock').insertAdjacentHTML('afterend','<button id="editSubs" class="full outline">Legendas · '+(n.captions?.length?n.captions.length+(n.captions.length===1?' trecho':' trechos'):'Gerar e editar')+'</button>')
 $('editSubs').onclick=()=>captionEditor(n)
}
bindReview(n)
$('order').onchange=e=>move(sel,+e.target.value-1)
if($('retry'))$('retry').onclick=async e=>{
 if(busy)return
 busy=true;e.currentTarget.disabled=true
 try{let a=await media(n.a.file);if(!a.buf)throw Error()
 a.key=n.a.key;checkpoint();n.a=a;n.mute=false;toast('Áudio recuperado.')
 }catch{toast('Falha na leitura. Tente converter o arquivo.')}finally{busy=false;render()}
}
$('swap').onclick=()=>$('replace').click()
if(n.a.voice){
 $('swap').textContent=n.cover?'Trocar imagem':'Adicionar imagem'
 if($('back'))$('back').textContent='Voltar ao fundo padrão'
 box.insertAdjacentHTML('afterbegin','<div class="scriptTip"><small>Ana · Narração</small><p>'+esc(n.script||'')+'</p><button class="outline full" id="rewrite">Editar texto e voz</button><button class="green full" id="visualAna">'+(n.cover?'Trocar imagem':'Adicionar imagem')+'</button></div>')
 $('rewrite').onclick=()=>writeAna(n)
 $('visualAna').onclick=()=>$('replace').click()
 $('swap').hidden=true
}
if(!n.a.img&&p.list.some(item=>item.a.img)){
let pick=document.createElement('select');pick.className='full';pick.setAttribute('aria-label','Usar imagem do projeto');pick.add(new Option('Usar imagem do projeto…',''));p.list.forEach((item,j)=>{if(item.a.img)pick.add(new Option(num(j+1)+' • '+item.name,j))});pick.onchange=()=>{if(pick.value!==''){checkpoint();n.cover=p.list[+pick.value].a;render()}};$('swap').after(pick)}
if($('back'))$('back').onclick=()=>{checkpoint();n.cover=null;render()}
$('delete').onclick=()=>{checkpoint();p.list.splice(sel,1);sel=Math.max(0,sel-1);render()}}
box.insertAdjacentHTML('afterbegin','<button class="outline full" id="soundBtn">Música e efeitos sonoros</button>')
$('soundBtn').onclick=()=>{
 if(busy||importing)return
 stop=soundPanel({$,show,node:n,music:p.music,audio,save:(music,fx)=>{
  checkpoint();p.music=music
  if(n)Object.assign(n,fx)
  modal.close();render()
 }})
}
const anchor=$('editSubs')||$('branchBlock')||$('flows')
anchor.insertAdjacentHTML('afterend','<button class="full outline" id="typeBtn">Estilo das legendas</button>')
$('typeBtn').onclick=()=>lettering({$,show,node:current(),cfg:cfg(),size,save:style=>{
 checkpoint();Object.assign(cfg(),style);render();modal.close()
}})
box.querySelectorAll('[data-k]').forEach(el=>{
let key=el.dataset.k,started=false
el.oninput=()=>{if(el.type!=='range')return;if(!started)checkpoint();started=true;s[key]=+el.value;changed();$('v'+key).textContent=el.value+el.dataset.u;render(false)}
el.onchange=()=>{if(el.type==='range'){started=false;if(key==='sensitivity')render();return}checkpoint();s[key]=el.type==='checkbox'?el.checked:el.type==='number'?clamp(+el.value,.2,600):el.value.trim()||'Sem título';render()}
});icons()}
$('mobile').onclick=()=>aside.classList.add('show');$('hide').onclick=()=>aside.classList.remove('show')
$('global').onclick=()=>{detail=false;settings()};$('block').onclick=()=>select(sel,true)
function fresh(){return {id:uid(),name:'Novo projeto',demo:false,list:[],cfg:{...defaults,...preset()}}}
let importing=false,queue=[],errors=[],complete=0,expected=0
function queueLabel(file=''){
 const el=$('queue')
 el.hidden=!importing
 el.textContent='Importando '+(complete+1)+' de '+(expected)+(file?' · '+file:'')
}
async function add(files,demo=false){
 if(!files.length)return
 if(demo){
  if(importing||busy||!p.demo)return
  await batch(files,true);return
 }
 if(!importing)expected=0;expected+=files.length;queue.push(...files)
 if(importing){queueLabel();return}
 importing=true;errors=[];complete=0
 try{
 while(queue.length){
  while(busy||modal.open)await new Promise(ok=>setTimeout(ok,80))
  const list=queue.splice(0)
  await batch(list,false)
 }
 }finally{
 importing=false;queueLabel()
 if(errors.length)toast('Falha na importação · '+errors.join(' · '))
 }
}
async function batch(files,demo){
busy=true
let items=[]
try{for(let [index,file] of files.entries()){if(!demo){$('queue').hidden=false;$('queue').textContent='Importando '+(complete+1)+' de '+(expected)+' · '+file.name}try{let a=await media(file);if(demo&&!a.img)a.thumb=items.length+'.jpg';items.push({name:file.name.replace(/\.[^.]+$/,''),duration:a.dur,a,cut:true,mute:false})}catch(e){if(!demo)errors.push(file.name)}finally{if(!demo)complete++}}
if(!items.length)return
if(!demo){if(p.demo){undo=[];redo=[];let c=cfg();p={...fresh(),music:p.music};p.cfg=c}else checkpoint()}
sel=p.list.length;p.list.push(...items);detail=false
if(!sel||(compact()&&p.list.slice(0,sel).every((n,k)=>n.x===0&&n.y===k*162)))layout();else items.forEach((n,j)=>{let last=p.list[sel+j-1];n.x=last.x+356;n.y=last.y+(j%2?84:-84)})
dirty();render();fit();if(!demo&&$('toast').textContent.startsWith('Lendo'))$('toast').hidden=true
}finally{busy=false;releaseOld()}}
$('files').onchange=e=>{add([...e.target.files]);e.target.value=''}
$('replace').onchange=async e=>{let f=e.target.files[0],n=current();if(!f||busy)return;e.target.value='';busy=true;try{let a=await media(f);if(!a.img)throw Error('Escolha uma imagem');
if(p.demo){
 newBranch();p.id=uid();p.demo=false;p.name='Meu projeto';undo=[];redo=[]
 toast('Criei um projeto com a montagem atual. As próximas mídias serão adicionadas ao fim.')
}
checkpoint();if(n.a.img)n.a=a;else n.cover=a;render()}catch(e){toast(e.message)}finally{busy=false;releaseOld()}}
let ana=false
function setAna(value){
 ana=value
 $('ana').textContent=ana?'Ana ativa':'Ativar Ana'
 $('ana').setAttribute('aria-pressed',String(ana))
 $('ana').title=ana?'Voltar ao modo de mídia':'Criar vídeos a partir de texto'
 $('add').innerHTML=ic('plus')+(ana?'Adicionar texto':'Adicionar mídia')
 if($('first'))$('first').innerHTML=ic('plus')+(ana?'Adicionar texto':'Importar vídeo ou imagem')
 const plus=document.querySelector('.next')
 if(plus)plus.title=ana?'Adicionar texto':'Adicionar mídia'
 icons()
}
function addMode(){if(!busy&&!importing)ana?writeAna():$('files').click();else if(!ana)$('files').click()}
$('ana').onclick=()=>{if(busy||importing)return toast('Aguarde a leitura das mídias.');setAna(!ana);if(ana)writeAna()}
$('add').onclick=addMode
async function voiced(text,signal,report,pronunciation="",cached=null){
 const result=cached||await generate(text,signal,report,pronunciation)
 report('Preparando o bloco…')
 const a=await media(result.file)
 if(signal.aborted)throw Error('Geração cancelada.')
 return {a,duration:a.dur,script:text,pronunciation,captions:result.captions,name:text.replace(/\s+/g,' ').slice(0,55)}
}
function writeAna(node=null){
 if(busy)return
 show(node?'Editar narração':'Ana · Texto para vídeo',
 '<p>Voz feminina · Português do Brasil</p><textarea id="script" aria-label="Texto da narração" maxlength="3000" rows="7" placeholder="Escreva ou cole o que a Ana vai narrar. Use pontuação para marcar as pausas."></textarea><div class="row"><small id="lengthAna"></small><small>Voz e legendas automáticas</small></div><p>'+(node?'Gerar de novo substitui a voz e as legendas deste bloco em todas as saídas compartilhadas. A imagem será mantida.':'Depois da narração, escolha uma imagem ou mantenha o fundo padrão.')+'</p><small>Helena · Piper local · cerca de 93 MB no primeiro uso. O texto fica neste aparelho.</small><details><summary>Ajustar pronúncia</summary><textarea id="dict" aria-label="Pronúncia" rows="3" maxlength="1500" placeholder="YouTube = iutúbi"></textarea><small>Um ajuste por linha. As legendas mantêm o texto original.</small></details><button class="outline full" id="listen">Ouvir antes de aplicar</button><audio controls hidden id="sample"></audio><p id="anaStatus"  role="status"></p><button id="speak" class="green full">'+(node?'Atualizar narração':'Criar bloco')+'</button><button id="abortVoice" hidden class="outline full">Cancelar geração</button>','anaDialog')
 const field=$('script'),status=$('anaStatus')
 field.value=node?.script||''
 const dict=$('dict'),listen=$('listen'),sample=$('sample')
 dict.value=node?.pronunciation||''
 let cached,url
 function reset(){
  if(url){sample.pause();URL.revokeObjectURL(url);url=null}
  cached=null;sample.hidden=true;status.textContent=''
 }
 stop=reset
 field.oninput=dict.oninput=()=>{reset();listen.disabled=!field.value.trim();$('lengthAna').textContent=field.value.length+' / 3000';$('speak').disabled=!field.value.trim()}
 field.oninput();field.focus()
 listen.onclick=$('speak').onclick=async event=>{
  if(busy)return
  const previewOnly=event.currentTarget===listen
  const text=field.value.trim(),control=new AbortController()
  busy=true;listen.disabled=dict.disabled=field.disabled=$('close').disabled=$('speak').disabled=true
  $('abortVoice').hidden=false;$('abortVoice').onclick=()=>control.abort()
  status.textContent='Preparando a voz…'
  try{
   const report=msg=>status.textContent=msg
   cached??=await generate(text,control.signal,report,dict.value)
   if(previewOnly){
    url??=URL.createObjectURL(cached.file)
    sample.src=url;sample.hidden=false;report('Prévia pronta.')
    sample.play().catch(()=>{})
    return
   }
   sample.pause()
   const data=await voiced(text,control.signal,report,dict.value,cached)
   if(node){
    checkpoint()
    const original=node.script.replace(/\s+/g,' ').slice(0,55)
    if(node.name!==original)data.name=node.name
    Object.assign(node,data,{kept:[]})
   }else{
    if(p.demo){const c=cfg();p={...fresh(),music:p.music};p.cfg=c;newBranch();undo=[];redo=[]}
    checkpoint();sel=p.list.length
    const last=p.list.at(-1)
    p.list.push({...data,x:last&&!compact()?last.x+356:0,y:last?last.y+(compact()?162:0):0,cut:false,mute:false})
   }
   detail=true;modal.close();render();fit()
   toast('Narração pronta · '+data.duration.toFixed(2)+(node?.cover?' s. Imagem mantida.':' s. Escolha uma imagem em Bloco.'))
  }catch(e){status.textContent=e.message}
  finally{busy=false;listen.disabled=dict.disabled=field.disabled=$('close').disabled=$('speak').disabled=false;$('abortVoice').hidden=true;releaseOld()}
 }
}

document.ondragover=e=>e.preventDefault();document.ondrop=e=>{e.preventDefault();if(modal.open||busy)return
const files=[...e.dataTransfer.files]
if(ana&&files.length===1&&files[0].type.startsWith('image/')){
 const card=e.target.closest('.node')
 const i=card?+card.dataset.i:sel
 if(p.list[i]?.a.voice){sel=i;detail=true;$('replace').onchange({target:{files}});return}
}
if(ana)return toast('Use Adicionar texto ou solte uma imagem sobre um bloco da Ana.')
add(files)}
$('help').onclick=()=>show('Como montar seu vídeo','<p>1. Arraste seus arquivos para o quadro ou use Adicionar mídia. O primeiro lote substitui a demonstração. Se você trocar uma imagem antes, preservamos a montagem em um projeto seu.</p><p>2. Arraste a saída à direita até outro bloco ou toque na saída e depois na entrada. Com o teclado, use Enter e as setas. O destino passa a ser o próximo e os demais seguem em sequência. Mova os blocos livremente ou use Organizar.</p><p>3. Clique em um bloco para mudar a ordem ou trocar a imagem mantendo o áudio. Em Projeto, configure todos de uma vez.</p><p>4. O rascunho é automático. Clique no nome para salvar uma versão. Os arquivos ficam neste navegador. Use Prévia antes de exportar.</p><p>Ativar Ana muda o botão de adicionar mídia para texto. Escreva a narração, crie o bloco e escolha uma imagem opcional. Para voltar, clique em Ana ativa. O primeiro bloco de texto substitui a demonstração.</p><p>5. Em Bloco, escolha Ramificar para criar outra saída ou Legendas para transcrever e revisar a fala. Blocos compartilhados usam as mesmas legendas. Exporte cada saída separadamente.</p><p>6. Em Projeto, salve um fluxo reutilizável para montar novos vídeos com outras mídias.</p>')
async function openProject(store,key){
 if(busy)return
 busy=true
 try{
 await flush()
 if(pending)throw Error()
 let v=await read(store,key)
 if(!v)throw Error()
 const cache=new Map()
 async function load(id){
 if(!id)return null
 if(cache.has(id))return cache.get(id)
 let old=typeof id!=='string',a=await media(old?id:await read('assets',id))
 a.key=old?uid():id;cache.set(id,a);return a
 }
 if(v.music){
  const key=v.music.asset
  v.music.asset={...await musicAsset(await read('assets',key),audio),key}
 }
 for(let n of v.list){n.a=await load(n.a);n.cover=await load(n.cover)}
 if(store==='drafts'){
 delete v.draftKey
 let stored=await read('library',v.id)
 if(stored&&stored.revision!==v.revision){v.id=uid();v.revision=0}
 }else if(store!=='library'){v.id=uid();v.revision=0}
 v.cfg={...defaults,...v.cfg}
 newBranch(store==='drafts'?{key,updated:v.updated}:null);undo=[];redo=[];p=hydrate({...v,demo:false});ana=p.list.some(n=>n.a.voice);dirty(false);sel=0;detail=false;modal.close();render();fit()
 $('saved').textContent=store==='library'?'Salvo localmente':store==='drafts'?'Rascunho recuperado':'Cópia aberta'
 }catch(e){alert('Falha ao abrir. O projeto atual foi mantido.')}finally{busy=false;releaseOld()}
}
async function saveProject(asCopy){
 if(busy)return
 busy=true
 await Promise.resolve();clearTimeout(flushTimer);serial++;await writing;let v=copy()
 if(asCopy){v.id=uid();v.revision=0}
 try{
 v.revision=await persist(v,draftKey(),recovering);newBranch()
 pending=false;delete v.draftKey
 if(asCopy){undo=[];redo=[]}else for(let prev of [...undo,...redo])if(prev.id===v.id){prev.revision=v.revision;delete prev.draftKey}
 p={...v,demo:false};render();modal.close();$('saved').textContent='Salvo localmente';toast('Salvo • '+p.name)
 }catch(e){changed();alert('Não foi possível salvar. '+e.message)}finally{busy=false;releaseOld()}
}
function activeKeys(){return [...loaded,...[p,...undo,...redo].map(v=>v.music?.asset)].map(a=>a?.key).filter(Boolean)}
function mb(n){return (n/1048576).toFixed(2)+' MB'}
async function storagePanel(){
 const panel=$('disk')
 try{
 const info=await inventory(activeKeys())
 panel.textContent='Mídias locais · '+mb(info.bytes)+' · '+mb(info.free)+' sem uso'
 if(info.count){
 let b=document.createElement('button');b.className='outline full';b.id='cleanDisk';b.textContent='Liberar '+mb(info.free)
 b.onclick=async()=>{
 if(!confirm('Remover arquivos sem referência? Projetos, versões e rascunhos serão preservados.'))return
 await inventory(activeKeys(),true);storagePanel()
 }
 panel.append(b)
 }
 }catch{panel.textContent='Espaço local indisponível.'}
}
async function transcribe(n,language,signal,report){
 const worker=new Worker('speech-worker.js',{type:'module'})
 const len=Math.min(n.a.buf.duration,n.sourceLength)
 const source={...n,mute:false,sourceLength:len,len,spans:[[0,len]]}
 const cues=[]
 let offset=0,used=0,samples=new Float32Array(28*16000)
 async function send(){
  if(signal.aborted)throw Error('Cancelado')
  if(!used)return
  const part=samples.slice(0,used),duration=used/16000
  report('Transcrevendo '+time(offset)+' de '+time(len)+'…')
  if(part.some(x=>Math.abs(x)>.003)){
   const result=await new Promise((resolve,reject)=>{
    const abort=()=>reject(Error('Cancelado'))
    signal.addEventListener('abort',abort,{once:true})
    worker.onerror=()=>reject(Error('Não foi possível iniciar o reconhecimento neste navegador.'))
    worker.onmessage=({data})=>{
     signal.removeEventListener('abort',abort)
     if(data.error)reject(Error('Falha no modelo de voz. Verifique a conexão e a memória do aparelho ou edite manualmente.'))
     else resolve(data)
    }
    worker.postMessage({samples:part,language},[part.buffer])
   })
   cues.push(...splitCues(result,offset,duration))
  }
  offset+=duration;used=0
 }
 try{
  for await(const buffer of chunks(source,{...cfg(),level:false},audio)){
   if(signal.aborted)throw Error('Cancelado')
   const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
   let peak=0
   for(let i=0;i+2<left.length;i+=3){
    const v=(left[i]+left[i+1]+left[i+2]+right[i]+right[i+1]+right[i+2])/6
    peak=Math.max(peak,Math.abs(v));samples[used++]=v
    if(used===samples.length)await send()
   }
   if(used>=20*16000&&peak<.003)await send()
  }
  await send()
  return cues
 }finally{worker.terminate()}
}
function captionEditor(n){
 const len=n.sourceLength
 show('Legendas · '+num(sel+1),'<audio controls preload="metadata"></audio><p>Tempos em segundos no áudio original ('+len.toFixed(2)+' s). Os cortes são aplicados na prévia e no vídeo final.</p><div class="row"><select id="language" aria-label="Idioma da fala"><option value="portuguese">Português</option><option value="english">Inglês</option><option value="spanish">Espanhol</option><option value="japanese">Japonês</option><option value="chinese">Chinês</option></select><button id="autoSub" class="green">Gerar legendas</button></div><p id="subStatus" role="status">Whisper local · cerca de 54 MB na primeira vez. Confira o texto e os tempos antes de aplicar.</p><button id="cancelSub" hidden>Cancelar geração</button><div id="cues"></div><button id="addSub" class="outline full">+ Adicionar trecho</button><button id="applySub" class="green full">Aplicar legendas</button>','subs')
 const player=modal.querySelector('audio'),container=$('cues'),status=$('subStatus')
 player.src=n.a.url
 let until=Infinity
 player.ontimeupdate=()=>{if(player.currentTime>=until){player.pause();until=Infinity}}
 player.onpause=()=>until=Infinity
 function append({start,end,text}){
  const row=document.createElement('div');row.className='cue'
  row.innerHTML='<div class="row"><label>Início<input aria-label="Início" type="number" min="0" step=".001" value="'+start.toFixed(3)+'"></label><label>Fim<input aria-label="Fim" type="number" min="0" step=".001" value="'+end.toFixed(3)+'"></label><button title="Ouvir trecho">▶</button><button title="Excluir trecho">×</button></div><textarea rows="2" maxlength="130" placeholder="Texto da legenda" aria-label="Texto da legenda"></textarea>'
  row.querySelector('textarea').value=text
  const [a,b]=row.querySelectorAll('input')
  row.querySelector('button').onclick=()=>{player.currentTime=+a.value;until=+b.value;player.play().catch(()=>status.textContent='Áudio indisponível.')}
  row.querySelectorAll('button')[1].onclick=()=>row.remove()
  container.append(row)
 }
 function rows(){
  return [...container.children].map(row=>{
   const [a,b]=row.querySelectorAll('input')
   return {start:a.valueAsNumber,end:b.valueAsNumber,text:row.querySelector('textarea').value}
  })
 }
 ;(n.captions||[]).forEach(append)
 $('addSub').onclick=()=>{
  const entries=rows()
  let start=0,i=0
  for(const c of entries){if(c.start-start>=.05)break;start=c.end;i++}
  if(start>=len-.001)return alert('Encurte um trecho para abrir espaço.')
  append({start,end:Math.round(Math.min(len,start+3)*1000)/1000,text:''})
  const row=container.lastChild;container.insertBefore(row,container.children[i]);row.querySelector('textarea').focus()
 }
 $('autoSub').onclick=async()=>{
  if(container.children.length&&!confirm('Substituir o texto desta janela? O projeto só será alterado ao aplicar.'))return
  const controller=new AbortController()
  busy=true;player.pause()
  const controls=modal.querySelectorAll('button:not(#cancelSub),select,textarea,input')
  controls.forEach(b=>b.disabled=true)
  $('cancelSub').hidden=false;$('cancelSub').onclick=()=>controller.abort()
  status.textContent='Preparando reconhecimento de voz…'
  try{
   const data=await transcribe(n,$('language').value,controller.signal,s=>status.textContent=s)
   if(controller.signal.aborted)throw Error('Cancelado')
   if(!data.length)throw Error('Nenhuma fala reconhecida. Adicione um trecho manualmente.')
   container.replaceChildren();data.forEach(append);status.textContent='Confira os '+data.length+' trechos e aplique as correções.'
  }catch(e){status.textContent=e.message}finally{busy=false;controls.forEach(b=>b.disabled=false);$('cancelSub').hidden=true}
 }
 $('applySub').onclick=()=>{
  try{
   const data=validate(rows(),len)
   own();checkpoint();n.captions=data;player.pause();modal.close();render();toast(data.length?'Legendas aplicadas. Confira na prévia.':'Legendas removidas.')
  }catch(e){alert(e.message)}
 }
 modal.addEventListener('close',()=>{player.pause();player.removeAttribute('src');player.load()},{once:true})
}
function own(){
 if(p.demo){newBranch();p.id=uid();p.demo=false;p.name='Meu projeto';undo=[];redo=[]}
}
function switchTo(i){
 if(busy)return
 checkpoint();activate(p,i);sel=0;detail=false;modal.close();render();fit()
}
function branches(){
 if(busy)return
 const routes=p.routes||[]
 show('Ramificações','<p>Prévia e exportação usam a saída ativa. Blocos em comum compartilham alterações. Cada saída tem seus próprios ajustes de projeto.</p><label>Saída ativa<input type="text" id="routeTitle" class="full" maxlength="36" value="'+esc(p.label||'Principal')+'"></label><button class="full outline" id="renameRoute">Renomear saída</button>'+
 routes.map((r,i)=>'<button class="record full" data-path="'+i+'"><b>'+esc(r.label)+'</b><small>'+r.cfg.ratio+' · '+r.list.length+' blocos</small></button>').join('')+
 (p.list.length?'<p>Compartilhar até o bloco</p><select class="full" id="base">'+p.list.map((n,i)=>'<option value="'+i+'" '+(sel===i?'selected':'')+'>'+num(i+1)+' · '+esc(n.name)+'</option>').join('')+'</select><input type="text" class="full" id="newLabel" maxlength="36" placeholder="Nome da nova saída" value="Saída '+(routes.length+2)+'"><button id="fork" class="green full">Criar ramificação</button>':'')+
 (routes.length?'<button id="dropRoute" class="full danger">Remover saída ativa</button>':''))
 function name(input){
  const val=$(input).value.trim()
  if(!val||routes.some(r=>r.label===val)||(input==='newLabel'&&val===(p.label||'Principal'))){alert('Escolha um nome único para a saída.');return}
  return val
 }
 $('renameRoute').onclick=()=>{let v=name('routeTitle');if(v){own();checkpoint();p.label=v;render();branches()}}
 modal.querySelectorAll('[data-path]').forEach(b=>b.onclick=()=>switchTo(+b.dataset.path))
 if($('fork'))$('fork').onclick=()=>{
  let v=name('newLabel');if(!v)return
  own();checkpoint();fork(p,+$('base').value,v);sel=p.list.length-1;detail=false;modal.close();render();fit();toast('Saída criada. Adicione mídias ou altere o formato em Projeto.')
 }
 if($('dropRoute'))$('dropRoute').onclick=()=>{
  if(!confirm('Remover esta saída e seus blocos exclusivos?'))return
  checkpoint();Object.assign(p,routes.shift());sel=0;detail=false;modal.close();render();fit()
 }
}
function drawBranches(){
 const root=$('lines')
 if(!root)return
 const counts=new Map()
 for(const [i,r] of (p.routes||[]).entries()){
  let j=0
  while(j<p.list.length&&p.list[j]===r.list[j])j++
  if(!j)continue
  let a=p.list[j-1],level=counts.get(a)||0;counts.set(a,level+1)
  const dest={x:a.x+265,y:a.y+half()+40+level*46}
  root.insertAdjacentHTML('beforeend',edge(a,dest,-2).replaceAll('#87eac1','#98a6cc'))
  let b=document.createElement('button');b.className='jump';b.style.left=dest.x+'px';b.style.top=dest.y+half()+'px'
  b.title='Abrir '+r.label;b.textContent='↗ '+r.label+' · '+r.cfg.ratio;b.onclick=()=>switchTo(i);root.append(b)
 }
}
function models(){
 if(busy)return
 show('Fluxos reutilizáveis','<p>Salve a estrutura e os ajustes neste navegador. Vídeos, imagens, nomes de arquivos, pausas manuais e legendas ficam fora do modelo.</p><input class="full" type="text" id="flowName" maxlength="48" placeholder="Nome do fluxo" aria-label="Nome do fluxo"><button class="full green" id="storeFlow">Salvar fluxo atual</button><div id="models"></div>')
 $('storeFlow').disabled=!p.list.length
 $('storeFlow').onclick=()=>{
  const title=$('flowName').value.trim()
  if(!title)return $('flowName').focus()
  try{localStorage.setItem('fio.flow.'+uid(),JSON.stringify(template(p,title,defaults)));models()}
  catch{alert('Não foi possível salvar. Verifique o espaço disponível.')}
 }
 try{
 for(const key of Object.keys(localStorage).filter(k=>k.startsWith('fio.flow.'))){
  const t=JSON.parse(localStorage.getItem(key))
  const row=document.createElement('div');row.className='row'
  row.innerHTML='<button class="record full"><b>'+esc(t.title)+'</b><small>Usar · '+t.slots.length+' entradas</small></button><button title="Excluir modelo">'+ic('trash-2')+'</button>'
  row.firstChild.onclick=()=>fillModel(t)
  row.lastChild.onclick=()=>{if(confirm('Excluir o modelo '+t.title+'?')){localStorage.removeItem(key);models()}}
  $('models').append(row)
 }
 icons()
 }catch{toast('Erro ao acessar os modelos locais.')}
}
function fillModel(t){
 show(t.title,'<p>Escolha novas mídias para criar um projeto independente. A ordem abaixo segue a primeira aparição de cada arquivo.</p>'+t.slots.map((kind,i)=>'<label class="slot">'+num(i+1)+' · '+(kind==='text'?'Texto da Ana':kind==='image'?'Imagem':'Vídeo')+(kind==='text'?'<textarea maxlength="3000" rows="4" placeholder="Texto da narração"></textarea>':'<input type="file" accept="'+kind+'/*">')+'</label>').join('')+'<p id="issue" role="status"></p><button class="green full" id="useFlow">Criar projeto</button><button class="full" id="returnFlow">Voltar</button>')
 $('returnFlow').onclick=()=>{if(!busy)models()}
 $('useFlow').onclick=async()=>{
  if(busy)return
  const fields=[...modal.querySelectorAll('.slot input,.slot textarea')],files=fields.map(i=>i.files?i.files[0]:i.value.trim())
  let idx=files.findIndex((f,i)=>t.slots[i]==='text'?!f:!f?.type.startsWith(t.slots[i]+'/'))
  if(idx>=0){$('issue').textContent='Confira a entrada '+num(idx+1);fields[idx].focus();return}
  busy=true
  try{
   await flush();if(pending)throw Error('Salve o projeto atual antes de continuar.')
   const assets=[]
   for(const [i,f] of files.entries()){
    $('issue').textContent='Lendo '+num(i+1)+' de '+files.length
    try{assets.push(typeof f==='string'?await voiced(f,new AbortController().signal,msg=>$('issue').textContent=msg):await media(f))}catch{throw Error('Erro na entrada '+num(i+1)+'. Escolha outra mídia.')}
   }
   p={...fresh(),...instantiate(t,assets)};ana=t.slots.includes('text');newBranch();undo=[];redo=[];sel=0;detail=false;dirty();modal.close();render();fit()
  }catch(e){$('issue').textContent=e.message}finally{busy=false;releaseOld()}
 }
}
function backupControls(){
 $('backup').onclick=()=>{
 try{let data=archive(p),a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=p.name+'.fio';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
 catch{alert('Não foi possível criar a cópia.')}
 }
 $('loadBackup').onclick=()=>$('portable').click()
 $('portable').onchange=loadPortable
}
async function loadPortable(e){
 let file=e.target.files[0];if(!file||busy)return
 busy=true
 try{await flush();if(pending)throw Error()
 let v=await unpack(file,media,defaults,f=>musicAsset(f,audio))
 newBranch();undo=[];redo=[];sel=0;detail=false;p=v;ana=p.list.some(n=>n.a.voice);dirty();modal.close();render();fit()
 }catch{alert('Não foi possível abrir esta cópia. O projeto foi mantido.')}
 finally{busy=false;releaseOld()}
 }
 storagePanel()
$('project').onclick=async()=>{
 if(busy)return toast('Aguarde a leitura das mídias.')
 show('Projeto','<input id="title" type="text" class="full" maxlength="48" aria-label="Nome do projeto" value="'+esc(p.name)+'"><button id="save" class="full green">Salvar neste navegador</button><button id="duplicate" class="full outline">Salvar uma cópia</button><button id="modelsBtn" class="full outline">Fluxos reutilizáveis</button><button id="new" class="full outline">Novo projeto</button><details><summary>Backup e armazenamento</summary><button class="full outline" id="backup">Baixar cópia com mídias (.fio)</button><button class="full outline" id="loadBackup">Abrir cópia .fio</button><input id="portable" type="file" accept=".fio" hidden><p id="disk"></p></details><button class="full outline" id="allProjects">Meus projetos</button>')
 $('title').onchange=()=>{checkpoint();p.name=$('title').value.trim()||'Sem título';$('name').textContent=p.name}
 $('modelsBtn').onclick=models;$('new').onclick=start;$('allProjects').onclick=offer
 $('save').onclick=()=>saveProject(false);$('duplicate').onclick=()=>saveProject(true)
 backupControls()
}
function segment(n,t){for(let [a,b] of n.spans){if(t<b-a)return a+t;t-=b-a}return n.spans.at(-1)[1]-.001}
function size(canvas,res=720){let r=cfg().ratio;canvas.width=r==='16:9'?res*16/9:res;canvas.height=r==='9:16'?res*16/9:res}
function draw(canvas,source,t,n){let g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,c=cfg()
picture(g,source,t,n.len,w,h,c)
if(n.captions?.length)paintCue(g,n.captions,segment(n,t),w,h,c)
}
function blocked(list){
 const bad=list.filter(n=>n.a.failed&&!n.mute)
 if(!bad.length)return false
 show('Falha na leitura do áudio','<p>Estes blocos podem perder o som. Tente ler novamente ou escolha silenciar cada bloco antes de continuar.</p><div id="issues"></div>')
 for(let n of bad){
 let b=document.createElement('button');b.className='full outline';b.textContent='Revisar '+num(p.list.indexOf(n)+1)+' · '+n.name;b.onclick=()=>{modal.close();select(p.list.indexOf(n),true)};$('issues').append(b)
 }
 return true
}
// Both paths sample the same source timestamps after cuts. Do not substitute
// a stale HTML video frame if a requested timestamp cannot be decoded.
async function* pictures(n,start,frames){
 const v=n.cover||n.a
 if(v.img||v.voice){for(let j=0;j<frames;j++)yield v.el;return}
 const input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(v.file)})
 try{
  const track=await input.getPrimaryVideoTrack()
  if(!track||!await track.canDecode())throw Error('Vídeo incompatível · '+n.name)
  const first=await track.getFirstTimestamp(),width=await track.getDisplayWidth()
  const sink=new M.CanvasSink(track,{poolSize:3,width:Math.min(1920,width)})
  function* times(){for(let j=0;j<frames;j++)yield Math.max(first,segment(n,Math.max(0,start+(j+.5)/24)))}
  let count=0
  for await(const picture of sink.canvasesAtTimestamps(times())){
   if(!picture)throw Error('Quadro ausente em '+n.name+' · '+(start+count/24).toFixed(2)+' s')
   count++;yield picture.canvas
  }
  if(count!==frames)throw Error('Vídeo incompleto · '+n.name)
 }finally{input.dispose()}
}
async function preview(list=p.list){
 if(busy||blocked(list))return
 audio().resume()
 const duration=list.reduce((s,n)=>s+n.len,0),sources=new Set()
 let run=true,raf,stream,seq,generation=0,last=0
 show(list.length===1?list[0].name:'Prévia do projeto','<canvas id="screen"></canvas><div class="row"><button id="toggle" aria-label="Pausar">'+ic('pause')+'</button><input type="range" id="seek" aria-label="Posição" min="0" max="'+duration+'" step=".001" value="0"><small id="clock"></small></div>','player')
 await loadFont(cfg())
 if(!modal.open||!$('screen'))return
 const canvas=$('screen'),seek=$('seek'),btn=$('toggle'),clock=$('clock')
 size(canvas);canvas.style.width='min(78vw,'+(canvas.width/canvas.height*66)+'vh)'
 function halt(){
  generation++;cancelAnimationFrame(raf)
  for(let node of sources){node.stop();node.disconnect()}
  sources.clear()
  stream?.return().catch(()=>{});stream=null;seq?.return().catch(()=>{});seq=null
 }
 stop=halt
 function controls(){btn.innerHTML=ic(run?'pause':'play');btn.setAttribute('aria-label',run?'Pausar':'Reproduzir');icons()}
 function fail(e,id){if(id!==generation)return;halt();run=false;controls();clock.textContent='Falha na prévia';canvas.title=e.message;let msg=$('previewError')||document.createElement('p');msg.id='previewError';msg.textContent=e.message;modal.append(msg)}
 function start(t){halt();last=t;const id=generation;play(t,id).catch(e=>fail(e,id))}
 async function play(t,id){
  $('previewError')?.remove()
  let local=t,n=list.at(-1)
  for(let item of list){n=item;if(local<item.len)break;local-=item.len}
  const base=t-local,frames=Math.max(1,Math.ceil((n.len-local)*24-1e-8))
  // A single-block preview must start at its position in the full music bed.
  // Raw pause review uses a temporary block and should stay isolated.
  const index=p.list.indexOf(n)
  const bed=index<0?null:{
   music:p.music,total:total(),
   base:list===p.list?base:p.list.slice(0,index).reduce((s,v)=>s+v.len,0)
  }
  const video=seq=pictures(n,local,frames),sound=stream=chunks(n,cfg(),audio,local,bed)
  const [initial,initialSound]=await Promise.all([video.next(),run?sound.next():Promise.resolve({})])
  if(id!==generation)return
  draw(canvas,initial.value,local,n)
  function update(value){last=value;seek.value=value;clock.textContent=time(value)+' / '+time(duration)+'.'+Math.floor(duration*10)%10}
  update(t)
  if(!run)return
  const at=ctx.currentTime+.025
  let until=at,ready=0,frame=0,front=0,buffer=new Map()
  async function pump(){
   let buf=initialSound.value
   while(buf&&id===generation){
    if(until<ctx.currentTime-.03){start(last);return}
    const node=ctx.createBufferSource();node.buffer=buf;node.connect(ctx.destination);sources.add(node)
    node.onended=()=>{sources.delete(node);node.disconnect()}
    node.start(until);until+=buf.duration
    while(id===generation&&until>ctx.currentTime+1)await new Promise(ok=>setTimeout(ok,60))
    if(id!==generation)return
    buf=(await sound.next()).value
   }
  }
  function decode(){
   if(front>=frames-1||front-frame>=2||ready||id!==generation)return
   ready=1;video.next().then(r=>{if(id!==generation)return;ready=0;if(r.done)throw Error('Quadro ausente');buffer.set(++front,r.value);decode()}).catch(e=>fail(e,id))
  }
  pump().catch(e=>fail(e,id));decode()
  function tick(){
   if(id!==generation)return
   let dt=Math.max(0,ctx.currentTime-at),cur=local+dt
   if(cur>=n.len){
    const next=base+n.len
    if(next>=duration-.00001){run=false;controls();halt();update(duration);last=0}
    else start(next+1e-7)
    return
   }
   let desired=Math.min(frames-1,Math.floor(dt*24))
   if(desired>front+1){start(t+dt);return}
   while(frame<desired&&buffer.has(frame+1)){
    frame++;draw(canvas,buffer.get(frame),local+frame/24,n);buffer.delete(frame)
   }
   decode();update(t+dt);raf=requestAnimationFrame(tick)
  }
  tick()
 }
 btn.onclick=()=>{run=!run;controls();start(last)}
 seek.oninput=()=>start(Math.max(0,Math.min(+seek.value,duration-.001)));start(0)
}
for(let id of ['wide','preview','play'])$(id).onclick=()=>preview()
import {registerAacEncoder} from '@mediabunny/aac-encoder'
globalThis[Symbol.for('@mediabunny/aac-encoder:workerUrl')]=new URL('aac.worker.js',document.baseURI).href
let aacReady=false
async function formats(){
 let valid=[],canvas=document.createElement('canvas');size(canvas)
 const options={width:canvas.width,height:canvas.height,bitrate:4000000},soundOpts={sampleRate:48000,numberOfChannels:2,bitrate:128000}
 if(!aacReady&&!await M.canEncodeAudio('aac',soundOpts).catch(()=>false)){registerAacEncoder();aacReady=true}
 for(let [ext,vc,ac] of [['mp4','avc','aac'],['webm','vp9','opus'],['webm','vp8','opus']]){
 try{if(!valid.some(v=>v.ext===ext)&&await M.canEncodeVideo(vc,options)&&await M.canEncodeAudio(ac,soundOpts))valid.push({ext,vc,ac})}catch{}}
 return valid
}
async function showFormats(){
 let el=$('available')
 if(!el)return
 let choices=await formats()
 el.textContent=choices.length?'Exportação em '+choices.map(v=>v.ext.toUpperCase()).join(' e '):'Sem formato compatível'
}
$('export').onclick=async()=>{
if(busy||blocked(p.list))return
show('Exportar vídeo','<p id="compat">Verificando os formatos disponíveis…</p><div id="formats"></div>')
let valid=await formats()
if(!$('compat'))return
$('compat').textContent=valid.length?'HD • '+cfg().ratio+' • 24 fps • '+total().toFixed(2)+' s. O processamento é local. Mantenha a aba aberta.':'Este navegador não oferece os codificadores necessários. Tente o Chrome atualizado no computador.'
for(let v of valid){let b=document.createElement('button');b.className='green full';b.textContent='Exportar '+v.ext.toUpperCase();b.onclick=()=>encode(v);$('formats').append(b)}}
async function encode({ext,vc,ac}){
if(blocked(p.list))return
let output,dest,cancel=false,meter=new Meter(48000)
modal.innerHTML='<h2>Exportando '+ext.toUpperCase()+'</h2><progress max="1" value="0"></progress><p id="status">Preparando…</p><button id="cancel" class="outline full">Cancelar</button>'
let progress=modal.querySelector('progress'),status=$('status');stop=()=>{cancel=true};$('cancel').onclick=()=>modal.close()
try{
await loadFont(cfg())
let canvas=document.createElement('canvas');size(canvas)
dest=await destination(total());output=new M.Output({format:ext==='mp4'?new M.Mp4OutputFormat({fastStart:total()>30?false:'in-memory'}):new M.WebMOutputFormat(),target:dest.target})
let vs=new M.CanvasSource(canvas,{codec:vc,bitrate:4000000}),as=new M.AudioBufferSource({codec:ac,bitrate:128000})
output.addVideoTrack(vs,{frameRate:24});output.addAudioTrack(as);await output.start()
let base=0,frame=0,duration=total(),poster=''
const posterFrame=Math.min(18,Math.floor(duration*8))
for(let n of p.list){
if(cancel)throw Error()
status.textContent='Processando '+n.name
let audioSeq=chunks(n,cfg(),audio,0,{music:p.music,base,total:duration}),stopFrame=Math.round((base+n.len)*24)
const seq=pictures(n,frame/24-base,stopFrame-frame)
try{
let audioTime=0
async function feedAudio(){
 let {value,done}=await audioSeq.next()
 if(done)return false
 meter.push([value.getChannelData(0),value.getChannelData(1)]);await as.add(value);audioTime+=value.duration;return true
}
for(;frame<stopFrame;frame++){
if(cancel)throw Error()
if(frame/24-base>=audioTime-.04)await feedAudio()
let im=(await seq.next()).value
if(!im)throw Error('Falha ao obter quadro · '+n.name)
draw(canvas,im,Math.max(0,frame/24-base),n)
if(frame===posterFrame){
 try{
 const c=document.createElement('canvas');c.width=480;c.height=Math.round(480*canvas.height/canvas.width)
 c.getContext('2d').drawImage(canvas,0,0,c.width,c.height)
 poster=c.toDataURL('image/jpeg',.85)
 }catch{}
}
await vs.add(frame/24,1/24)
if(frame%5===0){progress.value=frame/24/duration;status.textContent=n.name+' • '+Math.round(progress.value*100)+'%';await new Promise(ok=>setTimeout(ok,0))}}
while(await feedAudio()){}
}finally{await audioSeq.return();await seq.return()}
base+=n.len}
vs.close();as.close();await output.finalize();if(cancel){await dest.release();return}
let blob=await dest.blob('video/'+ext),url=URL.createObjectURL(blob)
let cleanup=()=>{}
stop=()=>{cleanup();setTimeout(()=>{URL.revokeObjectURL(url);dest.release()},60000)}
const download=()=>{let a=document.createElement('a');a.href=url;a.download=p.name+(p.label?'-'+p.label:'')+'.'+ext;a.click()}
try{
 const levels=meterLabel(meter.finish()).replace('Fonte estéreo','Antes da codificação')
 cleanup=studio(modal,{project:p,url,ext,poster,size:(blob.size/1048576).toFixed(2),levels,download,save:post=>{p.post=post;changed()}})
}catch{
 modal.className=''
 modal.innerHTML='<h2>Vídeo pronto</h2><p>A revisão local está indisponível. Seu vídeo foi exportado.</p><button id="download" class="green full">Baixar vídeo</button><button class="full" id="done">Fechar</button>'
 $('download').onclick=download;$('done').onclick=()=>modal.close()
}
}catch(e){if(output?.state==='started')await output.cancel().catch(()=>{});await dest?.release();if(!cancel){status.textContent='Falha ao exportar. '+e.message;$('cancel').textContent='Fechar'}}}
document.onkeydown=e=>{if(e.key==='Escape'&&linking)clearConnection();if(modal.open||e.target.matches('input,select,button'))return;if(e.code==='Space'){e.preventDefault();if(p.list.length)preview()}if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();$('undo').click()}}
icons();dirty(false)
async function init(){
let files=await Promise.all(['0.webm','1.jpg','2.webm'].map(async (path,i)=>{let blob=await (await fetch(path)).blob();return new File([blob],['Costa aérea.webm','Pôr do sol.jpg','Na onda.webm'][i],{type:i===1?'image/jpeg':'video/webm'})}))
if(!p.list.length&&p.demo)await add(files,true);if(!p.list.length)render()
}
init().catch(()=>render()).then(()=>{if(p.demo&&!modal.open)offer()})
