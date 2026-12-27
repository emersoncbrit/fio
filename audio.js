import {mixBed,decodeMusic} from './soundtrack.mjs'
import {Meter,gainFor} from './meter.mjs'
import {stereo} from './mix.mjs'
import * as M from 'mediabunny'
const SR=48000
async function trackOf(file){
 let input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(file)})
 try{
 const track=await input.getPrimaryAudioTrack()
 return {input,sink:track?new M.AudioBufferSink(track):null}
 }catch(e){input.dispose();throw e}
}
function measure(buf,time,peaks,maxima,meter){
 const pair=stereo(buf);meter.push(pair,time)
 const sr=buf.sampleRate,step=Math.round(sr*.02),len=buf.length
 for(let data of pair){
 for(let i=0;i<len;i++){
 let k=Math.floor((i+Math.round(time*sr))/step)
 if(k>=0){peaks[k]=(peaks[k]||0)+data[i]*data[i]/(step*2);maxima[k]=Math.max(maxima[k]||0,Math.abs(data[i]))}
 }
 }
}
export async function scan(file,dur,audio,progress){
 let meter,peaks=[],maxima=[],duration=0,failed=false,large=dur>30||file.size>32*1024*1024
 if(!large){
 try{let b=await audio().decodeAudioData(await file.arrayBuffer());meter=new Meter(b.sampleRate);measure(b,0,peaks,maxima,meter);duration=b.duration}
 catch{let stream;try{stream=await trackOf(file);failed=!!stream.sink}catch{failed=true}finally{stream?.input.dispose()}}
 }else{
 let stream
 try{
 stream=await trackOf(file)
 if(stream.sink){
 let pct=-1
 for await(const {buffer,timestamp} of stream.sink.buffers()){
 meter??=new Meter(buffer.sampleRate);measure(buffer,timestamp,peaks,maxima,meter);duration=Math.max(duration,timestamp+buffer.duration)
 let current=Math.min(100,Math.floor(100*duration/dur))
 if(pct!==current){progress(current);pct=current}
 }
 if(!duration)throw Error()
 }
 }catch{failed=true;duration=0;peaks=[]}finally{stream?.input.dispose()}
 }
 return {maxima:Float32Array.from(maxima),peaks:Float32Array.from(peaks,v=>Math.sqrt(v||0)),buf:duration?{duration,large,...meter.finish(),energy:Float32Array.from(meter.energy,v=>v||0)}:null,failed}
}
export async function* chunks(n,c,audio,offset=0,bed=null){
 const pair=bed?.music?.volume?await decodeMusic(bed.music.asset.file,audio()):null
 const a=n.a,b=a.buf,active=b&&!n.mute
 let stream,full
 const gain=gainFor(n,c)
 let previous=[0,0],filtered=[0,0],alpha=Math.exp(-2*Math.PI*70/SR)
 const end=Math.round(n.len*SR)
 try{
 if(active){
 if(b.large){stream=await trackOf(a.file);if(!stream.sink)throw Error('Faixa ausente')}
 else full=await audio().decodeAudioData(await a.file.arrayBuffer())
 }
 let fullPair=full?stereo(full):null,cursor=0,j=0
 for(let pos=Math.round(offset*SR);pos<end;pos+=SR*2){
 let length=Math.min(SR*2,end-pos),out=new AudioBuffer({numberOfChannels:2,length,sampleRate:SR})
 if(active){
 for(;j<n.spans.length;){
 let [start,finish]=n.spans[j],next=cursor+Math.round((finish-start)*SR)
 if(next<=pos){cursor=next;j++;continue}
 let left=Math.max(pos,cursor),right=Math.min(next,pos+length)
 const from=start+(left-cursor)/SR,to=start+(right-cursor)/SR
 function fill(buffer,ts){
 const pair=buffer===full?fullPair:stereo(buffer)
 const lo=Math.max(left,left+Math.round((ts-from)*SR)),hi=Math.min(right,left+Math.round((ts+buffer.duration-from)*SR))
 for(let ch=0;ch<2;ch++){
 let dst=out.getChannelData(ch),src=pair[ch]
 for(let i=lo;i<hi;i++){
 let idx=Math.max(0,Math.min(src.length-1,Math.round((from-ts+(i-left)/SR)*buffer.sampleRate)))
 let v=src[idx]*gain*Math.min(1,start===0?1:(i-cursor)/480,finish===n.sourceLength?1:(next-i-1)/480)
 dst[i-pos]=v
 }
 }
 }
 if(full)fill(full,0)
 else{
 let seen=false
 for await(let {buffer,timestamp} of stream.sink.buffers(Math.max(0,from-.08),to)){fill(buffer,timestamp);seen=true}
 if(!seen&&to< b.duration-.08)throw Error('Não foi possível ler o áudio de '+n.name)
 }
 if(next>pos+length)break
 cursor=next;j++
 if(cursor===pos+length)break
 }
 if(c.clean)for(let ch=0;ch<2;ch++){
 let data=out.getChannelData(ch)
 for(let i=0;i<data.length;i++){
 let x=data[i];filtered[ch]=alpha*(filtered[ch]+x-previous[ch]);previous[ch]=x;data[i]=filtered[ch]
 }
 }
 const cap=c.level?10**(-1.5/20):1
 for(let k=0;k<2;k++){let dst=out.getChannelData(k)
 for(let i=0;i<length;i++)dst[i]=Math.max(-cap,Math.min(cap,dst[i]))
 }
 }
 if(bed)mixBed(out,n,pos,bed.base,bed.total,bed.music,pair,c.level)
 yield out
 }
 }finally{stream?.input.dispose()}
}
