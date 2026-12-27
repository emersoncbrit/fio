// 20 ms analysis windows. Keep positions in integer milliseconds for decisions.
export function analyzeBlock(n,c){
 const a=n.a,d=n.cover&&a.buf?a.buf.duration:n.duration
 const peaks=a.peaks
 const threshold=n.sensitivity??c.threshold
 const protect=n.protect??c.protect??true
 const limit=10**((protect?Math.min(-62,threshold):threshold)/20)
 const active=i=>peaks[i]>=limit||(a.maxima?.[i]||0)>=limit*4
 const kept=new Set(n.kept||[])
 const spans=[],cuts=[]
 let cursor=0,quiet=-1
 if(!a.img&&n.cut&&c.cut&&peaks.some((_,i)=>active(i))){
  for(let i=0;i<=peaks.length;i++){
   if(i<peaks.length&&!active(i)){if(quiet<0)quiet=i;continue}
   if(quiet<0)continue
   const begin=quiet*20,end=Math.min(i*20,Math.round(d*1000))
   quiet=-1
   if(end-begin<c.pause)continue
   const left=begin===0?0:(begin+100)/1000
   const right=end>=Math.round(d*1000)?d:(end-100)/1000
   if(right<=left||right>d||left<cursor)continue
   const id=begin+'-'+end
   cuts.push({left,right,id,kept:kept.has(id)})
   if(kept.has(id))continue
   if(left>cursor)spans.push([cursor,left])
   cursor=right
  }
 }
 if(cursor<d)spans.push([cursor,d])
 if(!spans.length){spans.push([0,d]);cuts.length=0}
 n.cuts=cuts;n.spans=spans;n.len=spans.reduce((t,[s,e])=>t+(e-s),0)
 n.removed=Math.max(0,d-n.len);n.sourceLength=d
}
