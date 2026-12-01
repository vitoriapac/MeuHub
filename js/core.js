// núcleo: estado S, utilidades, telas base (tarefas, agenda, notas, hábitos, temas), atalhos e arrastar
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ds=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const uid=()=>Math.random().toString(36).slice(2,9);
async function withTimeout(ms,fn){const c=typeof AbortController!=='undefined'?new AbortController():null,t=c?setTimeout(()=>c.abort(),ms):0;try{return await fn(c?c.signal:undefined)}finally{if(t)clearTimeout(t)}}
const COL=['p','b','y','g'];
const NOTE_COLORS=[['p','Tom da paleta 1'],['b','Tom da paleta 2'],['y','Tom da paleta 3'],['g','Tom da paleta 4'],['peach','Pêssego'],['mint','Menta'],['lavender','Lavanda'],['sand','Areia'],['rose','Rosa'],['sky','Azul céu'],['lemon','Limão'],['sage','Sálvia']];
let NQ='',NTYPE='',NSTATUS='active';
const noteTouch=n=>{if(n)n.updatedAt=Date.now()};
const noteReset=()=>{NQ='';NTYPE='';NSTATUS='active';S.nf='';S.ng=''};
const noteDate=n=>Number.isFinite(n.updatedAt)&&!Number.isNaN(new Date(n.updatedAt).getTime())?`Editada em ${new Date(n.updatedAt).toLocaleDateString('pt-BR')}`:'Sem data de edição';
let today=new Date(),T=ds(today);
const add=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
function DEF_STATE(){
 return {
  view:'dash',wk:0,mo:0,dy:0,nf:'',ng:'',lc:'',goal:3,focus:'',hw:8,rw:0,
  rev:{},revprefs:{},cards:null,cust:false,pal:'ceu',nav:'suave',dens:'conf',acc:'',
  themeMode:'system',profileName:'',frase:'',frasen:0,
  habits:[],fm:{},pf:'',fk:null,fin:{tx:[],bud:{},goals:[],bills:[]},fmo:0,
  dia:{},ddo:0,tgsel:'',metas:[],projects:[],history:[],revm:{},mro:0,
  fac:'',fcat:'',fn:6,fpj:{},fpm:'m',flm:'res',fday:'',fwm:'res',fvw:'mes',fyr:0,ftab:'lanc',
  menu:null,mcol:['sis'],trash:[],rem:{},rot:{},rotPrefs:{},cap:8,availability:{},
  lnk:[],reads:[],rk:'',rs:'',dvw:'dia',dyr:0,sp:[],spsel:'',wx:null,
  keys:true,hc:false,rmo:'auto',mode:'week',filter:'all',
  events:[],notes:[],tasks:[],links:[],inbox:[],seeded:false
 };
}
let S=DEF_STATE();
function goalTracks(g,t){const ref='mt:'+g.id,task='tk:'+t.id;return t.mt===g.id||(g.kr||[]).some(k=>k.ty==='pj'&&t.pj===k.ref||k.ty==='tg'&&tagsU(t).includes(k.ref))||(S.lnk||[]).some(l=>l.a===ref&&l.b===task||l.b===ref&&l.a===task)}
function taskPaused(t){return !!(t&&(t.archived||(!t.done&&((t.seriesId&&(S.tasks||[]).some(x=>x.archived&&(x.id===t.seriesId||x.seriesId===t.seriesId)))||(S.metas||[]).some(g=>g.archived&&((Array.isArray(g.pausedTaskIds)&&(g.pausedTaskIds.includes(t.id)||(t.seriesId&&g.pausedTaskIds.includes(t.seriesId))))||goalTracks(g,t)))))))}
function taskWaiting(t){return !!(t&&!t.done&&t.wait)}
const taskDependencyId=id=>typeof id==='string'&&id.trim().length>0;
const taskDependencyIds=t=>Array.isArray(t?.blockedBy)?[...new Set(t.blockedBy.filter(taskDependencyId))]:[];
let taskDependencyRead=null;
function readTaskDependencies(read){
 if(taskDependencyRead)return read();
 // O cache dura só a leitura síncrona. Eventos e confirmações consultam os dados atuais.
 taskDependencyRead={index:null,cycles:new Map(),statuses:new Map()};
 try{return read()}finally{taskDependencyRead=null}
}
function taskDependencyIndex(){
 if(taskDependencyRead?.index)return taskDependencyRead.index;
 const index=new Map();
 for(const t of S.tasks){
  const id=t?.id;
  if(taskDependencyId(id))index.set(id,index.has(id)?null:t);
 }
 if(taskDependencyRead)taskDependencyRead.index=index;
 return index;
}
function taskDependencyCycle(task,index,cycles=new Map()){
 if(cycles.has(task))return cycles.get(task);
 const frame=(task,id)=>({task,id,children:taskDependencyIds(task).values(),cycle:false});
 const root=frame(task,task.id),visiting=new Set([root.id]),path=[root];
 while(path.length){
  const current=path.at(-1),child=current.cycle?null:current.children.next();
  if(!child||child.done){
   cycles.set(current.task,current.cycle);
   path.pop();visiting.delete(current.id);
   if(current.cycle&&path.length)path.at(-1).cycle=true;
   continue;
  }
  const id=child.value;
  const next=index.get(id);
  if(visiting.has(id)||cycles.get(next)){current.cycle=true;continue}
  if(!next||cycles.has(next))continue;
  visiting.add(id);path.push(frame(next,id));
 }
 return root.cycle;
}
function taskDependencyStatus(t){
 const statuses=taskDependencyRead?.statuses;
 if(statuses?.has(t))return statuses.get(t);
 const ids=taskDependencyIds(t);
 let status='';
 if(ids.length){
  const index=taskDependencyIndex();
  const cycles=index.get(t.id)===t?taskDependencyRead?.cycles:undefined;
  if(taskDependencyCycle(t,index,cycles))status='cycle';
  else{
   const blockers=ids.map(id=>index.get(id));
   if(blockers.some(x=>!x||taskPaused(x)))status='unavailable';
   else if(blockers.some(x=>!x.done))status='pending';
   else status=t.reviewedDependencies===taskDependencyReviewVersion(blockers)?'reviewed':'done';
  }
 }
 statuses?.set(t,status);
 return status;
}
const taskDependencyReviewVersion=blockers=>JSON.stringify(blockers.map(t=>[t.id,t.completionRevision||'',t.dd||'']).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0));
function taskResumeVersion(t){
 const ids=taskDependencyIds(t),index=ids.length?taskDependencyIndex():null,blockers=ids.map(id=>index.get(id)).filter(Boolean);
 return JSON.stringify([taskDependencyVersion(t),taskDependencyReviewVersion(blockers),t.reviewedDependencies||'']);
}
const taskResumeButton=(t,c='pill')=>`<button class="${c}" data-a="task-resume" data-id="${esc(t.id)}" data-task-review-version="${esc(taskResumeVersion(t))}">Retomar tarefa</button>`;
const TASK_DEPENDENCY_LABELS={cycle:'Ciclo nas dependências',unavailable:'Bloqueador indisponível',pending:'Bloqueada por tarefa pendente',done:'Bloqueadores concluídos · revisar',reviewed:'Bloqueadores concluídos'};
const taskDependencyStops=status=>!!status&&status!=='reviewed';
function taskBlocked(t){return !!(t&&!t.done&&taskDependencyStops(taskDependencyStatus(t)))}
function taskReady(t){return !!(t&&!t.done&&!taskPaused(t)&&!taskWaiting(t)&&!taskBlocked(t))}
function waitingTasks(dueOnly=false){return S.tasks.filter(t=>taskWaiting(t)&&!taskPaused(t)&&(!dueOnly||t.waitReviewDate&&t.waitReviewDate<=T||taskDependencyStatus(t)==='done')).sort((a,b)=>(a.waitReviewDate||'9999').localeCompare(b.waitReviewDate||'9999'))}
function waitingPanel(dueOnly=false){
 const items=waitingTasks(dueOnly);if(!items.length)return '';
 return `<section class="panel" data-waiting-tasks><h2>${dueOnly?'Esperas para revisar':'Aguardando retorno'}</h2>${items.map(t=>{
  const status=taskDependencyStatus(t),blocked=taskDependencyStops(status);
  return `<div class="item"><div class="t">${esc(t.t)}<small>${esc(t.waitFor||(status?'Espera registrada':'Sem dependência informada'))} · Revisar ${fmt(t.waitReviewDate)}${t.due?' · Prazo '+fmt(t.due):''}</small>${status?`<small>${TASK_DEPENDENCY_LABELS[status]}</small>`:''}</div>${blocked&&status!=='done'?taskDependencyEditButton(t):`${taskResumeButton(t)}<button class="pill" data-a="lkgo" data-id="tk:${esc(t.id)}">Abrir</button>`}</div>`;
 }).join('')}</section>`;
}
const taskDependencyEditButton=t=>`<button class="pill" data-a="task-dependencies" data-id="${esc(t.id)}">Revisar vínculos</button>`;
function taskDependencyReview(){
 const waiting=new Set(waitingTasks(true)),items=[];
 for(const t of S.tasks){
  if(t.done||taskPaused(t)||waiting.has(t))continue;
  const status=taskDependencyStatus(t);
  if(status==='cycle'||status==='unavailable'||status==='done')items.push({t,status});
 }
 return items.length?`<section class="panel" data-task-dependency-review><h2>Dependências para revisar</h2>${items.slice(0,pgN('dep',15)).map(({t,status})=>`<div class="item"><div class="t">${esc(t.t)}<small>${TASK_DEPENDENCY_LABELS[status]}</small></div>${status==='done'?taskResumeButton(t):''}${taskDependencyEditButton(t)}</div>`).join('')}${pgMore('dep',items.length,15)}</section>`:'';
}
function pauseUnavailableFocus(){const k=S.fk,t=k&&S.tasks.find(x=>x.id===k.id);if(k&&k.run&&(taskPaused(t)||taskWaiting(t)||taskBlocked(t))){k.left=Math.max(0,k.end-Date.now());k.run=false;return true}return false}
let LOCAL_CORRUPT=false,LAST_SAVED_DATA='';try{const raw=localStorage.getItem('hub-v1'),data=JSON.parse(raw||'{}');if(!data||typeof data!=='object'||Array.isArray(data)||(raw!==null&&['tasks','events','notes','links'].some(k=>!Array.isArray(data[k]))))throw Error('dados inválidos');Object.assign(S,data);if(raw)LAST_SAVED_DATA=raw}catch(e){LOCAL_CORRUPT=true}
const UIK='hub-ui',UI_KEYS=['view','ftab','fvw','dvw','fmo','ddo'];
function saveUI(){try{const o={};UI_KEYS.forEach(k=>o[k]=S[k]);localStorage.setItem(UIK,JSON.stringify(o))}catch(e){}}
try{const ui=JSON.parse(localStorage.getItem(UIK)||'null');if(ui&&typeof ui==='object'&&!Array.isArray(ui))UI_KEYS.forEach(k=>{if(k in ui)S[k]=ui[k]})}catch(e){}
if(!S.seeded){S.seeded=true;S.onb=true}
let IDB_CONN=null;
const idbScope=()=>(typeof SY==='object'&&SY&&SY.uid)?SY.uid:'local';
const idbKey=(k,global)=>global?('global:'+k):(idbScope()+':'+k);
const idbOpen=()=>{
 if(typeof indexedDB==='undefined')return Promise.reject();
 if(IDB_CONN)return IDB_CONN;
 IDB_CONN=new Promise((res,rej)=>{
  const r=indexedDB.open('meuhub-db',1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('kv'))r.result.createObjectStore('kv')};
  r.onsuccess=()=>{const db=r.result;db.onclose=()=>{IDB_CONN=null};db.onversionchange=()=>{db.close();IDB_CONN=null};res(db)};
  r.onerror=()=>{IDB_CONN=null;rej(r.error)};
 });
 return IDB_CONN;
};
async function gzipBin(str){
 if(typeof CompressionStream!=='function'||typeof str!=='string')return str;
 try{
  const cs=new CompressionStream('gzip'),w=cs.writable.getWriter();
  w.write(new TextEncoder().encode(str));w.close();
  return {__gz:1,b:new Uint8Array(await new Response(cs.readable).arrayBuffer())};
 }catch(e){return str}
}
async function gzipStr(str){
 if(typeof CompressionStream!=='function'||typeof str!=='string')return str;
 try{
  const cs=new CompressionStream('gzip'),w=cs.writable.getWriter();
  w.write(new TextEncoder().encode(str));w.close();
  const buf=new Uint8Array(await new Response(cs.readable).arrayBuffer());
  let bin='';for(let i=0;i<buf.length;i+=8192)bin+=String.fromCharCode(...buf.subarray(i,i+8192));
  return 'gz:'+btoa(bin);
 }catch(e){return str}
}
async function ungzipStr(val){
 if(typeof val!=='string'||!val.startsWith('gz:')||typeof DecompressionStream!=='function')return val;
 try{
  const bin=atob(val.slice(3)),bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  const ds=new DecompressionStream('gzip'),w=ds.writable.getWriter();
  w.write(bytes);w.close();
  return await new Response(ds.readable).text();
 }catch(e){return val}
}
async function ungzipVal(val){
 if(val&&typeof val==='object'&&val.__gz===1&&ArrayBuffer.isView(val.b)&&typeof DecompressionStream==='function'){
  try{
   const ds=new DecompressionStream('gzip'),w=ds.writable.getWriter();
   w.write(val.b);w.close();
   return await new Response(ds.readable).text();
  }catch(e){return null}
 }
 return ungzipStr(val);
}
const idbPut=(k,v,global)=>Promise.resolve(typeof v==='string'&&v.length>1024?gzipBin(v):v).then(val=>idbOpen().then(db=>new Promise((res,rej)=>{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(val,idbKey(k,global));tx.oncomplete=()=>res(true);tx.onerror=()=>rej(tx.error)}))).catch(()=>false);
const idbDel=(k,global)=>idbOpen().then(db=>new Promise((res,rej)=>{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').delete(idbKey(k,global));tx.oncomplete=()=>res(true);tx.onerror=()=>rej(tx.error)})).catch(()=>false);
const idbGetRaw=rawKey=>idbOpen().then(db=>new Promise((res,rej)=>{const tx=db.transaction('kv','readonly'),rq=tx.objectStore('kv').get(rawKey);rq.onsuccess=()=>res(rq.result);rq.onerror=()=>rej(rq.error)})).then(ungzipVal).catch(()=>null);
const idbGet=async(k,global)=>{const v=await idbGetRaw(idbKey(k,global));if(v!==null&&v!==undefined)return v;return (!global&&idbScope()==='local')?idbGetRaw(k):null};
let IDB_Q=null,IDB_T=0;
function flushIdbSync(){if(!IDB_Q)return;const q=IDB_Q;IDB_Q=null;clearTimeout(IDB_T);IDB_T=0;idbPut('hub-v1',q.data)}
function scheduleIdbSync(data){IDB_Q={data};if(IDB_T)return;const run=()=>flushIdbSync();if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:1000});else IDB_T=setTimeout(run,250)}
window.addEventListener('pagehide',flushIdbSync);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushIdbSync()});
const save=()=>{let ok=!LOCAL_CORRUPT,original=null,evicted=false,restoreFailed=false,data='',dirty=true;if(ok){S.history=auditClean(S.history);data=JSON.stringify(S);dirty=data!==LAST_SAVED_DATA||localStorage.getItem('hub-v1')===null;for(;;){try{localStorage.setItem('hub-v1',data);LAST_SAVED_DATA=data;break}catch(e){if(e.name!=='QuotaExceededError'){ok=false;break}try{const L=snaps();if(!L.length){ok=false;break}if(!evicted)original=localStorage.getItem(SNK);L.pop();if(L.length)localStorage.setItem(SNK,JSON.stringify(L));else localStorage.removeItem(SNK);evicted=true}catch(x){ok=false;break}}}}if(!ok&&evicted&&original!==null)try{localStorage.setItem(SNK,original)}catch(e){restoreFailed=true}
 if(ok&&dirty&&data)scheduleIdbSync(data);
 let warning=document.getElementById('storage-warning');if(!ok&&!warning){warning=document.createElement('div');warning.id='storage-warning';warning.setAttribute('role','alert');warning.className='panel';const mn=document.querySelector('.main');if(mn)mn.prepend(warning)}if(warning){if(ok)warning.remove();else warning.innerHTML=(LOCAL_CORRUPT?'Dados locais corrompidos. O envio automático está suspenso. Recupere os dados em Backup.':restoreFailed?'Não foi possível salvar nem recuperar todas as versões locais. Exporte um backup agora.':'Não foi possível salvar neste navegador. Exporte um backup e libere espaço.')+' <button class="pill" data-v="backup">Abrir Backup</button>'}
 if(ok&&evicted)toast('Versões locais antigas foram removidas para liberar espaço.');if(ok){if(dirty)track();if(dirty||typeof SY==='object'&&SY&&!SY.last)syncSoon()}return ok};
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const DIA=['dom','seg','ter','qua','qui','sex','sáb'];
const fmt=s=>{const [y,m,d]=s.split('-');return d+' '+MES[+m-1]};
const evSort=(a,b)=>(a.d+a.h).localeCompare(b.d+b.h);

function agendaCard(){
 const prox=upcoming(4);
 return `<div class="panel" data-card="agenda"><h2>Próximos eventos</h2>${prox.map(e=>`<div class="item"><span class="stat c-${e.c}" style="padding:0;width:12px;height:36px;border-radius:6px"></span><div class="t">${esc(e.t)}<small>${fmt(e.d)} às ${tr(e)}${e.cf?' ⚠':''}</small></div></div>`).join('')||emp('ev','Nenhum evento por aqui.','Novo evento','data-a="qat" data-id="ev"')}</div>`;
}
function todoCard(){
 const pend=S.tasks.filter(t=>taskReady(t)).sort((a,b)=>grp(a)-grp(b)).slice(0,5);
 const info=t=>[PR[t.p||'m'][0],t.pj,t.due?(t.due<T?'Atrasada ('+fmt(t.due)+')':t.due===T?'Hoje':'Prazo '+fmt(t.due)):''].filter(Boolean).join(' · ');
 return `<div class="panel" data-card="todo"><h2>Para fazer</h2><form class="bar" id="ftodo" style="margin:0 0 var(--space-2)"><input class="in grow" name="t" placeholder="Adicionar tarefa…" aria-label="Adicionar tarefa rápida" required><button class="pill dark">Adicionar</button></form>${pend.map(t=>`<div class="item"><input type="checkbox" class="chk" data-a="tog" data-id="${t.id}" aria-label="Concluir"><div class="t">${esc(t.t)}<small>${esc(info(t))}</small></div><button class="x" data-a="plan" data-id="${t.id}" aria-label="${t.hd===T?'Tirar de hoje':'Planejar para hoje'}" title="${t.hd===T?'Tirar de hoje':'Planejar para hoje'}">${t.hd===T?'★':'☆'}</button><button class="x" data-a="focus" data-id="${t.id}" aria-label="Iniciar foco em ${esc(t.t)}" title="Iniciar foco">▶</button></div>`).join('')||emp('tk','Tudo em dia!','Nova tarefa','data-a="qat" data-id="tk"')}</div>`;
}
function linksCard(){
 return `<div class="panel" data-card="links"><h2>Links rápidos</h2>${S.links.length?`<div class="lqg">${[...S.links].sort((a,b)=>!!b.pin-!!a.pin).slice(0,6).map(l=>`<a class="lq" href="${esc(safeUrl(l.u))}" target="_blank" rel="noopener" title="${esc(l.n)}"><span class="ico" style="background:hsl(${hue(l.u)} 55% 36%)" aria-hidden="true">${esc(ini(l.n))}</span><span>${esc(l.n)}</span></a>`).join('')}</div>`:emp('lk','Salve os links que você mais usa.','Adicionar link','data-v="links"')}</div>`;
}
function notasCard(){
 const items=S.notes.filter(n=>!n.archived).sort((a,b)=>(!!b.pin-!!a.pin)||((b.updatedAt||0)-(a.updatedAt||0))).slice(0,3);
 return `<div class="panel" data-card="notas"><div class="top" style="margin:0 0 var(--space-2)"><h2 style="margin:0">Notas recentes</h2><button class="pill" data-a="qat" data-id="nt">+ Nova nota</button></div><div class="ntg">${items.map((n,i)=>`<button class="ntile c-${n.c}${i===0?' big':''}" data-a="lkgo" data-id="nt:${esc(n.id)}"><strong>${n.pin?'📌 ':''}${esc(n.t||'Sem título')}</strong><span>${esc(plain(n.b).slice(0,i===0?170:90))}</span></button>`).join('')||emp('nt','Nenhuma nota ainda.','Criar nota','data-a="qat" data-id="nt"')}</div></div>`;
}

function dayTurnoBlocks(k){
 const bks=blocksOn(k).map(b=>({h:b.h,html:`<div class="ev blk" draggable="true" data-dbk="${b.id}"><strong>${esc(b.t)}</strong><small>${b.h}–${b.e}</small><button class="x" data-a="unbk" data-id="${b.id}" aria-label="Tirar da agenda">×</button></div>`}));
 const evs=withNow(evOn(k),k).map(e=>e.now?{h:e.h,html:`<div class="now">Agora · ${e.h}</div>`}:{h:e.h,html:`<div class="ev c-${e.c}${e.cf?' cf':''}" draggable="true" data-de="${e.id}" data-lid="ev:${e.id}"><strong>${esc(e.t)}</strong><small>${tr(e)}</small><div class="actions event-actions">${lkBtn('ev',e.id,'l')}<button class="x e" data-a="ed" data-t="ev" data-id="${e.id}" aria-label="Editar evento">✎</button><button class="x" data-a="delev" data-id="${e.id}" aria-label="Excluir evento">×</button></div></div>`});
 const all=[...bks,...evs].sort((a,b)=>(a.h||'').localeCompare(b.h||''));
 const grp=(h)=>{const hr=+(h||'00').slice(0,2);return hr<12?'Manhã':hr<18?'Tarde':'Noite'};
 let last='',out='';
 all.forEach(x=>{const g=grp(x.h);if(g!==last){last=g;out+=`<div class="turno-hd">${g}</div>`}out+=x.html});
 return out;
}
function agenda(){
 const hd=agHead();if(S.mode==='month')return hd+month()+availabilityPanel();
 if(S.mode==='day')return hd+dayView()+availabilityPanel();
 const dow=(today.getDay()+6)%7,start=add(today,-dow+S.wk*7);
 let cols='';
 for(let i=0;i<7;i++){
  const d=add(start,i),k=ds(d);
  cols+=`<div class="day ${k===T?'today':''}" data-day="${k}"><h3>${DIA[d.getDay()]}<small>${d.getDate()} ${MES[d.getMonth()]}</small><small>${dayLoad(k).tot?fdur(dayLoad(k).tot):'0 min'} / ${fdur(dayLoad(k).cap)}${dayLoad(k).tot>dayLoad(k).cap?' · ⚠ sobrecarga':''}</small><small>${windowsFor(k).map(w=>w.start+'–'+w.end).join(' · ')||'Indisponível'}</small></h3>${dayTurnoBlocks(k)}</div>`;
 }
 return hd+`
 
 <section aria-labelledby="agenda-week-heading"><h2 id="agenda-week-heading" class="week-heading">Semana de ${fmt(ds(start))} a ${fmt(ds(add(start,6)))}</h2><div class="week" id="agenda-week" data-start="${ds(start)}" tabindex="0" role="group" aria-labelledby="agenda-week-heading">${cols}</div></section>${availabilityPanel()}`;
}

const hiddenContextNotes=new Set();
let contextNoteOrigin=null;
function contextNoteKey(ref,note){return JSON.stringify([SY.uid||'',ref,note])}
function contextReviewStatus(date){return !date?'Sem revisão':date<T?'Revisão vencida':date===T?'Revisão hoje':'Revisão agendada'}
function contextNotes(ref,items,linked=[],source=""){
 const tagsOf=item=>String(item.tg||item.g||'').split(/[,\s#]+/).filter(Boolean).map(norm);
 const labels=new Set(items.flatMap(tagsOf)),direct=new Set([...lkOf(ref),...linked]);
 const nearby=new Set(items.flatMap(t=>lkOf('tk:'+t.id)));
 const contextId='context-'+encodeURIComponent(ref+source);
 const notes=S.notes.filter(n=>n.id&&!n.archived).map(n=>{
  const key='nt:'+n.id,attached=direct.has(key),reviewDate=n.reviewDate||'';
  const reason=attached?'Ligação direta':nearby.has(key)?'Ligação por tarefa':tagsOf(n).some(tag=>labels.has(tag))?'Etiqueta em comum':'';
  return {n,key,attached,reason,reviewDate,due:!!reviewDate&&reviewDate<=T};
 }).filter(x=>x.reason&&!hiddenContextNotes.has(contextNoteKey(ref,x.key)))
  .sort((a,b)=>b.due-a.due||b.attached-a.attached||(a.reviewDate||'9999').localeCompare(b.reviewDate||'9999')||Number(!!b.n.pin)-Number(!!a.n.pin));
 if(!notes.length)return '';
 const rows=notes.slice(0,pgN(contextId,3)).map(({n,key,attached,reason,reviewDate,due},i)=>{
  const title=PRIV?'Nota '+(i+1):n.t||'Nota sem título';
  return `<div class="item" data-context-note="${esc(n.id)}"><div class="t">
 <button class="pill" data-a="context-note-open" data-id="${esc(key)}">${esc(title)}</button>
 <small>${reason}</small><small data-context-review-status aria-live="polite" class="${due?'late':''}">${contextReviewStatus(reviewDate)}</small></div>
 ${noteReviewField(n,'Revisar em',title)}
 ${attached?'':`<button class="pill" data-a="context-pin" data-id="${esc(key)}" data-ref="${esc(ref)}">Fixar aqui</button>
 <button class="pill" data-a="context-hide" data-id="${esc(key)}" data-ref="${esc(ref)}">Dispensar</button>`}</div>`;
 }).join('');
 return `<details id="${esc(contextId)}" data-context-notes><summary>Notas relacionadas</summary>${rows}${pgMore(contextId,notes.length,3)}</details>`;
}
function contextNoteBack(note){
 const origin=contextNoteOrigin;
 return origin&&origin.owner===SY.uid&&(note===undefined||note===origin.note)?`<div><button class="pill" data-a="context-note-back">Voltar para ${esc(NAV[origin.view].n)}</button></div>`:'';
}
function noteRelated(n){const connected=new Set(lkOf('nt:'+n.id)),own=tags(n),related=S.notes.filter(x=>x.id!==n.id&&(connected.has('nt:'+x.id)||tags(x).some(t=>own.includes(t)))).slice(0,3);return related.length?`<details><summary>Notas relacionadas</summary>${related.map(x=>`<button class="pill" data-a="lkgo" data-id="nt:${esc(x.id)}">${esc(x.t||'Sem título')} · ${connected.has('nt:'+x.id)?'ligação':'etiqueta em comum'}</button>`).join('')}</details>`:''}
function noteColorSelect(n){return `<label class="note-color">Cor <select data-note-color="${esc(n.id)}" aria-label="Cor de ${esc(n.t||'nota sem título')}">${NOTE_COLORS.map(([c,label])=>`<option value="${c}" ${n.c===c?'selected':''}>${label}</option>`).join('')}</select></label>`}
function noteReviewField(n,label,title=n.t||'nota sem título'){
 const accessibleLabel=label==='Reagendar'?'Reagendar revisão':'Data de revisão';
 return `<label class="lb">${label} <input class="in" type="date" data-note-review="${esc(n.id)}" value="${esc(n.reviewDate||'')}" aria-label="${accessibleLabel} de ${esc(title)}"></label>`;
}
function noteActions(n){return `<small>${noteDate(n)}</small><button class="x" data-a="note-revisit" data-id="${esc(n.id)}" aria-pressed="${!!n.revisit}">${n.revisit?'Marcada para revisitar':'Revisitar'}</button><label class="lb">Revisar em <input class="in" type="date" data-note-review="${esc(n.id)}" value="${esc(n.reviewDate||'')}"></label><button class="x" data-a="note-archive" data-id="${esc(n.id)}">${n.archived?'Desarquivar':'Arquivar'}</button>${n.kind==='shopping'?'':`<button class="x" data-a="note-copy" data-id="${esc(n.id)}">Duplicar</button>`}`}
let SED=null,SEDBASE=null,SCLEAR=null;
function shoppingExtra(x={}){return `<label class="lb">Quantidade numérica<input class="in" name="qty" inputmode="decimal" value="${x.qty==null?'':esc(x.qty)}" placeholder="Opcional"></label><label class="lb">Unidade<input class="in" name="unit" value="${esc(x.unit||'')}" placeholder="un, kg…"></label><label class="lb">Preço estimado por unidade (R$)<input class="in" name="estimated" inputmode="decimal" value="${x.estimatedCents==null?'':(x.estimatedCents/100).toFixed(2).replace('.',',')}"></label><label class="lb">Preço real por unidade (R$)<input class="in" name="actual" inputmode="decimal" value="${x.actualCents==null?'':(x.actualCents/100).toFixed(2).replace('.',',')}"></label>`}
function shoppingTotals(items,field){let cents=0,missing=0;items.forEach(x=>{if(x[field]==null||x.qty==null)missing++;else cents+=Math.round(x.qty*x[field])});return {value:cents/100,missing}}
function shoppingPrices(v){const parse=(s,max)=>{s=String(s||'').trim().replace(',','.');return !s?null:(new RegExp('^\\d+(?:\\.\\d{1,'+max+'})?$').test(s)?Number(s):NaN)},qty=parse(v.qty,3),est=parse(v.estimated,2),actual=parse(v.actual,2);if([qty,est,actual].some(x=>x!==null&&(!Number.isFinite(x)||x>10000000))||qty===0)return null;return {qty,unit:String(v.unit||'').trim(),estimatedCents:est===null?null:Math.round(est*100),actualCents:actual===null?null:Math.round(actual*100)}}
function shoppingPriceHistory(name,skipNoteId,skipItemId){const k=norm(name).trim();if(!k)return null;const lists=[...S.notes].filter(n=>n.kind==='shopping').sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));for(const n of lists){for(let i=(n.items||[]).length-1;i>=0;i--){const x=n.items[i];if((n.id===skipNoteId&&x.id===skipItemId)||norm(x.t).trim()!==k)continue;if(x.actualCents!=null||x.estimatedCents!=null)return{priceCents:x.actualCents!=null?x.actualCents:x.estimatedCents,actualCents:x.actualCents,estimatedCents:x.estimatedCents,unit:x.unit||'',qty:x.qty!=null?x.qty:null}}}return null}
function shoppingCard(n){const items=Array.isArray(n.items)?n.items:[],pending=items.filter(x=>!x.done).length,history=(S.fin.tx||[]).filter(x=>x.shopping===n.id&&x.k==='out').sort((a,b)=>b.d.localeCompare(a.d)),actual=history[0],suggest=[...new Set(S.notes.filter(x=>x.kind==='shopping').flatMap(x=>(x.items||[]).map(i=>i.t)).filter(Boolean))];return `<div class="note c-${esc(n.c||'g')}" data-lid="nt:${esc(n.id)}">${contextNoteBack(n.id)}<input data-n="${esc(n.id)}" data-f="t" value="${esc(n.t)}" placeholder="Lista de compras" aria-label="Nome da lista de compras"><p>${pending} ${pending===1?'item pendente':'itens pendentes'}</p>${items.map(x=>{const hist=x.actualCents!=null?shoppingPriceHistory(x.t,n.id,x.id):null,ref=(x.actualCents!=null&&x.estimatedCents!=null&&x.estimatedCents!==x.actualCents)?x.estimatedCents:(hist&&hist.actualCents!=null?hist.actualCents:null),trend=(x.actualCents!=null&&ref>0&&ref!==x.actualCents)?` (${x.actualCents>ref?'▲ +':'▼ −'}${Math.round(Math.abs(x.actualCents/ref-1)*100)}%)`:'';return SED===n.id+':'+x.id?`<form class="bar" data-shopping-edit="${esc(n.id)}" data-item="${esc(x.id)}"><input class="in grow" name="t" value="${esc(x.t)}" aria-label="Nome do item" required><input class="in" name="q" value="${esc(x.q||'')}" aria-label="Quantidade" style="width:110px">${shoppingExtra(x)}<button class="pill dark">Salvar</button><button type="button" class="pill" data-a="shopping-cancel">Cancelar</button></form>`:`<div class="item"><label class="t"><input type="checkbox" data-shopping-check="${esc(n.id)}" data-id="${esc(x.id)}" ${x.done?'checked':''}> ${esc(x.t)}${x.q?' · '+esc(x.q):''}${x.qty!=null?' · '+esc(x.qty)+' '+esc(x.unit||'un'):''}${x.estimatedCents!=null?' · estimado '+BRL(x.estimatedCents/100)+'/un':''}${x.actualCents!=null?' · real '+BRL(x.actualCents/100)+'/un'+trend:''}</label><button class="x" data-a="shopping-edit" data-id="${esc(n.id)}" data-item="${esc(x.id)}" aria-label="Editar ${esc(x.t)}">✎</button><button class="x" data-a="shopping-item-del" data-id="${esc(n.id)}" data-item="${esc(x.id)}" aria-label="Excluir ${esc(x.t)}">×</button></div>`}).join('')}<datalist id="shopping-suggestions-${esc(n.id)}">${suggest.map(t=>`<option value="${esc(t)}">`).join('')}</datalist><form class="bar" data-shopping-form="${esc(n.id)}"><input class="in grow" name="t" list="shopping-suggestions-${esc(n.id)}" placeholder="Adicionar item" aria-label="Nome do item" required><input class="in" name="q" placeholder="Quantidade" aria-label="Quantidade" style="width:110px"><button class="pill dark">Adicionar</button><details class="shop-extra" style="flex:1 1 100%"><summary>Quantidade numérica e preços (opcional)</summary><div class="bar" style="margin:var(--space-2) 0 0">${shoppingExtra()}</div></details></form>${items.length?`<p class="empty">Estimado: ${BRL(shoppingTotals(items,'estimatedCents').value)}${shoppingTotals(items,'estimatedCents').missing?' · parcial, faltam quantidade ou preço em '+shoppingTotals(items,'estimatedCents').missing+' item(ns)':''}<br>Real: ${BRL(shoppingTotals(items,'actualCents').value)}${shoppingTotals(items,'actualCents').missing?' · parcial, faltam quantidade ou preço em '+shoppingTotals(items,'actualCents').missing+' item(ns)':''}.</p>`:''}${items.some(x=>x.done)?`<button class="pill" data-a="shopping-clear" data-id="${esc(n.id)}">Limpar comprados</button>`:''}<label class="lb">Orçamento estimado (R$)<input class="in" type="text" inputmode="decimal" data-shopping-budget="${esc(n.id)}" value="${n.budget==null?'':esc(n.budget)}" placeholder="Opcional"></label>${actual?`<p class="empty">Última compra registrada: <strong>${BRL(actual.v)}</strong>${n.budget!=null?' · estimativa: '+BRL(n.budget)+' · diferença: '+BRL(actual.v-n.budget):''}.</p>`:''}${history.length?`<details><summary>Histórico de compras (${history.length})</summary>${history.map(x=>`<div class="item"><div class="t">${esc(x.t)}<small>${fmt(x.d)} ${x.d.slice(0,4)}</small></div><strong>${BRL(x.v)}</strong></div>`).join('')}</details>`:''}<div class="bar"><button class="pill" data-a="shopping-share" data-id="${esc(n.id)}">Compartilhar</button><button class="pill" data-a="shopping-copy" data-id="${esc(n.id)}">Duplicar lista</button><button class="pill" data-a="shopping-expense" data-id="${esc(n.id)}">Registrar despesa</button></div><footer class="note-footer">${noteItemTools(n)}</footer></div>`}
function noteHighlights(){const active=S.notes.filter(n=>!n.archived),groups=[['Fixadas',active.filter(n=>n.pin)],['Recentes',active.filter(n=>n.updatedAt).sort((a,b)=>b.updatedAt-a.updatedAt)],['Para revisitar',active.filter(n=>n.revisit)]];if(!groups.some(([,items])=>items.length))return '';return `<details class="note-highlights" id="note-highlights" data-notes-highlights><summary>Notas fixadas, recentes e para revisitar</summary>${groups.map(([name,items])=>items.length?`<div><strong>${name}</strong><div class="bar">${items.slice(0,3).map(n=>`<button class="pill" data-a="lkgo" data-id="nt:${esc(n.id)}">${esc(n.t||'Nota sem título')}</button>`).join('')}</div></div>`:'').join('')}</details>`}
let archiveQuery='';
function arquivados(){const q=archiveQuery.toLocaleLowerCase('pt-BR'),match=values=>values.some(x=>String(x||'').toLocaleLowerCase('pt-BR').includes(q)),notes=S.notes.filter(n=>n.archived&&match([n.t,n.b,...(n.items||[]).map(i=>i.t)])),goals=S.metas.filter(g=>g.archived&&match([g.t])),projects=(S.projects||[]).filter(p=>p.archived&&match([p.t])),tasks=S.tasks.filter(t=>taskPaused(t)&&match([t.t]));return `<div class="top"><h1>Arquivados</h1></div><p class="empty">Notas, listas, metas e tarefas mantêm seus vínculos. Tarefas pausadas por uma meta voltam quando todas as metas que as pausam forem restauradas, salvo se tiverem sido arquivadas individualmente.</p><label class="lb">Buscar<input class="in" id="archive-search" value="${esc(archiveQuery)}" placeholder="Buscar arquivados"></label><div class="panel">${notes.map(n=>`<div class="item"><div class="t">${esc(n.t||'Sem título')}<small>${n.kind==='shopping'?'Lista de compras':'Nota'}</small></div><button class="pill" data-a="lkgo" data-id="nt:${esc(n.id)}">Ver</button><button class="pill" data-a="note-archive" data-id="${esc(n.id)}">Restaurar</button></div>`).join('')}${goals.map(g=>`<div class="item"><div class="t">${esc(g.t||'Meta sem título')}<small>Meta arquivada</small></div><button class="pill" data-a="meta-archive" data-id="${esc(g.id)}">Restaurar meta</button></div>`).join('')}${projects.map(p=>`<div class="item"><div class="t">${esc(p.t)}<small>Projeto arquivado${p.status==='done'?' · '+projectCompletionText(p):''}</small></div><button class="pill" data-a="project-archive" data-id="${esc(p.id)}">Restaurar projeto</button></div>`).join('')}${tasks.map(t=>`<div class="item"><div class="t">${esc(t.t||'Tarefa sem título')}<small>${t.archived?'Tarefa arquivada':'Pausada por meta arquivada'}</small></div>${t.archived?`<button class="pill" data-a="task-archive" data-id="${esc(t.id)}">Restaurar tarefa</button>`:''}</div>`).join('')}${!notes.length&&!goals.length&&!projects.length&&!tasks.length?'<p class="empty">Nenhum item arquivado encontrado.</p>':''}</div>`}

const TASK_TEMPLATES=[{id:'viagem',title:'Planejar viagem',items:['Definir destino e datas','Organizar transporte','Reservar hospedagem']},{id:'projeto',title:'Iniciar projeto',items:['Definir objetivo','Planejar próximas etapas','Revisar andamento']}];
function taskTemplates(){return `<details><summary>Usar modelo de tarefa</summary><form class="bar" id="task-template"><label class="lb">Modelo<select class="in" name="template">${TASK_TEMPLATES.map(t=>`<option value="${t.id}">${t.title}</option>`).join('')}</select></label><label class="lb">Prazo opcional<input class="in" name="date" type="date"></label><label class="lb">Ou prazo relativo<select class="in" name="offset"><option value="">Sem prazo relativo</option><option value="1">Amanhã</option><option value="7">Em 7 dias</option><option value="30">Em 30 dias</option></select></label><button class="pill">Criar tarefa</button></form></details>`}
function readingNote(n,orphan=false){
 const id=esc(n.id),key=noteEditKey(n.id),editing=NOTE_EDIT===key,draft=readLocalDraft(key);
 return `<article class="note c-${esc(n.c||'p')}${plain(n.b).length>400?' note-long':''}" data-lid="nt:${id}">
 ${orphan?'':contextNoteBack(n.id)}
 ${editing?noteEditor(n):`<h2>${esc(n.t||'Nota sem título')}</h2>
 <div class="rt note-reading" data-note-reading data-n="${id}" data-f="b">${n.b?rich(n.b):'<p>Nota sem texto.</p>'}</div>
 ${orphan?'':noteRelated(n)}<footer class="note-footer"><button class="pill" data-a="note-edit" data-id="${id}">${draft?'Continuar edição':'Editar'}</button>
 ${n.pin?'<small>Fixada</small>':''}${orphan?'':noteItemTools(n)}</footer>`}</article>`;
}
function noteItemTools(n){
 const id=esc(n.id),shopping=n.kind==='shopping';
 return `<details class="note-tools" id="note-tools-${id}"><summary>Opções</summary><div class="bar">${lkBtn('nt',n.id)}${noteColorSelect(n)}${noteActions(n)}${shopping?meta(n):''}<button class="x" data-a="pin" data-t="notes" data-id="${id}" aria-pressed="${!!n.pin}">${n.pin?'Desafixar':'Fixar'}</button><button class="x" data-a="delnote" data-id="${id}">${shopping?'Excluir lista':'Excluir nota'}</button></div></details>`;
}
function orphanNoteCards(){
 const prefix=localDraftKey('note-edit').slice(0,-1)+',';
 const keys=new Set(localDraftFallback.keys());
 try{for(let i=0;i<localStorage.length;i++)keys.add(localStorage.key(i))}catch(e){}
 const existing=new Set(S.notes.map(n=>n.id)),cards=[];
 for(const key of keys){
  if(!key?.startsWith(prefix))continue;
  let id;try{id=JSON.parse(key)[3]}catch(e){continue}
  if(typeof id!=='string'||existing.has(id))continue;
  const draft=readLocalDraft(key),original=draft?.original;if(!original)continue;
  cards.push(readingNote({...original,id},true));
 }
 return cards.length?`<section class="note-orphans" data-note-orphans aria-labelledby="note-orphans-title"><h2 id="note-orphans-title">Rascunhos de notas removidas</h2><div class="notes">${cards.join('')}</div></section>`:'';
}
function notas(){
 const list=nList(),visible=list.slice(0,pgN('nt',30));
 const back=contextNoteOrigin&&!visible.some(n=>n.id===contextNoteOrigin.note)?contextNoteBack():'';
 return `<div class="top"><div><span class="crumb">MEU HUB / NOTAS</span><h1>Suas notas<span class="sub-ed">Ideias e referências</span></h1></div><button class="pill" data-v="arquivados">Arquivados</button><div style="display:flex;gap:var(--space-2);flex-wrap:wrap"><button class="pill dark" data-a="addnote">Nova nota</button><button class="pill" data-a="shopping-add">Nova lista de compras</button><details><summary class="pill">Usar modelo</summary><div class="bar">${TPL.map(t=>`<button class="pill" data-a="tpl" data-id="${t.k}">${t.n}</button>`).join('')}</div></details></div></div>
 ${back}${nBar()}${noteHighlights()}<div class="notes">${visible.map(n=>n.kind==='shopping'?shoppingCard(n):readingNote(n)).join('')||(NQ||NTYPE||NSTATUS!=='active'||S.nf||S.ng?'<p class="empty">Nenhuma nota corresponde aos filtros. Ajuste a busca ou os filtros.</p>':emp('nt','Nenhuma nota aqui. Comece em branco ou com um modelo.','Nova nota','data-a="addnote"'))}</div>${pgMore('nt',list.length,30)}${orphanNoteCards()}`;
}

function bulkPlan(mode='plan'){
 const weekly=mode==='week',due=mode==='due',prefix=weekly?'bulk-week':due?'bulk-due':'bulk';
 const choices=weekly?weeklyTaskChoices():S.tasks.filter(taskReady).map(t=>({t,reason:!t.id?'Sem identificador: altere individualmente':t.rc?'Recorrente: altere individualmente':''}));
 if(!choices.length)return '';
 const eligible=weekly?choices.filter(x=>!x.reason):choices;
 const excluded=weekly?choices.filter(x=>x.reason):[];
 const taskDate=t=>t.due?'Prazo '+(weekly?(dtBR(t.due)||'sem data válida'):fmt(t.due)):'Sem prazo';
 const plannedDate=t=>t.hd?(weekly?(dtBR(t.hd)||'data não identificada'):fmt(t.hd)+' '+t.hd.slice(0,4)):'';
 const rows=eligible.map(({t,reason})=>`<label class="item"><input type="checkbox" name="task" value="${esc(t.id)}" ${reason?'disabled':''}><span class="t">${esc(t.t||'Tarefa sem título')}<small>${esc(reason||taskDate(t))}${weekly?' · '+fdur(taskMinutes(t)):''}${t.hd?' · Planejada para '+esc(plannedDate(t)):''}${t.bk?' · Horário agendado permanece inalterado':''}</small></span></label>`).join('');
 const omissions=excluded.length?`<details data-week-excluded><summary>Tarefas fora da distribuição (${excluded.length})</summary>${excluded.map(({t,reason})=>`<div class="item"><div class="t">${esc(t.t||'Tarefa sem título')}<small>${reason}</small></div></div>`).join('')}</details>`:'';
 const instructions=weekly?'Escolha tarefas e confira o que cabe em sete dias. Sem duração, a tarefa ocupa 30 min.':due?'Escolha o novo prazo. O planejamento e os horários não mudam. Tarefas recorrentes precisam de alteração individual.':'Selecione tarefas e escolha uma data. O prazo não muda. Tarefas recorrentes precisam de alteração individual.';
 const dateMin=weekly?weeklyEarliestDate(new Date()):'';
 const preview=`<div data-bulk-preview ${weekly?'':'aria-live="polite"'}></div>`;
 const confirm=`<button type="button" class="pill dark" data-a="${prefix}-apply" hidden>${weekly?'Confirmar encaixes':due?'Confirmar alteração de prazo':'Confirmar planejamento'}</button>`;
 return `<details ${weekly?'id="weekly-plan"':''}><summary>${weekly?'Distribuir tarefas na semana':due?'Alterar prazo de várias tarefas':'Planejar várias tarefas'}</summary>
 <form class="panel" id="${weekly||due?prefix:'bulk-plan'}">
 <p class="empty">${eligible.length?instructions:'Nenhuma tarefa disponível para distribuição.'}</p>
 ${rows}${omissions}
 ${eligible.length?`<label class="lb">${weekly?'Início dos sete dias':due?'Novo prazo':'Planejar para'} <input class="in" type="date" name="date" required ${weekly?`min="${dateMin}" value="${dateMin}"`:''}></label>
 <div class="bar"><button type="button" class="pill" data-a="${prefix}-preview">${weekly?'Gerar prévia':'Revisar seleção'}</button>${weekly?'':confirm}<button type="button" class="pill" data-a="${prefix}-cancel">Cancelar</button></div>
 ${weekly?'<p role="status" data-week-plan-status></p>':''}${preview}${weekly?confirm:''}`:'<p role="status" data-week-plan-status></p>'}
 </form></details>`;
}
function weeklyPlanPreview(plan){
 const dayLabel=date=>DIAF[new Date(date+'T12:00').getDay()]+' · '+dtBR(date);
 const dueLabel=t=>{
  if(!t.due)return '';
  if(!projectDate(t.due))return ' · Prazo sem data válida';
  return t.due<plan.dateNow?' · Prazo vencido em '+dtBR(t.due):' · Prazo em '+dtBR(t.due);
 };
 const dayRows=plan.days.map(day=>`<div class="item" data-week-plan-day="${day.date}"><div class="t">
 <strong>${dayLabel(day.date)}</strong>
 <small>${day.windows.length?'Janelas '+day.windows.map(w=>esc(w.start)+'–'+esc(w.end)).join(' · '):'Indisponível'}</small>
 <small>Carga atual ${fdur(day.tot)} · Com encaixes ${fdur(day.load)} de ${fdur(day.cap)}</small>
 ${day.slots.length?`<ul class="week-plan-slots">${day.slots.map(({t,h,duration})=>`<li>${esc(t.t||'Tarefa sem título')}<small>${h}–${hm(mm(h)+duration)} · ${fdur(duration)}${dueLabel(t)}</small></li>`).join('')}</ul>`:''}
 </div></div>`).join('');
 const missed=plan.missed.length?`<h3>Sem encaixe</h3>${plan.missed.map(({t,reason})=>`<div class="item"><div class="t">${esc(t.t||'Tarefa sem título')}<small>${reason} · ${fdur(taskMinutes(t))}${dueLabel(t)}</small></div></div>`).join('')}`:'';
 return `<h3 tabindex="-1">Prévia dos sete dias</h3>${dayRows}${missed}`;
}
function projectsOverview(){const names=[...new Set([...S.tasks.map(t=>t.pj),...(S.fin.tx||[]).map(t=>t.pj)].filter(Boolean))].sort();if(!names.length)return '';return `<details class="panel"><summary>Visão dos projetos</summary><p class="empty">Agrupamento pelos nomes já usados em tarefas e lançamentos. Notas e metas aparecem quando ligadas às tarefas; valores consideram cada lançamento uma vez.</p>${names.map(name=>{const tasks=S.tasks.filter(t=>t.pj===name),ids=new Set(),tx=(S.fin.tx||[]).filter(t=>t.pj===name&&isExpense(t)&&t.id&&!ids.has(t.id)&&ids.add(t.id)),refs=[...new Set(tasks.flatMap(t=>lkOf('tk:'+t.id)).filter(x=>x.startsWith('nt:')))],notes=refs.map(x=>lkItem(x)).filter(Boolean),goals=S.metas.filter(g=>tasks.some(t=>t.mt===g.id));return `<details><summary>${esc(name)} · ${tasks.filter(t=>taskReady(t)).length} tarefas pendentes · despesas ${BRL(tx.reduce((v,t)=>v+(+t.v||0),0))}</summary><p class="empty">Tarefas: ${tasks.length} · notas ligadas: ${notes.length} · metas ligadas: ${goals.length}. Despesas incluem valores futuros cadastrados.</p><div class="bar">${tasks.map(t=>`<button class="pill" data-a="lkgo" data-id="tk:${esc(t.id)}">${esc(t.t)}</button>`).join('')}${notes.map(r=>`<button class="pill" data-a="lkgo" data-id="nt:${esc(r.it.id)}">${esc(r.it.t||'Nota sem título')}</button>`).join('')}${goals.length?'<button class="pill" data-v="metas">Ver metas ligadas</button>':''}${tx.length?'<button class="pill" data-a="sgo" data-view="financas" data-tab="lanc">Ver lançamentos</button>':''}</div></details>`}).join('')}</details>`}
function projectDate(v){return v===undefined||v===''||(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&ds(new Date(v+'T12:00'))===v)}
function projectNextTask(p,tasks=S.tasks){
 return p.nextTask&&(p.refs||[]).some(r=>r.id==='tk:'+p.nextTask)?tasks.find(t=>t.id===p.nextTask&&taskReady(t)):undefined;
}
function projectCompletionText(p){
 return p.completedOn&&projectDate(p.completedOn)?'Concluído em '+dtBR(p.completedOn):'Data de conclusão não informada';
}
function projectOptions(p){const have=new Set((p.refs||[]).map(x=>x.id)),groups=[['Tarefas','tk',S.tasks],['Metas','mt',S.metas],['Notas e listas','nt',S.notes],['Despesas','tx',(S.fin.tx||[]).filter(t=>t.k==='out')]];return groups.map(([label,ty,items])=>{const opts=items.filter(x=>x.id&&!have.has(ty+':'+x.id)).map(x=>`<option value="${esc(ty+':'+x.id)}">${esc(ty==='tx'?x.t+' · '+BRL(x.v):x.t||'Sem título')}</option>`).join('');return opts?`<optgroup label="${label}">${opts}</optgroup>`:''}).join('')}
function projectStats(p){
 const refs=[...new Set((p.refs||[]).map(x=>x.id))],rows=refs.map(ref=>({ref,item:lkItem(ref)})),seen=new Set(),tIds=new Set(),pTasks=[];
 let cost=rows.reduce((sum,r)=>{if(!r.item||r.item.ty!=='tx'||r.item.it.k!=='out'||seen.has(r.item.id))return sum;seen.add(r.item.id);return sum+(+r.item.it.v||0)},0);
 (S.fin.tx||[]).forEach(t=>{if(isExpense(t)&&p.t&&t.pj===p.t&&(!t.id||!seen.has(t.id))){if(t.id)seen.add(t.id);cost+=+t.v||0}});
 cost=Math.round(cost*100)/100;
 rows.forEach(r=>{if(r.item&&r.item.ty==='tk'&&!tIds.has(r.item.id)){tIds.add(r.item.id);pTasks.push(r.item.it)}});
 S.tasks.forEach(t=>{if(p.t&&t.pj===p.t&&(!t.id||!tIds.has(t.id))){if(t.id)tIds.add(t.id);pTasks.push(t)}});
 return{refs,rows,cost,pTasks,tDone:pTasks.filter(t=>t.done).length,bud:+p.budget||0};
}
function projectCard(p){
 const{rows,cost,pTasks,tDone,bud}=projectStats(p),bp=bud>0?Math.round(cost/bud*100):0,options=projectOptions(p);
 const taskBar=pTasks.length?`<div style="margin:var(--space-1) 0"><small>Tarefas: ${tDone}/${pTasks.length} concluídas</small><div class="fb" style="margin-top:var(--space-1)"><i style="width:${Math.round(tDone/pTasks.length*100)}%"></i></div></div>`:'';
 const budBar=bud>0?`<div style="margin:var(--space-1) 0"><small>Orçamento: ${BRL(cost)} de ${BRL(bud)} (${bp}%)${cost>bud?' · acima do orçamento':''}</small><div class="fb ${cost>bud?'o':bp>85?'w':''}" style="margin-top:var(--space-1)"><i style="width:${Math.min(100,bp)}%"></i></div></div>`:'';
 const done=p.status==='done',next=projectNextTask(p);
 const statusDate=done?projectCompletionText(p):p.reviewDate&&projectDate(p.reviewDate)?'Revisão em '+dtBR(p.reviewDate):'';
 const dates=`<label class="lb" ${done?'':'hidden'}>Data de conclusão<input class="in" type="date" name="completedOn" value="${p.completedOn&&done&&projectDate(p.completedOn)?esc(p.completedOn):''}" ${done?'':'disabled'}></label>
 <label class="lb" ${done?'hidden':''}>Data de revisão (opcional)<input class="in" type="date" name="reviewDate" value="${p.reviewDate&&projectDate(p.reviewDate)?esc(p.reviewDate):''}" ${done?'disabled':''}></label>`;
 return `<article class="panel" data-project="${esc(p.id)}" data-lid="prj:${esc(p.id)}"><div class="top"><h2>${esc(p.t)}</h2><span class="chip">${p.status==='done'?'Concluído':'Em andamento'}</span></div><p class="empty">${p.start?'Início '+fmt(p.start)+' '+p.start.slice(0,4):'Sem data de início'} · ${p.end?'Prazo '+fmt(p.end)+' '+p.end.slice(0,4):'Sem prazo'} · Despesas vinculadas: ${BRL(cost)} (inclui futuras)${statusDate?' · '+statusDate:''}</p>
 ${taskBar}${budBar}${!done&&p.nextTask&&!next?'<p class="empty">O próximo passo escolhido não está disponível. Escolha outra tarefa vinculada.</p>':''}${rows.map(r=>`<div class="item"><div class="t">${r.item?esc(r.item.lb):'Item indisponível'}<small>${r.item?esc(TRC[r.item.ty].n):'O registro pode ter sido removido.'}${r.item?.ty==='tk'&&taskBlocked(r.item.it)?' · '+TASK_DEPENDENCY_LABELS[taskDependencyStatus(r.item.it)]:''}</small></div><span class="project-actions">${r.item&&r.item.ty==='tk'&&taskReady(r.item.it)?`<button class="pill" data-a="project-next" data-id="${esc(p.id)}" data-ref="${esc(r.item.id)}" aria-pressed="${p.nextTask===r.item.id}">${p.nextTask===r.item.id?'Próximo passo escolhido':'Escolher próximo passo'}</button>`:''}${r.item?`<button class="pill" data-a="project-open" data-id="${esc(r.ref)}">Abrir</button>`:''}<button class="x" data-a="project-unlink" data-id="${esc(p.id)}" data-ref="${esc(r.ref)}" aria-label="Remover vínculo">×</button></span></div>`).join('')||'<p class="empty">Nenhum item vinculado ainda.</p>'}${contextNotes('prj:'+p.id,pTasks,rows.filter(r=>r.item?.ty==='nt').map(r=>r.ref))}<details id="project-link-${encodeURIComponent(p.id)}"><summary>Vincular item existente</summary>${options?`<form class="bar" data-project-link="${esc(p.id)}"><select class="in grow" name="ref" aria-label="Item para vincular" required><option value="">Escolha um item</option>${options}</select><button class="pill">Vincular</button></form>`:'<p class="empty">Não há itens disponíveis para vincular.</p>'}</details><details id="project-edit-${encodeURIComponent(p.id)}"><summary>Editar projeto</summary><form class="bar" data-project-edit="${esc(p.id)}"><label class="lb grow">Nome<input class="in" name="t" value="${esc(p.t)}" required maxlength="120"></label><label class="lb">Situação<select class="in" name="status"><option value="active" ${p.status==='active'?'selected':''}>Em andamento</option><option value="done" ${p.status==='done'?'selected':''}>Concluído</option></select></label>${dates}<label class="lb">Início<input class="in" type="date" name="start" value="${esc(p.start||'')}"></label><label class="lb">Prazo<input class="in" type="date" name="end" value="${esc(p.end||'')}"></label><label class="lb">Orçamento (R$, opcional)<input class="in" name="budget" inputmode="decimal" value="${p.budget!=null?esc(String(p.budget).replace('.',',')):''}" placeholder="Opcional"></label><button class="pill">Salvar</button></form></details><div class="bar"><button class="pill" data-a="project-archive" data-id="${esc(p.id)}">Arquivar projeto</button><button class="pill" data-a="project-delete" data-id="${esc(p.id)}">Excluir projeto</button></div></article>`;
}
function projetos(){const list=(S.projects||[]).filter(p=>!p.archived);return `<div class="top"><div><span class="crumb">MEU HUB / PROJETOS</span><h1>Projetos<span class="sub-ed">Frentes em andamento</span></h1></div><button class="pill" data-v="arquivados">Arquivados</button></div><p class="empty">Reúna referências sem copiar tarefas, metas, notas ou despesas. Arquivar ou excluir um projeto não altera os itens vinculados.</p><div class="cards">${list.map(projectCard).join('')||'<div class="panel"><p class="empty">Nenhum projeto ainda. Crie um abaixo.</p></div>'}</div><form class="panel" id="project-create"><h2>Novo projeto</h2><div class="bar"><label class="lb grow">Nome<input class="in" name="t" maxlength="120" required></label><label class="lb">Início (opcional)<input class="in" type="date" name="start"></label><label class="lb">Prazo (opcional)<input class="in" type="date" name="end"></label><label class="lb">Orçamento (R$, opcional)<input class="in" name="budget" inputmode="decimal" placeholder="Opcional"></label><button class="pill dark">Criar projeto</button></div></form>`}
function taskList(){
 return readTaskDependencies(()=>S.tasks.filter(t=>!taskPaused(t)&&(S.filter==='all'||S.filter==='waiting'&&taskWaiting(t)||S.filter==='blocked'&&taskBlocked(t)||S.filter==='open'&&taskReady(t)||S.filter==='done'&&t.done)&&(!S.pf||t.pj===S.pf)).sort((a,b)=>grp(a)-grp(b)));
}
function taskTurno(t){if(t.turno)return t.turno;if(t.bk&&t.bk.h){const hr=+t.bk.h.slice(0,2);return hr<12?'m':hr<18?'t':'n'}return ''}
function tarefasWeek(L){
 const dow=(today.getDay()+6)%7,start=add(today,-dow+(S.wk||0)*7),turns=[['','Qualquer hora'],['m','Manhã'],['t','Tarde'],['n','Noite']];
 const nav=`<div class="bar" style="align-items:center;margin-bottom:var(--space-3)"><button class="pill" data-a="twk" data-n="-1">‹ Anterior</button><button class="pill" data-a="twk" data-n="0">Esta semana</button><button class="pill" data-a="twk" data-n="1">Próxima ›</button><span class="empty" style="padding:0">${fmt(ds(start))} – ${fmt(ds(add(start,6)))}</span></div>`;
 let cols='';
 for(let i=0;i<7;i++){
  const d=add(start,i),k=ds(d),dayTasks=L.filter(t=>(t.hd||t.due)===k);
  const body=turns.map(([tk,tl])=>{
   const items=dayTasks.filter(t=>taskTurno(t)===tk);
   const cards=items.map(t=>{const blocked=taskBlocked(t);return `<div class="item ${t.done?'done':''}" draggable="${!taskWaiting(t)&&!blocked}" data-dt="${t.id}" data-lid="tk:${t.id}" style="margin-bottom:var(--space-1);padding:var(--space-2)"><input type="checkbox" class="chk sm" data-a="tog" data-id="${t.id}" ${t.done?'checked':''} ${blocked?'disabled':''} aria-label="Concluir"><div class="t" style="font-size:13px">${esc(t.t)}<small>${tkMeta(t)}</small>${blocked?taskDependencyEditButton(t):''}</div></div>`}).join('');
   return `<div class="tturno" data-tday="${k}" data-tturno="${tk}"><div class="turno-hd">${tl}</div>${cards||`<div class="tturno-drop">Solte aqui</div>`}</div>`;
  }).join('');
  cols+=`<div class="day ${k===T?'today':''}" data-tday="${k}" data-tturno=""><h3>${DIA[d.getDay()]}<small>${d.getDate()} ${MES[d.getMonth()]}</small></h3>${body}</div>`;
 }
 const pickWeek=S.tasks.some(t=>taskReady(t)&&t.id&&!t.rc&&!t.bk)?'<div class="bar"><button class="pill" data-a="bulk-week-select">Selecionar tarefas para distribuir</button></div>':'';
 return nav+`<section aria-labelledby="tasks-week-heading"><h2 id="tasks-week-heading" class="week-heading">Tarefas da semana</h2><div class="week">${cols}</div>${pickWeek}</section>`;
}
function tarefas(){
 const L=taskList(),wk=S.tmode==='week',editing=cur('tk','tasks');
 const editIndex=L.indexOf(editing);
 const editorOutsideList=editing&&(wk||editIndex<0||editIndex>=pgN('tk',60))?tkForm(editing,true):'';
 const F=[['all','Todas'],['open','Pendentes'],['waiting','Aguardando'],['blocked','Bloqueadas'],['done','Concluídas']];
 const viewBtns=`<button class="pill ${!wk?'on':''}" data-a="tmode" data-id="list">Lista</button><button class="pill ${wk?'on':''}" data-a="tmode" data-id="week">Semana</button>`;
 const listHtml=`<div class="panel hero">${L.slice(0,pgN('tk',60)).map((t,i)=>{const waiting=taskWaiting(t),blocked=taskBlocked(t),ready=taskReady(t);return gh(L,i)+`<div class="item ${t.done?'done':''}${(t.sub||[]).length?' hs':''}" draggable="${!waiting&&!blocked}" data-dt="${t.id}" data-lid="tk:${t.id}"><input type="checkbox" class="chk" data-a="tog" data-id="${t.id}" ${t.done?'checked':''} ${blocked?'disabled':''} aria-label="Concluir"><div class="t">${esc(t.t)}<small>${tkMeta(t)}</small>${contextNotes('tk:'+t.id,[t])}${subs(t)}</div>${ready?`<button class="x" data-a="plan" data-id="${t.id}" aria-label="${t.hd===T?'Tirar do dia de hoje':'Planejar para hoje'}" title="${t.hd===T?'Tirar do dia de hoje':'Planejar para hoje'}">${ic(t.hd===T?'starfill':'star')}</button>`:''}${lkOf('tk:'+t.id).filter(r=>lkItem(r)).length?lkBtn('tk',t.id):''}<details class="mnu"><summary class="x" aria-label="Mais ações: ${esc(t.t)}" title="Mais ações">${ic('dots')}</summary><div class="mm">${(waiting&&!blocked||blocked&&taskDependencyStatus(t)==='done')?taskResumeButton(t,'mi'):''}${ready?`<button class="mi" data-a="snooze" data-id="${t.id}">${ic('skip')}Adiar para amanhã</button>`:''}${ready?`<button class="mi" data-a="focus" data-id="${t.id}">${ic('play')}Iniciar foco (25 min)</button>`:''}${ready&&t.id&&!t.rc&&!t.bk?`<button class="mi" data-a="bulk-week-select" data-id="${esc(t.id)}">Selecionar para a semana</button>`:''}<button class="mi" data-a="tmv" data-id="${t.id}" data-n="-1">${ic('up')}Mover para cima</button><button class="mi" data-a="tmv" data-id="${t.id}" data-n="1">${ic('down')}Mover para baixo</button>${lkOf('tk:'+t.id).filter(r=>lkItem(r)).length?'':`<button class="mi" data-a="lkopen" data-id="tk:${t.id}">${ic('link')}Ligar a outro item</button>`}<button class="mi" data-a="ed" data-t="tk" data-id="${t.id}">${ic('edit')}Editar</button>${t.done&&t.rc?'':`<button class="mi" data-a="task-archive" data-id="${t.id}">Arquivar tarefa</button>`}<button class="mi dng" data-a="deltk" data-id="${t.id}">Excluir tarefa</button></div></details></div>${editing===t?tkForm(t):''}`}).join('')||emp('tk','Nenhuma tarefa por aqui.','Adicionar tarefa','data-a="focusform" data-id="#ftk"')}${pgMore('tk',L.length,60)}
 ${S.tasks.some(t=>t.done&&!t.archived)?'<button class="pill" data-a="clear">Limpar concluídas</button>':''}</div>`;
 return `<div class="top"><div><span class="crumb">MEU HUB / TAREFAS</span><h1>Tarefas</h1></div></div>
 <details id="task-filters" class="task-filters"><summary>Visualização e filtros · ${wk?'Semana':'Lista'} · ${F.find(f=>f[0]===S.filter)?.[1]||'Todas'}${S.pf?' · '+esc(S.pf):''}</summary><div class="bar">${viewBtns}${F.map(f=>`<button class="pill ${S.filter===f[0]?'on':''}" data-a="filter" data-id="${f[0]}">${f[1]}</button>`).join('')}</div>${pjBar()}${favoriteQueries('tarefas')}</details>
 ${tkForm()}${editorOutsideList}
 ${wk?tarefasWeek(L):listHtml}${projectsOverview()}<section class="panel" data-task-settings style="margin-top:var(--space-4)"><h2>Configurações e ferramentas</h2><button class="pill" data-a="sorttk">Ordenar por prazo</button>${taskTemplates()}${bulkPlan()}${bulkPlan('due')}${bulkPlan('week')}</section>`;
}

function links(){
 const list=S.links.filter(l=>!S.lc||(l.cat||'Outros')===S.lc).sort((a,b)=>!!b.pin-!!a.pin);
 const dashLink=list.length?`<button type="button" class="dashed-add" data-a="focusform" data-id="#flk"><span class="dplus" aria-hidden="true">+</span><strong>Novo link</strong><small>Adicionar referência</small></button>`:'';
 return `<div class="top"><div><span class="crumb">MEU HUB / LINKS</span><h1>Seus links<span class="sub-ed">Acessos rápidos</span></h1></div></div>
 ${lkForm()}
 ${lkBar()}<div class="links">${dashLink}${list.map(l=>`<article class="link c-${l.c}" data-lid="lk:${l.id}"><a class="link-main" href="${esc(safeUrl(l.u))}" target="_blank" rel="noopener"><span class="ico" style="background:hsl(${hue(l.u)} 55% 36%)" aria-hidden="true">${esc(ini(l.n))}</span><strong>${esc(l.n)}</strong><small>${esc(l.u.replace(/^https?:\/\//,''))}</small></a><div class="link-meta">${l.k?`<kbd>${esc(l.k)}</kbd>`:''}<span class="chip" style="background:rgba(0,0,0,.12)">${esc(l.cat||'Outros')}</span>${tagsU(l).map(t=>`<button type="button" class="chip tgc" data-a="tagv" data-id="${esc(t)}">#${esc(t)}</button>`).join('')}</div><div class="link-actions">${lkBtn('lk',l.id,'l')}<button type="button" class="x e p" data-a="pin" data-t="links" data-id="${l.id}" aria-label="Fixar link">${l.pin?'★':'☆'}</button><button type="button" class="x e" data-a="ed" data-t="lk" data-id="${l.id}" aria-label="Editar link">✎</button><button type="button" class="x" data-a="dellk" data-id="${l.id}" aria-label="Excluir link">×</button></div></article>`).join('')||emp('lk','Nenhum link salvo ainda.','Adicionar link','data-a="focusform" data-id="#flk"')}</div>`;
}

let Q='',ED=null;
const PR={a:['Alta','p'],m:['Média','y'],b:['Baixa','g']};
const cur=(t,k)=>ED&&ED.t===t?S[k].find(x=>x.id===ED.id):null;
const cancelBtn=e=>e?'<button type="button" class="pill" data-a="cancel">Cancelar</button>':'';
const tsort=(a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||'amb'.indexOf(a.p||'m')-'amb'.indexOf(b.p||'m');
const tkMeta=t=>{const p=PR[t.p||'m'],late=t.due&&!t.done&&t.due<T,status=t.done?'':taskDependencyStatus(t);return `${status?`<span class="chip">${TASK_DEPENDENCY_LABELS[status]}</span>`:''}${taskWaiting(t)?`<span class="chip">Aguardando</span> ${esc(t.waitFor||'')} · revisar ${fmt(t.waitReviewDate)} `:''}<span class="chip c-${p[1]}">${p[0]}</span>${t.pj?`<span class="chip c-b">${esc(t.pj)}</span>`:''}${t.dur?`<span class="chip c-g">${fdur(t.dur)}</span>`:''}${t.bk?`<span class="chip c-y">${fmt(t.bk.d)} ${t.bk.h}</span>`:''}${(t.sub||[]).length?`<span class="chip c-g">${t.sub.filter(s=>s.done).length}/${t.sub.length}</span>`:''}${t.rc?'<span class="chip c-p">repete</span>':''}${t.pm?`<span class="chip c-y">${t.pm}× foco</span>`:''}${tagChips(t)}${t.mt&&S.metas.some(g=>g.id===t.mt)?`<span class="chip c-p">meta: ${esc(S.metas.find(g=>g.id===t.mt).t)}</span>`:''}${t.due?`<span class="${late?'late':''}">${late?'Atrasada, ':''}prazo ${fmt(t.due)}</span>`:''}`};
const taskDependencyVersion=t=>JSON.stringify([taskDependencyIds(t).sort(),!!t?.wait,t?.waitFor||'',t?.waitReviewDate||'']);
function taskDependencyOption(id,t,checked){
 const title=t?.t||(t?'Tarefa sem título':'Tarefa indisponível');
 const status=!t?'Referência: '+id:taskPaused(t)?'Bloqueador arquivado ou pausado':t.done?'Concluída':'Pendente';
 return `<label class="item"><input class="chk" type="checkbox" name="blockedBy" value="${esc(id)}" ${checked?'checked':''}><span class="t">${esc(title)}<small>${esc(status)}</small></span></label>`;
}
function taskDependencyFields(e){
 const ids=taskDependencyIds(e),selected=new Set(ids),index=taskDependencyIndex();
 const choices=[...index].filter(([id,t])=>t&&id!==e?.id&&!selected.has(id)&&!taskPaused(t));
 const status=taskDependencyStatus(e),warning=status==='cycle'?'Ciclo nas dependências. Desmarque um vínculo para corrigir.':status==='unavailable'?'Bloqueador indisponível. Confira o vínculo ou desmarque para removê-lo.':'';
 return `<details id="${e?'task-edit-dependencies':'task-create-dependencies'}" data-task-dependency-links ${ids.length?'open':''} ${!ids.length&&!choices.length?'hidden':''}><summary>Bloqueada por tarefas</summary>
 <p class="empty">Selecione as tarefas que precisam ser concluídas primeiro. Depois, confirme a retomada. Se a tarefa se repetir, os vínculos valem só para esta ocorrência.</p>
 ${warning?`<p class="empty">${warning}</p>`:''}
 <div data-linked-blockers>${ids.map(id=>taskDependencyOption(id,index.get(id),true)).join('')}</div>
 ${choices.length?`<details id="${e?'task-edit-dependency-options':'task-create-dependency-options'}" data-task-dependency-options><summary>Escolher bloqueadores</summary>${choices.map(([id,t])=>taskDependencyOption(id,t,false)).join('')}</details>`:'<p class="empty">Nenhuma outra tarefa disponível para vincular.</p>'}</details>`;
}
function tkForm(e,outsideList=false){
 const options=`<div class="bar task-extra-fields"><label class="lb capture-label">Prazo<input class="in" type="date" name="due" value="${e?.due||''}"></label><label class="lb capture-label">Prioridade<select class="in" name="p">${Object.entries(PR).map(([k,v])=>`<option value="${k}" ${(e?.p||'m')===k?'selected':''}>${v[0]}</option>`).join('')}</select></label><label class="lb capture-label">Duração<select class="in" name="dur"><option value="">Sem duração</option>${[15,30,45,60,90,120,180].map(m=>`<option value="${m}" ${e?.dur===m?'selected':''}>${fdur(m)}</option>`).join('')}</select></label><label class="lb capture-label">Etiquetas<input class="in" name="tg" list="alltags" value="${esc(e?.tg||'')}"></label><label class="lb capture-label">Projeto<input class="in" name="pj" list="pjs" value="${esc(e?.pj||'')}"></label><label class="lb capture-label">Repetição<select class="in" name="rc">${[['','Não repete'],['d','Todo dia'],['w','Toda semana'],['m','Todo mês']].map(([v,label])=>`<option value="${v}" ${(e?.rc||'')===v?'selected':''}>${label}</option>`).join('')}</select></label></div>`;
 return `<form class="task-capture${e?' panel':''}" id="${e?'ftk-edit':'ftk'}" ${e?`data-task-dependency-before="${esc(taskDependencyVersion(e))}"`:''}>
 ${outsideList?'<p class="empty">A edição continua aberta enquanto você consulta outras tarefas.</p>':''}
 <div class="bar task-capture-row"><label class="lb capture-label grow">${e?'Editar tarefa':'Tarefa'}<input class="in grow" name="t" placeholder="O que precisa ser feito?" value="${esc(e?.t||'')}" required></label><button class="pill dark">${e?'Salvar alterações':'Adicionar tarefa'}</button>${cancelBtn(e)}</div>
 <details id="${e?'task-edit-options':'task-create-options'}" ${e?'open':''}><summary>Opções da tarefa</summary>${options}
 <details ${e?.wait?'open':''}><summary>Aguardando retorno</summary><div class="bar"><label class="lb">Situação<select class="in" name="wait"><option value="">Sem espera manual</option><option value="yes" ${e?.wait?'selected':''}>Aguardando</option></select></label><label class="lb grow">De quem ou do que depende<input class="in" name="waitFor" maxlength="240" value="${esc(e?.waitFor||'')}"></label><label class="lb">Revisar em<input class="in" name="waitReviewDate" type="date" value="${e?.waitReviewDate||''}"></label></div><p class="empty">A espera sai das sugestões e da carga do dia. Prazo e planejamento são preservados.</p></details>${taskDependencyFields(e)}</details>
 ${e?'':'<div class="bar task-draft" data-task-draft hidden><small role="status" data-task-draft-status></small><button type="button" class="pill" data-a="task-draft-discard">Descartar rascunho</button></div>'}</form>`;
}
function lkForm(){const e=cur('lk','links');return `<form class="bar" id="flk"><input class="in grow" name="n" placeholder="Nome" value="${e?esc(e.n):''}" required><input class="in grow" name="u" placeholder="https://…" value="${e?esc(e.u):''}" required><input class="in" name="tg" list="alltags" placeholder="Etiquetas" value="${e?esc(e.tg||''):''}" aria-label="Etiquetas"><select class="in" name="cat" aria-label="Categoria">${CATS.map(c=>`<option ${e&&e.cat===c?'selected':''}>${c}</option>`).join('')}</select><select class="in" name="k" aria-label="Atalho">${['','1','2','3','4','5','6','7','8','9'].map(k=>`<option value="${k}" ${e&&e.k===k?'selected':''}>${k?'Atalho '+k:'Sem atalho'}</option>`).join('')}</select><button class="pill dark">${e?'Salvar alterações':'Salvar link'}</button>${cancelBtn(e)}</form>`}
function agHead(){
 const e=cur('ev','events'),m=S.mode==='month',f=new Date(today.getFullYear(),today.getMonth()+S.mo,1);
 const mb=(k,l)=>`<button class="pill ${S.mode===k?'on':''}" data-a="mode" data-id="${k}">${l}</button>`;
 return `<div class="top"><div><span class="crumb">MEU HUB / AGENDA</span><h1>${agTitle(f)}</h1></div><div style="display:flex;gap:var(--space-2);flex-wrap:wrap"><details id="agenda-display"><summary>Visualização · ${S.mode==='day'?'Dia':S.mode==='month'?'Mês':'Semana'}</summary><div class="bar">${mb('day','Dia')}${mb('week','Semana')}${mb('month','Mês')}</div></details><button class="pill" data-a="nav" data-n="-1">‹ Anterior</button><button class="pill" data-a="nav" data-n="0">Hoje</button><button class="pill" data-a="nav" data-n="1">Próxima ›</button></div></div>
 <details id="agenda-create" ${e?'open':''}><summary>${e?'Editar evento':'Novo evento'}</summary><form class="bar ${e?'advo':''}" id="fev"><label class="lb capture-label grow">Evento<input class="in grow" name="t" placeholder="Novo evento" value="${e?esc(e.t):''}" required></label><label class="lb capture-label">Data<input class="in" type="date" name="d" value="${e?e.d:S.mode==='day'?ds(add(today,S.dy)):T}" required></label><label class="lb capture-label">Início<input class="in" type="time" name="h" value="${e?e.h:'09:00'}" required></label><span class="adv"><label class="lb capture-label">Etiquetas<input class="in" name="tg" list="alltags" placeholder="Etiquetas" value="${e?esc(e.tg||''):''}" aria-label="Etiquetas"></label><label class="lb capture-label">Término<input class="in" type="time" name="h2" value="${e&&e.e||''}" aria-label="Horário de término" title="Horário de término (opcional)"></label><select class="in" name="c">${[['y','Amarelo'],['b','Azul'],['p','Rosa'],['g','Verde']].map(c=>`<option value="${c[0]}" ${(e?e.c:COL[S.events.length%4])===c[0]?'selected':''}>${c[1]}</option>`).join('')}</select><select class="in" name="r" aria-label="Repetição">${RP.map(x=>`<option value="${x[0]}" ${e&&(e.r||'')===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select><select class="in" name="rm" aria-label="Lembrete">${RM.map(x=>`<option value="${x[0]}" ${e&&String(e.rm||'')===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select></span><button type="button" class="pill" data-a="adv">${e?'Menos opções':'Mais opções'}</button><button class="pill dark">${e?'Salvar alterações':'Adicionar evento'}</button>${cancelBtn(e)}</form></details>`;
}
function month(){
 const f=new Date(today.getFullYear(),today.getMonth()+S.mo,1),m=f.getMonth(),s=add(f,-((f.getDay()+6)%7));
 let h=['seg','ter','qua','qui','sex','sáb','dom'].map(x=>`<div class="mh">${x}</div>`).join(''),c='';
 for(let i=0;i<42;i++){const d=add(s,i),k=ds(d);if(i===35&&d.getMonth()!==m)break;
  const ev=evOn(k);
  c+=`<button class="cell ${d.getMonth()!==m?'out':''} ${k===T?'today':''}" data-a="pick" data-id="${k}" data-day="${k}"><b>${d.getDate()}</b>${ev.slice(0,3).map(e=>`<span class="mev c-${e.c}">${e.h} ${esc(e.t)}</span>`).join('')}${ev.length>3?`<small>+${ev.length-3} mais</small>`:''}</button>`}
 return `<div class="month">${h}${c}</div>`;
}
const AUDIT_KEY='hub-history',AUDIT_LABELS={archive:'Nota ou lista arquivada',restore:'Nota ou lista restaurada',taskArchive:'Tarefa arquivada',taskRestore:'Tarefa restaurada',goalArchive:'Meta arquivada',goalRestore:'Meta restaurada',projectArchive:'Projeto arquivado',projectRestore:'Projeto restaurado',projectComplete:'Projeto concluído',projectReopen:'Projeto reaberto',projectDelete:'Projeto enviado à lixeira',taskDelete:'Tarefa enviada à lixeira',noteDelete:'Nota ou lista enviada à lixeira',txDelete:'Lançamento enviado à lixeira',reviewStart:'Revisão de assinatura marcada',reviewEnd:'Revisão de assinatura concluída',reviewTask:'Tarefa de revisão criada',undo:'Alteração desfeita',redo:'Alteração refeita',backupRestore:'Backup restaurado',snapshotRestore:'Versão restaurada',trashRestore:'Itens restaurados da lixeira'};
function auditClean(events){const seen=new Set(),cut=Date.now()-90*864e5;return (Array.isArray(events)?events:[]).filter(x=>x&&typeof x.id==='string'&&x.id.length>0&&Object.hasOwn(AUDIT_LABELS,x.type)&&Number.isFinite(x.at)&&x.at>=cut&&x.at<=8640000000000000).sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id)).filter(x=>!seen.has(x.id)&&seen.add(x.id)).slice(0,100).map(x=>({id:x.id,type:x.type,at:x.at}))}
function auditRead(){return auditClean(S.history)}
function auditMigrate(){try{const old=JSON.parse(localStorage.getItem(AUDIT_KEY)||'[]'),counts={},cut=Date.now()-90*864e5;if(!Array.isArray(old))return;const migrated=[],keep=old.filter(x=>x&&Object.hasOwn(AUDIT_LABELS,x.type)&&Number.isFinite(x.at)&&x.at>=cut&&x.at<=8640000000000000).map(x=>({type:x.type,at:x.at}));keep.forEach(x=>{const key=x.at+':'+x.type,n=counts[key]||0;counts[key]=n+1;migrated.push({id:'legacy:'+SY.dev+':'+key+':'+n,type:x.type,at:x.at})});S.history=auditClean([...(S.history||[]),...migrated]);if(JSON.stringify(old)!==JSON.stringify(keep))localStorage.setItem(AUDIT_KEY,JSON.stringify(keep))}catch(e){}}
function auditLog(type){if(!Object.hasOwn(AUDIT_LABELS,type))return;S.history=auditClean([{id:'event:'+SY.dev+':'+uid()+uid(),type,at:Date.now()},...(S.history||[])])}
function auditPanel(){const events=auditRead();return `<details class="panel"><summary>Histórico de alterações</summary><p class="empty">Registra tipo e horário das ações disponíveis, sem nomes, valores ou conteúdo. Até 100 eventos por 90 dias; sincronizado quando a sincronização estiver ativa. Não substitui backup nem desfazer.</p>${events.map(x=>`<div class="item"><div class="t">${AUDIT_LABELS[x.type]}<small>${esc(new Date(x.at).toLocaleString('pt-BR'))}</small></div></div>`).join('')||'<p class="empty">Nenhuma alteração registrada.</p>'}</details>`}
const SELECT_AREAS={tasks:'Tarefas',events:'Agenda',notes:'Notas e listas',projects:'Projetos',fin:'Finanças'};
function selectivePanel(){return `<details class="panel"><summary>Exportar áreas selecionadas</summary><p class="empty">O JSON contém somente as áreas marcadas; Finanças inclui contas e lançamentos. Vínculos com áreas não selecionadas, configurações, lixeira e histórico não são incluídos. Este arquivo não é um backup restaurável: use o backup completo para recuperação.</p><form id="export-selective"><div class="bar">${Object.entries(SELECT_AREAS).map(([k,n])=>`<label><input type="checkbox" name="area" value="${k}"> ${n}</label>`).join('')}</div><button class="pill">Baixar JSON selecionado</button></form><form id="export-table" class="bar"><label class="lb">Tabela CSV<select class="in" name="area"><option value="tasks">Tarefas</option><option value="events">Eventos</option><option value="tx">Lançamentos financeiros</option></select></label><button class="pill">Baixar CSV</button></form><p class="empty">O CSV inclui apenas as colunas mostradas no cabeçalho e protege textos contra fórmulas em planilhas. Os arquivos podem conter dados pessoais.</p><p data-export-status role="status" class="empty"></p></details>`}
function selectJSON(areas){const data={};for(const key of areas)if(Object.hasOwn(SELECT_AREAS,key))data[key]=S[key];return JSON.stringify({app:'meu-hub-exportacao',v:1,areas:data},null,2)}
function selectCSV(area){const specs={tasks:{rows:S.tasks,cols:[['id',x=>x.id],['tarefa',x=>x.t],['concluida',x=>x.done?'sim':'não'],['prazo',x=>x.due],['projeto',x=>x.pj]]},events:{rows:S.events,cols:[['id',x=>x.id],['evento',x=>x.t],['data',x=>x.d],['hora',x=>x.h],['fim',x=>x.e]]},tx:{rows:(S.fin||{}).tx||[],cols:[['id',x=>x.id],['data',x=>x.d],['tipo',x=>x.k],['descrição',x=>x.t],['valor',x=>x.v],['categoria',x=>x.cat],['conta_id',x=>x.ac],['projeto',x=>x.pj]]}};const p=specs[area];if(!p)return null;const cell=x=>{let v=String(x??'');if(typeof x==='string'&&/^[\s\u0000-\u001f]*[=+@\-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};return '\ufeff'+[p.cols.map(x=>cell(x[0])).join(';'),...p.rows.map(r=>p.cols.map(x=>cell(x[1](r))).join(';'))].join('\r\n')}
function storageSummary(){
 try{
  const ls=localStorage,snapKey=typeof SNK==='string'?SNK:'hub-snaps';
  const kb=n=>n>=1024*512?(n*2/(1024*1024)).toFixed(2).replace('.',',')+' MB':(n*2/1024).toFixed(1).replace('.',',')+' KB';
  const labels=[['hub-v1','dados'],['hub-sync','sincronização'],[snapKey,'versões locais']];
  let total=0;const parts=[];
  labels.forEach(([k,l])=>{const v=ls.getItem(k);if(v){total+=v.length;parts.push(l+': '+kb(v.length))}});
  for(let i=0;i<ls.length;i++){const k=ls.key(i);if(k&&k.startsWith('hub-')&&!labels.some(x=>x[0]===k)){const v=ls.getItem(k)||'';total+=v.length}}
  const areas=[['fin','Finanças'],['notes','Notas'],['dia','Diário'],['reads','Leituras'],['tasks','Tarefas'],['trash','Lixeira']].map(([k,l])=>[l,JSON.stringify(S[k]||'').length]).filter(x=>x[1]>512).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([l,n])=>l+': '+kb(n));
  const warn=total*2>3.5*1024*1024?' Espaço próximo do limite do navegador: recomenda-se baixar um backup e limpar itens antigos da lixeira.':'';
  return `<p class="empty" data-storage-usage style="padding:var(--space-1) 0 0">Espaço usado neste navegador: <strong>${kb(total)}</strong>${parts.length?' ('+parts.join(' · ')+')':''}.${areas.length?' Maiores áreas: '+areas.join(', ')+'.':''}${warn}<span data-idb-usage></span></p>`;
 }catch(e){return ''}
}
async function refreshStorageEstimate(){
 const el=document.querySelector('[data-idb-usage]');
 if(!el||!navigator.storage||typeof navigator.storage.estimate!=='function')return;
 try{
  const est=await navigator.storage.estimate();
  const persisted=typeof navigator.storage.persisted==='function'?await navigator.storage.persisted():false;
  const fmtB=b=>b>=1024*1024?(b/(1024*1024)).toFixed(1).replace('.',',')+' MB':Math.round(b/1024)+' KB';
  if(!document.body.contains(el))return;
  const used=est.usage||0,quota=est.quota||0;
  el.textContent=` Armazenamento offline total (IndexedDB + cache): ${fmtB(used)}${quota?' de '+fmtB(quota):''}${persisted?' · persistente':''}.`;
 }catch(e){}
}
function backupFileButton(id,label){
 return `<button class="pill" data-a="backup-file" data-id="${id}">${label}</button><input type="file" id="${id}" accept=".json,application/json" hidden>`;
}
function backupDrillStatus(){
 try{const d=localStorage.getItem('hub-backup-drill-'+(SY.uid||'local'));return /^\d{4}-\d{2}-\d{2}$/.test(d||'')?'Ensaio registrado em '+fmt(d)+' '+d.slice(0,4)+'.':'Nenhum ensaio registrado neste navegador.'}catch(e){return 'Não foi possível ler o registro neste navegador.'}
}
function backup(){
 if(typeof setTimeout==='function')setTimeout(refreshStorageEstimate,0);
 return `<div class="top"><h1>Backup</h1></div><div class="backup-steps">
 <section class="panel" data-backup-step aria-labelledby="backup-copy"><h2 id="backup-copy">Fazer cópia</h2>
 <p>Guarde um arquivo completo para recuperar seus dados neste ou em outro aparelho.</p>
 <div class="bar"><button class="pill dark" data-a="bkexp">Baixar backup</button><button class="pill" data-a="bkshr">Compartilhar cópia</button></div>${selectivePanel()}${backupStatus('copy')}</section>
 <section class="panel" data-backup-step aria-labelledby="backup-check"><h2 id="backup-check">Conferir</h2>
 <p>Verifique se o arquivo é um backup válido e veja o que ele contém.</p>
 <p>Última conferência: <span data-backup-check>${esc(backupCheckStatus())}</span></p>${backupFileButton('bkcheck','Conferir arquivo')}${backupStatus('check')}</section>
 <section class="panel" data-backup-step aria-labelledby="backup-recovery"><h2 id="backup-recovery">Recuperar ou restaurar</h2>
 <div class="backup-recovery-options">
 <div><h3>Importar mesclando</h3><p>Junta os dados do arquivo com os deste aparelho. Em conflito, as alterações locais têm prioridade.</p>${backupFileButton('bkmerge','Escolher arquivo para mesclar')}</div>
 <div><h3>Restaurar de arquivo</h3><p>Substitui os dados atuais pelos dados do arquivo. Antes da troca, o Meu Hub guarda uma versão dos dados locais quando estão íntegros.</p>${backupFileButton('bkfile','Escolher arquivo para restaurar')}</div>
 <div><h3>Recuperar cópia local</h3><p>Usa a última cópia automática deste navegador para substituir os dados atuais.</p><button class="pill" data-a="idbrestore">Buscar cópia neste navegador</button></div>
 </div><div id="backup-confirm">${backupConfirmation()}</div>${backupStatus('recovery')}${snapPanel()}</section></div>
 <details class="panel"><summary>Ensaio de recuperação</summary><p>Conferir a estrutura do arquivo não testa a recuperação completa. Para ensaiar, use dados fictícios e uma conta de teste separada:</p><ol><li>Faça uma cópia completa e confira o arquivo.</li><li>Restaure a cópia em uma conta de teste separada, nunca sobre seus dados de uso.</li><li>Confira tarefas, vínculos e saldos restaurados. Teste também a sincronização entre aparelhos.</li></ol><p>${esc(backupDrillStatus())} O registro é manual, fica apenas neste navegador e não comprova o resultado.</p><button class="pill" data-a="backup-drill">Registrar ensaio feito hoje</button></details>
 ${safetySummary()}${syncPanel()}${auditPanel()}<details class="panel" id="backup-technical"><summary>Detalhes técnicos e armazenamento</summary>${storageSummary()}</details>${pwaPanel()}`;
}
function siteSave(name,data,type){const b=new Blob([data],{type:type||'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
const stamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return T+'-'+p(d.getHours())+p(d.getMinutes())};
async function shareBk(){
 if(LOCAL_CORRUPT){reportBackup('Recupere os dados antes de exportar um backup.','copy');return}
 const owner=SY.uid,{view,wk,mo,dy,mode,filter,nf,ng,lc,...data}=S,fn='meu-hub-backup-'+stamp()+'.json',json=JSON.stringify({app:'meu-hub',v:1,data},null,1);
 const report=text=>{if(owner===SY.uid&&S.view==='backup')reportBackup(text,'copy')};
 try{
  if(navigator.share&&typeof File==='function'){
   const f=new File([json],fn,{type:'application/json'});
   if(!navigator.canShare||navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Backup do Meu Hub'});if(owner===SY.uid){S.lastBk=T;save()}report('Backup compartilhado.');return}
  }
  if(navigator.share){await navigator.share({title:fn,text:json});if(owner===SY.uid){S.lastBk=T;save()}report('Backup compartilhado.');return}
 }catch(e){if(e&&e.name==='AbortError'){report('Compartilhamento cancelado.');return}}
 if(owner!==SY.uid)return;
 siteSave(fn,json);S.lastBk=T;save();report('Este navegador não compartilha arquivos direto: o backup foi baixado.')
}
function exportBk(){
 if(LOCAL_CORRUPT){reportBackup('Recupere os dados antes de exportar um backup.','copy');return}
 const {view,wk,mo,dy,mode,filter,nf,ng,lc,...data}=S,json=JSON.stringify({app:'meu-hub',v:1,data},null,1);
 siteSave('meu-hub-backup-'+stamp()+'.json',json);S.lastBk=T;save();const p=$('[data-safety-summary] p');if(p)p.innerHTML=safetyText();reportBackup('Backup baixado. Guarde o arquivo no Google Drive ou em outro lugar seguro.','copy');
}
const CATS=['Trabalho','Estudo','Ferramentas','Outros'];
const nowH=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const withNow=(a,k)=>{if(k!==T)return a;const n=nowH(),i=a.findIndex(e=>e.h>n),m={now:true,h:n};return i<0?[...a,m]:[...a.slice(0,i),m,...a.slice(i)]};
const agTitle=f=>{if(S.mode==='month')return 'Agenda de '+MES[f.getMonth()]+' '+f.getFullYear();if(S.mode==='day'){const d=add(today,S.dy);return 'Agenda de '+DIA[d.getDay()]+', '+d.getDate()+' '+MES[d.getMonth()]}return 'Sua agenda'};
const OK=new Set(['B','STRONG','I','EM','U','UL','OL','LI','BR','DIV','P','H3','INPUT']);
function clean(h){const t=document.createElement('template');t.innerHTML=h;const w=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3)return;if(c.nodeType!==1){c.remove();return}w(c);if(OK.has(c.tagName)){const ck=c.tagName==='INPUT';[...c.attributes].forEach(a=>{if(!(ck&&a.name==='checked'))c.removeAttribute(a.name)});if(ck)c.setAttribute('type','checkbox')}else c.replaceWith(...c.childNodes)})};w(t.content);return t.innerHTML}
const rich=b=>clean(/</.test(b||'')?b:esc(b||'').replace(/\n/g,'<br>'));
const plain=x=>String(x||'').replace(/<[^>]*>/g,' ');
const tags=n=>(n.g||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
const tbar=()=>`<div class="tb">${[['bold','<b>B</b>','Negrito'],['italic','<i>I</i>','Itálico'],['formatBlock:h3','H','Título'],['insertUnorderedList','•','Lista'],['insertOrderedList','1.','Lista numerada'],['chk','☑','Checklist'],['task','→ Tarefa','Transformar a linha em tarefa']].map(x=>`<button type="button" class="x" data-a="fmt" data-c="${x[0]}" aria-label="${x[2]}" title="${x[2]}">${x[1]}</button>`).join('')}</div>`;
const meta=n=>`<input data-n="${n.id}" data-f="f" list="folders" value="${esc(n.f||'')}" placeholder="Pasta" aria-label="Pasta"><input data-n="${n.id}" data-f="g" list="alltags" value="${esc(n.g||'')}" placeholder="Etiquetas, separadas por vírgula" aria-label="Etiquetas">`;
const nList=()=>{const q=norm(NQ.trim());return S.notes.filter(n=>(NSTATUS==='archived'?!!n.archived:!n.archived)&&(NSTATUS!=='revisit'||n.revisit)&&(!NTYPE||(NTYPE==='shopping'?n.kind==='shopping':n.kind!=='shopping'))&&(!S.nf||n.f===S.nf)&&(!S.ng||tags(n).includes(S.ng))&&(!q||norm([n.t,plain(n.b),n.f,n.g,...(Array.isArray(n.items)?n.items:[]).flatMap(i=>[i.t,i.q])].join(' ')).includes(q))).sort((a,b)=>(!!b.pin-!!a.pin)||((b.updatedAt||0)-(a.updatedAt||0)))};
function nFilters(){const fs=[...new Set(S.notes.map(n=>n.f).filter(Boolean))],ts=[...new Set(S.notes.flatMap(tags))];
 const ch=(a,id,l,on)=>`<button class="pill ${on?'on':''}" data-a="${a}" data-id="${esc(id)}">${esc(l)}</button>`;
 return fs.length||ts.length?`${fs.length?`<div class="bar">${ch('nf','','Todas as pastas',!S.nf)}${fs.map(f=>ch('nf',f,f,S.nf===f)).join('')}</div>`:''}${ts.length?`<div class="bar">${ts.map(t=>ch('ng',t,'#'+t,S.ng===t)).join('')}</div>`:''}`:''}
const nBar=()=>`<div class="bar"><input class="in grow" id="note-search" data-query-private value="${esc(NQ)}" placeholder="Buscar em notas e listas" aria-label="Buscar em notas e listas"><details data-note-filters><summary class="pill">Filtros de notas</summary><div class="bar"><select class="in" id="note-type" aria-label="Tipo de nota"><option value="">Todos os tipos</option><option value="note" ${NTYPE==='note'?'selected':''}>Notas</option><option value="shopping" ${NTYPE==='shopping'?'selected':''}>Listas de compras</option></select><select class="in" id="note-status" aria-label="Mostrar notas"><option value="active" ${NSTATUS==='active'?'selected':''}>Ativas</option><option value="revisit" ${NSTATUS==='revisit'?'selected':''}>Para revisitar</option><option value="archived" ${NSTATUS==='archived'?'selected':''}>Arquivadas</option></select></div><div id="nfil">${nFilters()}</div>${favoriteQueries('notas')}</details></div><datalist id="folders">${[...new Set(S.notes.map(n=>n.f).filter(Boolean))].map(f=>`<option value="${esc(f)}">`).join('')}</datalist>`;
const hue=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7);
const ini=n=>(n.trim()[0]||'?').toUpperCase();
const lkBar=()=>`<div class="bar">${['',...CATS].map(c=>`<button class="pill ${S.lc===c?'on':''}" data-a="lc" data-id="${c}">${c||'Todas'}</button>`).join('')}</div><p class="empty" style="margin-top:0">Pressione o número do atalho (1 a 9) fora dos campos de texto para abrir o link.</p>`;
document.addEventListener('mousedown',e=>{if(e.target.closest('[data-a="fmt"]'))e.preventDefault()});
document.addEventListener('keydown',e=>{if(S.keys===false||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;const l=S.links.find(x=>x.k&&x.k===e.key);if(l){const a=document.createElement('a');a.href=safeUrl(l.u);a.target='_blank';a.rel='noopener';a.click()}});
setInterval(()=>{if(S.view==='agenda'&&!Q&&!ED&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))render({save:false})},6e4);
const focusBox=(showOld=S.view!=='dash')=>`<div class="focus"><span>Foco do dia</span><input id="fo" value="${esc((S.dia[T]||{}).focus||'')}" placeholder="Seu foco ou frase de hoje" maxlength="140" aria-label="Foco do dia">${showOld&&S.focus?`<small>Foco anterior: ${esc(S.focus)} <button type="button" class="x" data-a="clear-old-focus" aria-label="Remover foco anterior" title="Remover foco anterior">×</button></small>`:''}</div>`;
const doneOn=k=>S.tasks.filter(t=>t.done&&t.dd===k).length;
function streak(){let n=0,d=doneOn(T)>=S.goal?0:1;while(d<400&&doneOn(ds(add(today,-d)))>=S.goal){n++;d++}return n}
function prodPanel(){
 const dow=(today.getDay()+6)%7,days=[...Array(7)].map((_,i)=>add(today,i-dow)),cs=days.map(d=>doneOn(ds(d))),mx=Math.max(S.goal,...cs,1),tot=cs.reduce((a,b)=>a+b,0),hj=doneOn(T),pc=Math.min(100,Math.round(hj/S.goal*100)),st=streak();
 return `<div class="panel hero" data-card="prod"><h2>Produtividade da semana</h2><div class="chart" role="img" aria-label="Tarefas concluídas por dia: ${cs.join(', ')}">${days.map((d,i)=>`<div class="col${ds(d)===T?' tdc':''}"><small>${cs[i]||'\u00a0'}</small><div class="bar-w"><i class="${cs[i]>=S.goal?'c-g':'c-p'}${ds(d)===T?' td':''}" style="height:${cs[i]/mx*100}%"></i></div><small>${DIA[d.getDay()]}</small></div>`).join('')}</div>
 <div class="goal"><div><strong>Meta de hoje: ${hj}/${S.goal}</strong> tarefas<div class="prog"><i style="width:${pc}%"></i></div></div><div class="gctl"><button class="x" data-a="goal" data-id="-1" aria-label="Diminuir meta">−</button><button class="x" data-a="goal" data-id="1" aria-label="Aumentar meta">+</button></div><div class="stk"><strong>${st}</strong><small>${st===1?'dia seguido':'dias seguidos'}</small></div></div><p class="empty" style="margin:var(--space-2) 0 0">${tot} ${tot===1?'tarefa concluída':'tarefas concluídas'} nesta semana. Foco: ${S.fm[T]||0} min hoje, ${days.reduce((a,d)=>a+(S.fm[ds(d)]||0),0)} min na semana.</p><p class="lgd"><span><i class="lg g"></i>bateu a meta</span><span><i class="lg p"></i>abaixo da meta</span><span><i class="lg t"></i>hoje</span></p></div>`;
}
let UN=null,UT=0,DR=null,QT='tk',QI=null,QSHOP=null,QSHOPSESSION=null,QD={};
function snap(a){UN=JSON.stringify({events:S.events,notes:S.notes,tasks:S.tasks,links:S.links,fin:S.fin});toast({delev:'Evento excluído',delnote:'Nota excluída',deltk:'Tarefa excluída',dellk:'Link excluído',clear:'Tarefas concluídas removidas',deltx:'Lançamento excluído',deltxg:'Parcelas excluídas'}[a]+' · fica 30 dias na lixeira',1)}
function go(v){S.view=v;Q='';ED=null;$('#q').value='';render()}
function newNote(){makeNote();go('notas');focusNoteEditor()}
function focusForm(v,f){go(v);focusFormInput(f)}
function focusFormInput(selector){const form=document.querySelector(selector);if(!form)return;let parent=form.parentElement;while(parent){if(parent.tagName==='DETAILS')parent.open=true;parent=parent.parentElement}form.querySelector('input')?.focus()}
const qaOpen=()=>!$('#qa').classList.contains('hide');
function qaClose(){QI=null;QSHOP=null;QSHOPSESSION=null;QD={};const el=$('#qa');el.classList.add('hide');el.innerHTML=''}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(LKP){LKP=null;lkDraw();return}if(qaOpen())qaClose();else if(Q||ED){Q='';ED=null;$('#q').value='';render()}return}
 if(S.keys===false||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;
 const k=e.key.toLowerCase();
 if(k==='/'){e.preventDefault();$('#q').focus()}
 else if(k==='n'){e.preventDefault();newNote()}
 else if(k==='t'){e.preventDefault();focusForm('tarefas','#ftk')}
 else if(k==='e'){e.preventDefault();focusForm('agenda','#fev')}
 else if(k==='c'){e.preventDefault();qa()}
 else if(k==='d'){e.preventDefault();qa('dp')}
 else if(k==='?')toast('Atalhos: N nota, T tarefa, E evento, D despesa, C captura rápida, / busca, Ctrl+Z desfaz, 1 a 9 links');
});
const dz=()=>DR.k==='tk'?'[data-dt],[data-tday]':'[data-day]';
document.addEventListener('dragstart',e=>{const t=e.target.closest&&e.target.closest('[data-dt],[data-de],[data-dtp],[data-dbk]');if(!t)return;DR=t.dataset.dt?{k:'tk',id:t.dataset.dt}:t.dataset.dtp?{k:'tp',id:t.dataset.dtp}:t.dataset.dbk?{k:'bk',id:t.dataset.dbk}:{k:'ev',id:t.dataset.de};e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',DR.id)}catch(x){}t.classList.add('drag')});
document.addEventListener('dragend',()=>{DR=null;document.querySelectorAll('.drag,.over').forEach(x=>x.classList.remove('drag','over'))});
document.addEventListener('dragover',e=>{if(!DR)return;const t=e.target.closest(dz());if(t){e.preventDefault();document.querySelectorAll('.over').forEach(x=>x.classList.remove('over'));t.classList.add('over')}});
document.addEventListener('drop',e=>{
 if(!DR)return;
 if(DR.k!=='ev'){
  const task=S.tasks.find(x=>x.id===DR.id);
  if(!task||taskPaused(task)||taskWaiting(task)||taskBlocked(task)){DR=null;toast('Confira a situação da tarefa antes de alterar o planejamento.');return}
 }const t=e.target.closest(dz());if(!t)return;e.preventDefault();
 if(DR.k==='tp'||DR.k==='bk'){const t0=S.tasks.find(x=>x.id===DR.id);if(t0){let h;if(t.dataset.hr){const q=t.getBoundingClientRect(),m=Math.min(45,Math.max(0,Math.floor((e.clientY-q.top)/q.height*4)*15));h=t.dataset.hr+':'+String(m).padStart(2,'0')}else h=(DR.k==='bk'&&t0.bk&&t0.bk.d!==t.dataset.day?t0.bk.h:null)||autoSlot(t.dataset.day,t0.dur||30,t0.id);if(!h)toast('Sem espaço livre nesse dia');else{t0.bk={d:t.dataset.day,h};warnPlan(t.dataset.day,t0.id)}}DR=null;render();return}
 if(DR.k==='tk'){if(t.dataset.tday){const t0=S.tasks.find(x=>x.id===DR.id);if(t0){t0.hd=t.dataset.tday;t0.turno=t.dataset.tturno||''}}else{const a=S.tasks.findIndex(x=>x.id===DR.id),b0=S.tasks.findIndex(x=>x.id===t.dataset.dt);if(a>=0&&b0>=0&&a!==b0){const [m]=S.tasks.splice(a,1),b=S.tasks.findIndex(x=>x.id===t.dataset.dt);S.tasks.splice(a<b0?b+1:b,0,m)}}}
 else{const ev=S.events.find(x=>x.id===DR.id);if(ev){ev.d=t.dataset.day;if(t.dataset.hr){const du=ev.e?mm(ev.e)-mm(ev.h):0;ev.h=t.dataset.hr+':'+ev.h.slice(3);if(ev.e)ev.e=hm(mm(ev.h)+du)}}}
 DR=null;render();
});
const dlbl=()=>today.getDate()+' de '+MES[today.getMonth()];
const TPL=[
{k:'reu',n:'Reunião',t:'Reunião {d}',g:'reunião',c:'b',b:'<h3>Pauta</h3><ul><li>&nbsp;</li></ul><h3>Decisões</h3><ul><li>&nbsp;</li></ul><h3>Próximos passos</h3><div><input type="checkbox">&nbsp;</div>'},
{k:'ide',n:'Ideia',t:'Ideia: ',g:'ideia',c:'y',b:'<h3>A ideia</h3><div><br></div><h3>Por que importa</h3><div><br></div><h3>Primeiro passo</h3><div><input type="checkbox">&nbsp;</div>'},
{k:'dia',n:'Diário',t:'Diário {d}',g:'diário',c:'p',b:'<h3>Como me sinto</h3><div><br></div><h3>Três vitórias</h3><ol><li>&nbsp;</li><li>&nbsp;</li><li>&nbsp;</li></ol><h3>Gratidão</h3><div><br></div>'},
{k:'lis',n:'Checklist',t:'Checklist',g:'',c:'g',b:'<div><input type="checkbox">&nbsp;</div><div><input type="checkbox">&nbsp;</div><div><input type="checkbox">&nbsp;</div>'}];
function lineToTask(ed){
 const s=getSelection();if(!s.rangeCount||!ed.contains(s.anchorNode)){toast('Clique na linha que quer transformar em tarefa');return}
 let el=s.anchorNode;el=el.nodeType===3?el.parentNode:el;const ln=el.closest('li,div,p,h3');let txt='';
 if(ln&&ln!==ed&&ed.contains(ln))txt=ln.textContent;else{s.modify('move','backward','lineboundary');s.modify('extend','forward','lineboundary');txt=s.toString();s.collapseToEnd()}
 txt=txt.replace(/\u00a0/g,' ').trim();
 if(!txt){toast('A linha está vazia');return}
 const nid=uid();S.tasks.unshift({id:nid,t:txt,done:false,p:'m',due:''});if(ed.dataset.n)lkSet('nt:'+ed.dataset.n,'tk:'+nid,true);save();toast('Tarefa criada e ligada à nota: '+esc(txt.slice(0,40)));
}
document.addEventListener('change',e=>{const c=e.target;if(c.matches&&c.matches('.rt input[type=checkbox]')){c.toggleAttribute('checked',c.checked);c.closest('.rt').dispatchEvent(new Event('input',{bubbles:true}))}});
const EI={tk:'check',nt:'note',ev:'cal',lk:'link',hb:'repeat',fin:'wallet',mt:'flag',dia:'smile',rd:'book',tg:'tag',cfg:'sliders'};
const EH={'Tudo em dia!':'Nada pendente agora. Adicione a próxima tarefa quando precisar.','Nenhum evento por aqui.':'Dica: escreva "reunião sexta 14h" e a data é reconhecida.','Nenhuma nota ainda.':'Anote ideias, atas e listas.','Nenhum link salvo ainda.':'Guarde os sites que você mais usa.','Nenhum evento hoje.':'Seu dia está livre.','Nenhum lançamento neste mês.':'Registre uma receita ou despesa para ver os gráficos.','Nenhuma tarefa por aqui.':'Crie uma tarefa ou mude o filtro acima.','Nenhum hábito cadastrado.':'Hábitos pequenos e diários funcionam melhor.'};
const EART='<svg class="eart" viewBox="0 0 120 80" aria-hidden="true"><ellipse cx="60" cy="70" rx="38" ry="5" fill="currentColor" opacity=".08"/><rect x="34" y="10" width="52" height="52" rx="18" style="fill:color-mix(in srgb,var(--s1) 18%,var(--card));stroke:var(--s1);stroke-opacity:.25" stroke-width="1.5"/><path d="M12 30 Q26 14 40 28 T66 20" fill="none" style="stroke:var(--s2)" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="9 6"/><path d="M74 56 Q88 42 104 54" fill="none" style="stroke:var(--s1);stroke-opacity:.42" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="8 5"/><circle cx="23" cy="22" r="5" style="fill:var(--s2)"/><circle cx="99" cy="20" r="6" fill="none" style="stroke:var(--s1);stroke-opacity:.5" stroke-width="2" stroke-dasharray="4 3"/><circle cx="99" cy="20" r="2.5" style="fill:var(--s1);opacity:.65"/><path d="M14 54q6-8 12 0t12 0" fill="none" style="stroke:var(--s1);stroke-opacity:.45" stroke-width="2" stroke-linecap="round"/></svg>';
const emp=(k,m,b,at)=>{const i=m.indexOf('. '),t=i>0?m.slice(0,i+1):m,h=i>0?m.slice(i+2):(EH[m]||'');return `<div class="emp"><span class="eic" aria-hidden="true">${EART}<span class="ei">${ic(EI[k]||'check',28)}</span></span><p><strong>${t}</strong>${h?`<small>${h}</small>`:''}</p>${b?`<button class="pill dark" ${at}>${b}</button>`:''}</div>`};
const PAL={ceu:{n:'Céu e lilás',src:['#C9E0EB','#7392B5','#8350C4','#402B47','#262423'],bg:'#eef4f8',panel:'#dbe9f1',card:'#fbfdfe',pink:'#cdb4ec',blue:'#a9c3dc',yellow:'#c9e0eb',green:'#b7aad8',acc:'#8350C4',side:'#262423',d:['#1f1b24','#2c2433','#272030']},
ametista:{n:'Ametista',src:['#F6FFE9','#F2E0A4','#CAC5E5','#A230A4','#290087'],bg:'#f9fdf0',panel:'#efe9c9',card:'#fffff8',pink:'#d99ddb',blue:'#cac5e5',yellow:'#f2e0a4',green:'#e3efc4',acc:'#290087',side:'#1a0a4a',d:['#1a0d3f','#2a1a5e','#231452']},
safira:{n:'Safira',src:['#D9FCED','#405FFA','#09BBC8','#3B3664','#07240F'],bg:'#eefcf5',panel:'#d9f2e6',card:'#fbfffd',pink:'#b9b7e0',blue:'#8fa6ff',yellow:'#8fe3ea',green:'#d9fced',acc:'#3B3664',side:'#07240F',d:['#0b1e14','#162d27','#11251c']},
floresta:{n:'Floresta',src:['#D8E4FF','#AA77A9','#59EE99','#35605A','#00120B'],bg:'#eef3ff',panel:'#dde6fb',card:'#fcfdff',pink:'#d3b0d2',blue:'#c4d3f7',yellow:'#a8f2c6',green:'#8fd9b8',acc:'#35605A',side:'#00120B',d:['#0a1a14','#1b332e','#12241f']},
citrico:{n:'Cítrico',src:['#F0FCD9','#D2FF28','#C84C09','#436436','#420217'],bg:'#f7fbe6',panel:'#eaf2c9',card:'#fdfef6',pink:'#f0a77a',blue:'#b3d0a4',yellow:'#e3ff7a',green:'#9dc48f',acc:'#C84C09',side:'#420217',d:['#240110','#3a1423','#2f0b1a']}};
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
function applyTheme(){
 const r=document.documentElement,st=r.style,p=PAL[S.pal]||PAL.ceu,mode=S.themeMode||'system';if(mode==='dark'||mode==='light')r.dataset.theme=mode;else delete r.dataset.theme;const dark=isDark();
 ['pink','blue','yellow','green'].forEach(k=>st.setProperty('--'+k,p[k]));
 ['bg','panel','card'].forEach((k,i)=>dark?(p.d?st.setProperty('--'+k,p.d[i]):st.removeProperty('--'+k)):st.setProperty('--'+k,p[k]));
 if(p.side)st.setProperty('--side',dark&&p.d?p.d[0]:p.side);else st.removeProperty('--side');
 const ac=S.acc||(p.acc&&!dark?p.acc:'');
 if(ac){const n=parseInt(ac.slice(1),16),l=((n>>16)*.299+(n>>8&255)*.587+(n&255)*.114)/255,w=l<=.6;st.setProperty('--acc',ac);st.setProperty('--onacc',w?'#ffffff':'#161616');st.setProperty('--navon',w?'rgba(0,0,0,.24)':'rgba(0,0,0,.16)')}
 else['--acc','--onacc','--navon'].forEach(k=>st.removeProperty(k));
 r.dataset.nav=S.nav==='forte'?'forte':'suave';r.dataset.dens=S.dens==='comp'?'compacto':'confortavel';
 {const na=ac||(dark?p.pink:p.acc||'#121212'),n=parseInt(na.slice(1),16),l=((n>>16)*.299+(n>>8&255)*.587+(n&255)*.114)/255;st.setProperty('--nacc',na);st.setProperty('--nonacc',l<=.6?'#ffffff':'#161616')}
 const tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.setAttribute('content',dark&&p.d?p.d[0]:p.bg);
}
function aparencia(){
 const pCur=PAL[S.pal]||PAL.ceu,defAcc=(isDark()?pCur.pink:pCur.acc)||'#121212';
 return `<div class="top"><h1>Aparência</h1></div><div class="panel"><h2>Nome e tema</h2><label class="lb">Nome para a saudação <input class="in" id="profile-name" value="${esc(S.profileName||'')}" maxlength="60" placeholder="Seu nome (opcional)"></label><div class="bar" role="group" aria-label="Tema">${[['system','Seguir o sistema'],['light','Claro'],['dark','Escuro']].map(([k,l])=>`<button class="pill ${(S.themeMode||'system')===k?'on':''}" data-theme-choice="${k}" aria-pressed="${(S.themeMode||'system')===k}">${l}</button>`).join('')}</div><h2>Paleta</h2><div class="pgrid" role="group" aria-label="Paleta de cores">${Object.entries(PAL).map(([k,p])=>`<button class="pcard ${(PAL[S.pal]?S.pal:'ceu')===k?'on':''}" data-a="pal" data-id="${k}" aria-pressed="${(PAL[S.pal]?S.pal:'ceu')===k}"><span class="pst">${(p.src||[p.bg,p.pink,p.blue,p.yellow,p.green]).map(c=>`<i style="background:${c}"></i>`).join('')}</span><strong>${p.n}</strong></button>`).join('')}</div><h2 style="margin-top:var(--space-4)">Menu lateral</h2><div class="pgrid" role="group" aria-label="Estilo do menu lateral">${[['suave','Suave (padrão)','color-mix(in srgb,var(--nacc) 16%,var(--card))','var(--nacc)'],['forte','Forte (anterior)','var(--side)','#262522']].map(([k,n,bg,on])=>{const sel=(S.nav==='forte'?'forte':'suave')===k;return `<button class="pcard ${sel?'on':''}" data-a="navstyle" data-id="${k}" aria-pressed="${sel}"><span class="pst" style="background:${bg};padding:var(--space-1);gap:var(--space-1);flex-direction:column"><i style="flex:0 0 7px;border-radius:4px;background:${on}"></i><i style="flex:0 0 7px;border-radius:4px;background:${k==='suave'?'color-mix(in srgb,var(--ink) 18%,transparent)':'rgba(255,255,255,.25)'}"></i></span><strong>${n}</strong></button>`}).join('')}</div><h2 style="margin-top:var(--space-4)">Densidade</h2><div class="pgrid" role="group" aria-label="Densidade da interface">${[['conf','Confortável (padrão)','Mais espaço entre os elementos'],['comp','Compacto','Mais conteúdo por tela']].map(([k,n,d])=>{const sel=(S.dens==='comp'?'comp':'conf')===k;return `<button class="pcard ${sel?'on':''}" data-a="dens" data-id="${k}" aria-pressed="${sel}"><span class="pst" style="flex-direction:column;gap:${k==='comp'?'var(--space-1)':'var(--space-2)'};padding:var(--space-1);background:var(--card)">${[0,1,2].map(()=>`<i style="flex:0 0 ${k==='comp'?6:8}px;border-radius:3px;background:var(--s2)"></i>`).join('')}</span><strong>${n}</strong><small style="color:var(--mute)">${d}</small></button>`}).join('')}</div><h2 style="margin-top:var(--space-4)">Cor de destaque</h2><div class="bar">${['','#1f3a5f','#3b2a6b','#1d4d3a','#7a2e3f','#b4235a'].map(c=>`<button class="swc ${(S.acc||'')===c?'sel':''}" style="background:${c||defAcc}" data-a="acc" data-id="${c}" aria-label="Cor ${c||'padrão'}"></button>`).join('')}<label class="pill" style="cursor:pointer">Outra cor <input type="color" id="acc" value="${S.acc||defAcc}"></label></div><p class="empty">A cor de destaque muda o menu lateral, os botões principais e o dia atual da agenda. A paleta muda os tons dos cards e o fundo, nos modos claro e escuro. As paletas novas também trazem um destaque próprio no modo claro, e a cor de destaque que você escolher sempre tem prioridade.</p></div>${a11yPanel()}${pwaPanel()}`;
}
const CARDS={linha:'Seu dia',spotify:'Playlist do Spotify',clima:'Clima',todo:'Para fazer',agenda:'Próximos eventos',habs:'Hábitos de hoje',fin:'Finanças do mês',compras:'Lista de compras',leituras:'Lendo e assistindo',projetos:'Projetos em andamento',frase:'Frase do dia',prod:'Produtividade da semana',links:'Links rápidos',notas:'Notas recentes',humor:'Humor de hoje',metas:'Metas',rev:'Revisão semanal',hist:'Histórico'},WIDE=['linha','prod','agenda','notas','rev','hist','fin'];
const DASH_PRESETS={padrao:{n:'Essencial do dia',c:['linha','todo','agenda','habs','fin']},foco:{n:'Foco e projetos',c:['linha','todo','projetos','metas','prod']},financas:{n:'Finanças e metas',c:['fin','compras','metas','todo','agenda']},completo:{n:'Completo',c:['linha','todo','agenda','habs','fin','projetos','leituras','compras','notas','metas','prod']}};
const isCardWide=c=>typeof c.wide==='boolean'?c.wide:WIDE.includes(c.id);
const cfg=()=>{const c=(S.cards||[]).filter(x=>CARDS[x.id]);Object.keys(CARDS).forEach(id=>{if(!c.some(x=>x.id===id))c[id==='linha'?'unshift':'push']({id,on:['linha','todo','agenda','habs','fin'].includes(id)})});return c};
function mk(h){const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild}
function custBar(){
 const c=cfg(),cp=['spotify','clima'].every(k=>{const x=c.find(y=>y.id===k);return x&&x.on});
 const presets=Object.entries(DASH_PRESETS).map(([k,p])=>`<button class="pill" data-a="dash-preset" data-id="${k}">${p.n}</button>`).join('');
 const savedProfiles=typeof profiles==='function'?profiles().map(p=>`<button class="pill" data-a="profile-switch" data-id="${esc(p.id)}">${esc(p.n)}</button>`).join(''):'';
 return `<div><div class="bar"><button class="pill ${cp?'on':''}" data-a="comp" aria-pressed="${cp}">Companhia (Spotify e clima)</button><button class="pill" data-a="cust">${S.cust?'Fechar personalização':'Personalizar painel'}</button></div>${S.cust?`<div class="panel" style="margin-bottom:var(--space-4)"><h2>Cards do Início</h2><p class="empty" style="padding:0 0 var(--space-1)">Modos prontos:</p><div class="bar" style="margin:0 0 var(--space-2)">${presets}${savedProfiles}</div>${c.map((x,i)=>`<div class="item"><input type="checkbox" class="chk" data-a="ctog" data-id="${x.id}" ${x.on?'checked':''} aria-label="Mostrar ${CARDS[x.id]}"><div class="t">${CARDS[x.id]}</div><button class="pill" data-a="cwide" data-id="${x.id}">${isCardWide(x)?'2 colunas':'1 coluna'}</button><button class="x" data-a="cmv" data-id="${x.id}" data-n="-1" aria-label="Subir" ${i?'':'disabled'}>↑</button><button class="x" data-a="cmv" data-id="${x.id}" data-n="1" aria-label="Descer" ${i<c.length-1?'':'disabled'}>↓</button></div>`).join('')}</div>`:''}</div>`;
}
const reviewOpenItem=(ref,title)=>`<button class="pill" data-a="lkgo" data-id="${esc(ref)}">${esc(title||'Sem título')}</button>`;
function weeklyReviewItems(week){
 const end=ds(add(new Date(week+'T12:00'),13));
 const notes=S.notes.filter(n=>!n.archived&&n.reviewDate&&n.reviewDate<=end).sort((a,b)=>a.reviewDate.localeCompare(b.reviewDate));
 const goals=S.metas.filter(g=>!g.archived&&g.reviewDate&&g.reviewDate<=end);
 const noteRows=notes.slice(0,5).map(n=>{
  const ref='nt:'+n.id,linked=new Set(lkOf(ref));
  const related=[...(S.projects||[]).filter(p=>!p.archived&&((p.refs||[]).some(r=>r.id===ref)||linked.has('prj:'+p.id))).map(p=>'Projeto: '+p.t),...S.tasks.filter(t=>taskReady(t)&&linked.has('tk:'+t.id)).map(t=>'Tarefa: '+t.t)];
  return `<div class="item"><div class="t">${reviewOpenItem(ref,n.t)}<small>Revisar em ${fmt(n.reviewDate)}${related.length?' · '+esc(related.slice(0,2).join(' · ')):''}</small></div>${noteReviewField(n,'Reagendar')}<button class="pill" data-a="note-archive" data-id="${esc(n.id)}">Arquivar</button></div>`;
 }).join('');
 const more=notes.length>5?'<button class="pill" data-v="notas">Ver todas as notas</button>':'';
 return noteRows+more+goals.map(g=>reviewOpenItem('mt:'+g.id,g.t)).join('')||'<p class="empty">Nada para revisar aqui.</p>';
}
function reviewGuide(week=ds(add(today,-((today.getDay()+6)%7)))){
 const next=ds(add(new Date(week+'T12:00'),7));
 const tasks=S.tasks.filter(t=>taskReady(t))
  .sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
 const projects=(S.projects||[]).filter(p=>!p.archived&&p.status==='active').map(p=>{
  return {p,next:projectNextTask(p,tasks)};
 }).sort((a,b)=>Number(!!a.next)-Number(!!b.next));
 const state=S.rev[week]||{};
 const sections=[
  ['tasks','Pendências',tasks.slice(0,8).map(t=>`<div class="item"><div class="t">${reviewOpenItem('tk:'+t.id,t.t)}<small>${t.due?'Prazo '+fmt(t.due):'Sem prazo'}</small></div><button class="pill" data-a="review-plan" data-id="${esc(t.id)}" data-date="${next}" ${t.hd===next||next<T?'disabled':''}>${t.hd===next?'Planejada':'Planejar para '+fmt(next)}</button></div>`).join('')+(tasks.length>8?'<button class="pill" data-v="tarefas">Ver todas as tarefas</button>':'')],
  ['projects','Próximos passos dos projetos',projects.filter(({p,next})=>next||!projectDate(p.reviewDate)||!p.reviewDate||p.reviewDate<=T).map(({p,next})=>{
   const choices=tasks.filter(t=>(p.refs||[]).some(r=>r.id==='tk:'+t.id));
   const when=p.reviewDate&&projectDate(p.reviewDate)?' · Revisão em '+dtBR(p.reviewDate):'';
   return `<div class="panel" data-review-project="${esc(p.id)}"><div class="item"><div class="t"><strong>${esc(p.t)}</strong><small>${esc(next?'Próximo: '+next.t:(p.nextTask?'Próximo passo indisponível':'Sem próximo passo escolhido')+when)}</small></div>${reviewOpenItem('prj:'+p.id,'Abrir projeto')}</div>
   <details id="review-project-${encodeURIComponent(p.id)}"><summary>${next?'Trocar próximo passo':'Escolher próximo passo'}</summary>${choices.map(t=>`<div class="item"><div class="t">${esc(t.t)}<small>${t.due?'Prazo '+fmt(t.due):'Sem prazo'}</small></div><button class="pill" data-a="project-next" data-id="${esc(p.id)}" data-ref="${esc(t.id)}" aria-pressed="${p.nextTask===t.id}">${p.nextTask===t.id?'Retirar escolha':'Escolher'}</button></div>`).join('')||'<p class="empty">Vincule uma tarefa disponível ao projeto para escolher o próximo passo.</p>'}</details>
   ${next?'':`<details id="review-project-date-${encodeURIComponent(p.id)}"><summary>${when?'Reagendar revisão':'Marcar revisão'}</summary><form class="bar" data-project-review="${esc(p.id)}"><label class="lb">Revisar em<input class="in" type="date" name="reviewDate" required></label><button class="pill">Salvar data</button></form></details><div class="bar"><button class="pill" data-a="project-archive" data-id="${esc(p.id)}">Arquivar projeto</button></div>`}</div>`;
  }).join('')],
  ['waiting','Aguardando retorno',waitingPanel()],
  ['reviews','Notas e metas para revisar',`<div data-weekly-review-items="${esc(week)}">${weeklyReviewItems(week)}</div>`],
  ['priorities','Prioridades da próxima semana',`<label class="lb">O que você quer priorizar?<textarea class="in ta" data-rv="p" data-wk="${week}">${esc(state.p||'')}</textarea></label>`]
 ];
 return `<details data-review-guide><summary>Planejar a próxima semana · ${sections.filter(([key])=>state['step_'+key]===true).length} de ${sections.length} etapas</summary>
 ${sections.map(([key,label,body])=>`<section><h3>${label}</h3>${body||'<p class="empty">Nada para revisar aqui.</p>'}
 <label><input type="checkbox" data-review-step="${key}" data-wk="${week}" ${state['step_'+key]===true?'checked':''}> Marcar ${label.toLowerCase()} como revisada</label></section>`).join('')}
 <details><summary>Acompanhamento de metas e hábitos</summary>
 <p>Metas: ${S.metas.filter(g=>!g.archived).map(g=>esc(g.t)+' ('+Math.round(metaProg(g)*100)+'%)').join(' · ')||'nenhuma cadastrada'}</p>
 <p>Hábitos: ${S.habits.map(h=>esc(h.n)+' · '+esc(habitInfo(h))).join(' · ')||'nenhum cadastrado'}</p></details></details>`;
}
function revCard(){
 const dow=(today.getDay()+6)%7,m=add(today,-dow+S.rw*7),a=ds(m),z=ds(add(m,6)),dn=S.tasks.filter(t=>t.done&&t.dd>=a&&t.dd<=z),ev=[...Array(7)].flatMap((_,i)=>evOn(ds(add(m,i)))),r=S.rev[a]||{},prefs=S.revprefs||{},days=[...Array(7)].map((_,i)=>doneOn(ds(add(m,i)))),best=Math.max(...days),bi=days.indexOf(best),hab=S.habits.reduce((sum,h)=>sum+Object.keys(h.log||{}).filter(d=>d>=a&&d<=z&&h.log[d]).length,0),expenses=(S.fin.tx||[]).filter(t=>isExpense(t)&&t.d>=a&&t.d<=z).reduce((sum,t)=>sum+(+t.v||0),0),pending=S.tasks.filter(t=>taskReady(t)&&t.due&&t.due<=z).length;
 const remaining=S.tasks.filter(t=>taskReady(t)&&((t.due&&t.due<=z)||(t.hd&&t.hd<=z)||(!t.due&&!t.hd)));
 return `<div class="panel" data-card="rev"><h2>Revisão semanal</h2><div class="top" style="margin:0 0 var(--space-2)"><strong>${fmt(a)} a ${fmt(z)}${S.rw===0?' (esta semana)':''}</strong><span class="actions"><button class="x" data-a="rw" data-id="-1" aria-label="Semana anterior">‹</button><button class="x" data-a="rw" data-id="0" aria-label="Esta semana">hoje</button><button class="x" data-a="rw" data-id="1" aria-label="Próxima semana">›</button></span></div>

 <div class="revs">${prefs.tasks!==false?`<div class="stat c-p"><span>Tarefas feitas</span><strong>${dn.length}</strong></div>`:''}<div class="stat c-b"><span>Eventos</span><strong>${ev.length}</strong></div><div class="stat c-y"><span>Sequência atual</span><strong>${streak()}</strong></div></div>
 <p class="empty" style="margin:var(--space-1) 0">${prefs.habits!==false?`Hábitos registrados: <strong>${hab}</strong>. `:''}${prefs.finance!==false?`Despesas da semana (inclui agendadas): <strong>${BRL(expenses)}</strong>. `:''}${prefs.tasks!==false?`Pendentes com prazo até ${fmt(z)} (situação atual): <strong>${pending}</strong>.`:''}</p>
 ${prefs.tasks!==false?`<p class="empty" style="margin:var(--space-1) 0">${best?'Melhor dia: '+DIA[add(m,bi).getDay()]+' ('+best+'). ':''}Concluídas: ${dn.slice(0,4).map(t=>esc(t.t)).join('; ')||'nenhuma ainda'}.</p>`:''}
 ${prefs.tasks!==false?`<p class="empty" style="margin:var(--space-1) 0">Pendentes agora: ${remaining.slice(0,4).map(t=>esc(t.t)).join('; ')||'nenhuma'}${remaining.length>4?' e mais '+(remaining.length-4):''}. <button class="pill" data-v="hoje">Organizar em Hoje</button></p>`:''}
 ${reviewGuide(a)}<label class="lb">O que aprendi<textarea class="in ta" data-rv="l" data-wk="${a}">${esc(r.l||'')}</textarea></label> <fieldset class="bar" style="border:0;padding:0"><legend>Exibir no resumo</legend>${[['tasks','Tarefas'],['habits','Hábitos'],['finance','Finanças']].map(([k,label])=>`<label><input type="checkbox" data-revshow="${k}" ${prefs[k]!==false?'checked':''}> ${label}</label>`).join('')}</fieldset></div>`;
}
function monthlyReviewMonthValid(month){
 return typeof month==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(month)&&projectDate(month+'-01');
}
function monthlyReviewData(month,through=T){
 if(!monthlyReviewMonthValid(month)||month>through.slice(0,7))return null;
 const start=month+'-01',lastDate=new Date(start+'T12:00');
 lastDate.setMonth(lastDate.getMonth()+1,0);
 const last=ds(lastDate),partial=month===through.slice(0,7),end=partial?through:last;
 const counts={tasks:0,habits:0,reads:0,projects:0},undated={tasks:0,reads:0,projects:0};
 const count=(key,date)=>{
  if(!date||!projectDate(date))undated[key]++;
  else if(date>=start&&date<=end)counts[key]++;
 };
 S.tasks.forEach(t=>{if(t.done)count('tasks',t.dd)});
 (S.reads||[]).forEach(r=>{if(r.st==='f')count('reads',r.df)});
 (S.projects||[]).forEach(p=>{if(p.status==='done')count('projects',p.completedOn)});
 for(const h of S.habits){
  for(const [date,marked] of Object.entries(h.log||{})){
   if(marked&&date>=start&&date<=end&&projectDate(date))counts.habits++;
  }
 }
 return {start,end,last,partial,counts,undated};
}
function monthlyReviewFinances({start,end,last}){
 if(S.revprefs?.finance===false)return '';
 const year=start.slice(0,4),archived=(S.fin.archives||[]).some(a=>String(a.year)===year);
 const entries=(S.fin.tx||[]).filter(t=>(t.k==='in'||t.k==='out'||isInvestment(t))&&t.d>=start&&t.d<=last);
 const recorded=entries.filter(t=>t.d<=end),scheduled=entries.filter(t=>t.d>end);
 const totals=list=>{
  const {inc,out,aporte,resgate,rendimento}=sumAbated(list);
  return `<div class="item"><span class="t">Receitas registradas</span><strong>${list.some(isIncome)?BRL(inc):'Sem registros'}</strong></div>
  <div class="item"><span class="t">Despesas registradas</span><strong>${list.some(isExpense)?BRL(out):'Sem registros'}</strong></div>${aporte||resgate||rendimento?`<p>Aportes ${BRL(aporte)} · Resgates ${BRL(resgate)} · Rendimentos ${BRL(rendimento)}</p>`:''}`;
 };
 const offset=(+year-today.getFullYear())*12+Number(start.slice(5,7))-1-today.getMonth();
 return `<section aria-labelledby="monthly-finance-title"><h3 id="monthly-finance-title">Finanças</h3>
 ${archived?`<p class="empty">O ano financeiro de ${year} está arquivado. ${entries.length?'Cobertura parcial com os lançamentos carregados.':'Totais do período indisponíveis.'}</p>`:''}
 ${recorded.length?totals(recorded):archived&&!entries.length?'':'<p class="empty">Sem receitas ou despesas registradas até o fim do período exibido.</p>'}
 ${scheduled.length?`<h4>Lançamentos cadastrados após hoje</h4>${totals(scheduled)}`:''}
 <div class="bar"><button class="pill" data-a="sgo" data-view="financas" data-tab="lanc" data-fmo="${offset}">Abrir Finanças</button></div></section>`;
}
const monthlyReviewNote=month=>S.notes.find(n=>n.kind!=='shopping'&&n.retrospectiveMonth===month);
function monthlyReviewBody(month,editKey){
 const period=monthlyReviewData(month);
 if(!period)return '';
 const {start,end,partial,counts,undated}=period,year=month.slice(0,4);
 const stats=[['tasks','Tarefas concluídas','tarefas','Tarefas','p'],['habits','Registros de hábitos','habitos','Hábitos','b'],
  ['reads','Leituras e mídias concluídas','leituras','Leituras','y'],['projects','Projetos concluídos','projetos','Projetos','g']];
 const missing=[[undated.tasks,'tarefa','tarefas'],[undated.reads,'item de leituras e mídias','itens de leituras e mídias'],[undated.projects,'projeto','projetos']]
  .filter(([count])=>count).map(([count,singular,plural])=>count+' '+(count===1?singular:plural));
 const note=monthlyReviewNote(month);
 return `<p data-monthly-period>${partial?'Mês em andamento · ':''}${dtBR(start)} a ${dtBR(end)}</p>
 ${Object.values(counts).some(Boolean)?'':'<p class="empty">Nenhuma atividade registrada para este período.</p>'}
 <div class="rv4">${stats.map(([key,label,view,source,color])=>`<div class="stat c-${color}"><span>${label}</span><strong>${counts[key]}</strong><button class="pill" data-v="${view}">${source}</button></div>`).join('')}</div>
 ${monthlyReviewFinances(period)}
 <section aria-labelledby="monthly-coverage-title"><h3 id="monthly-coverage-title">Cobertura dos registros</h3>
 <p class="empty">Inclui tarefas e projetos arquivados que continuam disponíveis. Dados excluídos ou que estão em arquivos separados ficam fora do resumo. Hábitos contam por marcação.</p>
 <p class="empty">Conclusões sem data válida ficam fora da contagem de todos os meses${missing.length?': '+missing.join(', '):''}. Para projetos, vale a data em que foram concluídos.</p>
 ${(S.diaArchives||[]).some(a=>String(a.year)===year)?`<p class="empty">O Diário de ${year} está arquivado. <button class="pill" data-v="diario">Abrir Diário</button></p>`:''}
 </section>
 ${note&&editKey&&noteEditKey(note.id)===editKey&&editKey===NOTE_EDIT?readingNote(note):`<div class="bar"><button class="pill" data-a="monthly-review-note" data-id="${month}">${note?'Editar nota deste mês':'Criar nota sobre este mês'}</button></div>`}`;
}
function monthlyReviewPanel(){
 return `<details id="monthly-review" style="margin-top:var(--space-3)"><summary>Retrospectiva mensal</summary>
 <div class="panel"><div class="bar"><label class="lb capture-label">Mês da retrospectiva<input class="in" id="monthly-review-month" type="month" max="${T.slice(0,7)}" value="${T.slice(0,7)}"></label><small id="monthly-review-format" hidden>Formato AAAA-MM</small></div>
 <div data-monthly-results></div></div></details>`;
}
function histCard(){
 const N=S.hw||8,dow=(today.getDay()+6)%7,m0=add(today,-dow-(N-1)*7),cnt={};
 S.tasks.forEach(t=>{if(t.done&&t.dd)cnt[t.dd]=(cnt[t.dd]||0)+1});
 const wk=[...Array(N)].map((_,w)=>[...Array(7)].map((_,d)=>{const k=ds(add(m0,w*7+d));return{k,n:cnt[k]||0,f:k>T}})),tot=wk.map(w=>w.reduce((a,c)=>a+c.n,0)),mx=Math.max(1,...tot),lv=n=>n<1?0:n<2?1:n<3?2:n<5?3:4;
 const total=tot.reduce((a,b)=>a+b,0),avg=total/N,mxw=Math.max(...tot),bi=tot.indexOf(mxw),past=wk.flat().filter(c=>!c.f),act=past.filter(c=>c.n>0).length;
 const dws=Array(7).fill(0);wk.forEach(w=>w.forEach((c,d)=>{if(!c.f)dws[d]+=c.n}));const dmx=Math.max(1,...dws),bd=dws.indexOf(Math.max(...dws));
 const DN=['seg','ter','qua','qui','sex','sáb','dom'],DNF=['às segundas','às terças','às quartas','às quintas','às sextas','aos sábados','aos domingos'],nf=v=>String(Math.round(v*10)/10).replace('.',',');
 const lab=(w,i)=>N>8?((N-1-i)%2===0?fmt(w[0].k):''):fmt(w[0].k);
 const cols=wk.map((w,i)=>`<div class="hwk${i===N-1?' cur':''}"><small class="hv">${tot[i]||'&nbsp;'}</small><div class="hb"><i style="height:${tot[i]/mx*100}%"></i></div><div class="hc">${w.map(c=>`<i class="hm l${lv(c.n)}${c.f?' fut':''}${c.k===T?' tdy':''}" title="${fmt(c.k)}: ${c.n}"></i>`).join('')}</div><small class="hl">${lab(w,i)}</small></div>`).join('');
 const tile=(l,v,e)=>`<div class="hkt"><small>${l}</small><strong>${v}</strong><em>${e}</em></div>`;
 return `<div class="panel" data-card="hist"><h2>Histórico</h2><div class="bar">${[4,8,12].map(n=>`<button class="pill ${N===n?'on':''}" data-a="hw" data-id="${n}">${n} semanas</button>`).join('')}</div>
 <div class="hgrid"><div class="hleft"><div class="hst" style="--avg:${(avg/mx*100).toFixed(1)}%" role="img" aria-label="Tarefas concluídas por semana, do mais antigo ao mais recente: ${tot.join(', ')}"><div class="hwd" aria-hidden="true">${DN.map(x=>`<span>${x[0].toUpperCase()}</span>`).join('')}</div>${cols}</div>
 <div class="hlg"><span>menos</span>${[0,1,2,3,4].map(l=>`<i class="hm l${l}"></i>`).join('')}<span>mais</span><span class="hav"><i></i>média semanal</span></div></div>
 <div class="hright"><div class="hk">${tile('Concluídas',total,'em '+N+' semanas')}${tile('Média semanal',nf(avg),'tarefas por semana')}${tile('Melhor semana',mxw||'—',mxw?'semana de '+fmt(wk[bi][0].k):'sem dados')}${tile('Dias ativos',act+'/'+past.length,past.length?Math.round(act/past.length*100)+'% dos dias':'')}</div>
 <h2 class="gh" style="margin-top:var(--space-4)">Por dia da semana</h2>${DN.map((x,d)=>`<div class="hd${total&&d===bd?' on':''}"><span>${x}</span><div class="ht"><i style="width:${dws[d]/dmx*100}%"></i></div><b>${dws[d]}</b></div>`).join('')}<p class="empty" style="margin:var(--space-2) 0 0">${total?'Você conclui mais tarefas '+DNF[bd]+'.':'Sem dados ainda: conclua tarefas e o histórico começa a se preencher.'}</p></div></div></div>`;
}
function shoppingHome(){
 const list=S.notes.filter(x=>x.kind==='shopping'&&!x.archived).sort((a,b)=>(!!b.pin-!!a.pin)||((b.updatedAt||0)-(a.updatedAt||0))),n=list[0];
 if(!n)return `<div class="panel" data-card="compras"><h2>Lista de compras</h2><p class="empty">Fixe ou crie uma lista em Notas para vê-la aqui.</p><button class="pill" data-v="notas">Abrir Notas</button></div>`;
 const items=Array.isArray(n.items)?n.items:[],pend=items.filter(x=>!x.done),suggest=[...new Set(S.notes.filter(x=>x.kind==='shopping').flatMap(x=>(x.items||[]).map(i=>i.t)).filter(Boolean))];
 return `<div class="panel" data-card="compras"><h2>Lista de compras</h2><p style="margin:0 0 var(--space-2)"><strong>${esc(n.t)}</strong> · ${pend.length} ${pend.length===1?'item pendente':'itens pendentes'}</p>${pend.slice(0,6).map(x=>`<label class="item"><input type="checkbox" class="chk" data-shopping-check="${esc(n.id)}" data-id="${esc(x.id)}"><span class="t">${esc(x.t)}${x.q?' · '+esc(x.q):''}${x.estimatedCents!=null?' · '+BRL(x.estimatedCents/100):''}</span></label>`).join('')||'<p class="empty">Todos os itens marcados.</p>'}${pend.length>6?`<p class="empty">+${pend.length-6} outros itens</p>`:''}<datalist id="shopping-home-sug">${suggest.map(t=>`<option value="${esc(t)}">`).join('')}</datalist><form class="bar" data-shopping-form="${esc(n.id)}" style="margin:var(--space-2) 0"><input class="in grow" name="t" list="shopping-home-sug" placeholder="Adicionar item…" aria-label="Nome do item" required><input class="in" name="q" placeholder="Qtd" aria-label="Quantidade" style="width:80px"><button class="pill dark">+</button></form><button class="pill" data-a="lkgo" data-id="nt:${esc(n.id)}">Abrir lista</button></div>`;
}
function readsCard(){
 const A=(S.reads||[]),act=A.filter(r=>r.st==='a').slice(0,4),hasQ=A.some(r=>r.st==='q');
 const rows=act.map(r=>{
  const K=(typeof RK!=='undefined'&&RK[r.k])||['Livro','y'],pct=r.p||0,meta=r.k==='série'?`Temp. ${r.season||1} · Ep. ${r.episode??0}${r.episodes?'/'+r.episodes+' ('+pct+'%)':''}`:`${r.pages?(r.page||0)+'/'+r.pages+' pág. · ':''}${pct}%`;
  const btn=r.k==='série'?`<button class="pill" data-a="rd-ep-inc" data-id="${esc(r.id)}">+1 ep</button>`:`<button class="pill" data-a="rd-prog-inc" data-id="${esc(r.id)}">+10%</button>`;
  return `<div class="item"><div class="t">${esc(r.t)}<small>${K[0]}${r.a?' · '+esc(r.a):''} · ${meta}</small><div class="fb" style="margin-top:var(--space-1)"><i style="width:${pct}%"></i></div></div>${btn}<button class="x" data-a="lkgo" data-id="rd:${esc(r.id)}" aria-label="Abrir ${esc(r.t)}" title="Abrir">↗</button></div>`;
 }).join('');
 return `<div class="panel" data-card="leituras"><h2>Lendo e assistindo</h2>${rows||emp('rd','Nada em andamento agora.','Abrir Leituras','data-v="leituras"')}<div class="bar" style="margin:var(--space-2) 0 0">${rows?'<button class="pill" data-v="leituras">Abrir Leituras</button>':''}${hasQ?'<button class="pill" data-a="dash-rd-pick">Sortear da fila</button>':''}</div></div>`;
}
function projectsCard(){
 const list=(S.projects||[]).filter(p=>!p.archived&&p.status!=='done').slice(0,4);
 const rows=list.map(p=>{
  const{cost,pTasks,tDone,bud}=projectStats(p),nx=projectNextTask(p);
  const tp=pTasks.length?Math.round(tDone/pTasks.length*100):0,bp=bud>0?Math.round(cost/bud*100):0;
  return `<div class="item" style="flex-wrap:wrap"><div class="t" style="flex:1 1 200px"><strong>${esc(p.t)}</strong><small>${pTasks.length?tDone+'/'+pTasks.length+' tarefas ('+tp+'%)':'Sem tarefas'}${bud>0?' · '+BRL(cost)+' / '+BRL(bud)+' ('+bp+'%)':''}</small>${pTasks.length?`<div class="fb" style="margin-top:var(--space-1)"><i style="width:${tp}%"></i></div>`:''}${nx?`<small style="margin-top:var(--space-1);display:block">Próximo: ${esc(nx.t)}</small>`:''}</div><span class="bar" style="margin:0">${nx?`<button class="pill" data-a="plan" data-id="${esc(nx.id)}">${nx.hd===T?'Na lista de hoje':'+ Hoje'}</button><button class="pill" data-a="dash-done" data-id="${esc(nx.id)}" aria-label="Concluir ${esc(nx.t)}">✔</button>`:''}<button class="x" data-a="lkgo" data-id="prj:${esc(p.id)}" aria-label="Abrir ${esc(p.t)}" title="Abrir projeto">↗</button></span></div>`;
 }).join('');
 return `<div class="panel" data-card="projetos"><h2>Projetos em andamento</h2>${rows||emp('mt','Nenhum projeto ativo.','Abrir Projetos','data-v="projetos"')}${rows?'<div class="bar" style="margin:var(--space-2) 0 0"><button class="pill" data-v="projetos">Abrir Projetos</button></div>':''}</div>`;
}
function safetyText(){const last=SY.lastAt?new Date(SY.lastAt).toLocaleString('pt-BR'):'ainda não confirmada',pending=LOCAL_CORRUPT?'Dados locais precisam de recuperação.':DBr?(SY.last&&pickJSON()===SY.last?'Sem alterações pendentes.':'Há alterações locais pendentes de sincronização.'):'Dados somente neste aparelho ou sem conexão.';return `Sincronização: ${esc(synText())}. Última confirmação: ${esc(last)}. ${esc(pending)} Último backup: ${S.lastBk?esc(fmt(S.lastBk)+' '+S.lastBk.slice(0,4)):'nenhum registrado'}.`}
function backupCheckStatus(){
 const b=SY.backupCheck;
 return b?`${new Date(b.at).toLocaleString('pt-BR')} · ${b.result}`:'Nenhum arquivo conferido neste navegador.';
}
function safetySummary(){return `<div class="panel" data-safety-summary><h2>Seus dados</h2><p class="empty">${safetyText()}</p><p>Última conferência de arquivo <span data-backup-check>${esc(backupCheckStatus())}</span></p><a href="#synp">Detalhes da sincronização</a></div>`}
const DASH_CARDS={
 linha:()=>lineCard(),
 spotify:()=>spCard(),
 clima:()=>wxCard(),
 todo:()=>todoCard(),
 agenda:()=>agendaCard(),
 habs:()=>habCard(),
 fin:()=>finCard(),
 compras:()=>shoppingHome(),
 leituras:()=>readsCard(),
 projetos:()=>projectsCard(),
 frase:()=>frCard(),
 prod:()=>prodPanel(),
 links:()=>linksCard(),
 notas:()=>notasCard(),
 humor:()=>humorCard(),
 metas:()=>metasCard(),
 rev:()=>revCard(),
 hist:()=>histCard()
};
function cardTools(c,idx,active,allCfg){
 const cur=allCfg.findIndex(x=>x.id===c.id),prev=idx>0?allCfg.findIndex(x=>x.id===active[idx-1].id)-cur:0,next=idx<active.length-1?allCfg.findIndex(x=>x.id===active[idx+1].id)-cur:0,wide=isCardWide(c);
 return `<div class="bar" data-card-tools="${esc(c.id)}" style="margin:0 0 var(--space-2);justify-content:flex-end;gap:var(--space-1)"><small class="empty" style="margin-right:auto;padding:0">${esc(CARDS[c.id])}</small><button class="pill" data-a="cwide" data-id="${esc(c.id)}">${wide?'2 colunas':'1 coluna'}</button><button class="x" data-a="cmv" data-id="${esc(c.id)}" data-n="${prev}" aria-label="Subir ${esc(CARDS[c.id])}" ${idx?'':'disabled'}>↑</button><button class="x" data-a="cmv" data-id="${esc(c.id)}" data-n="${next}" aria-label="Descer ${esc(CARDS[c.id])}" ${idx<active.length-1?'':'disabled'}>↓</button><button class="x" data-a="chide" data-id="${esc(c.id)}" aria-label="Ocultar ${esc(CARDS[c.id])}" title="Ocultar">×</button></div>`;
}
function dash(){
 const allCfg=cfg(),active=allCfg.filter(c=>c.on);
 const cardsHtml=active.map((c,idx)=>{
  const build=DASH_CARDS[c.id];if(!build)return '';
  const wide=isCardWide(c);
  let html=build();
  html=html.replace(/^(\s*<[a-z]+\s+class=")([^"]*")/i,(m,a,b)=>{const cl=b.replace(/\bwide\s*/g,'').replace(/\s+"/g,'"');return a+(wide?'wide '+cl:cl)});
  if(S.cust)html=html.replace(/^(\s*<[a-z]+[^>]*>)/i,'$1'+cardTools(c,idx,active,allCfg));
  return html;
 }).join('')||`<div class="panel wide">${emp('cfg','Nenhum card ativo no Início.','Personalizar','data-a="cust"')}</div>`;
 return `${heroCard()}${confBanner()}${onbBox()}${bkBox()}${attBox()}${routBox()}<div class="grid solo"><div class="cards dashc">${cardsHtml}</div></div>${custBar()}`;
}
const daysSince=d=>Math.round((new Date(T+'T12:00')-new Date(d+'T12:00'))/864e5);
function bkBox(){
 if(S.onb||DBr)return '';const n=S.tasks.length+S.notes.length+S.links.length+((S.fin&&S.fin.tx)||[]).length+Object.keys(S.dia||{}).length;if(n<5)return '';
 if(S.bkSnz&&daysSince(S.bkSnz)<7&&daysSince(S.bkSnz)>=0)return '';
 const d=S.lastBk?daysSince(S.lastBk):null;if(d!==null&&d<30)return '';
 return `<div class="panel" id="bkb" role="region" aria-label="Lembrete de backup"><h2>Hora de fazer um backup</h2><p class="empty" style="padding:0 0 var(--space-2)">${d===null?'Você ainda não baixou nenhum backup.':'Seu último backup foi há '+d+' dias.'} Seus dados ficam só neste navegador, e uma cópia protege contra perda.</p><div class="bar" style="margin:0"><button class="pill dark" data-v="backup">Fazer backup</button><button class="pill" data-a="bksnz">Lembrar em 7 dias</button></div></div>`}
function onbBox(){
 const exb=hasEx()?`<div class="panel" id="exb"><h2>Dados de exemplo</h2><p class="empty" style="padding:0 0 var(--space-2)">Você está vendo itens de exemplo, marcados com “(exemplo)”. Remova todos com um clique quando quiser começar do zero.</p><div class="bar" style="margin:0"><button class="pill dark" data-a="exclear">Remover exemplos</button><button class="pill" data-a="exkeep">Manter como meus</button></div></div>`:'';
 if(!S.onb)return exb;const F=S.fin,st=[['Crie sua primeira tarefa',S.tasks.length>0,'tk','Nova tarefa'],['Marque um evento na agenda',S.events.length>0,'ev','Novo evento'],['Lance uma despesa',(F.tx||[]).length>0,'dp','Nova despesa']];
 if(st.every(x=>x[1])){S.onb=false;return exb}
 return exb+`<div class="panel" id="onb"><h2>Primeiros passos</h2><p class="empty" style="padding:0 0 var(--space-2)">Planeje seu dia, registre seus gastos e, quando quiser, ligue a Companhia para ouvir música e ver o clima.</p>${st.map(x=>`<div class="item ${x[1]?'done':''}"><span aria-hidden="true">${x[1]?'✔':'○'}</span><div class="t">${x[0]}</div>${x[1]?'':`<button class="pill dark" data-a="qat" data-id="${x[2]}">${x[3]}</button>`}</div>`).join('')}<div class="bar" style="margin:var(--space-2) 0 0"><button class="pill" data-a="tourgo">Ver o tour</button>${emptyData()?'<button class="pill" data-a="exload">Carregar exemplo</button>':''}<button class="pill" data-a="onbx">Dispensar</button></div></div>`}
applyTheme();matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(!S.themeMode||S.themeMode==='system')applyTheme()});document.documentElement.classList.add('nt');setTimeout(()=>document.documentElement.classList.remove('nt'),400);
const RP=[['','Não repete'],['d','Todo dia'],['u','Dias úteis'],['w','Toda semana'],['m','Todo mês']],RM=[['','Sem lembrete'],['5','5 min antes'],['10','10 min antes'],['15','15 min antes'],['30','30 min antes'],['60','1 h antes']];
const mm=x=>+x.slice(0,2)*60+ +x.slice(3,5);
const hm=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const sp=e=>{const s=mm(e.h);return[s,e.e&&mm(e.e)>s?mm(e.e):s+30]};
const tr=e=>e.h+(e.e?'–'+e.e:'')+(e.r?' ↻':'');
const hit=(e,k)=>{if((e.until&&k>e.until)||(e.finRec&&((e.skip||[]).includes('r_'+e.finRec+'_'+k.slice(0,7))||(e.pauses||[]).some(p=>k>=p.from&&k<=p.until))))return false;if(e.d===k)return true;if(!e.r||k<e.d)return false;const a=new Date(e.d+'T00:00'),b=new Date(k+'T00:00'),g=b.getDay();return e.r==='d'||(e.r==='u'&&g>0&&g<6)||(e.r==='w'&&a.getDay()===g)||(e.r==='m'&&(e.billDay?Math.min(e.billDay,new Date(b.getFullYear(),b.getMonth()+1,0).getDate()):a.getDate())===b.getDate())};
function evOn(k){const l=S.events.filter(e=>hit(e,k)).map(e=>({...e,d:k})).sort(evSort);l.forEach((a,i)=>{const[s,f]=sp(a);l.forEach((b,j)=>{if(j>i){const[s2,f2]=sp(b);if(s<f2&&s2<f){a.cf=b.cf=true}}})});return l}
function upcoming(n){const o=[];for(let i=0;i<60&&o.length<n;i++)o.push(...evOn(ds(add(today,i))));return o.slice(0,n)}
function confBanner(){const o=[];for(let i=0;i<14&&o.length<3;i++){const k=ds(add(today,i)),c=evOn(k).filter(x=>x.cf);if(c.length)o.push(`<button class="pill" data-a="gotoday" data-id="${k}">⚠ ${i===0?'Hoje':fmt(k)}: ${c.map(x=>esc(x.t)).join(' × ')}</button>`)}return o.length?`<div><div class="bar" role="alert"><strong style="align-self:center">Conflitos de horário:</strong>${o.join('')}</div></div>`:''}
function askNotif(){try{if('Notification' in window&&Notification.permission==='default')Notification.requestPermission()}catch(e){}}
function notify(t,b){toast('<strong>'+esc(t)+'</strong> '+esc(b));clearTimeout(UT);UT=setTimeout(()=>{const x=$('#toast');if(x)x.classList.remove('on')},15000);notifyBrowser(t,b)}
function notifyBrowser(t,b){if('Notification' in window&&Notification.permission==='granted'){try{new Notification(t,{body:b,icon:'img/icon-192.png'})}catch(e){if(navigator.serviceWorker)navigator.serviceWorker.ready.then(r=>r.showNotification(t,{body:b,icon:'img/icon-192.png'})).catch(()=>{})}}}
const fired=new Set();
function remind(){const t0=ds(new Date()),n=Date.now();evOn(t0).forEach(e=>{if(e.rm==null||e.rm==='')return;const df=(new Date(t0+'T'+e.h).getTime()-n)/6e4,key=e.id+t0;if(df<=+e.rm&&df>-1&&!fired.has(key)){fired.add(key);notify('Lembrete: '+e.t,df>0.5?'Começa em '+Math.ceil(df)+' min ('+e.h+')':'Começa agora ('+e.h+')')}})}
setInterval(remind,30000);setTimeout(remind,1500);
const HPX=56;
function layout(l){const it=l.map(e=>{const[s,f]=sp(e);return{e,s,f}}),cl=[];let c=null;
 it.forEach(x=>{if(c&&x.s<c.end){c.i.push(x);c.end=Math.max(c.end,x.f)}else{c={i:[x],end:x.f};cl.push(c)}});
 cl.forEach(c=>{const ln=[];c.i.forEach(x=>{let j=ln.findIndex(v=>v<=x.s);if(j<0){j=ln.length;ln.push(0)}ln[j]=x.f;x.l=j});c.i.forEach(x=>{x.n=ln.length})});return it}
function dayView(){
 const d=add(today,S.dy),k=ds(d),L0=evOn(k).map(e=>({...e})),B0=blocksOn(k),now=new Date(),nm=now.getHours()*60+now.getMinutes(),td=k===T,ALL=[...L0,...B0].sort((x,y)=>sp(x)[0]-sp(y)[0]);
 B0.forEach(b=>{const[s,f]=sp(b);b.cf=ALL.some(o=>o!==b&&(([s2,f2])=>s<f2&&s2<f)(sp(o)))});
 const a=Math.min(6,td?now.getHours():6,...ALL.map(e=>Math.floor(sp(e)[0]/60))),z=Math.min(23,Math.max(22,td?now.getHours()+1:0,...ALL.map(e=>Math.ceil(sp(e)[1]/60))));
 let rows='';
 for(let h=a;h<=z;h++){const hh=String(h).padStart(2,'0');rows+=`<div class="hr" data-day="${k}" data-hr="${hh}" style="height:${HPX}px"><span>${hh}:00</span></div>`}
 const evh=layout(ALL).map(x=>{const e=x.e,w=100/x.n,st=`top:${(x.s-a*60)/60*HPX}px;height:${Math.max(22,(x.f-x.s)/60*HPX-2)}px;left:calc(${x.l*w}% + 2px);width:calc(${w}% - 4px)`;
  if(e.blk)return `<div class="ev blk${e.cf?' cf':''}${e.done?' done':''}" draggable="true" data-dbk="${e.id}" style="${st}"><input type="checkbox" class="chk" data-a="tog" data-id="${e.id}" ${e.done?'checked':''} aria-label="Concluir ${esc(e.t)}"><strong>${esc(e.t)}</strong><small>${e.h}–${e.e}</small><button class="x" data-a="unbk" data-id="${e.id}" aria-label="Tirar ${esc(e.t)} da agenda">×</button></div>`;
  return `<div class="ev c-${e.c}${e.cf?' cf':''}" draggable="true" data-de="${e.id}" data-lid="ev:${e.id}" style="${st}"><strong>${esc(e.t)}</strong><small>${tr(e)}</small>${lkBtn('ev',e.id,'l')}<button class="x e" data-a="ed" data-t="ev" data-id="${e.id}" aria-label="Editar evento">✎</button><button class="x" data-a="delev" data-id="${e.id}" aria-label="Excluir evento">×</button></div>`}).join('');
 const actions=ALL.length?`<details class="day-actions"><summary>Ações dos compromissos do dia (${ALL.length})</summary>${ALL.map(e=>`<div class="item" data-day-action="${esc(e.id)}"><div class="t"><strong>${esc(e.t)}</strong><small>${esc(e.h)}${e.e?'–'+esc(e.e):''}${e.blk?' · Tarefa':''}</small></div>${e.blk?`<button class="pill" data-a="tog" data-id="${esc(e.id)}">${e.done?'Desmarcar':'Concluir'}</button><button class="pill" data-a="unbk" data-id="${esc(e.id)}">Tirar da agenda</button>`:`${lkBtn('ev',e.id)}<button class="pill" data-a="ed" data-t="ev" data-id="${esc(e.id)}" aria-label="Editar ${esc(e.t)}">Editar</button><button class="pill" data-a="delev" data-id="${esc(e.id)}" aria-label="Excluir ${esc(e.t)}">Excluir</button>`}</div>`).join('')}</details>`:'';
 return `<div class="dayw"><div>${actions}<div class="dayg"><div class="hrs">${rows}</div><div class="evl">${evh}${td?`<div class="nowl" style="top:${(nm-a*60)/60*HPX}px"><span class="now-time">Agora · ${nowH()}</span></div>`:''}</div></div></div>${planPanel(k)}</div>`;
}
const taskStepBlocked=t=>taskPaused(t)||taskDependencyStops(taskDependencyStatus(t));
const subs=t=>{
 const disabled=taskStepBlocked(t)?'disabled':'';
 return (t.sub||[]).map(s=>`<span class="sb ${s.done?'done':''}"><input type="checkbox" class="chk sm" data-a="stog" data-id="${t.id}" data-s="${s.id}" ${s.done?'checked':''} ${disabled} aria-label="Concluir etapa">${esc(s.t)}<button class="x" data-a="sprom" data-id="${t.id}" data-s="${s.id}" aria-label="Transformar etapa em tarefa" title="Transformar em tarefa">↗</button><button class="x" data-a="sdel" data-id="${t.id}" data-s="${s.id}" aria-label="Excluir etapa">×</button></span>`).join('')+`<input class="in sadd" data-sadd="${t.id}" placeholder="+ etapa" aria-label="Nova etapa">`;
};
const pjBar=()=>{const ps=[...new Set(S.tasks.map(t=>t.pj).filter(Boolean))],ch=(id,l,on)=>`<button class="pill ${on?'on':''}" data-a="pf" data-id="${esc(id)}">${esc(l)}</button>`;return `<datalist id="pjs">${ps.map(p=>`<option value="${esc(p)}">`).join('')}</datalist>${ps.length?`<div class="bar">${ch('','Todos os projetos',!S.pf)}${ps.map(p=>{const l=S.tasks.filter(t=>!taskPaused(t)&&t.pj===p);return ch(p,p+' ('+l.filter(t=>t.done).length+'/'+l.length+')',S.pf===p)}).join('')}</div>`:''}`};
function nextDue(t){let x=new Date((t.due||T)+'T00:00');const od=x.getDate(),st=()=>{if(t.rc==='d')x=add(x,1);else if(t.rc==='w')x=add(x,7);else{x=new Date(x.getFullYear(),x.getMonth()+1,1);x.setDate(Math.min(od,new Date(x.getFullYear(),x.getMonth()+1,0).getDate()))}};do st();while(ds(x)<=T);return ds(x)}
const FOCO=25,PAUSA=5;
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function pomoDraw(){const el=$('#pomo');if(!el)return;const k=S.fk;if(!k){el.classList.add('hide');return}const t=S.tasks.find(x=>x.id===k.id);pauseUnavailableFocus();el.classList.remove('hide');el.innerHTML=`<strong>${k.mode==='foco'?'Foco':'Pausa'}</strong><span class="tm">${mmss(k.run?k.end-Date.now():k.left)}</span><small>${t?esc(t.t):''}</small><button data-a="pp">${k.run?'Pausar':'Continuar'}</button><button data-a="ps">Parar</button>`}
function chime(up){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C(),ns=up?[523.25,659.25,783.99]:[659.25,523.25];ns.forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),t0=ctx.currentTime+i*.14;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.12,t0+.02);g.gain.exponentialRampToValueAtTime(.0001,t0+.35);o.connect(g);g.connect(ctx.destination);o.start(t0);o.stop(t0+.36)});setTimeout(()=>ctx.close().catch(()=>{}),900)}catch(e){}}
function pdone(){const k=S.fk;if(!k)return;const t=S.tasks.find(x=>x.id===k.id);if(pauseUnavailableFocus())return
 if(k.mode==='foco'){S.fm[T]=(S.fm[T]||0)+FOCO;if(t){t.pm=(t.pm||0)+1;const pNames=new Set();if(t.pj)pNames.add(t.pj);(S.projects||[]).forEach(p=>{if(!p.archived&&p.t&&(p.refs||[]).some(r=>r.id==='tk:'+t.id))pNames.add(p.t)});pNames.forEach(pn=>{const o=(S.fpj[pn]=S.fpj[pn]||{});o[T]=(o[T]||0)+FOCO});if(!t.bk){t.bk={d:T,h:hm(Math.max(0,mm(nowH())-FOCO))};if(!t.dur)t.dur=FOCO}}S.fk={id:k.id,mode:'pausa',run:true,end:Date.now()+PAUSA*6e4,left:PAUSA*6e4};chime(1);notify('Foco concluído','Faça uma pausa de '+PAUSA+' min.')}
 else{S.fk=null;chime(0);notify('Pausa terminou','Pronto para outro ciclo?')}
 if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){save();pomoDraw()}else render()}
setInterval(()=>{const k=S.fk;if(!k||!k.run)return;if(pauseUnavailableFocus()){pomoDraw();return}const l=k.end-Date.now(),tm=$('#pomo .tm');if(tm)tm.textContent=mmss(l);if(l<=0)pdone()},1000);
// Alterações imutáveis usam datas locais. A ordem lógica e o ID desempatam sem depender do relógio.
const habitDate=day=>typeof day==='string'&&day!==''&&projectDate(day);
const habitDateOf=day=>new Date(day+'T12:00');
const habitChanges=h=>Array.isArray(h.habitChanges)?h.habitChanges:[];
const habitOrder=(a,b)=>a.order-b.order||(a.id<b.id?-1:a.id>b.id?1:0);
const habitTarget=n=>Number.isInteger(n)&&n>=1&&n<=7;
function habitRuleValid(rule){
 const {mode,target,days}=rule;
 if(mode==='daily')return target===undefined&&days===undefined;
 if(mode==='weekly')return habitTarget(target)&&days===undefined;
 return mode==='specific'&&target===undefined&&Array.isArray(days)&&days.length>0&&days.length<=7&&
  new Set(days).size===days.length&&days.every(d=>Number.isInteger(d)&&d>=0&&d<=6);
}
function habitChangesValid(changes){
 if(!Array.isArray(changes))return false;
 const byId=new Map();
 for(const change of changes){
  if(!change||Array.isArray(change)||typeof change.id!=='string'||!change.id||byId.has(change.id)||
    !Number.isSafeInteger(change.order)||change.order<1||!(change.base===0||habitTarget(change.base)||change.base==='inactive'))return false;
  byId.set(change.id,change);
  if(change.kind==='rule'&&habitDate(change.from)&&habitRuleValid(change))continue;
  if(change.kind==='pause'&&habitDate(change.start)&&habitDate(change.end)&&change.start<=change.end)continue;
  if(change.kind==='resume'&&habitDate(change.from)&&typeof change.pauseId==='string')continue;
  return false;
 }
 return changes.every(c=>c.kind!=='resume'||(byId.get(c.pauseId)?.kind==='pause'&&c.from<=byId.get(c.pauseId).end));
}
function habitBaseline(h,events){
 const first=events.reduce((best,c)=>!best||habitOrder(c,best)<0?c:best,null);
 return first?.base??(habitTarget(h.perWeek)?h.perWeek:0);
}
function habitCalendar(h){
 const events=habitChanges(h),legacy=habitBaseline(h,events);
 const base=legacy==='inactive'?{mode:'inactive'}:legacy?{mode:'weekly',target:legacy}:{mode:'daily'};
 const rules=events.filter(c=>c.kind==='rule').sort((a,b)=>a.from===b.from?habitOrder(b,a):a.from>b.from?-1:1);
 const stops=new Map();
 for(const c of events){
  if(c.kind==='resume'&&(!stops.has(c.pauseId)||c.from<stops.get(c.pauseId)))stops.set(c.pauseId,c.from);
 }
 const pauses=events.filter(c=>c.kind==='pause').map(c=>{
  const stop=stops.get(c.id);
  const through=!stop||stop>c.end?c.end:stop<=c.start?'':ds(add(habitDateOf(stop),-1));
  return {...c,through};
 }).sort((a,b)=>a.start===b.start?habitOrder(a,b):a.start<b.start?-1:1);
 const pausedRanges=[];
 for(const {start,through} of pauses){
  if(!through)continue;
  const previous=pausedRanges.at(-1);
  if(!previous||start>previous.through&&start!==ds(add(habitDateOf(previous.through),1)))pausedRanges.push({start,through});
  else if(through>previous.through)previous.through=through;
 }
 const pauseAt=day=>pausedRanges.find(p=>p.start<=day&&day<=p.through);
 const rule=day=>rules.find(c=>c.from<=day)||base;
 const status=day=>{
  const r=rule(day);
  if(r.mode==='inactive')return 'inactive';
  if(pauseAt(day))return 'paused';
  if(r.mode==='specific')return r.days.includes(habitDateOf(day).getDay())?'daily':'off';
  return r.mode;
 };
 return {base,rules,pauses,pauseAt,rule,status};
}
function habitAppend(h,change,newHabit=false){
 const events=habitChanges(h),order=events.reduce((max,c)=>Math.max(max,c.order),0)+1;
 if(!Number.isSafeInteger(order))return null;
 const entry={id:uid()+uid(),order,base:newHabit?'inactive':habitBaseline(h,events),...change};
 h.habitChanges=[...events,entry];
 return entry;
}
function habitSetRule(h,rule,from=T,newHabit=false){
 if(!habitDate(from)||!habitRuleValid(rule))return null;
 const r=habitCalendar(h).rule(from),{mode,target,days}=rule;
 const weekdays=days&&[...days].sort((a,b)=>a-b);
 if(!newHabit&&r.mode===mode&&r.target===target&&(!weekdays||weekdays.every(d=>r.days.includes(d))&&r.days.length===weekdays.length))return r;
 return habitAppend(h,{kind:'rule',from,mode,...(target?{target}:{}),...(weekdays?{days:weekdays}:{})},newHabit);
}
function habitPlanPause(h,start,end,asOf=T){
 if(!habitDate(start)||!habitDate(end)||start<asOf||end<start)return null;
 if(habitCalendar(h).pauses.some(p=>p.through&&p.start<=end&&p.through>=start))return null;
 return habitAppend(h,{kind:'pause',start,end});
}
function habitStopPause(h,pauseId,from=T){
 const p=habitCalendar(h).pauses.find(x=>x.id===pauseId);
 if(!habitDate(from)||!p?.through||from>p.through)return null;
 return habitAppend(h,{kind:'resume',pauseId,from});
}
const habitMarked=(h,day)=>!!h.log?.[day];
function habitWeekStart(day){
 const date=habitDateOf(day);
 return add(date,-((date.getDay()+6)%7));
}
function habitWeekProgress(h,day,calendar=habitCalendar(h),through=day){
 const monday=habitWeekStart(day);
 let quota=0,done=0,hasWeekly=false;
 for(let i=0;i<7;i++){
  const key=ds(add(monday,i)),rule=calendar.rule(key);
  if(rule.mode!=='weekly')continue;
  hasWeekly=true;
  if(calendar.status(key)==='paused')continue;
  quota+=rule.target;
  if(key<=through&&habitMarked(h,key))done++;
 }
 return {required:Math.ceil(quota/7),done,hasWeekly};
}
function habitDayStreak(h,day,calendar=habitCalendar(h),localDay=T){
 let n=0;
 let date=habitDateOf(day);
 while(true){
  const key=ds(date),status=calendar.status(key);
  if(status==='weekly'||status==='inactive')break;
  if(status==='paused'){
   date=add(habitDateOf(calendar.pauseAt(key).start),-1);
   continue;
  }
  if(status==='daily'){
   if(habitMarked(h,key))n++;
   else if(key!==localDay)break;
  }
  date=add(date,-1);
 }
 return n;
}
function habitWeekStreak(h,day,calendar=habitCalendar(h),current=habitWeekProgress(h,day,calendar),localDay=T){
 const monday=habitWeekStart(day),sunday=ds(add(monday,6));
 const closed=sunday<=day&&sunday<localDay;
 if(current.required&&current.done<current.required&&closed)return 0;
 let n=current.required&&current.done>=current.required?1:0;
 let date=add(monday,-7);
 while(true){
  const start=ds(date),week=habitWeekProgress(h,start,calendar,day);
  if(!week.hasWeekly||week.done<week.required)break;
  if(week.required){
   n++;
  }else{
   // Salte somente as semanas inteiras cobertas pela pausa e pela mesma regra semanal.
   const end=ds(add(date,6)),p=calendar.pauseAt(end),rule=calendar.rule(end);
   if(p&&rule.mode==='weekly'){
    const boundary=rule.from&&rule.from>p.start?rule.from:p.start;
    if(boundary<start){date=habitWeekStart(boundary);continue}
   }
  }
  date=add(date,-7);
 }
 return n;
}
const habitDue=(day=T)=>S.habits.filter(h=>habitCalendar(h).status(day)==='daily');
const habitPending=()=>habitDue().filter(h=>!habitMarked(h,T));
function habitSummary(){
 let daily=0,done=0,weekly=0,met=0,specific=false,paused=false;
 for(const h of S.habits){
  const calendar=habitCalendar(h),status=calendar.status(T);
  if(calendar.rule(T).mode==='specific')specific=true;
  if(status==='paused')paused=true;
  if(status==='daily'){
   daily++;
   if(habitMarked(h,T))done++;
  }
  const w=habitWeekProgress(h,T,calendar);
  if(w.required){weekly++;if(w.done>=w.required)met++}
 }
 const label=specific?'Hábitos previstos':'Hábitos diários';
 const empty=daily?'':specific||paused?'Nenhum hábito previsto para hoje':'Nenhum hábito diário';
 const week=weekly?`${met} de ${weekly} ${weekly===1?'meta semanal cumprida':'metas semanais cumpridas'}`:'';
 return {daily,done,weekly,met,label,text:[empty,week].filter(Boolean).join(' · ')};
}
function habitInfo(h,calendar=habitCalendar(h),day=T){
 const mode=calendar.rule(day).mode,paused=calendar.status(day)==='paused';
 if(mode==='inactive')return 'Hábito ainda não cadastrado nesta data';
 if(mode!=='weekly'){
  const n=habitDayStreak(h,day,calendar);
  return `${paused?'Em pausa · ':''}${n} ${n===1?'dia seguido':'dias seguidos'}`;
 }
 const w=habitWeekProgress(h,day,calendar),n=habitWeekStreak(h,day,calendar,w);
 const progress=w.required?`${w.done} de ${w.required} nesta semana`:'Semana em pausa';
 return `${paused&&w.required?'Em pausa · ':''}${progress} · ${n} ${n===1?'semana seguida':'semanas seguidas'}`;
}
const habitWeekdays=[1,2,3,4,5,6,0];
const habitFrequencyText=r=>r.mode==='specific'?habitWeekdays.filter(d=>r.days.includes(d)).map(d=>DIA[d]).join(', '):r.mode==='weekly'?`${r.target} ${r.target===1?'vez':'vezes'} por semana`:'Diário';
const habitFullDate=day=>habitDateOf(day).toLocaleDateString('pt-BR');
function habitFrequencyFields(rule={mode:'daily'}){
 const selected=rule.mode==='weekly'?String(rule.target):rule.mode;
 const options=[['daily','Diário'],['specific','Dias da semana'],...[1,2,3,4,5,6,7].map(target=>[String(target),habitFrequencyText({mode:'weekly',target})])];
 return `<label class="lb capture-label">Frequência<select class="in" name="frequency" data-habit-frequency>${options.map(([value,label])=>`<option value="${value}" ${value===selected?'selected':''}>${label}</option>`).join('')}</select></label>
 <fieldset class="habit-weekdays" data-habit-weekdays ${selected==='specific'?'':'hidden disabled'}><legend>Dias previstos</legend>${habitWeekdays.map(d=>`<label><input type="checkbox" class="chk" name="weekday" value="${d}" ${rule.days?.includes(d)?'checked':''}>${DIAF[d]}</label>`).join('')}</fieldset>`;
}
function habitUpdateWeekdays(f){
 const days=f.querySelector('[data-habit-weekdays]');
 if(days)days.hidden=days.disabled=f.elements.frequency.value!=='specific';
}
document.addEventListener('change',e=>{
 if(e.target.matches?.('[data-habit-frequency]'))habitUpdateWeekdays(e.target.form);
});
function habitCheckbox(h,day,eligible=true,label=h.n){
 return `<input type="checkbox" class="chk" data-a="htog" data-id="${esc(h.id)}" data-d="${day}" ${habitMarked(h,day)?'checked':''} ${eligible?'':'disabled'} aria-label="${esc(label)}">`;
}
function habitScheduleDetails(h,calendar){
 const rule=calendar.rule(T),id=esc(h.id),name=esc(h.n),hasPast=calendar.pauses.some(p=>!p.through||p.through<T),firstRule=calendar.rules.at(-1);
 const dates=(start,end)=>habitFullDate(start)+(start===end?'':' a '+habitFullDate(end));
 const upcoming=calendar.pauses.filter(p=>p.through>=T).map(p=>{
  const future=p.start>T,action=future?'Cancelar pausa':'Retomar hoje',period=dates(p.start,p.through);
  return `<div class="item"><div class="t">${future?'Pausa prevista':'Em pausa'}<small>${period}</small></div><button type="button" class="pill" data-a="habit-resume" data-id="${id}" data-d="${esc(p.id)}" aria-label="${action} de ${name}, ${period}">${action}</button></div>`;
 }).join('');
 const earlier=hasPast?calendar.pauses.filter(p=>!p.through||p.through<T).map(p=>{
  const label=p.through?`Pausa de ${dates(p.start,p.through)}`:`Pausa de ${dates(p.start,p.end)} cancelada`;
  return `<li>${label}</li>`;
 }).join(''):'';
 const frequency=firstRule?calendar.rules.map(r=>`<li>${habitFullDate(r.from)} · ${habitFrequencyText(r)}${calendar.rule(r.from).id!==r.id?' · substituída no mesmo dia':''}</li>`).join('')+(calendar.base.mode==='inactive'?'':`<li>Antes de ${habitFullDate(firstRule.from)} · ${habitFrequencyText(calendar.base)}</li>`):'';
 return `<details class="habit-settings" id="habit-details-${id}"><summary aria-label="Frequência e pausas de ${name}">Frequência e pausas</summary>
 <form class="bar habit-form" id="habit-rule-${id}" data-habit-rule="${id}">${habitFrequencyFields(rule)}<button class="pill">Salvar frequência</button></form>
 <p class="empty habit-help">A frequência salva vale a partir de hoje.${rule.mode==='weekly'?' A meta de segunda a domingo é proporcional aos dias disponíveis.':''}</p>
 ${upcoming}<form class="bar habit-form" id="habit-pause-${id}" data-habit-pause="${id}">
 <label class="lb capture-label">Primeiro dia da pausa<input class="in" type="date" name="start" min="${T}" value="${T}" required></label>
 <label class="lb capture-label">Último dia da pausa<input class="in" type="date" name="end" min="${T}" required></label>
 <button class="pill">Programar pausa</button></form>
 ${earlier||frequency?`<details id="habit-history-${id}"><summary>Histórico de frequência e pausas</summary>${frequency?`<h4>Frequência</h4><ul>${frequency}</ul>`:''}${earlier?`<h4>Pausas</h4><ul>${earlier}</ul>`:''}</details>`:''}
 <button type="button" class="pill habit-delete" data-a="delhb" data-id="${id}" aria-label="Excluir hábito ${name}">Excluir hábito</button></details>`;
}
function habitos(){
 const offset=pgN('habitWeek',0),days=Array.from({length:7},(_,i)=>add(today,i-6-offset*7));
 const end=ds(days[6]),range=`${habitFullDate(ds(days[0]))} a ${habitFullDate(end)}`;
 const records=S.habits.map(h=>{
  const calendar=habitCalendar(h),rule=calendar.rule(end),frequency=rule.mode==='inactive'?'':habitFrequencyText(rule)+' · ';
  const cells=days.map(d=>{
   const day=ds(d),status=calendar.status(day),eligible=status==='daily'||status==='weekly';
   const state={paused:'Em pausa',off:'Dia sem hábito previsto',inactive:'Hábito ainda inexistente'}[status];
   const label=`${h.n} em ${habitFullDate(day)}`;
   const mark=eligible||habitMarked(h,day)?habitCheckbox(h,day,eligible,eligible?label:`${label}, registro fora do plano. ${state}`):
    `<span class="habit-neutral" title="${state}">${status==='paused'?ic('pause',16):'<span aria-hidden="true">–</span>'}<span class="vh">${esc(label)}, ${state.toLowerCase()}</span></span>`;
   return `<div class="habit-day" ${day===T?'data-habit-today':''}><small>${DIA[d.getDay()]} <span>${d.getDate()}</span></small>${mark}</div>`;
  }).join('');
  return `<article class="habit-record"><div class="habit-row"><div class="t"><h3>${esc(h.n)}</h3><small>${frequency}${habitInfo(h,calendar,end)}</small></div>
  <div class="habit-days" role="group" aria-label="Registros de ${esc(h.n)}">${cells}</div></div>${habitScheduleDetails(h,calendar)}</article>`;
 }).join('');
 return `<div class="top"><div><span class="crumb">MEU HUB / HÁBITOS</span><h1>Hábitos</h1></div></div>
 <section class="panel" id="habit-records"><h2>Registros</h2>${records?`<div class="habit-period"><p id="habit-period-date" tabindex="-1">${range}</p><div class="bar"><button class="pill" data-a="habit-week" data-id="older">7 dias anteriores</button>${offset?'<button class="pill" data-a="habit-week" data-id="newer">7 dias seguintes</button><button class="pill" data-a="habit-week" data-id="today">Voltar para hoje</button>':''}</div></div>${records}`:emp('hb','Nenhum hábito ainda. Comece com um simples.','Adicionar hábito','data-a="focusform" data-id="#fhb"')}</section>
 <section class="panel habit-create"><h2>Novo hábito</h2><form class="bar habit-form" id="fhb"><label class="lb capture-label grow">Nome<input class="in" name="n" placeholder="Ex.: Beber água" required></label>${habitFrequencyFields()}<button class="pill dark">Adicionar hábito</button></form></section>`;
}
function habitTodayList(){
 const rows=S.habits.map(h=>{
  const calendar=habitCalendar(h),status=calendar.status(T);
  return status==='daily'||status==='weekly'?`<div class="item">${habitCheckbox(h,T)}<div class="t">${esc(h.n)}<small>${habitInfo(h,calendar)}</small></div></div>`:'';
 }).join('');
 return rows||(S.habits.length?'<p class="empty">Nenhum hábito disponível para marcar hoje.</p>':emp('hb','Nenhum hábito cadastrado.','Criar hábito','data-v="habitos"'));
}
function habCard(){return `<div class="panel" data-card="habs"><h2>Hábitos de hoje</h2>${habitTodayList()}</div>`}
document.addEventListener('change',e=>{const c=e.target.closest&&e.target.closest('[data-a="stog"],[data-a="htog"]');if(!c)return;
 if(c.dataset.a==='stog'){
  const t=S.tasks.find(x=>x.id===c.dataset.id),s=t?.sub?.find(x=>x.id===c.dataset.s);
  if(!s||taskStepBlocked(t)){
   c.checked=!!s?.done;c.disabled=true;
   if(s)toast('Confira a situação da tarefa antes de concluir uma etapa.');
   return;
  }
  s.done=c.checked;
 }
 else{
  const h=S.habits.find(x=>x.id===c.dataset.id),day=c.dataset.d,status=h&&habitCalendar(h).status(day);
  if(!habitDate(day)||day>T||(status!=='daily'&&status!=='weekly')){
   c.checked=!!h&&habitMarked(h,day);
   return;
  }
  const updated={...h,log:{...h.log}};
  if(c.checked)updated.log[day]=1;
  else delete updated.log[day];
  if(saveHabit(updated,h))renderKeepDraft({save:false});
  else c.checked=habitMarked(h,day);
  return;
 }
 renderKeepDraft()});
document.addEventListener('keydown',e=>{const i=e.target;if(e.key==='Enter'&&i.dataset&&i.dataset.sadd){e.preventDefault();const v=i.value.trim(),t=S.tasks.find(x=>x.id===i.dataset.sadd);if(v&&t){(t.sub=t.sub||[]).push({id:uid(),t:v,done:false});render();const n=document.querySelector('[data-sadd="'+t.id+'"]');if(n)n.focus()}}});
const safeUrl=u=>/^(https?:|mailto:)/i.test(String(u).trim())?String(u).trim():'#';
let dayPending=false;function newDay(){const n=new Date();if(ds(n)!==T){today=n;T=ds(n);dayPending=true}if(!dayPending||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)||document.activeElement.isContentEditable)return;dayPending=false;render()}
document.addEventListener('blur',e=>{if(dayPending&&!(e.target.form&&/^(text|search|number|textarea)$/i.test(e.target.type||'')&&e.target.value.trim()))setTimeout(newDay,0)},true);setInterval(newDay,6e4);document.addEventListener('visibilitychange',()=>{if(!document.hidden)newDay()});
const DIAF=['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'],MESF=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const grp=t=>t.done?3:taskBlocked(t)?5:taskWaiting(t)?4:t.due&&t.due<T?0:t.due===T?1:2;
const gh=(L,i)=>{const g=grp(L[i]);return i&&grp(L[i-1])===g?'':`<h2 class="gh${g===0?' late':''}">${['Atrasadas','Hoje','Próximas e sem prazo','Concluídas','Aguardando retorno','Bloqueadas'][g]}</h2>`};
document.addEventListener('click',e=>{
 if(ED)return;const t=e.target;if(!t.closest||t.closest('.ev,button,a,input,select'))return;
 const f=$('#fev'),r=t.closest('.hr'),c=t.closest('.day[data-day]');if(!f||(!r&&!c))return;
 const set=(n,v)=>{const el=f.querySelector('[name='+n+']');if(n==='d')dtSet(el,v);else if(el)el.value=v};
 if(r){const q=r.getBoundingClientRect(),m=Math.min(45,Math.floor((e.clientY-q.top)/q.height*4)*15),h=r.dataset.hr+':'+String(m).padStart(2,'0');set('d',r.dataset.day);set('h',h);set('h2',hm(mm(h)+60));toast('Novo evento às '+h+': digite o título e salve')}
 else{set('d',c.dataset.day);toast('Novo evento em '+fmt(c.dataset.day)+': digite o título e salve')}
 f.querySelector('[name=t]').focus();window.scrollTo({top:0,behavior:SMOOTH()});
});
let PRIV=false;try{PRIV=localStorage.getItem('hub-priv')==='1'}catch(e){}
const fmtBRL=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const BRL=v=>PRIV?'R$ •••••':fmtBRL.format(+v||0);
const FC=['Moradia','Alimentação','Transporte','Compras','Saúde','Lazer','Férias','Educação','Assinaturas','Serviços','Pets','Impostos e taxas','Reserva','Outros'];
const opts=a=>a.map(c=>`<option>${c}</option>`).join('');
const bst=p=>p>=100?'o':p>=80?'w':'';
const finAlerts=(by,month=T.slice(0,7))=>Object.entries(budgetsAt(month)).map(([c,l])=>[c,Math.round((by[c]||0)/l*100)]).filter(x=>x[1]>=80);
const MC=['var(--pink)','var(--mood-2)','var(--yellow)','var(--blue)','var(--green)'],MN=['Péssimo','Ruim','Ok','Bom','Ótimo'],EN=['Exausto','Baixa','Média','Alta','Máxima'];
const moodBtns=(d,k)=>`<div class="mood">${[1,2,3,4,5].map(n=>`<button class="mb${(S.dia[d]||{})[k]===n?' on':''}" style="background:${MC[n-1]}" data-a="mood" data-id="${n}" data-d="${d}" data-k="${k}" aria-pressed="${(S.dia[d]||{})[k]===n}">${n}<small>${(k==='m'?MN:EN)[n-1]}</small></button>`).join('')}</div>`;
function humorCard(){const e=S.dia[T]||{};return `<div class="panel" data-card="humor"><h2>Humor de hoje</h2>${moodBtns(T,'m')}<p class="empty" style="margin:var(--space-2) 0 0">${e.m?'Registrado: '+MN[e.m-1]+'. ':'Como você está hoje? '}<button class="pill" data-v="diario">Abrir diário</button></p></div>`}
const dAvg=(k,n)=>{const v=[...Array(n)].map((_,i)=>(S.dia[ds(add(today,-i))]||{})[k]).filter(Boolean);return v.length?(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1):'–'};
const trend=k=>`<div class="mchart" role="img" aria-label="${k==='m'?'Humor':'Energia'} dos últimos 30 dias">${[...Array(30)].map((_,i)=>{const d=ds(add(today,i-29)),v=(S.dia[d]||{})[k]||0;return `<i title="${fmt(d)}: ${v||'sem registro'}" style="height:${v?v/5*100:3}%;background:${v?MC[v-1]:'var(--card)'}"></i>`}).join('')}</div>`;
function insights(){
 const days=Object.keys(S.dia).filter(k=>S.dia[k].m),avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
 const cmp=(l,p)=>{
  const A=[],B=[];
  for(const k of days){const result=p(k);if(result!==null)(result?A:B).push(S.dia[k].m)}
  return A.length<3||B.length<3?null:`${l}: humor médio ${avg(A).toFixed(1)} contra ${avg(B).toFixed(1)} nos outros dias.`;
 };
 return [cmp('Dias com todos os hábitos previstos feitos',k=>{const due=habitDue(k);return due.length?due.every(h=>habitMarked(h,k)):null}),cmp('Dias com sessão de foco',k=>(S.fm[k]||0)>0),cmp('Dias em que bati a meta de tarefas',k=>doneOn(k)>=S.goal)].filter(Boolean)}
function diaArchiveYear(year){
 const y=+year,curY=today.getFullYear();
 if(!Number.isInteger(y)||y>=curY)return false;
 S.diaArchives=S.diaArchives||[];
 if(S.diaArchives.some(x=>x.year===y))return false;
 const pref=y+'-',entries={};let count=0;
 Object.keys(S.dia||{}).forEach(k=>{if(k.startsWith(pref)){entries[k]=S.dia[k];count++}});
 if(!count)return false;
 if(typeof snapPut==='function')snapPut('Antes de arquivar Diário '+y);
 const payload={year:y,entries,archivedAt:Date.now(),count};
 idbPut('dia-archive-'+y,JSON.stringify(payload));
 if(typeof DBr!=='undefined'&&DBr&&typeof P==='string')DBr.doc(P+'dia-archive-'+y).set(payload).catch(()=>{});
 Object.keys(entries).forEach(k=>delete S.dia[k]);
 S.diaArchives.push({year:y,count,archivedAt:payload.archivedAt});
 S.diaArchives.sort((a,b)=>b.year-a.year);
 return true;
}
async function diaUnarchiveYear(year){
 const y=+year;
 let payload=null;
 const raw=await idbGet('dia-archive-'+y);
 if(raw&&typeof raw==='string')try{payload=JSON.parse(raw)}catch(e){}
 if(!payload&&typeof DBr!=='undefined'&&DBr&&typeof P==='string'){try{const doc=await DBr.doc(P+'dia-archive-'+y).get();if(doc.exists)payload=doc.data()}catch(e){}}
 if(!payload||!payload.entries||typeof payload.entries!=='object'){toast('Arquivo do Diário de '+y+' não encontrado.');return false}
 S.dia=S.dia||{};let restored=0;
 Object.entries(payload.entries).forEach(([k,v])=>{if(!(k in S.dia)){S.dia[k]=v;restored++}});
 S.diaArchives=(S.diaArchives||[]).filter(x=>x.year!==y);
 render();toast('Diário de '+y+' restaurado ('+restored+' entradas).');
 return true;
}
function diario(){
 if(S.dvw==='ano')return diarioAno();
 const dt=add(today,S.ddo),d=ds(dt),e=S.dia[d]||{},has=v=>v.m||v.e||v.a||v.b||v.c||v.focus||(v.routine&&Object.keys(v.routine).length),ks=Object.keys(S.dia).filter(k=>has(S.dia[k])).sort().reverse().slice(0,8),ins=insights();
 const ta=(k,l,ph)=>`<label class="lb">${l}<textarea class="in ta" data-dk="${k}" data-dd="${d}" placeholder="${ph}">${esc(e[k]||'')}</textarea></label>`;
 return `<div class="top"><div><span class="crumb">MEU HUB / DIÁRIO</span><h1>Diário e humor<span class="sub-ed">Reflexões e registros</span></h1></div><div style="display:flex;gap:var(--space-2)"><button class="pill" data-a="dnav" data-n="-1" aria-label="Dia anterior">‹</button><button class="pill" data-a="dnav" data-n="0">Hoje</button><button class="pill" data-a="dnav" data-n="1" aria-label="Próximo dia" ${S.ddo>=0?'disabled':''}>›</button><button class="pill" data-a="dvw" data-id="ano">Revisão do ano</button></div></div>
 <div class="cards"><div class="panel wide hero"><h2>${DIAF[dt.getDay()]}, ${dt.getDate()} de ${MESF[dt.getMonth()]}</h2><div class="lb" style="margin-top:0">Humor geral</div>${moodBtns(d,'m')}<div class="lb">Energia geral</div>${moodBtns(d,'e')}${e.routine?`<div class="item"><div class="t">Registros da rotina<small>${[['m','Manhã'],['n','Noite']].map(([k,l])=>{const r=e.routine[k]||{};return l+': humor '+(MN[(r.m||0)-1]||'não registrado')+', energia '+(EN[(r.e||0)-1]||'não registrada')}).join(' · ')}</small></div></div>`:''}${e.focus?`<p>Foco do dia: ${esc(e.focus)}</p>`:''}${ta('a','Como foi o dia','Escreva livremente…')}${ta('b','Três vitórias','Pequenas ou grandes…')}${ta('c','Gratidão','Pelo que você é grato hoje?')}</div>
 <div class="panel"><h2>Últimos 30 dias</h2><div class="lb" style="margin-top:0">Humor (média 7 dias: ${dAvg('m',7)} · 30 dias: ${dAvg('m',30)})</div>${trend('m')}<div class="lb">Energia (média 7 dias: ${dAvg('e',7)} · 30 dias: ${dAvg('e',30)})</div>${trend('e')}</div>
 <div class="panel"><h2>Padrões</h2>${ins.length?ins.map(x=>`<div class="item"><div class="t">${esc(x)}</div></div>`).join(''):'<p class="empty">Registre o humor por alguns dias, com e sem hábitos, foco e metas cumpridas (mínimo de 3 dias de cada), e os padrões aparecem aqui.</p>'}</div>
 ${moodSpend()}<div class="panel wide"><h2>Entradas recentes</h2>${ks.map(k=>{const v=S.dia[k];return `<button class="item" style="width:100%;border:0;text-align:left;cursor:pointer;color:inherit" data-a="dgo" data-id="${k}"><div class="t">${fmt(k)}${v.m?` <span class="chip" style="background:${MC[v.m-1]}">${MN[v.m-1]}</span>`:''}<small>${esc(plain(v.a||v.b||v.c||'').slice(0,100))}</small></div></button>`}).join('')||emp('dia','Nenhuma entrada ainda. Comece registrando seu humor de hoje.','Registrar hoje','data-a="dnav" data-n="0"')}</div>${(()=>{const curY=today.getFullYear(),py={};Object.keys(S.dia||{}).forEach(k=>{const y=+k.slice(0,4);if(Number.isInteger(y)&&y>1900&&y<curY&&!(S.diaArchives||[]).some(a=>a.year===y))py[y]=(py[y]||0)+1});const arch=S.diaArchives||[];if(!Object.keys(py).length&&!arch.length)return '';return `<div class="panel wide"><h2>Arquivamento anual do Diário</h2><p class="empty" style="padding:0 0 var(--space-2)">Guarda entradas de anos encerrados no IndexedDB/nuvem para manter o dia a dia leve.</p><div class="bar">${Object.keys(py).sort().reverse().map(y=>`<button class="pill" data-a="dia-archive" data-id="${y}">Arquivar ${y} (${py[y]})</button>`).join('')}${arch.map(a=>`<button class="pill" data-a="dia-unarchive" data-id="${a.year}">Restaurar ${a.year} (${a.count})</button>`).join('')}</div></div>`})()}</div>`;
}
document.addEventListener('keydown',e=>{const g=e.target.closest&&e.target.closest('.mood');if(g&&/^Arrow(Left|Right|Up|Down)$/.test(e.key)){const bs=[...g.querySelectorAll('button')],i=bs.indexOf(e.target),n=bs[(i+(/Left|Up/.test(e.key)?-1:1)+bs.length)%bs.length];if(n){e.preventDefault();bs.forEach(x=>x.tabIndex=-1);n.tabIndex=0;n.focus()}}});
document.addEventListener('keydown',e=>{const i=e.target;if(e.key==='Enter'&&i.dataset&&i.dataset.gdep){e.preventDefault();const x=parseFloat(String(i.value).replace(',','.')),g=S.fin.goals.find(y=>y.id===i.dataset.gdep);if(g&&x>0){g.saved+=x;render()}}});
const tagsU=x=>String(x.tg??x.g??'').split(',').map(s=>s.trim().replace(/^#/,'').toLowerCase()).filter(Boolean);
const normTags=s=>[...new Set(String(s||'').split(',').map(x=>x.trim().replace(/^#/,'').toLowerCase()).filter(Boolean))].join(', ');
const tagChips=x=>tagsU(x).map(t=>`<button class="chip tgc" data-a="tagv" data-id="${esc(t)}">#${esc(t)}</button>`).join('');
const TG=()=>[['tarefas','Tarefas',S.tasks],['eventos','Eventos',S.events],['notas','Notas',S.notes],['links','Links',S.links],['lançamentos','Lançamentos',S.fin.tx],['leituras','Leituras',S.reads||[]]];
function allTags(){const m={};TG().forEach(([k,,a])=>a.forEach(x=>tagsU(x).forEach(t=>{const o=m[t]=m[t]||{n:0};o[k]=(o[k]||0)+1;o.n++})));return m}
function fillTags(){const el=$('#alltags');if(el)el.innerHTML=Object.keys(allTags()).sort().map(t=>`<option value="${esc(t)}">`).join('')}
function renameTag(o,n){TG().forEach(([k,,a])=>a.forEach(x=>{const l=tagsU(x);if(!l.includes(o))return;const nl=[...new Set(l.map(t=>t===o?n:t).filter(Boolean))].join(', ');if(k==='notas')x.g=nl;else x.tg=nl}))}
function etiquetas(){
 const m=allTags(),ks=Object.keys(m).sort((a,b)=>m[b].n-m[a].n||a.localeCompare(b)),sel=m[S.tgsel]?S.tgsel:'';
 const grp=(ti,arr,fn)=>arr.length?`<div class="panel"><h2>${ti} (${arr.length})</h2>${arr.map(fn).join('')}</div>`:'';
 const btn='style="width:100%;border:0;text-align:left;cursor:pointer;color:inherit"';
 let body='';
 if(sel){const has=a=>a.filter(x=>tagsU(x).includes(sel));
  body=`<form class="bar" id="frtag"><input type="hidden" name="old" value="${esc(sel)}"><input class="in grow" name="nw" placeholder="Novo nome (deixe vazio para remover a etiqueta)"><button class="pill">Renomear em tudo</button></form><div class="cards">`
  +grp('Tarefas',has(S.tasks.filter(t=>!taskPaused(t))),t=>`<div class="item ${t.done?'done':''}"><input type="checkbox" class="chk" data-a="tog" data-id="${t.id}" ${t.done?'checked':''} ${taskBlocked(t)?'disabled':''} aria-label="Concluir"><div class="t">${esc(t.t)}<small>${tkMeta(t)}</small></div></div>`)
  +grp('Eventos',has(S.events),e=>`<button class="item" ${btn} data-a="gotoday" data-id="${e.d}"><div class="t">${esc(e.t)}<small>${fmt(e.d)} às ${tr(e)}</small></div></button>`)
  +grp('Notas',has(S.notes),n=>`<button class="item" ${btn} data-a="tgnote" data-id="${esc(sel)}"><div class="t">${esc(n.t||'Sem título')}<small>${esc(plain(n.b).slice(0,90))}</small></div></button>`)
  +grp('Leituras',has(S.reads||[]),r=>`<button class="item" ${btn} data-a="lkgo" data-id="rd:${esc(r.id)}"><div class="t">${esc(r.t)}<small>${esc((typeof RK!=='undefined'&&RK[r.k]||['Livro'])[0])}${r.a?' · '+esc(r.a):''}</small></div></button>`)
  +grp('Links',has(S.links),l=>`<a class="item" style="text-decoration:none;color:inherit" href="${esc(safeUrl(l.u))}" target="_blank" rel="noopener"><div class="t">${esc(l.n)}<small>${esc(l.cat||'Outros')}</small></div>↗</a>`)+grp('Lançamentos',has(S.fin.tx),t=>`<div class="item"><div class="t">${esc(t.t)}<small>${fmt(t.d)} · ${esc(t.cat)}</small></div><strong>${BRL(t.v)}</strong></div>`)+'</div>'}
 return `<div class="top"><h1>Etiquetas</h1></div>${ks.length?`<div class="bar">${ks.map(t=>`<button class="pill ${t===sel?'on':''}" data-a="tagv" data-id="${esc(t)}">#${esc(t)} <small>${m[t].n}</small></button>`).join('')}</div>`:''}${sel?body:ks.length?'<p class="empty">Escolha uma etiqueta para ver tudo o que está marcado com ela: tarefas, eventos, notas e links.</p>':emp('tg','Nenhuma etiqueta ainda. Adicione etiquetas em tarefas, eventos, notas e links.','Ir para Tarefas','data-v="tarefas"')}`;
}
function hItem(t,projects=[]){return `<div class="item ${t.done?'done':''}"><input type="checkbox" class="chk" data-a="tog" data-id="${t.id}" ${t.done?'checked':''} aria-label="Concluir"><div class="t">${esc(t.t)}<small>${tkMeta(t)}</small>${!t.done?contextNotes('tk:'+t.id,[t],[],'-hoje'):''}${projects.length?`<small>${esc(projects.join(" · "))}</small>`:""}</div>${t.done?'':`${!t.bk?`<button class="pill" data-a="fitday" data-id="${t.id}" title="Encaixar hoje; sem duração, usa 30 minutos">Encaixar</button>`:''}<button class="pill" data-a="focus-enter" data-id="${esc(t.id)}">Focar</button><button class="x" data-a="snooze" data-id="${t.id}" aria-label="Adiar para amanhã" title="Adiar para amanhã">⇥</button><button class="x" data-a="focus" data-id="${t.id}" aria-label="Iniciar foco" title="Iniciar foco">▶</button>`}${t.hd===T&&!t.done?`<button class="x" data-a="plan" data-id="${t.id}" aria-label="Tirar de hoje" title="Tirar de hoje">−</button>`:''}</div>`}
const dismissedSuggestions=new Set();
function replanTasks(){
 return S.tasks.filter(t=>t.id&&taskReady(t)&&(t.hd===T||t.bk?.d===T||(t.due&&t.due<=T)));
}
function replanPanel(){
 const tasks=replanTasks();
 if(!tasks.length)return '';
 const events=evOn(T).filter(e=>sp(e)[1]>mm(nowH()));
 const busy=[...events,...blocksOn(T)].map(sp);
 let free=0;
 for(const w of windowsFor(T)){
  for(let min=Math.max(mm(w.start),mm(nowH()));min<mm(w.end);min++){
   if(!busy.some(([start,end])=>start<=min&&min<end))free++;
  }
 }
 return `<details class="panel" id="day-replan-panel"><summary>Replanejar meu dia</summary>
 <p>${fdur(free)} livres nas janelas de hoje, descontados os compromissos e blocos da agenda.</p>
 <p class="empty">Compromissos restantes: ${events.map(e=>esc(e.h+' '+e.t)).join(' · ')||'nenhum'}.</p>
 <p class="empty">Os prazos continuam valendo. Tarefas com prazo vencido ou para hoje seguem visíveis como lembrete.</p>
 <form id="day-replan">${tasks.map(t=>`<label class="item"><span class="t">${esc(t.t)}<small>${esc(tkMeta(t))}</small></span>
 <select class="in" name="${esc(t.id)}" aria-label="Planejamento de ${esc(t.t)}"><option value="">Manter</option><option value="tomorrow">Planejar para amanhã</option>${t.hd===T||t.bk?.d===T?'<option value="remove">Tirar do plano de hoje</option>':''}</select></label>`).join('')}
 <button class="pill dark">Confirmar replanejamento</button></form></details>`;
}
let focusTask=null;
function focusView(t){
 return `<div class="top"><h1 id="focus-title" tabindex="-1">Modo foco</h1><button class="pill" data-a="focus-exit">Voltar para Hoje</button></div>
 <section class="panel"><h2>${esc(t.t)}</h2><div class="bar">
 ${S.fk?.id===t.id?'<span>Pomodoro aberto</span>':`<button class="pill" data-a="focus" data-id="${esc(t.id)}">Iniciar Pomodoro</button>`}
 <button class="pill dark" data-a="focus-done" data-id="${esc(t.id)}">Concluir tarefa</button></div></section>
 <details class="panel" open><summary>Companhia</summary>${spCard()}${wxCard()}</details>`;
}
function hoje(){
 const focused=S.tasks.find(t=>focusTask&&focusTask.uid===SY.uid&&t.id===focusTask.id&&taskReady(t));
 if(focused)return focusView(focused);
 focusTask=null;
 const evs=withNow(evOn(T),T),real=evs.filter(e=>!e.now),nowm=mm(nowH());
 const od=S.tasks.filter(t=>taskReady(t)&&t.due&&t.due<T),pl=S.tasks.filter(t=>taskReady(t)&&(!t.due||t.due>=T)&&(t.hd===T||t.due===T||t.bk?.d===T)),dn=S.tasks.filter(t=>t.done&&t.dd===T);
 const steps=new Map();
 const pending=S.tasks.filter(t=>taskReady(t));
 const byId=new Map(pending.map(t=>[t.id,t]));
 for(const p of S.projects||[]){
  const task=byId.get(p.nextTask);
  if(p.archived||p.status!=='active'||!task||!(p.refs||[]).some(r=>r.id==='tk:'+task.id))continue;
  if(!steps.has(task.id))steps.set(task.id,[]);
  steps.get(task.id).push(p.t);
 }
 const projectRow=t=>hItem(t,steps.get(t.id));
 const used=new Set([...od,...pl].map(t=>t.id)),load=dayLoad(T),candidates=S.tasks.filter(t=>taskReady(t)&&!used.has(t.id)&&!steps.has(t.id)&&!t.bk&&!dismissedSuggestions.has(T+':'+t.id)),sug=candidates.filter(t=>(t.dur||30)<=load.cap-load.tot&&autoSlot(T,t.dur||30,t.id)).sort((a,b)=>'amb'.indexOf(a.p||'m')-'amb'.indexOf(b.p||'m')||(a.due||'9').localeCompare(b.due||'9')).slice(0,4);
 const projectPending=pending.filter(t=>steps.has(t.id)&&!used.has(t.id));
 const projectPanel=projectPending.length?`<div class="panel" data-project-steps><h2>Próximos passos dos projetos</h2>${projectPending.slice(0,pgN('hpr',15)).map(t=>`<div class="item"><div class="t">${esc(t.t)}<small>${esc(steps.get(t.id).join(' · '))}</small></div><div class="bar"><button class="pill" data-a="lkgo" data-id="tk:${esc(t.id)}">Abrir tarefa</button><button class="pill" data-a="plan" data-id="${esc(t.id)}">Planejar para hoje</button></div></div>`).join('')}${pgMore('hpr',projectPending.length,15)}</div>`:'';
 const hb=habitSummary(),tot=od.length+pl.length+dn.length;
 const cur=real.find(e=>{const r=sp(e);return r[0]<=nowm&&nowm<r[1]}),nx=real.find(e=>sp(e)[0]>nowm);
 const msg=nx?`Próximo: ${esc(nx.t)} às ${nx.h}`:cur?`Agora: ${esc(cur.t)} (até ${hm(sp(cur)[1])})`:real.length?'Sem mais compromissos hoje.':'Nenhum evento hoje.';
 const overdue=new Set(od),alerts=attBox();
 const priority=[...od,...pl].sort((a,b)=>'amb'.indexOf(a.p||'m')-'amb'.indexOf(b.p||'m')||Number(overdue.has(b))-Number(overdue.has(a))||(a.due||'9').localeCompare(b.due||'9')).slice(0,2);
 const laterOverdue=od.filter(t=>!priority.includes(t)),laterPlanned=pl.filter(t=>!priority.includes(t));
  return `<div class="top"><div><span class="crumb">MEU HUB / HOJE</span><h1 id="today-title" tabindex="-1">Hoje<span class="sub-ed">O que importa agora</span></h1></div><div class="actions">${alerts?'<a class="pill" href="#attb">Ver alertas</a>':''}<button class="pill" data-a="rtgo" data-id="n">Fechar o dia</button></div><span class="empty" style="padding:0">${DIAF[today.getDay()]}, ${today.getDate()} de ${MESF[today.getMonth()]}</span></div>
 <div class="cards today-main">
 <section class="panel" data-today-appointment><h2>Compromissos</h2><p><strong>${msg}</strong></p>${cur&&nx?`<p>Agora: ${esc(cur.t)} até ${hm(sp(cur)[1])}</p>`:''}<button class="pill" data-a="gotoday" data-id="${T}">Ver na agenda</button></section>
 <section class="panel hero" data-today-priority><h2>Tarefas prioritárias</h2>${priority.map(projectRow).join('')||'<p class="empty">Nenhuma tarefa pendente para hoje.</p>'}<a class="pill" href="#today-tasks">${priority.length?'Ver tarefas do dia':'Planejar uma tarefa'}</a></section>
 </div>
 ${alerts}
 <section class="panel" id="daily-summary" aria-label="Resumo do dia" hidden></section>
 ${focusBox()}
 <div class="rv4"><div class="stat c-y"><span>Compromissos</span><strong>${real.length}</strong></div><div class="stat c-p"><span>Tarefas feitas</span><strong>${dn.length}/${tot}</strong></div><div class="stat c-g"><span>${hb.label}</span><strong>${hb.daily?hb.done+'/'+hb.daily:'—'}</strong>${hb.text?`<small>${hb.text}</small>`:''}</div><div class="stat c-b"><span>Foco</span><strong>${S.fm[T]||0} min</strong></div></div>
 <div class="cards" style="margin-top:var(--space-3)">
 <div class="panel"><h2>Agenda de hoje</h2>${evs.map(e=>e.now?`<div class="now">Agora · ${e.h}</div>`:`<div class="item"><span class="chip c-${e.c}">${tr(e)}</span><div class="t">${esc(e.t)}${e.cf?' <span class="neg">⚠ conflito</span>':''}</div></div>`).join('')||emp('ev','Nenhum evento hoje.','Novo evento','data-a="qat" data-id="ev"')}${real.length?`<button class="pill" data-a="gotoday" data-id="${T}">Ver na agenda</button>`:''}</div>
 <section class="panel" id="today-tasks" aria-labelledby="today-tasks-heading"><h2 id="today-tasks-heading">Tarefas do dia</h2>${replanPanel()}<form class="bar" id="fhj"><label class="lb capture-label grow">Tarefa para hoje<input class="in grow" name="t" placeholder="Adicionar ao dia" required></label><button class="pill dark">Planejar</button></form>${laterOverdue.length?`<h3 class="gh late">Atrasadas</h3>${laterOverdue.slice(0,pgN('hod',15)).map(projectRow).join('')}${pgMore('hod',laterOverdue.length,15)}`:''}${laterPlanned.length?`<h3 class="gh">Para hoje</h3>${laterPlanned.map(projectRow).join('')}`:''}${dn.length?`<h3 class="gh">Concluídas hoje</h3>${dn.map(t=>hItem(t)).join('')}`:''}${tot?'':emp('tk','Nada planejado ainda. Adicione tarefas ao seu dia.','','')}${sug.length?`<h3 class="gh">Sugestões</h3>${sug.map(t=>`<div class="item"><div class="t">${esc(t.t)}<small>${tkMeta(t)}</small></div><button class="pill" data-a="plan" data-id="${t.id}">+ hoje</button><button class="x" data-a="hide-suggestion" data-id="${t.id}" aria-label="Dispensar sugestão ${esc(t.t)}">×</button></div>`).join('')}`:candidates.length?'<p class="empty">Sem espaço para novas sugestões hoje. Revise sua capacidade e agenda.</p>':''}</section>
 ${projectPanel}${waitingPanel(true)}${taskDependencyReview()}<div class="panel"><h2>Hábitos de hoje</h2>${habitTodayList()}</div>
 ${duesPanel()}<div class="panel wide"><h2>Como você está</h2><div class="two"><div><div class="lb" style="margin-top:0">Humor</div>${moodBtns(T,'m')}</div><div><div class="lb" style="margin-top:0">Energia</div>${moodBtns(T,'e')}</div></div></div>
 </div>${inboxPanel()}<details id="weekly-review" style="margin-top:var(--space-3)"><summary>Revisão semanal</summary>${revCard()}</details>${monthlyReviewPanel()}`;
}
const mDays=d=>Math.round((new Date(d+'T00:00')-new Date(T+'T00:00'))/864e5);
const linked=g=>S.tasks.filter(t=>t.mt===g.id);
function krProg(g,k){
 if(k.ty==='pc'){const r=finInit().prules.find(x=>x.id===k.ref);if(!r)return{p:0,txt:'Meta de percentual removida'};const t=+k.tg||6,m=prMonths(r);return{p:Math.min(1,m.met/t),txt:`${m.met} de ${t} meses cumpridos`}}
 if(k.ty==='sv'){const s=S.fin.goals.find(x=>x.id===k.ref);const saved=s?closingGoalBalance(s):0;return s?{p:Math.min(1,saved/(s.target||1)),txt:BRL(saved)+' de '+BRL(s.target)}:{p:0,txt:'Meta de economia removida'}}
 if(k.ty==='man'){const t=+k.tg||1,c=+k.cur||0;return{p:Math.min(1,c/t),txt:`${c} de ${t}${k.un?' '+esc(k.un):''}`}}
 if(k.ty==='hb'){const h=S.habits.find(x=>x.id===k.ref);if(!h)return{p:0,txt:'Hábito removido'};const t=+k.tg||1,n=Object.keys(h.log).filter(d=>h.log[d]&&d>=g.ini&&d<=T).length;return{p:Math.min(1,n/t),txt:`${n} de ${t} dias cumpridos desde ${fmt(g.ini)}`}}
 const l=S.tasks.filter(t=>k.ty==='pj'?t.pj===k.ref:tagsU(t).includes(k.ref)),d=l.filter(t=>t.done).length;
 return{p:l.length?d/l.length:0,txt:`${d} de ${l.length} tarefas concluídas`}}
function metaTasks(g){return S.tasks.filter(t=>t.mt===g.id||g.kr.some(k=>k.ty==='pj'&&t.pj===k.ref||k.ty==='tg'&&tagsU(t).includes(k.ref)))}
function metaProg(g){const a=g.kr.filter(k=>!['pj','tg'].includes(k.ty)).map(k=>krProg(g,k).p),l=metaTasks(g);if(l.length)a.push(l.filter(t=>t.done).length/l.length);else if(g.kr.some(k=>['pj','tg'].includes(k.ty)))a.push(0);return a.length?a.reduce((x,y)=>x+y,0)/a.length:0}
function srcOpts(){const pj=[...new Set(S.tasks.map(t=>t.pj).filter(Boolean))],tg=[...new Set(S.tasks.flatMap(tagsU))];return `<option value="man">Número manual</option>${pj.length?`<optgroup label="Projeto (tarefas)">${pj.map(p=>`<option value="pj:${esc(p)}">${esc(p)}</option>`).join('')}</optgroup>`:''}${tg.length?`<optgroup label="Etiqueta (tarefas)">${tg.map(p=>`<option value="tg:${esc(p)}">#${esc(p)}</option>`).join('')}</optgroup>`:''}${S.fin.goals.length?`<optgroup label="Meta de economia (Finanças)">${S.fin.goals.map(g=>`<option value="sv:${g.id}">${esc(g.n)}</option>`).join('')}</optgroup>`:''}${(S.fin.prules||[]).length?`<optgroup label="Meta de percentual (Finanças)">${S.fin.prules.map(r=>`<option value="pc:${r.id}">${esc(prName(r))}</option>`).join('')}</optgroup>`:''}${S.habits.length?`<optgroup label="Hábito (dias cumpridos)">${S.habits.map(h=>`<option value="hb:${h.id}">${esc(h.n)}</option>`).join('')}</optgroup>`:''}`}
function metaCard(g){
 const p=metaProg(g),pc=Math.round(p*100),l=linked(g),left=g.fim?mDays(g.fim):null;
 const tracked=g.kr.length||l.length;
 let st='';if(tracked&&pc>=100)st='<span class="chip c-g">Concluída</span>';else if(tracked&&g.fim){const tot=Math.max(1,mDays(g.fim)-mDays(g.ini)),exp=Math.min(1,Math.max(0,(tot-left)/tot));st=left<0?'<span class="chip c-p">Prazo vencido</span>':p+.15<exp?'<span class="chip c-y">Atrás do ritmo</span>':'<span class="chip c-b">No ritmo</span>'}
 const nextTask=metaTasks(g).filter(t=>taskReady(t)).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'))[0];
 const free=S.tasks.filter(t=>taskReady(t)&&!t.mt),notes=lkOf('mt:'+g.id).map(lkItem).filter(x=>x&&x.ty==='nt');
 return `<div class="panel wide" data-lid="mt:${g.id}"><div class="top" style="margin:0 0 var(--space-2)"><h2 style="margin:0">${esc(g.t)}</h2><span class="actions">${st}${lkBtn('mt',g.id)}<button class="pill" data-a="meta-archive" data-id="${esc(g.id)}" title="Pausar tarefas acompanhadas">Arquivar</button><button class="x" data-a="delmeta" data-id="${g.id}" aria-label="Excluir meta">×</button></span></div>
 ${tracked?`<div class="cat" style="grid-template-columns:1fr auto"><div class="fb ${st.includes('Atrás')?'w':st.includes('vencido')?'o':''}"><i style="width:${pc}%"></i></div><strong>${pc}%</strong></div>`:'<p>Adicione uma tarefa ou conecte um acompanhamento para medir seu progresso.</p>'}
 <p class="empty" style="padding:0 0 var(--space-2)">${g.fim?(left<0?'Prazo em '+fmt(g.fim)+' (vencido há '+(-left)+' dias)':'Prazo em '+fmt(g.fim)+': faltam '+left+' dias'):'Sem prazo definido'}</p>
 ${nextTask?`<div class="item" data-next-goal><div class="t"><strong>Próximo passo</strong><small>${esc(nextTask.t)}</small></div>${nextTask.hd===T?'<span class="chip">Planejada para hoje</span>':`<button class="pill" data-a="plan" data-id="${esc(nextTask.id)}">Planejar para hoje</button>`}</div>`:''}
 ${g.kr.length+(l.length?1:0)>1?`<p class="empty" style="padding:0 0 var(--space-2)">O progresso é a média dos acompanhamentos. Todas as tarefas contam juntas, sem repetir: ${metaTasks(g).filter(t=>t.done).length} de ${metaTasks(g).length} concluídas.</p>`:''}
 ${g.kr.map(k=>{const r=krProg(g,k),q=Math.round(r.p*100);return `<div class="item"><div class="t">${esc(k.t)}<small>${r.txt} (${q}%)${['pj','tg'].includes(k.ty)?' · incluído no conjunto de tarefas':''}</small><div class="fb" style="margin-top:var(--space-2)"><i style="width:${q}%"></i></div>${k.ty==='man'?'<small>Atualizar progresso</small>':''}</div>${k.ty==='man'?`<button class="x" data-a="krm" data-id="${g.id}" data-k="${k.id}" data-n="-1" aria-label="Diminuir progresso">−</button><input class="in" type="number" min="0" data-krset="${g.id}:${k.id}" value="${k.cur||0}" aria-label="Progresso atual" style="width:80px"><button class="x" data-a="krm" data-id="${g.id}" data-k="${k.id}" data-n="1" aria-label="Aumentar progresso">+</button>`:''}<button class="x" data-a="delkr" data-id="${g.id}" data-k="${k.id}" aria-label="Excluir acompanhamento">×</button></div>`}).join('')}
 ${l.length?`<h2 class="gh">Tarefas vinculadas (${l.filter(t=>t.done).length}/${l.length})</h2>${l.map(t=>`<div class="item ${t.done?'done':''}"><input type="checkbox" class="chk" data-a="tog" data-id="${t.id}" ${t.done?'checked':''} ${taskPaused(t)||taskBlocked(t)?'disabled':''} aria-label="Concluir"><div class="t">${esc(t.t)}${taskPaused(t)?'<small>Pausada por arquivamento</small>':taskBlocked(t)?`<small>${TASK_DEPENDENCY_LABELS[taskDependencyStatus(t)]}</small>`:''}</div><button class="x" data-a="unmt" data-id="${t.id}" aria-label="Desvincular">×</button></div>`).join('')}`:''}
 ${notes.length?`<h2 class="gh">Notas e decisões</h2>${notes.map(n=>`<button class="pill" data-a="lkgo" data-id="${esc(n.ref)}">${esc(n.lb)}</button>`).join('')}`:''}
${contextNotes('mt:'+g.id,[g,...l])}
 <form class="bar" data-meta-task="${g.id}" style="margin:var(--space-2) 0"><input class="in grow" name="t" placeholder="${l.length?'Nova tarefa para esta meta':'Adicione uma tarefa para avançar'}" aria-label="Nova tarefa para esta meta" required><button class="pill">${l.length?'Adicionar tarefa':'Adicionar primeira tarefa'}</button></form>
 <label class="lb">Revisar esta meta em <input class="in" type="date" data-goal-review="${esc(g.id)}" value="${esc(g.reviewDate||'')}"></label>
 <details><summary>Conectar acompanhamento</summary><p class="empty">Conecte hábitos, finanças, projetos ou etiquetas. Eles passam a compor o progresso da meta.</p><form class="bar" data-kr="${g.id}" style="margin:var(--space-2) 0"><label class="lb">Origem<select class="in" name="src" data-meta-source>${srcOpts()}</select></label><label class="lb grow">Nome<input class="in" name="t" placeholder="Ex.: Livros lidos"></label><label class="lb" data-kr-target>Objetivo<input class="in" name="tg" type="number" min="1" step="any" required></label><label class="lb" data-kr-unit>Unidade<input class="in" name="un" placeholder="Ex.: livros"></label><button class="pill">Adicionar acompanhamento</button></form><p class="empty">Para hábitos, informe quantos dias deseja cumprir; para percentuais, de 1 a 6 meses anteriores.</p></details>
 ${free.length?`<details><summary>Vincular tarefa existente</summary><form class="bar" data-mt="${g.id}" style="margin:var(--space-2) 0 0"><select class="in grow" name="tk" aria-label="Tarefa">${free.map(t=>`<option value="${t.id}">${esc(t.t)}</option>`).join('')}</select><button class="pill">Vincular tarefa</button></form></details>`:''}
 <details><summary>Editar meta</summary><form class="bar" data-meta-edit="${g.id}"><label class="lb grow">Nome<input class="in" name="t" value="${esc(g.t)}" required></label><label class="lb">Prazo (opcional)<input class="in" type="date" name="fim" value="${esc(g.fim||'')}"></label><button class="pill">Salvar alterações</button></form></details>
 ${g.kr.filter(k=>['man','hb','pc'].includes(k.ty)).map(k=>`<details><summary>Editar acompanhamento: ${esc(k.t)}</summary><form class="bar" data-kr-edit="${g.id}" data-k="${k.id}"><label class="lb grow">Nome<input class="in" name="t" value="${esc(k.t)}" required></label><label class="lb">Objetivo${k.ty==='hb'?' (dias)':k.ty==='pc'?' (meses, até 6)':''}<input class="in" name="tg" type="number" min="1" step="${k.ty==='man'?'any':'1'}" ${k.ty==='pc'?'max="6"':''} value="${esc(String(k.tg||1))}" required></label>${k.ty==='man'?`<label class="lb">Unidade<input class="in" name="un" value="${esc(k.un||'')}"></label>`:''}<button class="pill">Salvar acompanhamento</button></form></details>`).join('')}
 </div>`;
}
function metaRev(){
 const f=new Date(today.getFullYear(),today.getMonth()+S.mro,1),k=ds(f).slice(0,7),r=S.revm[k]||{};
 const tk=S.tasks.filter(t=>t.done&&(t.dd||'').slice(0,7)===k).length,hd=new Set(S.habits.flatMap(h=>Object.keys(h.log).filter(d=>h.log[d]&&d.slice(0,7)===k))).size;
 const ms=Object.entries(S.dia).filter(([d,v])=>d.slice(0,7)===k&&v.m).map(([,v])=>v.m),mood=ms.length?(ms.reduce((a,b)=>a+b,0)/ms.length).toFixed(1):'–';
 const foc=Object.entries(S.fm).filter(([d])=>d.slice(0,7)===k).reduce((a,[,v])=>a+v,0),avg=S.metas.some(g=>!g.archived)?Math.round(S.metas.filter(g=>!g.archived).reduce((a,g)=>a+metaProg(g),0)/S.metas.filter(g=>!g.archived).length*100)+'%':'–';
 return `<div class="panel wide"><div class="top" style="margin:0 0 var(--space-2)"><h2 style="margin:0">Revisão de ${MES[f.getMonth()]} ${f.getFullYear()}</h2><span class="actions"><button class="x" data-a="mrn" data-n="-1" aria-label="Mês anterior">‹</button><button class="x" data-a="mrn" data-n="0">este mês</button><button class="x" data-a="mrn" data-n="1" aria-label="Próximo mês">›</button></span></div>
 <div class="rv4"><div class="stat c-p"><span>Tarefas concluídas</span><strong>${tk}</strong></div><div class="stat c-g"><span>Dias com hábitos</span><strong>${hd}</strong></div><div class="stat c-b"><span>Humor médio</span><strong>${mood}</strong></div><div class="stat c-y"><span>Foco · metas</span><strong>${foc} min · ${avg}</strong></div></div>
 <label class="lb">O que avançou nas metas<textarea class="in ta" data-rm="l" data-mo="${k}">${esc(r.l||'')}</textarea></label><label class="lb">Ajustes para o próximo mês<textarea class="in ta" data-rm="p" data-mo="${k}">${esc(r.p||'')}</textarea></label></div>`;
}
function metas(){
 return `<div class="top"><div><span class="crumb">MEU HUB / METAS</span><h1>Metas<span class="sub-ed">Objetivos e progresso</span></h1></div><button class="pill dark" data-a="focusform" data-id="#fmeta">Nova meta</button></div>
 <div class="cards">${S.metas.filter(g=>!g.archived).map(metaCard).join('')||`<div class="panel wide">${emp('mt','Crie sua primeira meta e escolha como acompanhar o progresso.','Criar meta','data-a="focusform" data-id="#fmeta"')}</div>`}${metaRev()}</div><form class="panel" id="fmeta"><h2>Comece uma nova meta</h2><p class="empty">Escolha o que quer alcançar e como prefere acompanhar seu avanço. Você poderá ajustar depois.</p><div class="bar"><label class="lb grow">1. O que você quer alcançar?<input class="in" name="t" placeholder="Ex.: Ler 12 livros" required></label><label class="lb">Prazo (opcional)<input class="in" type="date" name="fim"></label></div><div class="bar"><label class="lb">2. Como você quer acompanhar?<select class="in" name="mode" data-meta-mode aria-describedby="meta-mode-help"><option value="number">Contar uma quantidade</option><option value="tasks">Concluir tarefas</option></select></label><label class="lb" data-meta-number>Quantidade que deseja alcançar<input class="in" name="tg" type="number" min="1" step="any" placeholder="Ex.: 12" required></label><label class="lb" data-meta-number>O que será contado? (opcional)<input class="in" name="un" placeholder="Ex.: livros"></label><button class="pill dark">Criar meta</button></div><p class="empty" id="meta-mode-help" style="padding:0">Informe um número e atualize seu progresso quando avançar. Exemplo: 12 livros lidos.</p></form>`;
}
function metasCard(){const l=S.metas.filter(g=>!g.archived).map(g=>({g,p:metaProg(g),tracked:g.kr.length||linked(g).length})).filter(x=>x.p<1).slice(0,3);return `<div class="panel" data-card="metas"><h2>Metas</h2>${l.map(x=>`<div class="cat" style="grid-template-columns:1fr auto;margin-bottom:var(--space-1)"><span>${esc(x.g.t)}</span><small>${x.tracked?Math.round(x.p*100)+'%':'Sem acompanhamento'}</small></div>${x.tracked?`<div class="fb" style="margin-bottom:var(--space-2)"><i style="width:${x.p*100}%"></i></div>`:''}`).join('')||emp('mt','Defina metas e ligue-as a tarefas e hábitos.','Criar meta','data-v="metas"')}${l.length?'<button class="pill" data-v="metas">Abrir Metas</button>':''}</div>`}
document.addEventListener('change',e=>{const i=e.target;if(!i.dataset||!i.dataset.krset)return;const[g,k]=i.dataset.krset.split(':'),m=S.metas.find(x=>x.id===g),r=m&&m.kr.find(x=>x.id===k);if(r){r.cur=Math.max(0,+i.value||0);render()}});
document.addEventListener('change',e=>{const i=e.target,f=i.form;if(!f)return;if(i.matches('[data-meta-mode]')){const on=i.value==='number';f.querySelectorAll('[data-meta-number]').forEach(x=>x.hidden=!on);f.elements.tg.required=on;f.elements.tg.disabled=!on;f.elements.un.disabled=!on;f.querySelector('#meta-mode-help').textContent=on?'Informe um número e atualize seu progresso quando avançar. Exemplo: 12 livros lidos.':'Crie uma meta e adicione tarefas. O progresso acompanha as tarefas concluídas.'}if(i.matches('[data-meta-source]')){const ty=i.value.split(':')[0],target=['man','hb','pc'].includes(ty),unit=ty==='man';f.querySelector('[data-kr-target]').hidden=!target;f.elements.tg.disabled=!target;f.elements.tg.required=target;f.elements.tg.max=ty==='pc'?'6':'';f.elements.tg.step=ty==='man'?'any':'1';f.querySelector('[data-kr-unit]').hidden=!unit;f.elements.un.disabled=!unit}});
