import {BufferTarget,StreamTarget} from 'mediabunny'
export async function destination(duration){
 if(duration>30){
 try{
 let dir=await (await navigator.storage.getDirectory()).getDirectoryHandle('fio-cache',{create:true})
 let name=Date.now()+'-'+crypto.randomUUID()
 for await(let key of dir.keys())if(Number(key.split('-')[0])<Date.now()-86400000)await dir.removeEntry(key).catch(()=>{})
 let file=await dir.getFileHandle(name,{create:true}),writer=await file.createWritable()
 let target=new StreamTarget(writer,{chunked:true,chunkSize:2097152})
 return {target,blob:async type=>{let f=await file.getFile();return f.slice(0,f.size,type)},release:async()=>{try{await writer.abort()}catch{}await dir.removeEntry(name).catch(()=>{})}}
 }catch{if(duration>120)throw Error('Armazenamento temporário indisponível. Libere espaço ou divida o projeto.')}
 }
 let target=new BufferTarget()
 return {target,blob:type=>new Blob([target.buffer],{type}),release:()=>{}}
}
