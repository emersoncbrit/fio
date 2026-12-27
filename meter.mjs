// K-weighting for the decoded sample rate, then 400 ms windows at 100 ms intervals.
function stage(rate,shelf){
 const k=Math.tan(Math.PI*(shelf?1681.974450955533:38.13547087602444)/rate)
 const q=shelf?.7071752369554196:.5003270373238773
 const d=1+k/q+k*k,h=10**(3.999843853973347/20),m=h**.4996667741545416
 const b0=shelf?(h+m*k/q+k*k)/d:1,b1=shelf?2*(k*k-h)/d:-2,b2=shelf?(h-m*k/q+k*k)/d:1
 const a1=2*(k*k-1)/d,a2=(1-k/q+k*k)/d
 let x1=0,x2=0
 return x=>{const y=b0*x+x1;x1=b1*x-a1*y+x2;x2=b2*x-a2*y;return y}
}
const phases=[.25,.5,.75].map(t=>{
 const weights=Array.from({length:16},(_,i)=>{
 let x=(i-7-t)*Math.PI;return Math.sin(x)/x*Math.sin(x/8)/(x/8)
 })
 const norm=weights.reduce((a,b)=>a+b,0)
 return weights.map(w=>w/norm)
})
function channel(rate){
 const high=stage(rate,true),low=stage(rate,false),ring=new Float64Array(32)
 let pos=0,peak=0
 return {
  sample(x){
   ring[pos]=ring[pos+16]=x;pos=(pos+1)&15;peak=Math.max(peak,Math.abs(x))
   for(let p=0;p<3;p++){
    const weights=phases[p];let y=0
    for(let j=0;j<16;j++)y+=ring[pos+j]*weights[j]
    peak=Math.max(peak,Math.abs(y))
   }
   return low(high(x))
  },
  peak:()=>peak
 }
}
export const db=v=>v>0?20*Math.log10(v):-Infinity
export function loudness(windows){
 const blocks=[]
 let sum=0
 for(let i=0;i<windows.length;i++){
  sum+=windows[i]||0
  if(i>=20)sum-=windows[i-20]||0
  if(i>=19&&(i-19)%5===0)blocks.push(sum/20)
 }
 if(!blocks.length&&windows.length)blocks.push(sum/windows.length)
 const meanAbove=threshold=>{
  let total=0,n=0
  for(let e of blocks)if(e>threshold){total+=e;n++}
  return n?total/n:0
 }
 const floor=10**((-70+.691)/10),abs=meanAbove(floor)
 return abs?-.691+10*Math.log10(meanAbove(Math.max(floor,abs/10))):-Infinity
}
export class Meter{
 constructor(rate){this.rate=rate;this.channels=[channel(rate),channel(rate)];this.energy=[];this.samples=0}
 push(pair,time=this.samples/this.rate){
  const step=this.rate/50,base=Math.round(time*this.rate)
  for(let c=0;c<2;c++){
   let a=pair[c],filter=this.channels[c]
   for(let j=0;j<a.length;j++){
    let k=Math.floor((base+j)/step),v=filter.sample(a[j])
    if(k>=0)this.energy[k]=(this.energy[k]||0)+v*v/step
   }
  }
  this.samples+=pair[0].length
 }
 finish(){
  for(let ch of this.channels)for(let i=0;i<16;i++)ch.sample(0)
  return {peak:Math.max(...this.channels.map(ch=>ch.peak())),lufs:loudness(this.energy)}
 }
}
export function gainFor(n,c){
 if(!c.level||!n.a.buf)return 1
 let {peak,lufs,energy}=n.a.buf
 if(n.removed>0&&energy){
  let kept=[]
  for(let [a,b] of n.spans)for(let i=Math.round(a*50);i<Math.round(b*50);i++)kept.push(energy[i]||0)
  lufs=loudness(kept)
 }
 return Number.isFinite(lufs)?Math.min(16,10**((c.vol-lufs)/20),10**(-2/20)/Math.max(peak,1e-9)):1
}
