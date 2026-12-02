function recurringAllowed(r,date){
 return (!r.ini||date>=r.ini)&&(!r.end||date<=r.end)&&!(r.skip||[]).includes(recurringId(r,date))&&!(r.pauses||[]).some(p=>date>=p.from&&date<=p.until);
}
function recurringId(r,date){return 'r_'+r.id+'_'+date.slice(0,7)}
function nextRecurringDate(r){
 let cursor=r.ini&&r.ini>T?r.ini:T;
 for(;;){
  const date=nextFixedDate(r.day,cursor);
  if(r.end&&date>r.end)return '';
  const pause=(r.pauses||[]).find(p=>date>=p.from&&date<=p.until);
  if(pause){if(pause.until==='9999-12-31')return '';cursor=ds(add(new Date(pause.until+'T12:00'),1));continue}
  if(recurringAllowed(r,date)&&!finInit().tx.some(t=>t.id===recurringId(r,date)))return date;
  cursor=ds(add(new Date(date+'T12:00'),1));
 }
}
function recurringChange(r,v){
 const proposed={...r};
 if(v.action==='skip'){
  const date=nextRecurringDate(r);
  if(!date||date.slice(0,7)!==T.slice(0,7))return null;
  proposed.skip=[...new Set([...(r.skip||[]),recurringId(r,date)])];
 }else if(v.action==='pause'){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(v.until||'')||v.until<T||!nextRecurringDate(r))return null;
  const id=T+'/'+v.until;
  proposed.pauses=[...(r.pauses||[]).filter(p=>p.id!==id),{id,from:T,until:v.until}];
 }else if(v.action==='end'){
  proposed.end=r.end&&r.end<T?r.end:ds(add(today,-1));
 }else return null;
 return proposed;
}
function recurringControls(r){
 const next=nextRecurringDate(r);
 if(!next)return '';
 return `<details class="fin-item-details"><summary>Gerenciar recorrência</summary>
 <form class="bar" data-rec-schedule="${esc(r.id)}">
 <label class="lb">Alteração<select class="in" name="action">${next.slice(0,7)===T.slice(0,7)?'<option value="skip">Pular este mês</option>':''}<option value="pause">Pausar até…</option><option value="end">Encerrar recorrência</option></select></label>
 <label class="lb" ${next.slice(0,7)===T.slice(0,7)?'hidden':''}>Pausar até<input class="in" type="date" name="until" min="${T}"></label>
 <output class="fin-live" aria-live="polite">${next.slice(0,7)===T.slice(0,7)?recurringImpact(r,{action:'skip'}):'Informe até quando pausar.'}</output>
 <button class="pill">Confirmar alteração</button></form></details>`;
}
function recurringImpact(r,v){
 const change=recurringChange(r,v);
 if(!change)return 'Informe um prazo válido para a pausa.';
 const next=nextRecurringDate(change);
 return next?'Próximo vencimento após a alteração: '+datePt(next)+'.':'Sem próximos vencimentos após a alteração.';
}
function previewRecurring(form){
 const r=finInit().rec.find(x=>x.id===form.dataset.recSchedule);
 if(!r)return;
 const v=Object.fromEntries(new FormData(form));
 form.elements.until.closest('label').hidden=v.action!=='pause';
 form.querySelector('output').textContent=recurringImpact(r,v);
}
function genRec0(){
 const F=finInit(),ids=new Set(F.tx.map(t=>t.id));let n=0;
 F.rec.forEach(r=>{const s=r.ini||T;let y=+s.slice(0,4),m=+s.slice(5,7)-1;if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||m<0||m>11)return;
  while(y<today.getFullYear()||(y===today.getFullYear()&&m<=today.getMonth())){const d=ds(new Date(y,m,Math.min(+r.day||1,dimOf(y,m))));
   if(d>T||(r.end&&d>r.end))break;
   if(d>=s){const id='r_'+r.id+'_'+d.slice(0,7);if(recurringAllowed(r,d)&&!ids.has(id)){F.tx.push({id,k:r.k,t:r.t,v:r.v,cat:r.cat,d,ac:r.ac,rc:r.id});ids.add(id);n++}}
   if(++m>11){m=0;y++}}});
 return n}
function recReminder(r){let y=today.getFullYear(),m=today.getMonth();if(r.day<today.getDate())m++;const d=ds(new Date(y,m,Math.min(r.day,dimOf(y,m)))),eid=uid();S.events.push({id:eid,t:'Conta: '+r.t,d,h:'09:00',e:'',r:'m',rm:'',c:'p',billDay:r.day,until:r.end||'',finRec:r.id,skip:r.skip||[],pauses:r.pauses||[]});finInit().bills.push({id:uid(),n:r.t,v:r.v,day:r.day,eid,rec:r.id,ac:r.ac,end:r.end||''})}
function recReminderUpdate(r){const b=finInit().bills.find(x=>x.rec===r.id);if(!b)return;Object.assign(b,{n:r.t,v:r.v,day:r.day,ac:r.ac,end:r.end||''});const e=S.events.find(x=>x.id===b.eid);if(e){const y=+e.d.slice(0,4),m=+e.d.slice(5,7)-1;e.t='Conta: '+r.t;e.billDay=r.day;e.until=r.end||'';e.finRec=r.id;e.skip=r.skip||[];e.pauses=r.pauses||[];e.d=ds(new Date(y,m,Math.min(r.day,dimOf(y,m))))}}
