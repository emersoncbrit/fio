import * as ort from './ort.wasm.min.mjs'
import {createPiperPhonemize} from './ana/piper_phonemize.js'
import {spokenPT} from './pronuncia.mjs'
const rate=22050
export function phrases(input){
 const result=[]
 const parts=input.trim().split(/\n+|(?<!\b(?:Dr|Dra|Sr|Sra)\.)(?<=[.!?…])\s+/iu)
 for(let sentence of parts){
  sentence=sentence.trim().replace(/\s+/g,' ')
  while(sentence.length>82){
   const split=[...sentence.slice(0,83).matchAll(/[,;:]\s/g)].at(-1)?.index
   const i=split>=34?split+1:sentence.lastIndexOf(' ',82)
   if(i<=0)throw Error('Separe as palavras muito longas em trechos menores.')
   result.push(sentence.slice(0,i));sentence=sentence.slice(i).trim()
  }
  if(sentence)result.push(sentence)
 }
 if(!result.length||result.some(t=>!/[\p{L}\p{N}]/u.test(t)))throw Error('Escreva pelo menos uma palavra por trecho.')
 if(input.length>3000||result.length>100)throw Error('Divida o texto em blocos menores de até 3.000 caracteres e 100 trechos.')
 return result
}
export async function prepare(read){
 ort.env.wasm.numThreads=1
 ort.env.wasm.wasmBinary=await read('speech/ort-wasm-simd-threaded.wasm')
 const data=await new Blob([await read('ana/piper-data.00'),await read('ana/piper-data.01')]).arrayBuffer()
 const map=JSON.parse(new TextDecoder().decode(await read('ana/helena.onnx.json'))).phoneme_id_map
 // Normalize the legacy phonemizer's open vowel for Helena.
 let ids
 const phonemes=await createPiperPhonemize({
  getPreloadedPackage:()=>data,wasmBinary:new Uint8Array(await read('ana/piper_phonemize.wasm')),
  print:line=>{ids.push(...JSON.parse(line).phoneme_ids.map(id=>id===map['æ'][0]?map['ɐ'][0]:id))}
 })
 const bytes=new Uint8Array(63516051)
 let length=0
 for(const id of ['00','01','02','03','04','05']){
  const piece=new Uint8Array(await read('ana/helena.'+id))
  bytes.set(piece,length);length+=piece.length
 }
 const model=await ort.InferenceSession.create(bytes.subarray(0,length),{executionProviders:['wasm']})
 return async (text,entries=[])=>{
  ids=[]
  phonemes.callMain(['-l','pt-br','--input',JSON.stringify([{text:spokenPT(text,entries)}]),'--espeak_data','/espeak-ng-data'])
  if(!ids.length||ids.length>1400)throw Error('Não foi possível pronunciar este trecho. Escreva números e siglas por extenso.')
  const {output}=await model.run({input:new ort.Tensor('int64',ids,[1,ids.length]),input_lengths:new ort.Tensor('int64',[ids.length],[1]),scales:new ort.Tensor('float32',[.5,1.04,.54],[3])})
  if(!output?.data.length)throw Error('Falha ao gerar voz.')
  return output.data
 }
}
export async function narrate(lines,speak,progress){
 const cues=[],parts=[]
 let pos=0,peak=0
 for(const text of lines){
  progress(cues.length+1,lines.length)
  const pcm=await speak(text)
  let a=0,b=pcm.length
  while(a<b&&Math.abs(pcm[a])<.001)a++
  while(b>a&&Math.abs(pcm[b-1])<.001)b--
  if(a>=b)throw Error('Trecho sem áudio. Ajuste o texto e tente novamente.')
  a=Math.max(0,a-1450);b=Math.min(pcm.length,b+2500)
  const samples=pcm.slice(a,b)
  for(let i=0;i<samples.length;i++){
   samples[i]*=Math.min(1,i/100,(samples.length-1-i)/100)
   peak=Math.max(peak,Math.abs(samples[i]))
  }
  parts.push({pos,samples})
  const start=pos/rate
  pos+=samples.length
  cues.push({text,start,end:pos/rate})
  if(cues.length<lines.length)pos+=Math.round(rate*(/[.!?…]$/.test(text)?.19:.07))
  if(pos>rate*600)throw Error('Divida o texto em blocos de até dez minutos.')
 }
 if(!Number.isFinite(peak)||peak===0)throw Error('Não foi possível normalizar o áudio.')
 const wav=new ArrayBuffer(44+pos*2),view=new DataView(wav)
 function tag(i,s){for(const ch of s)view.setUint8(i++,ch.charCodeAt(0))}
 const u32=(i,x)=>view.setUint32(i,x,true),u16=(i,x)=>view.setUint16(i,x,true)
 tag(0,'RIFF');u32(4,36+pos*2);tag(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,1);u32(24,rate);u32(28,2*rate);u16(32,2);u16(34,16);tag(36,'data');u32(40,pos*2)
 for(const {pos,samples} of parts)for(let i=0;i<samples.length;i++)view.setInt16(44+2*(pos+i),Math.round(samples[i]*29000/peak),true)
 return {wav,cues}
}
