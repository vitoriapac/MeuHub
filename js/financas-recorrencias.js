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
function variableRecurringHistory(rec,transactions,asOf,archives){
 const date=new Date(asOf+'T12:00:00'),start=ds(new Date(date.getFullYear(),date.getMonth()-11,1));
 const rows=transactions.filter(t=>typeof rec.id==='string'&&!!rec.id&&t.rc===rec.id&&t.k==='out'&&typeof t.id==='string'&&!!t.id&&typeof t.d==='string'&&t.d>=start&&t.d<=asOf&&Number.isFinite(+t.v)&&+t.v>0).sort((a,b)=>b.d.localeCompare(a.d)||String(a.id).localeCompare(String(b.id)));
 const values=rows.map(t=>+t.v),first=+start.slice(0,4),last=+asOf.slice(0,4);
 return {start,end:asOf,rows:rows.slice(0,6),count:rows.length,months:new Set(rows.map(t=>t.d.slice(0,7))).size,min:values.length?values.reduce((a,b)=>Math.min(a,b),Infinity):null,max:values.length?values.reduce((a,b)=>Math.max(a,b),-Infinity):null,partial:(archives||[]).some(a=>+a.year>=first&&+a.year<=last)};
}
function recurringLinkCandidates(rec,transactions){
 if(!rec?.id||!rec.t||!rec.ac)return [];
 const name=norm(cleanDesc(rec.t));if(!name)return [];
 return transactions.filter(t=>t.id&&!t.rc&&t.k===rec.k&&accId(t)===rec.ac&&norm(cleanDesc(t.t||''))===name&&t.d<=T).sort((a,b)=>b.d.localeCompare(a.d)||String(a.id).localeCompare(String(b.id))).slice(0,20);
}
function recurringLinkPanel(rec){
 const rows=recurringLinkCandidates(rec,finInit().tx),owner=stateStorageOwner();
 if(!rows.length||owner===null)return '';
 return `<details class="fin-item-details"><summary>Possíveis lançamentos para vincular (${rows.length})</summary><p>Mesma descrição, tipo e conta. Confira data e valor; nenhuma associação é automática.</p><form data-rec-link="${esc(rec.id)}" data-owner="${esc(owner)}" data-signature="${esc(JSON.stringify([rec.t,rec.k,rec.ac]))}">${rows.map(t=>`<label class="item"><input type="checkbox" name="tx" value="${esc(t.id)}" data-signature="${esc(JSON.stringify([t.t,t.k,t.ac,t.d,t.v,t.rc||'']))}"><span data-priv-text>${esc(t.t)} · ${datePt(t.d)} · ${BRL(t.v)}</span></label>`).join('')}<button class="pill">Vincular selecionados</button></form></details>`;
}
document.addEventListener('submit',e=>{
 const form=e.target;if(!form?.dataset?.recLink)return;
 e.preventDefault();e.stopImmediatePropagation();
 const F=finInit(),rec=F.rec.find(r=>r.id===form.dataset.recLink),owner=stateStorageOwner(),selected=[...form.querySelectorAll('input[name="tx"]:checked')],eligible=rec?recurringLinkCandidates(rec,F.tx):[];
 if(!rec||owner===null||owner!==form.dataset.owner||JSON.stringify([rec.t,rec.k,rec.ac])!==form.dataset.signature||!selected.length||new Set(selected.map(x=>x.value)).size!==selected.length){toast('Confira a seleção e abra a recorrência novamente se os dados mudaram.');return}
 const rows=selected.map(input=>({input,tx:eligible.find(t=>t.id===input.value)}));
 if(rows.some(({input,tx})=>!tx||JSON.stringify([tx.t,tx.k,tx.ac,tx.d,tx.v,tx.rc||''])!==input.dataset.signature)){toast('Os lançamentos mudaram. Abra a recorrência novamente.');return}
 rows.forEach(row=>{row.hadRc=Object.hasOwn(row.tx,'rc');row.previous=row.tx.rc;row.tx.rc=rec.id});
 if(!save()){rows.forEach(row=>{if(row.hadRc)row.tx.rc=row.previous;else delete row.tx.rc});toast('Não foi possível salvar os vínculos.');return}
 toast('Lançamentos vinculados à recorrência.');render({save:false});
},true);
function variableRecurringPanel(r){
 if(!r||r.k!=='out')return '';
 const F=finInit(),history=variableRecurringHistory(r,F.tx,T,F.archives),owner=stateStorageOwner();
 const detail=history.count?`<p>Faixa observada: <strong>${BRL(history.min)} a ${BRL(history.max)}</strong> em ${history.count} ${history.count===1?'lançamento vinculado':'lançamentos vinculados'}, em ${history.months} de 12 meses.</p><ul>${history.rows.map(t=>`<li>${datePt(t.d)} · ${BRL(t.v)}</li>`).join('')}</ul><p class="empty">Mostrando os ${history.rows.length} mais recentes.</p>`:'<p>Nenhum lançamento explicitamente vinculado neste período.</p>';
 const choices=history.rows.length&&owner!==null?`<form class="bar" data-variable-rec="${esc(r.id)}" data-owner="${esc(owner)}" data-current="${esc(String(r.v))}"><label class="lb">Usar valor de um lançamento<select class="in" name="tx" required><option value="">Escolha um lançamento</option>${history.rows.map(t=>`<option value="${esc(t.id)}" data-value="${esc(String(t.v))}" data-date="${esc(t.d)}">${datePt(t.d)} · ${BRL(t.v)}</option>`).join('')}</select></label><button class="pill">Atualizar previsão</button></form>`:'';
 return `<details class="fin-item-details"><summary>Revisar variação de valor</summary><p>${datePt(history.start)} a ${datePt(history.end)} · somente despesas vinculadas a esta recorrência.${history.partial?' Há dados arquivados no período; a cobertura é parcial.':''}</p>${detail}<p class="empty">A faixa descreve valores registrados, não prevê a próxima cobrança. Despesas sem vínculo ficam fora. Ao escolher um valor, a recorrência e os lembretes vinculados são atualizados; lançamentos já criados preservam os valores anteriores.</p>${choices}</details>`;
}
document.addEventListener('submit',e=>{
 const form=e.target;if(!form?.dataset?.variableRec)return;
 e.preventDefault();e.stopImmediatePropagation();
 const F=finInit(),r=F.rec.find(x=>x.id===form.dataset.variableRec),select=form.elements.tx,option=select?.selectedOptions?.[0],item=option&&F.tx.find(x=>x.id===option.value),owner=stateStorageOwner();
 if(!r||owner===null||owner!==form.dataset.owner||String(r.v)!==form.dataset.current||!item||item.rc!==r.id||item.k!=='out'||String(item.v)!==option.dataset.value||item.d!==option.dataset.date||!(+item.v>0)){toast('Os dados mudaram. Abra a revisão novamente antes de atualizar.');return}
 const previous=r.v,bills=F.bills.filter(b=>b.rec===r.id).map(b=>({b,value:b.v}));r.v=+item.v;bills.forEach(x=>{x.b.v=r.v});
 if(!save()){r.v=previous;bills.forEach(x=>{x.b.v=x.value});toast('Não foi possível salvar o valor da recorrência.');return}
 toast('Previsão atualizada com o valor escolhido.');renderKeepDraft({save:false},form);
},true);
function recurringControls(r){
 const next=nextRecurringDate(r);
 const review=variableRecurringPanel(r)+recurringLinkPanel(r);
 if(!next)return review;
 return review+`<details class="fin-item-details"><summary>Gerenciar recorrência</summary>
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

function recurringEndLabel(r){
 if(!r.end)return '';
 const month=new Date(r.end.slice(0,7)+'-01T12:00');
 for(let i=0;i<=(r.skip||[]).length+1;i++){
  const m=new Date(month.getFullYear(),month.getMonth()-i,1);
  const date=ds(new Date(m.getFullYear(),m.getMonth(),Math.min(r.day,dimOf(m.getFullYear(),m.getMonth()))));
  if(date<r.ini)break;
  if(recurringAllowed(r,date))return ' · repete até '+datePt(r.end)+' · último vencimento '+datePt(date);
 }
 return ' · repete até '+datePt(r.end);
}
function recurringInfo(r){const next=nextRecurringDate(r),F=finInit(),pause=(r.pauses||[]).filter(p=>p.from<=T&&p.until>=T&&(!r.end||r.end>=T)).map(p=>p.until).sort().pop();
 const last=F.tx.filter(t=>t.rc===r.id&&t.d<=T).sort((a,b)=>b.d.localeCompare(a.d))[0];return (pause?'Pausa até '+datePt(pause)+' · ':'')+(next?'Próxima: '+fmt(next):'Sem próxima cobrança')+(last&&+last.v!==+r.v?' · último lançamento '+BRL(last.v)+'; valor atual '+BRL(r.v):'')}

function recPriceAlert(r){
 if(!r||r.k!=='out')return null;
 const F=finInit(),key=norm(cleanDesc(r.t));
 const last=F.tx.filter(t=>t.k==='out'&&t.d<=T&&(t.rc===r.id||(key&&norm(cleanDesc(t.t))===key))).sort((a,b)=>b.d.localeCompare(a.d))[0];
 if(!last||Math.abs((+last.v||0)-(+r.v||0))<.01)return null;
 return{last,diff:r2((+last.v||0)-(+r.v||0))};
}
function detectRecurring(){
 const F=finInit(),recKeys=new Set(F.rec.map(r=>norm(cleanDesc(r.t)))),dismissed=new Set(F.recDismiss||[]);
 const isRes=s=>/^(reserva por gasto|reserva programada|dinheiro reservado)\b/.test(norm(s));
 const grp={};
 F.tx.forEach(t=>{
  if(t.k!=='out'||isRes(t.t))return;
  const disp=cleanDesc(t.t)||t.t,key=norm(disp)||norm(t.t);
  if(!key||recKeys.has(key)||dismissed.has(key))return;
  (grp[key]=grp[key]||[]).push({...t,disp});
 });
 const subFix=new Set(['Internet e telefone','Contas da casa','Habitação','Academia']);
 return Object.entries(grp).map(([key,items])=>{
  if(items.some(x=>x.rc))return null;
  items.sort((a,b)=>b.d.localeCompare(a.d));
  const latest=items[0],months=new Set(items.map(x=>x.d.slice(0,7))).size;
  if(!(latest.cat==='Assinaturas'||subFix.has(latest.sub)||months>=2))return null;
  return{key,t:latest.disp,v:latest.v,cat:latest.cat,sub:latest.sub||'',ac:accId(latest),day:+latest.d.slice(8),months,count:items.length,latestDate:latest.d};
 }).filter(Boolean).sort((a,b)=>(b.months>=2)-(a.months>=2)||b.count-a.count||b.v-a.v).slice(0,8);
}
function detectedRecPanel(){
 const L=detectRecurring();if(!L.length)return '';
 return `<details style="margin:var(--space-2) 0" data-det-rec open><summary>Sugestões do extrato (${L.length})</summary><p class="empty" style="padding:var(--space-1) 0">Assinaturas e despesas repetidas encontradas nos lançamentos para cadastrar no fluxo previsto.</p>${L.map(c=>`<div class="item"><div class="t"><strong>${esc(c.t)}</strong><small>${esc(c.cat)}${c.sub?' › '+esc(c.sub):''} · dia ${c.day} · ${c.months>1?c.months+' meses no histórico':c.count+'x no extrato'}</small></div><strong>${BRL(c.v)}</strong><button class="pill dark" data-a="recadd-det" data-id="${esc(c.key)}">Cadastrar recorrente</button><button class="x" data-a="recdismiss-det" data-id="${esc(c.key)}" aria-label="Ignorar sugestão ${esc(c.t)}" title="Ignorar">×</button></div>`).join('')}</details>`;
}
