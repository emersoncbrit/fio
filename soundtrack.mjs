import {stereo} from './mix.mjs'
const rate=48000
export const sounds=['Nenhum','Pop','Sopro','Sino','Clique','Impacto','Subida']
export function soundSettings(n){
 const clamp=(v,f,max)=>Number.isFinite(v)?Math.max(0,Math.min(max,v)):f
 return {sfx:sounds.includes(n.sfx)?n.sfx:'Nenhum',sfxGain:clamp(n.sfxGain,45,100),sfxAt:clamp(n.sfxAt,0,86400)}
}
// Deterministic samples ensure seeking and export produce the same accent.
const bank=new Map()
export function samples(name){
 if(bank.has(name))return bank.get(name)
 const data=new Float32Array(rate),tau=2*Math.PI
 let seed=9,noise=0
 for(let i=0;i<rate;i++){
  const t=i/rate
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  noise=.81*noise+.19*(seed/2147483648-1)
  let v=0
  switch(name){
   case 'Pop':v=Math.sin(tau*(230*t+1600*t*t))*Math.exp(-22*t);break
   case 'Sopro':v=noise*2*Math.exp(-70*(t-.24)**2);break
   case 'Sino':v=(.7*Math.sin(tau*880*t)+.3*Math.sin(tau*1320*t))*Math.exp(-5*t);break
   case 'Clique':v=(noise+Math.sin(tau*1950*t))*Math.exp(-105*t);break
   case 'Impacto':v=(Math.sin(tau*(52*t+3*(1-Math.exp(-35*t))))+.5*noise)*Math.exp(-8*t);break
   case 'Subida':v=Math.sin(tau*(180*t+450*t*t))*Math.sin(Math.PI*t)**2*.55
  }
  data[i]=v*Math.min(1,i/95,(rate-1-i)/480)
 }
 bank.set(name,data);return data
}
let lastFile,lastPair
export async function decodeMusic(file,ctx){
 if(file===lastFile&&lastPair)return lastPair
 if(!file?.size||file.size>100*1024*1024)throw Error('Escolha uma música de até 100 MB.')
 const b=await ctx.decodeAudioData(await file.arrayBuffer())
 if(b.sampleRate!==rate||b.length<480)throw Error('Faixa inválida ou curta demais.')
 const pair=stereo(b)
 lastFile=file;lastPair=pair
 return pair
}
export function mixBed(out,n,local,base,total,music,pair,level){
 const fx=soundSettings(n),effect=fx.sfx==='Nenhum'?null:samples(fx.sfx)
 const start=Math.round(fx.sfxAt*rate),end=Math.round(n.len*rate)
 const duration=Math.round(total*rate),first=Math.round(base*rate)+local
 const volume=(music?.volume??15)/100,cap=level?10**(-1.5/20):1
 if(!effect&&(!pair||!volume))return
 for(let ch=0;ch<2;ch++){
  const dst=out.getChannelData(ch),track=pair?.[ch]
  for(let i=0;i<dst.length;i++){
   const pos=first+i,k=local+i-start
   let v=dst[i]
   if(track&&volume&&(music.loop||pos<track.length)){
    const j=pos%track.length
    const fade=Math.max(0,Math.min(1,j/240,(track.length-j-1)/240,pos/2400,(duration-pos-1)/12000))
    v+=track[j]*volume*fade
   }
   if(effect&&k>=0&&k<effect.length)v+=effect[k]*fx.sfxGain/100*Math.min(1,(end-local-i-1)/240)
   dst[i]=Math.max(-cap,Math.min(cap,v))
  }
 }
}
