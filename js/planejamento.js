/* ===== Pacote B: planejar o dia e rotina ===== */
const fdur=m=>m<60?m+' min':(m%60?Math.floor(m/60)+'h'+String(m%60).padStart(2,'0'):Math.floor(m/60)+'h');
const capM=()=>Math.round((+S.cap||8)*60);
function taskMinutes(t){const minutes=Number(t.dur);return Number.isSafeInteger(minutes)&&minutes>0?minutes:30}
const blkEnd=t=>hm(Math.min(1439,mm(t.bk.h)+taskMinutes(t)));
const blocksOn=k=>readTaskDependencies(()=>S.tasks.filter(t=>t.bk?.d===k&&(t.done?!taskPaused(t):taskReady(t))).map(t=>({id:t.id,t:t.t,h:t.bk.h,e:blkEnd(t),blk:1,done:t.done})));
const plannedWithoutBlock=k=>readTaskDependencies(()=>S.tasks.filter(t=>t.hd===k&&t.bk?.d!==k&&taskReady(t)));
function dayLoad(k,{events=evOn(k),blocks=blocksOn(k),planned=plannedWithoutBlock(k)}={}){
 const iv=[...events,...blocks].map(sp).sort((a,b)=>a[0]-b[0]);let tot=0,c=null;
 iv.forEach(([s,f])=>{if(c&&s<=c[1])c[1]=Math.max(c[1],f);else{if(c)tot+=c[1]-c[0];c=[s,f]}});if(c)tot+=c[1]-c[0];
 const pl=planned.reduce((a,t)=>a+taskMinutes(t),0);
 return{tot:tot+pl,pl,cap:capM()}}
const defaultWindows=[{id:'default',start:'08:00',end:'22:00'}];
function windowsFor(k){const day=new Date(k+'T12:00').getDay(),all=S.availability||{};return Array.isArray(all[day])?all[day]:defaultWindows}
function availabilityPanel(){const all=S.availability||{};return `<details class="panel"><summary>Janelas de horário por dia</summary><p class="empty">Defina um ou mais intervalos por dia. Sem configuração, usamos 8h–22h. A primeira janela adicionada substitui esse padrão. Remover todos os intervalos de um dia deixa esse dia indisponível. A capacidade diária é um limite separado.</p>${DIAF.map((name,i)=>`<div class="item"><div class="t">${name}<small>${(all[i]||defaultWindows).map(w=>w.start+'–'+w.end).join(' · ')||'Indisponível'}</small></div>${(all[i]||defaultWindows).map(w=>`<button class="x" data-a="availability-remove" data-day="${i}" data-id="${esc(w.id)}" aria-label="Remover janela de ${name} ${w.start} a ${w.end}">×</button>`).join('')}${Array.isArray(all[i])?`<button class="pill" data-a="availability-reset" data-id="${i}">Usar padrão</button>`:''}</div>`).join('')}<form class="bar" id="availability-form"><label class="lb">Dia<select class="in" name="day">${DIAF.map((n,i)=>`<option value="${i}">${n}</option>`).join('')}</select></label><label class="lb">De<input class="in" type="time" name="start" required></label><label class="lb">Até<input class="in" type="time" name="end" required></label><button class="pill">Adicionar janela</button></form></details>`}
function autoSlot(k,dur,skip,{windows=windowsFor(k),busy,min}={}){
 const iv=busy??[...evOn(k).map(sp),...blocksOn(k).filter(b=>b.id!==skip).map(sp)];
 const firstMinute=Math.ceil((min??(k===T?mm(nowH()):0))/15)*15;
 for(const w of [...windows].sort((a,b)=>a.start.localeCompare(b.start))){const first=Math.max(firstMinute,Math.ceil(mm(w.start)/15)*15),end=mm(w.end);for(let s=first;s+dur<=end;s+=15)if(!iv.some(([a,b])=>s<b&&a<s+dur))return hm(s)}return null}

function weeklyTaskChoices(){
 const counts=new Map();
 for(const t of S.tasks)counts.set(t.id,(counts.get(t.id)||0)+1);
 return readTaskDependencies(()=>S.tasks.map(t=>{
  const dependency=taskDependencyStatus(t);
  const status=t.done?'Concluída':taskPaused(t)?'Arquivada':taskDependencyStops(dependency)?TASK_DEPENDENCY_LABELS[dependency]:taskWaiting(t)?'Aguardando retorno':'';
  const reason=status||(
   t.rc?'Recorrente':t.bk?'Horário fixo':typeof t.id!=='string'||!t.id?'Sem identificador':
   counts.get(t.id)>1?'Identificador duplicado':'');
  return {t,reason};
 }));
}
const weeklyEarliestDate=now=>ds(now)>T?ds(now):T;
const weeklyStartMinute=now=>now.getHours()*60+now.getMinutes()+Number(!!(now.getSeconds()||now.getMilliseconds()));
function weeklyPlanSource(date,ids,now){
 const earliest=weeklyEarliestDate(now);
 if(!date||!projectDate(date)||date<earliest)return null;
 return readTaskDependencies(()=>{
  const eligible=new Map(weeklyTaskChoices().filter(x=>!x.reason).map(({t})=>[t.id,t]));
  const items=ids.map(id=>eligible.get(id));
  if(!items.length||items.some(t=>!t)||new Set(ids).size!==ids.length)return null;
  const start=new Date(date+'T12:00');
  if(!projectDate(ds(add(start,6))))return null;
  const days=Array.from({length:7},(_,i)=>{
   const date=ds(add(start,i)),windows=windowsFor(date),events=evOn(date),blocks=blocksOn(date),planned=plannedWithoutBlock(date);
   return {date,windows,events,blocks,planned,...dayLoad(date,{events,blocks,planned})};
  });
  const signature=JSON.stringify({cap:S.cap,days,items});
  return {days,items,signature};
 });
}
function distributeWeek({days,items},now){
 const dateNow=weeklyEarliestDate(now),clockDate=ds(now),min=weeklyStartMinute(now);
 const deadline=t=>t.due&&projectDate(t.due)&&t.due>=dateNow?t.due:'9999-99-99';
 const ordered=[...items].sort((a,b)=>deadline(a).localeCompare(deadline(b))||taskMinutes(a)-taskMinutes(b));
 const held=new Map();
 for(;;){
  const moving=new Set(ordered.filter(t=>!held.has(t.id)).map(t=>t.id));
  const proposedDays=days.map(day=>({
   ...day,
   load:day.tot-day.planned.reduce((sum,t)=>sum+(moving.has(t.id)?taskMinutes(t):0),0),
   busy:[...day.events,...day.blocks].map(sp),slots:[]
  }));
  const place=(t,original)=>{
   const duration=taskMinutes(t),due=deadline(t);
   for(const day of proposedDays){
    if(day.date>due)break;
    const extra=day===original?0:duration;
    if(day.load+extra>day.cap)continue;
    const h=autoSlot(day.date,duration,undefined,{windows:day.windows,busy:day.busy,min:day.date===clockDate?min:0});
    if(!h)continue;
    day.slots.push({t,date:day.date,h,duration});
    day.busy.push([mm(h),mm(h)+duration]);
    if(original&&original!==day)original.load-=duration;
    day.load+=extra;
    return true;
   }
   return false;
  };
  const missed=new Map(held);
  for(const t of ordered){
   if(held.has(t.id)||place(t))continue;
   const due=deadline(t),reason=due<days[0].date?'Prazo anterior ao início do período':
    due<=days[6].date?'Sem espaço até o prazo':'Sem espaço nas janelas e na capacidade do período';
   missed.set(t.id,{t,reason});
  }
  const restore=proposedDays.map(day=>day.planned.filter(t=>moving.has(t.id)&&missed.has(t.id)));
  let rerun=false;
  // Tarefas sem encaixe mantêm o planejamento anterior, inclusive quando isso ocupa uma sugestão.
  proposedDays.forEach((day,i)=>{
   day.load+=restore[i].reduce((sum,t)=>sum+taskMinutes(t),0);
   if(!day.slots.length||day.load<=day.cap)return;
   restore[i].forEach(t=>held.set(t.id,missed.get(t.id)));
   rerun=true;
  });
  if(rerun)continue;
  // Cada nova tentativa tem crédito somente da própria carga, já incluída no dia original.
  let changed;
  do{
   changed=false;
   for(const t of ordered){
    if(!held.has(t.id)||!missed.has(t.id))continue;
    const original=proposedDays.find(day=>day.date===t.hd);
    if(place(t,original)){missed.delete(t.id);changed=true}
   }
  }while(changed);
  return {days:proposedDays,missed:[...missed.values()],dateNow};
 }
}
function warnPlan(k,id){
 const t=S.tasks.find(x=>x.id===id);if(!t||!t.bk)return;const me=sp({h:t.bk.h,e:blkEnd(t)}),c=evOn(k).find(e=>{const[s,f]=sp(e);return s<me[1]&&me[0]<f});
 if(c){toast('Atenção: conflita com “'+esc(c.t)+'” ('+c.h+')');return}
 const l=dayLoad(k);if(l.tot>l.cap)toast('Atenção: este dia passou da sua capacidade de '+fdur(l.cap))}
let FIT=null;
function planPanel(k){
 const L=S.tasks.filter(t=>taskReady(t)&&!(t.bk&&t.bk.d===k)).sort((a,b)=>(b.hd===k)-(a.hd===k)||(a.due||'9999').localeCompare(b.due||'9999')).slice(0,12),ld=dayLoad(k),pc=Math.round(ld.tot/ld.cap*100),over=ld.tot>ld.cap;
 return `<aside class="panel plp" aria-label="Planejar o dia"><h2>Carga do dia</h2><div class="fb ${over?'o':pc>85?'w':''}" aria-hidden="true"><i style="width:${Math.min(100,pc)}%"></i></div><p class="empty" style="padding:var(--space-2) 0 0"><strong>${ld.tot?fdur(ld.tot):'0 min'}</strong> de ${fdur(ld.cap)} (${pc}%)${ld.pl?'. Inclui '+fdur(ld.pl)+' de tarefas planejadas sem horário (30 min quando não há duração).':''}</p>${over?`<p class="late" role="alert" style="margin:var(--space-1) 0">Dia sobrecarregado: passa ${fdur(ld.tot-ld.cap)} da sua capacidade. Mova algo para outro dia.</p>`:''}<div class="bar" style="margin:var(--space-2) 0 0;align-items:center"><span class="empty" style="padding:0">Capacidade: ${fdur(ld.cap)}</span><span class="gctl"><button class="x" data-a="cap" data-id="-1" aria-label="Diminuir capacidade em 1 hora">−</button><button class="x" data-a="cap" data-id="1" aria-label="Aumentar capacidade em 1 hora">+</button></span></div>
 <h2 style="margin-top:var(--space-4)">Encaixar tarefas</h2><p class="empty" style="padding:0 0 var(--space-2)">Arraste para um horário ou peça uma sugestão e confirme o encaixe. Sem duração, conta 30 min.</p><div class="pll">${L.map(t=>`<div class="item plt" draggable="true" data-dtp="${t.id}"><div class="t">${esc(t.t)}<small>${t.hd===k?'★ planejada · ':''}${t.due?'prazo '+fmt(t.due):'sem prazo'}</small></div><select class="in" data-dur="${t.id}" aria-label="Duração de ${esc(t.t)}"><option value="">?</option>${[15,30,45,60,90,120,180].map(m=>`<option value="${m}" ${t.dur===m?'selected':''}>${fdur(m)}</option>`).join('')}</select>${FIT&&FIT.id===t.id&&FIT.d===k?`<span class="empty">Sugestão: ${FIT.h} · ${fdur(FIT.dur)}. Primeiro intervalo livre nas janelas, considerando eventos e blocos; confirme para aplicar.</span><button class="pill dark" data-a="fit-confirm" data-id="${t.id}">Confirmar ${FIT.h}</button><button class="pill" data-a="fit-cancel">Cancelar</button>`:`<button class="pill" data-a="fit-propose" data-id="${t.id}">Sugerir horário</button>`}</div>`).join('')||'<p class="empty">Nenhuma tarefa pendente para encaixar.</p>'}</div></aside>`}
document.addEventListener('change',e=>{const i=e.target;if(!i||!i.dataset||i.dataset.dur===undefined)return;const t=S.tasks.find(x=>x.id===i.dataset.dur);if(t){t.dur=+i.value||0;save();render()}});
