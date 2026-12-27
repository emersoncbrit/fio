import {sounds,soundSettings,samples,decodeMusic} from './soundtrack.mjs'
export async function musicAsset(file,audio){
 const pair=await decodeMusic(file,audio())
 return {file,duration:pair[0].length/48000}
}
export function soundPanel({$,show,node,music,audio,save}){
 let asset=music?.asset,source,loading=false
 const fx=soundSettings(node||{})
 const range=(key,title,value,max=100,step=1)=>'<label>'+title+' <output id="'+key+'Val"></output><input type="range" id="'+key+'" min="0" max="'+max+'" step="'+step+'" value="'+value+'"></label>'
 show('Trilha e sons','<h3>Música de fundo</h3><p>Uma faixa para todas as saídas do projeto. O volume original dos blocos é independente.</p>'+
 '<input hidden type="file" id="musicFile" accept="audio/*"><button id="chooseMusic" class="outline full">Escolher música</button><p id="trackName"></p><section id="trackControls">'+
 range('musicVol','Volume da música',music?.volume??15)+'<label><input type="checkbox" id="loopTrack"> Repetir até o fim do vídeo</label><div class="row"><button class="outline" id="hearMusic">Ouvir música</button><button id="clearMusic">Remover</button></div></section>'+
 (node?'<h3 id="soundLabel"></h3><select aria-label="Efeito sonoro" id="sfx" class="full">'+sounds.map(s=>'<option>'+s+'</option>').join('')+'</select>'+range('sfxVol','Volume do efeito',fx.sfxGain)+range('sfxTime','Entrada no bloco',fx.sfxAt,Math.max(0,node.len-.01),.01)+'<button id="hearFx" class="outline full">Ouvir efeito</button>':'<p>Adicione um bloco para escolher um efeito sonoro.</p>')+
 '<p id="musicStatus" role="status"></p><button class="green full" id="saveSound">Aplicar áudio</button>','soundPanel')
 const dialog=$('saveSound'),status=$('musicStatus'),picker=$('musicFile')
 function halt(){if(source){source.stop();source=null}}
 function listen(pair,vol){
  halt()
  const ctx=audio();ctx.resume()
  const len=Math.min(48000*10,pair[0].length),b=ctx.createBuffer(pair.length,len,48000)
  pair.forEach((a,i)=>b.copyToChannel(a.subarray(0,len),i))
  const gain=ctx.createGain();gain.gain.value=vol/100;gain.connect(ctx.destination)
  source=ctx.createBufferSource();source.buffer=b;source.connect(gain);source.start()
 }
 function refresh(){
  $('trackName').textContent=asset?asset.file.name+' · '+asset.duration.toFixed(1)+' s':'Nenhuma música selecionada'
  $('trackControls').hidden=!asset
  $('musicVolVal').value=$('musicVol').value+'%'
  if(node){
   $('sfxVolVal').value=$('sfxVol').value+'%'
   $('sfxTimeVal').value=$('sfxTime').value+' s'
   $('hearFx').disabled=$('sfx').value==='Nenhum'||loading
  }
 }
 $('loopTrack').checked=music?.loop??true
 $('chooseMusic').onclick=()=>picker.click()
 $('musicVol').oninput=refresh
 $('clearMusic').onclick=()=>{halt();asset=null;refresh()}
 async function read(file,preview){
  if(loading)return
  halt();loading=true;dialog.disabled=$('chooseMusic').disabled=$('clearMusic').disabled=$('hearMusic').disabled=true
  status.textContent='Lendo faixa…';refresh()
  try{
   const a=await musicAsset(file,audio)
   if(!dialog.isConnected||!$('modal').open)return
   asset=preview?asset:a
   if(preview)listen(await decodeMusic(file,audio()),+$('musicVol').value)
   status.textContent=''
  }catch{status.textContent='Não foi possível ler a faixa. Tente um MP3 ou WAV de até 100 MB.'}
  finally{if(dialog.isConnected){loading=false;dialog.disabled=$('chooseMusic').disabled=$('clearMusic').disabled=$('hearMusic').disabled=false;refresh()}}
 }
 picker.onchange=()=>{const f=picker.files[0];picker.value='';if(f)read(f,false)}
 $('hearMusic').onclick=()=>read(asset.file,true)
 if(node){
  $('soundLabel').textContent='Efeito · '+node.name
  $('sfx').value=fx.sfx
  $('sfx').onchange=$('sfxVol').oninput=$('sfxTime').oninput=refresh
  $('hearFx').onclick=()=>listen([samples($('sfx').value)],+$('sfxVol').value)
 }
 dialog.onclick=()=>{
  halt()
  save(asset?{asset,volume:+$('musicVol').value,loop:$('loopTrack').checked}:null,node?{sfx:$('sfx').value,sfxGain:+$('sfxVol').value,sfxAt:+$('sfxTime').value}:null)
 }
 refresh()
 return halt
}
