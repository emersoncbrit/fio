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
export const fonts=['Manrope','Montserrat','Anton','Lora']
export const styles=['Clássica','Pulso','Karaokê','Editorial','Impacto','Digitação','Marcador','Palavra a palavra']
export const capDefaults={capStyle:styles[0],capFont:fonts[0],capSize:39,capY:85,capInk:'#ffffff',capAccent:'#99f4ce',capBox:true,capUpper:false}
export function safeStyle(raw){
 const c={...capDefaults}
 for(const k of Object.keys(c)){
  const v=raw[k]
  if(typeof v==='boolean'&&typeof c[k]==='boolean')c[k]=v
  if(typeof v==='string'&&['capInk','capAccent'].includes(k)&&/^#[0-9a-f]{6}$/i.test(v))c[k]=v
 }
 if(styles.includes(raw.capStyle))c.capStyle=raw.capStyle
 if(fonts.includes(raw.capFont))c.capFont=raw.capFont
 for(const [k,l,h] of [['capSize',24,76],['capY',12,90]])if(Number.isFinite(raw[k]))c[k]=Math.max(l,Math.min(h,raw[k]))
 return c
}
const font=(name,size)=>(name==='Anton'?400:700)+' '+size+'px '+name+', sans-serif'
export const loadFont=c=>document.fonts.load(font(safeStyle(c).capFont,40)).catch(()=>{})
export function paintCue(g,cues,t,w,h,c){
 let l=0,r=cues.length
 while(l<r){const i=(l+r)>>1;if(cues[i].end<=t)l=i+1;else r=i}
 const cue=cues[l]
 if(cue&&cue.start<=t)paint(g,cue.text,w,h,c,(t-cue.start)/(cue.end-cue.start))
}
export function paint(g,text,w,h,raw={},phase=0){
 if(!text)return
 const c=safeStyle(raw),mode=c.capStyle,max=w*.86
 const words=(c.capUpper?text.toLocaleUpperCase('pt-BR'):text).trim().split(/\s+/)
 const total=words.reduce((sum,s)=>sum+s.length,0)
 let cursor=0,active=0,fraction=0
 words.forEach((word,i)=>{
  if(cursor<=phase*total){active=i;fraction=(phase*total-cursor)/word.length}
  cursor+=word.length
 })
 if(mode==='Palavra a palavra')words.splice(0,words.length,words[active])
 g.save()
 let size=c.capSize*Math.min(w,h)/720,lines,space
 do{
  g.font=font(c.capFont,size)
  space=g.measureText(' ').width;lines=[]
  words.forEach((word,i)=>{
   const width=Math.min(max,g.measureText(word).width)
   let row=lines.at(-1)
   if(!row||row.width+space+width>max){row={items:[],width:0};lines.push(row)}
   if(row.items.length)row.width+=space
   row.items.push({word,width,i});row.width+=width
  })
  if(lines.length*size*1.32<h*.84||size<=1)break
  size*=.88
 }while(true)
 g.textBaseline='middle';g.textAlign='center'
 const step=size*1.32,base=Math.min(h*.94-step/2,Math.max(h*c.capY/100,h*.05+step*(lines.length-.5)))
 if(mode==='Editorial')g.globalAlpha=Math.min(1,phase*12,(1-phase)*12)
 let remaining=Math.ceil(total*Math.min(1,phase*1.15))
 lines.forEach(({width,items},j)=>{
  const y=base-(lines.length-1-j)*step+(mode==='Impacto'?size*.55*Math.max(0,1-phase*9):0)
  let x=(w-width)/2
  if(c.capBox){g.fillStyle='rgba(0,0,0,.76)';g.fillRect(x-size*.28,y-step/2,width+size*.56,step)}
  for(const {word,width,i} of items){
   if(mode==='Digitação'){
    const count=remaining
    remaining-=word.length
    if(count<=0)continue
    if(count<word.length){
     g.font=font(c.capFont,size)
     g.fillStyle=c.capInk
     const part=word.slice(0,count),pw=Math.min(width,g.measureText(part).width)
     g.fillText(part,x+pw/2,y,pw)
     continue
    }
   }
   if(mode==='Marcador'&&i===active){
    g.fillStyle=c.capAccent;g.fillRect(x-space*.4,y-size*.61,width+space*.8,size*1.22)
   }
   const hot=mode==='Pulso'&&i===active
   const scale=hot?1+.12*Math.sin(Math.PI*fraction):1
   g.font=font(c.capFont,size*scale)
   g.fillStyle=hot||mode==='Karaokê'&&i<=active?c.capAccent:c.capInk
   if(mode==='Marcador'&&i===active){
    const rgb=[1,3,5].map(i=>parseInt(c.capAccent.slice(i,i+2),16))
    g.fillStyle=rgb[0]*.3+rgb[1]*.59+rgb[2]*.11>145?'#090b0c':'#ffffff'
   }else if(!c.capBox){g.strokeStyle='#08090ad9';g.lineWidth=size*.11;g.lineJoin='round';g.strokeText(word,x+width/2,y,width)}
   g.fillText(word,x+width/2,y,width)
   x+=width+space
  }
 })
 g.restore()
}
