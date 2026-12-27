import {read,legacy} from './storage.js'
const quantity=(n,item)=>n+" "+item+(n===1?"":"s")
const labels={library:'Salvos',drafts:'Rascunhos',previous:'Versões anteriores',projects:'Antigos'}
export function filterProjects(rows,query,store,order){
 const norm=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 return rows.filter(v=>(!store||store===v.store)&&norm(v.name+' '+(v.list?.[0]?.name||'')).includes(norm(query.trim())))
 .sort((a,b)=>order==='name'?String(a.name).localeCompare(String(b.name),'pt-BR'):b.updated-a.updated)
}
export async function dashboard({show,$,openProject,start,models,load}){
 show('Meus projetos','<small>Salvos neste navegador · Use uma cópia .fio para levar a outro aparelho.</small>'+
 '<div class="dashTools"><button class="green" id="start">+ Novo projeto</button><button class="outline" id="patterns">Fluxos reutilizáveis</button><button id="importFio">Abrir .fio</button><input id="portable" type="file" accept=".fio" hidden></div>'+
 '<div class="dashTools"><input type="search" id="findProject" placeholder="Buscar projeto ou primeiro bloco" aria-label="Buscar projeto"><select aria-label="Filtrar" id="group"><option value="">Todos</option>'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select><select id="dashOrder" aria-label="Ordenar"><option>Mais recentes</option><option value="name">Nome A–Z</option></select></div>'+
 '<div id="cards">Carregando…</div><button id="resume" class="outline full">Voltar ao editor</button>','dashboard')
 $('start').onclick=start;$('patterns').onclick=models;$('importFio').onclick=()=>$('portable').click();$('portable').onchange=load
 $('resume').onclick=()=>$('modal').close()
 const cards=$('cards'),search=$('findProject'),group=$('group'),order=$('dashOrder')
 try{
  const groups=await Promise.all(Object.keys(labels).map(async store=>store==='projects'?(await legacy()).map(key=>({store,id:key,name:key,updated:0})):(await read(store)).map(v=>({...v,store}))))
  const rows=groups.flat()
  function refresh(){
   cards.replaceChildren()
   for(const v of filterProjects(rows,search.value,group.value,order.value)){
    const el=document.createElement('button')
    el.innerHTML='<span></span><small></small><b></b><small></small>'
    const [cover,tag,title,info]=el.children
    if(v.image?.startsWith('data:image/jpeg;base64,'))cover.style.backgroundImage='url('+v.image+')'
    else cover.textContent=String(v.name).slice(0,2).toUpperCase()
    tag.textContent=labels[v.store]+' · '+String(v.id).slice(0,6)
    title.textContent=v.name
    info.textContent=v.list?quantity(v.list.length,"bloco")+" · "+quantity(1+(v.routes?.length||0),"saída")+" · "+new Date(v.updated).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'Abrir como cópia'
    el.onclick=()=>openProject(v.store,v.store==='drafts'?v.key:v.id)
    cards.append(el)
   }
   if(!cards.children.length)cards.textContent=rows.length?'Nenhum projeto encontrado.':'Crie seu primeiro projeto ou abra uma cópia .fio. Seus rascunhos aparecerão aqui.'
  }
  search.oninput=group.onchange=order.onchange=refresh;refresh()
 }catch{cards.textContent='Armazenamento indisponível. Use cópias .fio para guardar o trabalho.'}
}
