import {pipeline,env} from '@huggingface/transformers'
const base=new URL('./speech/',self.location.href).href
env.allowLocalModels=true
env.allowRemoteModels=false
env.localModelPath=base
env.useBrowserCache=false
Object.assign(env.backends.onnx.wasm,{wasmPaths:undefined,numThreads:1,proxy:false})
const original=self.fetch.bind(self)
// The decoder exceeds the per-asset limit. Serve it as three static files.
self.fetch=async (url,...args)=>{
 if(!String(url).endsWith('/decoder_model_merged_quantized.onnx'))return original(url,...args)
 const parts=await Promise.all(['00','01','02'].map(async suffix=>{
  const res=await original(new URL('decoder.'+suffix,url))
  if(!res.ok)throw Error('Erro ao carregar o modelo')
  return res.blob()
 }))
 return new Response(new Blob(parts))
}
let model
self.onmessage=async ({data:{samples,language}})=>{
 try{
  if(!model)env.backends.onnx.wasm.wasmBinary=await (await fetch(base+"ort-wasm-simd-threaded.wasm")).arrayBuffer()
  model??=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny',{device:'wasm',dtype:'q8'})
  const result=await model(samples,{language,task:'transcribe',no_repeat_ngram_size:3,return_timestamps:true,chunk_length_s:28,stride_length_s:4})
  self.postMessage({chunks:result.chunks,text:result.text})
 }catch(e){self.postMessage({error:e.message})}
}
