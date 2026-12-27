export function pronunciationMap(input=''){
 const lines=input.split('\n').filter(s=>s.trim())
 if(lines.length>15)throw Error('Use até 15 ajustes de pronúncia.')
 return lines.map(line=>{
  const pair=line.split('=').map(s=>s.trim())
  if(pair.length!==2||pair.some(s=>!s||s.length>50))throw Error('Use uma linha por ajuste, como Fio = fí o (até 50 caracteres de cada lado).')
  const literal=pair[0].replace(/[.*+?^$()|[\]\\]/g,'\\$&')
  return [new RegExp('(?<![\\p{L}\\p{N}])'+literal+'(?![\\p{L}\\p{N}])','giu'),pair[1]]
 })
}
export function spokenPT(text,entries=[]){
 for(const [pattern,value] of entries){
  text=text.replace(pattern,()=>value)
  if(text.length>500)throw Error('Reduza os ajustes de pronúncia.')
 }
 const units=(v,s,p)=>Number(v)+' '+(+v===1?s:p)
 return text.replace(/R\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?(?!\d|[.,]\d)/g,(_,r,c='')=>{
  const n=r.replaceAll('.',''),cent=c.padEnd(2,'0')
  return units(n,'real','reais')+(+cent?' e '+units(cent,'centavo','centavos'):'')
 }).replace(/(?<!\d:)\b([01]?\d|2[0-3]):([0-5]\d)\b(?!:\d)/g,(_,h,m)=>units(h,'hora','horas')+(+m?' e '+units(m,'minuto','minutos'):''))
 .replace(/(\d)\s*%/g,'$1 por cento').replace(/\bIA\b/g,'i á')
 .replace(/\b(Dr|Dra|Sr|Sra)\./gi,(_,s)=>({dr:'doutor',dra:'doutora',sr:'senhor',sra:'senhora'})[s.toLowerCase()])
}
