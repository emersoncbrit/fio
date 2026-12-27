// The worker stays warm between consecutive blocks, then gives back model memory.
let worker,retire
function dispose(){worker?.terminate();worker=null;clearTimeout(retire)}
export function generate(text,signal,report,pronunciation=""){
 return new Promise((resolve,reject)=>{
  clearTimeout(retire)
  worker??=new Worker('ana-worker.js',{type:'module'})
  const abort=()=>fail('Geração cancelada.')
  const timeout=setTimeout(()=>fail('Tempo esgotado. Tente usar um texto menor.'),240000)
  function clear(){clearTimeout(timeout);signal.removeEventListener('abort',abort);worker.onerror=worker.onmessage=null}
  function fail(msg){clear();dispose();reject(Error(msg))}
  signal.addEventListener('abort',abort,{once:true})
  worker.onerror=()=>fail('Não foi possível carregar a Ana neste navegador. Tente novamente no Chrome atualizado.')
  worker.onmessage=({data})=>{
   if(data.status)return report(data.status)
   if(data.error)return fail(data.error)
   clear();retire=setTimeout(dispose,90000)
   resolve({file:new File([data.wav],'Ana.wav',{type:'audio/wav'}),captions:data.cues})
  }
  worker.postMessage({text,pronunciation})
 })
}
export function backdrop(){
 const canvas=document.createElement('canvas')
 canvas.width=1280;canvas.height=720
 const g=canvas.getContext('2d'),gradient=g.createRadialGradient(640,250,0,640,300,740)
 gradient.addColorStop(0,'#20433f');gradient.addColorStop(1,'#0b1117')
 g.fillStyle=gradient;g.fillRect(0,0,1280,720)
 g.fillStyle='#99f4ce'
 for(let i=-20;i<=20;i++){
  const h=6+Math.exp(-i*i/130)*(35+100*Math.cos(i*.53)**2)
  g.beginPath();g.roundRect(637+i*12,333-h/2,6,h,3);g.fill()
 }
 return canvas
}
