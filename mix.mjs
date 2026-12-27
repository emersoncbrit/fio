// Web Audio channel order. A fixed matrix preserves relative levels between frames.
export function stereo(buffer){
 const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i))
 if(channels.length===1)return [channels[0],channels[0]]
 if(channels.length===2)return channels
 const s=Math.SQRT1_2
 const matrix={
  4:[[1,0,s,0],[0,1,0,s]],
  6:[[1,0,s,.32,s,0],[0,1,s,.32,0,s]],
  8:[[1,0,s,.32,.5,0,.5,0],[0,1,s,.32,0,.5,0,.5]]
 }[channels.length]
 if(!matrix)throw Error('Distribuição de canais não reconhecida. Converta a faixa para estéreo.')
 return matrix.map(row=>{
  const dst=new Float32Array(buffer.length)
  const scale=1/row.reduce((a,b)=>a+b,0)
  row.forEach((weight,j)=>{
   if(!weight)return
   let src=channels[j],factor=weight*scale
   for(let i=0;i<src.length;i++)dst[i]+=src[i]*factor
  })
  return dst
 })
}
