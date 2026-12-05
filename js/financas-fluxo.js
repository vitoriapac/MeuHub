function cashStressPanel(){
 const F=finInit(),accounts=F.acc.filter(a=>a.ty!=='card');
 return `<details class="panel wide" id="cash-stress"><summary>Simular um mês apertado</summary>
 <form class="bar" id="cash-stress-form">
 <label class="lb">Conta<select class="in" name="account">${accounts.map(a=>`<option value="${esc(a.id)}" ${a.id===F.primary?'selected':''}>${esc(a.n)}</option>`).join('')}</select></label>
 <label class="lb">Cenário<select class="in" name="scenario"><option value="expense">Despesa inesperada</option><option value="delay">Atraso no próximo recebimento</option><option value="contribution">Redução do próximo aporte agendado</option></select></label>
 <label class="lb"><span data-stress-amount>Valor da despesa</span><input class="in" name="amount" inputmode="decimal" data-fin-private required></label>
 <label class="lb">Data da despesa<input class="in" type="date" name="date" min="${T}" max="${ds(add(today,30))}" value="${T}" required></label>
 <label class="lb" hidden>Dias de atraso<input class="in" name="days" type="number" min="1" max="30" value="7" disabled required></label>
 <button class="pill">Simular</button></form>
 <p class="empty">Simulação para os próximos 30 dias. Usa os compromissos cadastrados para a conta.</p>
 <div data-cash-stress-result role="status"></div></details>`;
}
function syncCashStressFields(form){
 const scenario=form.elements.scenario.value;
 const enabled={amount:scenario!=='delay',date:scenario==='expense',days:scenario==='delay'};
 for(const [name,on] of Object.entries(enabled)){
  const field=form.elements[name];
  field.disabled=!on;
  field.closest('label').hidden=!on;
 }
 form.querySelector('[data-stress-amount]').textContent=scenario==='contribution'?'Quanto reduzir do aporte':'Valor da despesa';
 form.closest('details').querySelector('[data-cash-stress-result]').textContent='';
}
document.addEventListener('change',e=>{
 if(e.target.form?.id==='cash-stress-form')syncCashStressFields(e.target.form);
});
function cashStressProjection(flow,earmarked,changes){
 const scheduled=changes.map(event=>({...event,cents:centsOf(event.v)}));
 let shift=0,first='',shortfall=0;
 for(const p of flow.pts){
  shift+=scheduled.filter(e=>e.d===p.d).reduce((n,e)=>n+e.cents,0);
  const available=centsOf(p.v)+shift-centsOf(earmarked(p.d));
  if(available<0){
   if(!first)first=p.d;
   shortfall=Math.max(shortfall,-available);
  }
 }
 return {first,shortfall:shortfall/100};
}
function simulateCashStress(form,v){
 const F=finInit(),a=F.acc.find(a=>a.id===v.account&&a.ty!=='card');
 const output=form.closest('details').querySelector('[data-cash-stress-result]');
 const show=message=>{output.textContent=message;return 'stop'};
 if(!a)return show('Cadastre ou escolha uma conta.');
 const flow=cashFlow({days:30,fac:a.id,vary:false}),horizon=flow.pts.at(-1).d,changes=[];
 const positionChanges=[];
 const value=r2(num(v.amount));
 if(v.scenario==='expense'){
  if(pdate(v.date,'ymd')!==v.date||v.date<T||v.date>horizon||!(value>0)||!Number.isSafeInteger(centsOf(value)))return show('Informe um valor positivo e uma data nos próximos 30 dias.');
  changes.push({d:v.date,v:-value});
 }else if(v.scenario==='delay'){
  const income=nextCashIncome(F,a);
  const days=Number(v.days);
  if(!income||income.d>horizon)return show('Cadastre um recebimento para esta conta nos próximos 30 dias.');
  if(!Number.isInteger(days)||days<1||days>30)return show('Informe um atraso de 1 a 30 dias.');
  changes.push({d:income.d,v:-income.v},{d:ds(add(new Date(income.d+'T12:00:00'),days)),v:income.v});
 }else if(v.scenario==='contribution'){
  const move=F.tx.filter(t=>t.investOp==='aporte'&&accId(t)===a.id&&t.d>T&&t.d<=horizon)
   .sort((l,r)=>l.d.localeCompare(r.d))[0];
  if(!move)return show('Cadastre um aporte para esta conta nos próximos 30 dias.');
  if(!(value>0&&value<=move.v))return show('Informe quanto reduzir, até o valor do aporte de '+BRL(move.v)+'.');
  if(move.k==='iv'){
   if(reserveAccountMovements(F,new Set([a.id])).includes(move))positionChanges.push({d:move.d,v:value});
  }else changes.push({d:move.d,v:value});
 }else return 'stop';
 const reserved=reserveAccountMovements(F,new Set([a.id]));
 const result=cashStressProjection(flow,d=>Math.max(0,reservedInAccounts(reserved,d)-positionChanges.reduce((sum,e)=>sum+(e.d<=d?e.v:0),0)),changes);
 return show(result.first?'O saldo disponível ficaria negativo em '+datePt(result.first)+'. O maior valor a cobrir no período seria '+BRL(result.shortfall)+' com resgate ou outra entrada.':'O saldo disponível permanece suficiente no período simulado.');
}
/* ===== Pacote D: fluxo de caixa previsto e comparação anual ===== */
function cashAccounts(F,fac){return F.acc.filter(a=>fac?a.id===fac:a.ty!=='card')}
function cashDelta(t,accounts){
 const owner=accounts.has(accId(t)),v=+t.v||0;
 if(t.k==='tr')return (accounts.has(t.to)?v:0)-(owner?v:0);
 if(!owner)return 0;
 return t.k==='in'?v:t.k==='out'?-v:0;
}
function cashFlow(o){
 const F=finInit(),H=o.days,fac=o.fac||'',set=new Set(cashAccounts(F,fac).map(a=>a.id));
 if(!set.size)return null;
 let start=0;set.forEach(id=>{start+=bal(F.acc.find(x=>x.id===id))});
 const endD=ds(add(today,H)),evs=[],push=(d,t,v,k,source='')=>{v=+v;if(v&&d>T&&d<=endD)evs.push({d,t,v,k,source})};
 F.tx.forEach(t=>{if(t.d<=T||t.d>endD)return;const v=cashDelta(t,set);if(v)push(t.d,t.t,v,v>0?'in':'out')});
 for(let i=0;i<=Math.ceil(H/28)+1;i++){
  const m0=new Date(today.getFullYear(),today.getMonth()+i,1),y=m0.getFullYear(),mo=m0.getMonth(),p=ds(m0).slice(0,7),N=dimOf(y,mo);
  F.rec.forEach(r=>{const ac=r.ac||F.acc[0].id;if(!set.has(ac))return;const dd=Math.min(+r.day||1,N),d=ds(new Date(y,mo,dd)),id='r_'+r.id+'_'+p;if(d>T&&recurringAllowed(r,d)&&!F.tx.some(t=>t.id===id))push(d,r.t,r.k==='in'?r.v:-r.v,r.k==='in'?'in':'out','recurring')});
  F.bills.forEach(b=>{if(fac&&b.ac!==fac)return;const d=ds(new Date(y,mo,Math.min(+b.day||1,N)));if(!billInRange(b,d)||(b.rec&&F.rec.some(r=>r.id===b.rec)))return;push(d,b.n,-b.v,'bill','bill')})}
 if(!fac)F.acc.filter(a=>a.ty==='card').forEach(a=>[-1,0,1,2,3].forEach(off=>{const iv=invoice(a,off);if(iv.due>T&&iv.due<=endD&&iv.left>0)push(iv.due,'Fatura '+a.n,-iv.left,'card')}));
 let vs=0;const from=ds(add(today,-60));F.tx.forEach(t=>{const a=F.acc.find(x=>x.id===accId(t));if(isExpense(t)&&!t.rc&&!t.pc&&a&&a.ty!=='card'&&t.d>from&&t.d<=T&&(!fac||accId(t)===fac))vs+=t.v});
 const avg=o.vary?vs/60:0,by={};evs.forEach(e=>(by[e.d]=by[e.d]||[]).push(e));
 let b=start;const pts=[{d:T,v:b,ev:[]}];let minP=pts[0],firstNeg=b<0?pts[0]:null;
 for(let i=1;i<=H;i++){const d=ds(add(today,i));let ch=-avg;(by[d]||[]).forEach(e=>ch+=e.v);b+=ch;const q={d,v:b,ev:by[d]||[]};pts.push(q);if(b<minP.v)minP=q;if(b<0&&!firstNeg)firstNeg=q}
 const hasExternalReserve=!fac&&['reserve',...F.goals.filter(g=>g.res).map(g=>g.id)].some(id=>investmentPosition(F,id,T,true)>0);
 const earmarked=reserveAccountMovements(F,set);
 const reserveAtRisk=pts.find(p=>{const reserved=reservedInAccounts(earmarked,p.d);return p.v<reserved&&(reserved>0||hasExternalReserve)});
 return{start,pts,reserveAtRisk,evs:evs.sort((a,c)=>a.d.localeCompare(c.d)),avg,minP,firstNeg,end:b,H}}
function futureCashIncomes(F,a){
 const recurring=F.rec.filter(r=>r.k==='in'&&(r.ac||F.acc[0].id)===a.id).flatMap(r=>[...Array(13)].map((_,i)=>{const m=new Date(today.getFullYear(),today.getMonth()+i,1),d=ds(new Date(m.getFullYear(),m.getMonth(),Math.min(+r.day||1,dimOf(m.getFullYear(),m.getMonth())))),id='r_'+r.id+'_'+d.slice(0,7);return d>T&&recurringAllowed(r,d)&&!F.tx.some(t=>t.id===id)?{d,v:r.v}:null}).filter(Boolean));
 return [...F.tx.filter(t=>isIncome(t)&&t.d>T&&accId(t)===a.id),...recurring].sort((x,y)=>x.d.localeCompare(y.d));
}
function nextCashIncome(F,a){return futureCashIncomes(F,a)[0]}
function incomeCycleSummary(flow,first,next,reserved){
 const events=flow.evs.filter(e=>e.d>=first&&e.d<next),start=flow.pts.find(p=>p.d===first),end=flow.pts.filter(p=>p.d<next).at(-1);
 if(!start||!end)return null;
 return {balanceAtFirst:r2(start.v),balanceBeforeNext:r2(end.v),outgoing:r2(-events.filter(e=>e.v<0).reduce((sum,e)=>sum+e.v,0)),reserved:r2(reserved),available:r2(end.v-reserved),events};
}
function incomeCyclePanel(F,a){
 const incomes=futureCashIncomes(F,a),first=incomes[0],next=first&&incomes.find(x=>x.d>first.d);
 const head='<details data-income-cycle><summary>Ciclo entre recebimentos</summary>';
 if(!first||!next)return head+'<p>Cadastre duas datas futuras de recebimento nesta conta para ver o ciclo.</p></details>';
 const days=Math.round((new Date(next.d+'T12:00:00')-new Date(T+'T12:00:00'))/864e5);
 if(days>366)return head+'<p>O segundo recebimento está a mais de 366 dias; a previsão não está disponível para esse intervalo.</p></details>';
 const flow=cashFlow({days,fac:a.id,vary:false}),end=ds(add(new Date(next.d+'T12:00:00'),-1)),earmarked=reserveAccountMovements(F,new Set([a.id])),reserved=reservedInAccounts(earmarked,end),cycle=incomeCycleSummary(flow,first.d,next.d,reserved);
 if(!cycle)return head+'<p>Não foi possível calcular este intervalo.</p></details>';
 const received=r2(incomes.filter(i=>i.d===first.d).reduce((n,i)=>n+(+i.v||0),0));
 return head+`<p>${esc(a.n)} · de ${datePt(first.d)} até antes de ${datePt(next.d)}.</p>
 <p>Recebimentos cadastrados na primeira data: <strong>${BRL(received)}</strong>. Saldo previsto após as movimentações desse dia: <strong>${BRL(cycle.balanceAtFirst)}</strong>.</p>
 <p>Saídas cadastradas no ciclo: <strong>${BRL(cycle.outgoing)}</strong>. Saldo previsto antes da próxima data: <strong>${BRL(cycle.balanceBeforeNext)}</strong> · reserva incluída na conta: <strong>${BRL(cycle.reserved)}</strong> · saldo após descontar a reserva: <strong>${BRL(cycle.available)}</strong>.</p>
 <details><summary>Ver movimentações consideradas (${cycle.events.length})</summary>${cycle.events.map(e=>`<div class="item"><div class="t">${esc(e.t)}<small>${datePt(e.d)}</small></div><strong>${e.v<0?'− ':'+ '}${BRL(Math.abs(e.v))}</strong></div>`).join('')||'<p>Nenhuma movimentação no período.</p>'}</details>
 <p class="empty">A base parte do saldo de hoje e inclui lançamentos futuros, recorrências e contas fixas vinculadas a esta conta. Entradas e saídas da segunda data ficam fora. Faturas sem pagamento agendado, contas sem vínculo e gastos não cadastrados não entram; contas fixas independentes podem coincidir com lançamentos. A reserva é deduzida apenas para mostrar o saldo após reservá-la.</p></details>`;
}
let forecastReturnContext=null;
function forecastReturnPanel(){return forecastReturnContext&&forecastReturnContext.uid===SY.uid?'<div class="wide"><button class="pill" data-forecast-return>Voltar à previsão</button></div>':''}
document.addEventListener('click',e=>{const source=e.target.closest?.('[data-forecast-origin]');if(source)forecastReturnContext={uid:SY.uid,fmo:S.fmo,fac:S.fac,fvw:S.fvw};const back=e.target.closest?.('[data-forecast-return]');if(!back||!forecastReturnContext||forecastReturnContext.uid!==SY.uid)return;S.view='financas';S.ftab='geral';S.fmo=forecastReturnContext.fmo;S.fac=forecastReturnContext.fac;S.fvw=forecastReturnContext.fvw;forecastReturnContext=null;saveUI();render();document.querySelector('[data-forecast-panel]')?.scrollIntoView({block:'start'})});
function forecastCoverage(bills,cards){
 const missing=[];
 if(bills)missing.push(`${bills} ${bills===1?'conta fixa sem vínculo':'contas fixas sem vínculo'}`);
 if(cards)missing.push(`${cards} ${cards===1?'fatura sem pagamento agendado':'faturas sem pagamento agendado'}`);
 return missing.length?`Fora da previsão: ${missing.join(' e ')}.`:'Nenhuma conta fixa sem vínculo ou fatura sem pagamento agendado foi identificada no período; gastos não cadastrados ficam de fora.';
}
function forecastBasis(F,account,start){
 const a=F.acc.find(x=>x.id===account&&x.ty!=='card');if(!a)return null;
 const set=new Set([account]),rows=F.tx.filter(t=>t.d<=start&&cashDelta(t,set)!==0).map(t=>[t.id,t.d,t.k,accId(t),t.to||'',+t.v]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
 return JSON.stringify({initial:+a.ini||0,rows,archives:F.archives||[]});
}
function forecastFingerprint(F){
 const input=JSON.stringify([F.primary,F.acc,F.tx,F.rec,F.bills,F.archives]);let h=2166136261;for(let i=0;i<input.length;i++)h=Math.imul(h^input.charCodeAt(i),16777619);return (h>>>0).toString(16);
}
function forecastOverlaps(F,account,end){
 return F.bills.flatMap(b=>{const d=nextBillDate(b);if(d<T||d>end||!billInRange(b,d)||b.rec&&F.rec.some(r=>r.id===b.rec)||b.ac&&b.ac!==account)return [];return F.tx.filter(t=>isExpense(t)&&accId(t)===account&&t.d===d&&+t.v===+b.v&&norm(t.t||'')===norm(b.n||'')&&norm(b.n||'')).map(t=>({b,t,d}))});
}
function forecastActual(snapshot){
 if(T<=snapshot.end)return {reason:'open'};
 const F=finInit(),basis=forecastBasis(F,snapshot.account,snapshot.start);
 if(!basis||basis!==snapshot.basis)return {reason:'base-changed'};
 const set=new Set([snapshot.account]),by={};
 for(const t of F.tx){if(t.d<=snapshot.start||t.d>snapshot.end)continue;const v=cashDelta(t,set);if(t.d===snapshot.end&&v>0)continue;by[t.d]=(by[t.d]||0)+v}
 let value=snapshot.startBalance,minimum=value;
 for(const day of Object.keys(by).sort()){value+=by[day];minimum=Math.min(minimum,value)}
 return {minimum:r2(minimum),difference:r2(minimum-snapshot.predicted)};
}
function saveForecastSnapshot(){
 const F=finInit(),a=F.acc.find(x=>x.id===F.primary&&x.ty!=='card'),next=a&&nextCashIncome(F,a);if(!next)return false;
 const days=Math.round((new Date(next.d+'T12:00')-new Date(T+'T12:00'))/864e5);if(days<1||days>366)return false;
 const c=cashFlow({days,fac:a.id,vary:false}),included=c.evs.filter(e=>e.d<next.d||e.v<0),end=c.start+included.reduce((n,e)=>n+e.v,0),predicted=r2(Math.min(end,...c.pts.filter(p=>p.d<next.d).map(p=>p.v))),basis=forecastBasis(F,a.id,T);
 if(!basis)return false;
 (F.forecasts||(F.forecasts=[])).push({id:uid()+uid(),account:a.id,start:T,end:next.d,startBalance:r2(c.start),predicted,basis,inputSig:forecastFingerprint(F),at:Date.now()});return true;
}
function forecastHistoryPanel(F){
 const rows=[...(F.forecasts||[])].sort((a,b)=>b.at-a.at).slice(0,10);
 return `<details><summary>Previsões salvas (${rows.length})</summary>${rows.map(s=>{const r=forecastActual(s),status=r.reason==='open'?'Aguardando o fim do período.':r.reason==='base-changed'?'Base inicial alterada ou conta indisponível; comparação suspensa.':`Menor saldo pelos lançamentos atuais: ${BRL(r.minimum)} · diferença: ${BRL(r.difference)}.`;return `<div class="item"><div class="t">${datePt(s.start)} a ${datePt(s.end)} · ${esc(accName(s.account))}<small>Guardada em ${esc(new Date(s.at).toLocaleString('pt-BR'))}. Mínimo previsto: ${BRL(s.predicted)}. ${status} ${s.inputSig&&s.inputSig!==forecastFingerprint(F)?'Dados financeiros mudaram desde a captura.':''}</small></div></div>`}).join('')||'<p class="empty">Nenhuma previsão salva.</p>'}<p class="empty">Usa os lançamentos atuais por data, não um saldo bancário conferido. A previsão usa apenas dados cadastrados e pode excluir contas e faturas. A entrada do dia do recebimento fica fora; alterações retroativas após a data inicial podem mudar a comparação.</p></details>`;
}
function nextIncomePanel(){
 const F=finInit(),a=F.acc.find(x=>x.id===F.primary&&x.ty!=='card'),head='<div class="panel c2" data-forecast-panel><h2>Até o próximo recebimento</h2>';
 if(!a)return head+'<p>Escolha uma conta principal em Contas e recorrentes para ver a previsão.</p>'+forecastHistoryPanel(F)+'</div>';
 const next=nextCashIncome(F,a);
 if(!next)return head+`<p>Nenhuma receita futura cadastrada em ${esc(a.n)}.</p>${forecastHistoryPanel(F)}</div>`;
 const days=Math.round((new Date(next.d+'T12:00')-new Date(T+'T12:00'))/864e5);if(days>366)return head+'<p>A próxima receita está a mais de 366 dias; a previsão não está disponível para esse intervalo.</p></div>';
 const c=cashFlow({days,fac:a.id,vary:false}),included=c.evs.filter(e=>e.d<next.d||e.v<0),v=c.start+included.reduce((sum,e)=>sum+e.v,0);
 const accounts=new Set(F.acc.filter(x=>x.ty!=='card').map(x=>x.id)),unlinkedBills=F.bills.filter(b=>{const d=nextBillDate(b);return d>=T&&d<=next.d&&billInRange(b,d)&&!accounts.has(b.ac)&&(!b.rec||!F.rec.some(r=>r.id===b.rec))}),unlinked=unlinkedBills.length;
 const cardIssues=F.acc.filter(x=>x.ty==='card').flatMap(card=>Array.from({length:Math.ceil(days/28)+3},(_,i)=>({card,offset:i-1,iv:invoice(card,i-1)})).filter(({iv})=>iv.due>=T&&iv.due<=next.d&&iv.left>0)),unplannedCards=cardIssues.length>0;
 const earmarked=reserveAccountMovements(F,new Set([a.id]));
 const reserved=reservedInAccounts(earmarked,next.d);
 const minimum=Math.min(v-reserved,...c.pts.filter(p=>p.d<next.d).map(p=>p.v-reservedInAccounts(earmarked,p.d)));
 const spendable=Math.max(0,r2(minimum));
 const historyStart=ds(add(today,-60)),variable=F.tx.filter(t=>isExpense(t)&&!t.rc&&!t.pc&&accId(t)===a.id&&t.d>historyStart&&t.d<=T),months=new Set(variable.map(t=>t.d.slice(0,7))).size;
 const avg=variable.reduce((sum,t)=>sum+(+t.v||0),0)/60;
 const withVariable=months>=2?Math.min(v-reserved-avg*days,...c.pts.filter(p=>p.d<next.d).map((p,i)=>p.v-reservedInAccounts(earmarked,p.d)-avg*i)):null;
 const scenario=`<details><summary>Comparar cenário com gastos variáveis</summary><p>Base: menor saldo disponível ${BRL(minimum)}. Histórico: ${variable.length} ${variable.length===1?'lançamento':'lançamentos'} em ${months} ${months===1?'mês':'meses'} com registros, de ${datePt(historyStart)} a ${datePt(T)}. A média divide o total por 60 dias; meses com registros podem estar incompletos.</p>${withVariable===null?'<p>Registre despesas variáveis em pelo menos dois meses para calcular este cenário.</p>':`<p>Com média de ${BRL(avg)} por dia, o menor saldo estimado seria ${BRL(withVariable)}. É uma simulação: gastos futuros cadastrados podem coincidir com essa média, e despesas não registradas não entram.</p>`}${unlinked||unplannedCards?'<p>Contas sem vínculo ou faturas sem pagamento agendado também ficam fora dos dois cenários; confira antes de decidir.</p>':''}${F.archives?.length?'<p>Há dados financeiros arquivados; a média usa somente lançamentos disponíveis.</p>':''}</details>`;
 const issues=unlinkedBills.map(b=>`<div class="item"><div class="t">${esc(b.n)}<small>Conta fixa sem vínculo</small></div><button class="pill" data-forecast-origin data-a="att-open" data-kind="bill" data-id="${esc(b.id)}">Vincular conta</button></div>`).join('')+cardIssues.map(({card,offset,iv})=>`<div class="item"><div class="t">${esc(card.n)}<small>Fatura em ${datePt(iv.due)} · ${BRL(iv.left)}</small></div><button class="pill" data-forecast-origin data-a="overview-card" data-id="${esc(card.id)}" data-o="${offset}">Conferir fatura</button></div>`).join('');
 const coverage=forecastCoverage(unlinked,cardIssues.length);
 const overlaps=forecastOverlaps(F,a.id,next.d),overlapPanel=overlaps.length?`<details><summary>Possíveis registros sobrepostos (${overlaps.length})</summary><p>Conta fixa e despesa com mesmo nome, valor e data. Confirme se representam o mesmo pagamento; nada é associado ou removido automaticamente.</p>${overlaps.map(({b,t,d})=>`<div class="item"><div class="t">${esc(b.n)} · ${datePt(d)} · ${BRL(b.v)}<small>Conta fixa e lançamento agendado</small></div><button class="pill" data-forecast-origin data-a="att-open" data-kind="bill" data-id="${esc(b.id)}">Ver conta fixa</button><button class="pill" data-forecast-origin data-a="finance-review-open" data-id="${esc(t.id)}">Ver lançamento</button></div>`).join('')}</details>`:'';
 const spending=unlinked||unplannedCards?`<p>${coverage} Vincule as contas fixas e agende os pagamentos das faturas do período para calcular quanto está livre para gastar.</p>${issues}`:`<p><strong>${BRL(spendable)}</strong> livres para gastos até ${fmt(next.d)} em ${esc(a.n)}.${minimum<0?' Os compromissos previstos já superam o saldo disponível.':''}</p><p class="empty">${coverage}</p>`;
 return head+spending+`<p>Estimativa antes de receber em ${fmt(next.d)}: <strong>${BRL(v)}</strong> em ${esc(a.n)}.</p>${unlinked?`<p>${unlinked} ${unlinked===1?'conta fixa sem conta de pagamento fica':'contas fixas sem conta de pagamento ficam'} fora da previsão.</p>`:''}${overlapPanel}<button class="pill" data-a="forecast-save">Guardar previsão para comparar depois</button>${forecastHistoryPanel(F)}${scenario}<details><summary>Como esta previsão foi calculada</summary><p>Saldo de partida: ${BRL(c.start)}.</p>${included.map(e=>`<div class="item"><div class="t">${esc(e.t)}<small>${fmt(e.d)}</small></div><span>${e.v<0?'−':'+'} ${BRL(Math.abs(e.v))}</span></div>`).join('')||'<p class="empty">Nenhuma movimentação prevista no período.</p>'}<p>Total estimado: ${BRL(v)} · Reservado nessa conta: ${BRL(reserved)}.</p><p>O valor livre considera o menor saldo disponível até o recebimento para cobrir os compromissos que vencem antes.</p></details><p class="empty">O saldo de partida inclui lançamentos de hoje. A estimativa inclui despesas previstas até a data, inclusive no dia do recebimento; entradas nesse dia não entram. Não inclui faturas sem pagamento agendado nem contas sem conta de pagamento vinculada; confira esses valores. Contas fixas independentes podem coincidir com lançamentos; confira possíveis duplicatas. Gastos ainda não cadastrados não entram.</p>${incomeCyclePanel(F,a)}</div>`}
function monthCashPanel(f,account){
 const title='<h2>Fluxo de caixa do mês</h2>';
 const shell=content=>`<section class="panel finance-month-flow">${title}${content}</section>`;
 if(account?.ty==='card')return shell('<p>Escolha uma conta com saldo ou “Todas as contas” para ver o caixa. Os pagamentos do cartão entram no caixa da conta que os paga.</p>');
 const F=finInit(),fac=account?.id||'',accounts=cashAccounts(F,fac),scope=account?esc(account.n):'Contas sem cartão';
 if(!accounts.length)return shell('<p>Cadastre uma conta com saldo para ver o fluxo de caixa.</p>');
 const N=dimOf(f.getFullYear(),f.getMonth()),openingDay=ds(add(f,-1)),end=ds(add(f,N-1));
 const horizon=Math.max(0,Math.round((new Date(end+'T12:00')-new Date(T+'T12:00'))/864e5));
 if(horizon>366)return shell('<p>A projeção está disponível até 366 dias à frente.</p>');
 const forecast=horizon?cashFlow({days:horizon,fac,vary:false}):null;
 const planned=new Map((forecast?.pts||[]).map(p=>[p.d,p.v])),ids=new Set(accounts.map(a=>a.id)),byDay=new Map();
 let opening=accounts.reduce((sum,a)=>sum+(+a.ini||0),0),hasData=accounts.some(a=>Number(a.ini));
 for(const t of F.tx){
  if(t.d>T||t.d>end)continue;
  const delta=cashDelta(t,ids);
  if(!delta)continue;
  hasData=true;
  if(t.d<openingDay)opening+=delta;
  else byDay.set(t.d,(byDay.get(t.d)||0)+delta);
 }
 if(!hasData&&!forecast?.evs.length)return shell(`<p class="empty">${scope} · ${MES[f.getMonth()]} de ${f.getFullYear()}.</p><p>Sem saldo inicial ou movimentações cadastradas para projetar o mês.</p>`);
 const points=[];
 let running=opening;
 for(let day=-1;day<N;day++){
  const d=ds(add(f,day));
  running=d>T?(planned.get(d)??running):running+(byDay.get(d)||0);
  points.push({d,v:running});
 }
 const cut=points.findLastIndex(p=>p.d<=T),actual=points[cut],last=points.at(-1);
 const text=`${actual?`Saldo registrado em ${fmt(actual.d)}: <strong>${BRL(actual.v)}</strong>.`:''}
  ${cut<N?`Saldo previsto em ${fmt(end)}: <strong class="${last.v<0?'neg':''}">${BRL(last.v)}</strong>.`:''}`;
 return shell(`<p class="empty">${scope} · ${MES[f.getMonth()]} de ${f.getFullYear()}.</p>
 <p>${text}</p>${forecast?.reserveAtRisk&&forecast.reserveAtRisk.d>=openingDay?`<p>Os compromissos cadastrados podem exigir uso da reserva em ${datePt(forecast.reserveAtRisk.d)}.</p>`:''}${cashSvg({pts:points,H:N,evs:[],month:true,cut})}
 ${actual||cut<N?`<div class="bar finance-flow-key">${actual?'<span>Realizado</span>':''}${cut<N?'<span class="projected">Previsto</span>':''}</div>`:''}
 ${cut<N?`<p class="empty">A previsão considera as movimentações cadastradas. ${fac?'Faturas entram quando têm pagamento agendado nesta conta, e contas fixas precisam estar vinculadas a ela.':'Faturas entram pelo valor restante, descontando os pagamentos cadastrados.'}</p>`:''}`);
}
function cashSvg(c){
 const W=c.month?(innerWidth>860?650:380):540,H=c.month?190:235,L=46,R=14,T0=14,B=26,pw=W-L-R,ph=H-T0-B,vals=c.pts.map(p=>p.v),mx0=Math.max(...vals),mn0=Math.min(...vals),pd=Math.max(1,(mx0-mn0)*.12),hi=mx0+pd,lo=mn0<0?mn0-pd:Math.max(0,mn0-pd),x=i=>L+pw*i/c.H,y=v=>T0+ph*(hi-v)/((hi-lo)||1);
 let g='';for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4;g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${K(v)}</text>`}
 const step=Math.max(1,Math.round(c.H/5));for(let i=0;i<=c.H;i+=step)g+=`<text x="${x(i)}" y="${H-8}" text-anchor="${i===0?'start':i+step>c.H?'end':'middle'}">${fmt(c.pts[i].d)}</text>`;
 const pl=c.pts.map((p,i)=>x(i)+','+y(p.v)).join(' '),z=y(0);
 const neg=lo<0?`<rect x="${L}" y="${z}" width="${pw}" height="${Math.max(0,T0+ph-z)}" fill="var(--neg)" opacity=".1"/>`:'';
 const big=[...c.evs].sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)).slice(0,8).map(e=>{const i=Math.round((new Date(e.d+'T00:00')-new Date(T+'T00:00'))/864e5),p=c.pts[i];return p?`<circle cx="${x(i)}" cy="${y(p.v)}" r="3.5" fill="${e.v>0?'var(--green)':'var(--neg)'}"><title>${esc(e.t)}: ${BRL(e.v)} em ${fmt(e.d)}</title></circle>`:''}).join('');
 const fn=c.firstNeg?(()=>{const i=c.pts.indexOf(c.firstNeg);return `<line x1="${x(i)}" x2="${x(i)}" y1="${T0}" y2="${T0+ph}" stroke="var(--neg)" stroke-dasharray="3 3"/>`})():'';
 const monthly=c.month,cut=c.cut;
 const trace=(from,to,projected)=>to>=from&&`<polyline points="${c.pts.slice(from,to+1).map((p,i)=>x(i+from)+','+y(p.v)).join(' ')}" fill="none" stroke="var(--s1)" stroke-width="2.5" ${projected?'stroke-dasharray="6 5"':''}/>`;
 const lines=monthly?`${cut>=0?trace(0,cut,false):''}${cut<c.H?trace(Math.max(0,cut),c.H,true):''}`:`<polyline points="${pl}" fill="none" stroke="var(--s1)" stroke-width="2.5"/>`;
 const label=monthly?'Fluxo de caixa do mês. Linha contínua para valores realizados e tracejada para previstos.':`Saldo previsto para os próximos ${c.H} dias: hoje ${BRL(c.start)}, ao final ${BRL(c.end)}, menor saldo ${BRL(c.minP.v)} em ${fmt(c.minP.d)}`;
 return `<svg class="fs" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${g}${neg}${lo<0?`<line x1="${L}" x2="${W-R}" y1="${z}" y2="${z}" stroke="var(--mute)" stroke-dasharray="2 4"/>`:''}${fn}${lines}${big}</svg>`}
function cashPanel(){
 const F=finInit(),H=S.fcn||30,vary=S.fcv!==false,a=S.fac?F.acc.find(x=>x.id===S.fac):null;
 const head=`<div class="top" style="margin:0 0 var(--space-2)"><h2 style="margin:0">Fluxo de caixa previsto</h2><span style="display:flex;gap:var(--space-2);flex-wrap:wrap">${[30,60,90].map(n=>`<button class="pill ${H===n?'on':''}" data-a="fcn" data-id="${n}" aria-pressed="${H===n}">${n} dias</button>`).join('')}<button class="pill ${vary?'on':''}" data-a="fcv" aria-pressed="${vary}">Gastos variáveis</button></span></div>`;
 if(a&&a.ty==='card')return head+'<p class="empty">Cartões não têm caixa próprio: o que você gasta nele aparece como fatura, paga pela conta. Escolha “Todas as contas” ou uma conta corrente.</p>';
 const c=cashFlow({days:H,fac:S.fac,vary});if(!c)return head+'<p class="empty">Cadastre uma conta corrente para ver a previsão.</p>';
 const al=c.firstNeg?`<p class="late" role="alert" style="margin:0 0 var(--space-2);font-weight:500">Atenção: ${c.firstNeg.d===T?'o saldo já está negativo hoje':'o saldo previsto fica negativo em '+fmt(c.firstNeg.d)} (${BRL(c.firstNeg.v)}). Menor saldo: ${BRL(c.minP.v)} em ${fmt(c.minP.d)}.</p>`:`<p style="margin:0 0 var(--space-2)">Sem saldo negativo previsto nos próximos ${H} dias. Menor saldo: <strong>${BRL(c.minP.v)}</strong> em ${fmt(c.minP.d)}.</p>`;
 const nx=c.evs.slice(0,8),tl={in:'Receita',out:'Despesa',bill:'Conta fixa',card:'Fatura'};
 return head+`<div class="two" style="gap:var(--space-4)"><div>${al}${cashSvg(c)}<div class="bar" style="margin:var(--space-2) 0 0;font-size:var(--type-small)"><span><i class="lg" style="background:var(--s1)"></i>Saldo previsto</span><span><i class="lg" style="background:var(--green)"></i>Entrada grande</span><span><i class="lg" style="background:var(--neg)"></i>Saída grande</span></div><p class="empty" style="padding:var(--space-1) 0 0">Hoje: <strong>${BRL(c.start)}</strong> · em ${fmt(c.pts[c.H].d)}: <strong class="${c.end<0?'neg':'pos'}">${BRL(c.end)}</strong>. ${S.fac?'Considera lançamentos e recorrências desta conta. Contas fixas sem vínculo e faturas sem conta de pagamento definida não entram.':'Considera lançamentos futuros, parcelas, recorrências, contas fixas e faturas de cartão. Confira transferências antigas não vinculadas'}${vary?`, mais a média dos gastos variáveis fora do cartão (${BRL(c.avg)} por dia, últimos 60 dias)`:''}.</p></div>
 <div>${c.reserveAtRisk?`<p>Com os compromissos cadastrados, pode ser necessário usar parte da reserva em ${datePt(c.reserveAtRisk.d)}.</p>`:''}<h3 class="gh" style="margin-top:0">Próximos movimentos</h3>${nx.map(e=>`<div class="item"><span class="chip c-${e.k==='in'?'g':e.k==='card'?'b':e.k==='bill'?'y':'p'}">${fmt(e.d)}</span><div class="t">${esc(e.t)}<small>${tl[e.k]}</small></div><strong class="${e.v>0?'pos':''}">${e.v>0?'+ ':'− '}${BRL(Math.abs(e.v))}</strong></div>`).join('')||'<p class="empty">Nada agendado neste período.</p>'}</div></div>`}
