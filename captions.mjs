export function validate(cues,duration){
 let prev=0
 return cues.map(({start,end,text},i)=>{
  if(!Number.isFinite(start)||!Number.isFinite(end)||start<prev||end<=start||end>duration+.001||typeof text!=='string'||!text.trim()||text.length>130)
   throw Error('Revise a legenda '+(i+1)+'. Use texto, tempos em ordem e sem sobreposição.')
  prev=end
  return {start,end,text:text.trim()}
 })
}
export function splitCues(result,offset,duration){
 const cues=[]
 let last=0
 for(const item of result.chunks?.length?result.chunks:[{timestamp:[0,duration],text:result.text}]){
  const start=Math.max(last,item.timestamp[0]??last),end=Math.min(duration,item.timestamp[1]??duration)
  if(end<=start||!item.text?.trim())continue
  const words=item.text.trim().split(/\s+/).flatMap(w=>w.match(/.{1,40}/gu)),lines=[]
  for(const word of words){
   if(!lines.length||lines.at(-1).length+word.length>45)lines.push(word)
   else lines[lines.length-1]+=' '+word
  }
  // Avoid fragments that flash for a fraction of a second.
  for(let i=lines.length-1;i>0;i--){
   const combined=lines[i-1]+' '+lines[i]
   if(combined.length<=62&&(lines[i].length<15||end-start<lines.length*1.2)){
    lines.splice(i-1,2,combined)
   }
  }
  const total=lines.join('').length
  let consumed=0
  for(const text of lines){
   const a=start+(end-start)*consumed/total
   consumed+=text.length
   const b=start+(end-start)*consumed/total
   const ms=t=>Math.round((offset+t)*1000)/1000
   if(ms(b)>ms(a))cues.push({start:ms(a),end:ms(b),text})
  }
  last=end
 }
 return cues
}
export function captionAt(cues,t){
 let l=0,r=cues.length
 while(l<r){let i=(l+r)>>1;if(cues[i].end<=t)l=i+1;else r=i}
 return cues[l]?.start<=t?cues[l].text:''
}
export function paint(g,text,w,h){
 if(!text)return
 g.save()
 const size=Math.round(Math.min(w,h)*.054),max=w*.86
 g.font='bold '+size+'px sans-serif';g.textAlign='center';g.textBaseline='middle'
 const lines=[]
 for(const word of text.split(/\s+/)){
  if(!lines.length||g.measureText(lines.at(-1)+' '+word).width>max)lines.push(word)
  else lines[lines.length-1]+=' '+word
 }
 lines.forEach((line,i)=>{
  const y=h*.85-(lines.length-1-i)*size*1.25,b=Math.min(max,g.measureText(line).width)+size*.65
  g.fillStyle='rgba(0,0,0,.76)';g.fillRect((w-b)/2,y-size*.62,b,size*1.25)
  g.fillStyle='white';g.fillText(line,w/2,y,max)
 })
 g.restore()
}
