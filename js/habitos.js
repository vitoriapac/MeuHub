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
