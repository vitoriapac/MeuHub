function installmentRefundCarry(card,before){
 const list=finInit().tx,hasCredit=list.some(t=>t.k==='in'&&t.refundOf&&accId(t)===card.id&&t.d<before);
 if(!hasCredit)return 0;
 const cycles=new Map();
 const get=d=>{if(!cycles.has(d))cycles.set(d,{charges:0,credits:0,paid:0});return cycles.get(d)};
 for(const t of list){
  if(t.k==='tr'&&t.to===card.id&&t.invoice&&t.invoice<before){get(t.invoice).paid+=t.v;continue}
  if(t.d>=before||accId(t)!==card.id||!(t.k==='out'||(t.k==='in'&&t.refundOf)))continue;
  const end=simulatedCardCycle(t.d,card).closing;
  if(end>=before)continue;
  if(t.k==='out')get(end).charges+=t.v;else get(end).credits+=t.v;
 }
 let carry=0;
 for(const end of [...cycles.keys()].sort()){
  const {charges,credits,paid}=cycles.get(end);
  carry=Math.max(0,r2(carry+credits-Math.max(0,charges-paid)));
 }
 return carry;
}
function invoice(a,o){
 const f=new Date(today.getFullYear(),today.getMonth()+(o==null?S.fmo:o),1),y=f.getFullYear(),m=f.getMonth(),cl=+a.close||28,c=Math.min(cl,dimOf(y,m)),end=ds(new Date(y,m,c)),pm=new Date(y,m-1,1),st=ds(add(new Date(pm.getFullYear(),pm.getMonth(),Math.min(cl,dimOf(pm.getFullYear(),pm.getMonth()))),1));
 const credit=installmentRefundCarry(a,st);let tot=-credit;S.fin.tx.forEach(t=>{if(accId(t)!==a.id||t.d<st||t.d>end)return;if(t.k==='out')tot+=t.v;else if(t.k==='in'&&t.refundOf)tot-=t.v});
 const dd=+a.due||10,dm=new Date(y,dd>cl?m:m+1,1),due=ds(new Date(dm.getFullYear(),dm.getMonth(),Math.min(dd,dimOf(dm.getFullYear(),dm.getMonth()))));
 const paid=S.fin.tx.filter(t=>t.k==='tr'&&t.to===a.id&&t.invoice===end).reduce((s,t)=>s+(+t.v||0),0),legacy=S.fin.tx.some(t=>t.k==='tr'&&t.to===a.id&&!t.invoice&&t.d>=st&&t.d<=due);
 return{tot:r2(tot),credit,end,due,paid,left:Math.max(0,Math.round((tot-paid)*100)/100),legacy,closed:end<T}}
function invoiceLinkForm(a,iv){const tx=finInit().tx.filter(t=>t.k==='tr'&&t.to===a.id&&!t.invoice);if(!tx.length||iv.left<=0)return '';return `<details><summary>Associar transferência antiga à fatura</summary><p class="empty">Confira a data, a conta e o valor. A associação não cria nem altera a transferência.</p><form class="bar" data-invoice-link="${esc(a.id)}" data-end="${iv.end}"><select class="in grow" name="tx" aria-label="Transferência anterior">${tx.map(t=>`<option value="${esc(t.id)}">${fmt(t.d)} · ${esc(accName(accId(t)))} · ${BRL(t.v)} · ${esc(t.t)}</option>`).join('')}</select><label><input type="checkbox" name="confirm" required> Confirmo que é desta fatura</label><button class="pill">Associar pagamento</button></form></details>`}

function payInv(id,o){if(!$('#ffin')){S.fvw='mes';S.ftab='lanc';render()}const a=S.fin.acc.find(x=>x.id===id),f=$('#ffin');if(!a||!f)return;const newTx=f.closest('#tx-new');if(newTx)newTx.open=true;const iv=invoice(a,o);if(!iv.left){toast('Esta fatura já foi paga ou agendada');return}f.className='bar ktr advo';const s=(n,v)=>{const el=f.querySelector('[name='+n+']');if(n==='d')dtSet(el,v);else if(el)el.value=v};s('k','tr');s('t','Pagamento da fatura: '+a.n);s('v',iv.left.toFixed(2));s('d',iv.due);s('to',a.id);let marker=f.querySelector('[name=invoice]');if(!marker){marker=document.createElement('input');marker.type='hidden';marker.name='invoice';f.appendChild(marker)}marker.value=iv.end;const x=S.fin.acc.find(y=>y.id!==a.id&&y.ty!=='card');if(x)s('ac',x.id);trValid(f);f.querySelector('[name=t]').focus();window.scrollTo({top:0,behavior:SMOOTH()});toast(iv.legacy?'Há transferência antiga para este cartão; confira antes de lançar.':'Confira a conta e o valor antes de lançar')}

function accountEdit(a){const card=a.ty==='card';return `${!card?`<button class="pill" data-a="primaryacc" data-id="${esc(a.id)}" aria-pressed="${finInit().primary===a.id}">${finInit().primary===a.id?'Conta principal':'Definir como principal'}</button>`:''}<details id="fin-edit-account-${esc(a.id)}"><summary>Editar ${card?'cartão':'conta'}</summary><form class="bar" data-acc-edit="${esc(a.id)}"><label class="lb">Nome<input class="in" name="n" value="${esc(a.n)}" required></label>${card?`<label class="lb">Limite<input data-fin-private class="in" name="lim" type="number" min="0" step="0.01" value="${+a.lim||0}"></label><label class="lb">Fecha dia<input class="in" name="close" type="number" min="1" max="31" value="${+a.close||28}" required></label><label class="lb">Vence dia<input class="in" name="due" type="number" min="1" max="31" value="${+a.due||10}" required></label><p class="empty">Mudar as datas altera o cálculo das faturas. Se houver pagamentos associados, o dia de fechamento fica protegido.</p><p class="empty" data-account-impact aria-live="polite"></p><label><input type="checkbox" name="confirm"> Confirmei o impacto da alteração nas datas</label>`:''}<button class="pill">Salvar conta</button></form></details>`}
function accountImpact(f){const a=finInit().acc.find(x=>x.id===f.dataset.accEdit),el=f.querySelector('[data-account-impact]');if(!a||!el)return;const close=+f.elements.close.value,due=+f.elements.due.value;if(!Number.isInteger(close)||close<1||close>31||!Number.isInteger(due)||due<1||due>31){el.textContent='Informe dias entre 1 e 31 para ver a prévia.';return}const before=invoice(a),after=invoice({...a,close,due});el.textContent=`Fatura do mês selecionado: ${BRL(before.tot)} (vence ${fmt(before.due)}) → ${BRL(after.tot)} (vence ${fmt(after.due)}).`}


function statementComparison(F,account,date,bank){
 const archived=F.archives.some(entry=>Number(entry.year)>=Number(date.slice(0,4)));
 if(archived)return null;
 const scope=new Set([account.id]);
 const ledger=centsOf(account.ini)+F.tx.reduce((sum,t)=>sum+(t.d<=date?centsOf(cashDelta(t,scope)):0),0);
 return {ledger:ledger/100,bank,difference:(centsOf(bank)-ledger)/100};
}
function statementBalancePanel(F,account){
 const valid=typeof account.stmtDate==='string'&&Number.isFinite(account.stmtFin);
 const comparison=valid?statementComparison(F,account,account.stmtDate,account.stmtFin):null;
 const checkpoint=account.statementCheckpoint,checkpointValid=checkpoint&&pdate(checkpoint.date,'ymd')===checkpoint.date&&Number.isFinite(checkpoint.balance),suggested=checkpointValid?ds(add(new Date(checkpoint.date+'T12:00:00'),1)):'',checkpointNow=checkpointValid?statementComparison(F,account,checkpoint.date,checkpoint.balance):null;
 return `<details id="statement-${esc(account.id)}"><summary>Conferir saldo com extrato</summary>
 ${comparison?`<p>${datePt(account.stmtDate)} · Banco ${BRL(comparison.bank)} · MeuHub ${BRL(comparison.ledger)} · Diferença ${BRL(comparison.difference)}</p>
 ${comparison.difference?`<button class="pill" data-a="statement-review" data-id="${esc(account.id)}">Conferir lançamentos deste mês até essa data</button>
 <form class="bar" data-statement-adjust="${esc(account.id)}"><label><input type="checkbox" name="confirm" required> Conferi o extrato e quero ajustar o saldo inicial em ${BRL(comparison.difference)}</label><input type="hidden" name="date" value="${esc(account.stmtDate)}"><input type="hidden" name="difference" value="${comparison.difference}"><button class="pill" data-statement-adjust-submit type="submit" data-id="${esc(account.id)}">Ajustar saldo inicial</button></form>`:'<p>Os saldos conferem.</p>'}`:
 valid?'<p>Restaure os anos arquivados que afetam a data antes de comparar.</p>':'<p>Informe o saldo final e a data de encerramento do extrato.</p>'}
 ${comparison&&!comparison.difference?`<button type="button" class="pill" data-statement-checkpoint="${esc(account.id)}">Guardar como referência conferida</button>`:''}${checkpointValid?`<p class="empty">Referência conferida em ${datePt(checkpoint.date)}: ${BRL(checkpoint.balance)}. ${checkpointNow?checkpointNow.difference?'O saldo registrado nessa data mudou; diferença atual: '+BRL(checkpointNow.difference)+'. Confira antes de continuar.':'O saldo registrado nessa data continua igual.':'Histórico arquivado impede a comparação; restaure os anos necessários.'}</p>`:''}
 <form class="bar" data-statement-balance="${esc(account.id)}">
 <label class="lb">Data do saldo<input class="in" name="date" type="date" max="${T}" value="${valid?esc(account.stmtDate):Number.isFinite(account.stmtFin)?'':T}" required></label>
 <label class="lb">Saldo final do banco<input class="in" name="balance" data-fin-private inputmode="decimal" value="${Number.isFinite(account.stmtFin)?esc(account.stmtFin):''}" required></label>
 <button class="pill">Comparar saldos</button></form>
 <details><summary>Conferir intervalo de lançamentos</summary><form class="bar" data-statement-range="${esc(account.id)}"><label class="lb">De<input class="in" type="date" name="start" value="${suggested&&suggested<=T?esc(suggested):''}" required max="${T}"></label><label class="lb">Até<input class="in" type="date" name="end" value="${valid&&(!suggested||suggested> T||account.stmtDate>=suggested)?esc(account.stmtDate):T}" required max="${T}"></label><button class="pill">Conferir intervalo</button></form></details></details>`;
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-statement-checkpoint]');if(!b)return;const F=finInit(),a=F.acc.find(x=>x.id===b.dataset.statementCheckpoint&&x.ty!=='card'),c=a&&pdate(a.stmtDate,'ymd')===a.stmtDate&&Number.isFinite(a.stmtFin)&&statementComparison(F,a,a.stmtDate,a.stmtFin);if(!c||c.difference!==0){toast('O saldo mudou. Compare novamente antes de guardar a referência.');return}const old=a.statementCheckpoint;a.statementCheckpoint={date:a.stmtDate,balance:a.stmtFin};if(!save()){if(old)a.statementCheckpoint=old;else delete a.statementCheckpoint;toast('Não foi possível guardar a referência.');return}render({save:false});const d=document.getElementById('statement-'+a.id);if(d)d.open=true;toast('Referência conferida guardada.')});
function saveStatementBalance(form,values){
 const F=finInit(),account=F.acc.find(a=>a.id===form.dataset.statementBalance&&a.ty!=='card');
 const amount=num(values.balance),date=pdate(values.date,'ymd');
 if(!account||date!==values.date||date>T||!Number.isSafeInteger(Math.round(amount*100))){
  toast('Informe a data do extrato e um saldo válido.');return 'stop';
 }
 account.stmtDate=date;
 account.stmtFin=r2(amount);
}
function adjustStatementBalance(form,values){
 const F=finInit(),a=F.acc.find(a=>a.id===form.dataset.statementAdjust&&a.ty!=='card');
 const comparison=a&&a.stmtDate===values.date&&statementComparison(F,a,values.date,a.stmtFin);
 if(!values.confirm||!comparison||comparison.difference!==Number(values.difference)){
  toast('O saldo mudou. Abra a comparação atual antes de ajustar.');return 'stop';
 }
 const before=a.ini;
 a.ini=r2((+a.ini||0)+comparison.difference);
 if(!save()){a.ini=before;toast('Não foi possível salvar o ajuste.');return 'stop'}
 toast('Saldo inicial ajustado.');
}
function openStatementReview(id,start='',end=''){
 const a=finInit().acc.find(x=>x.id===id);
 if(!a)return;const cutoff=end||a.stmtDate;
 if(!cutoff||pdate(cutoff,'ymd')!==cutoff||cutoff>T||start&&(pdate(start,'ymd')!==start||start>cutoff)||finInit().archives.some(x=>Number(x.year)>=Number((start||cutoff).slice(0,4)))){toast('Confira as datas e restaure anos arquivados que afetem o intervalo.');return}
 if(!start&&!statementComparison(finInit(),a,a.stmtDate,a.stmtFin))return;
 const month=cutoff.slice(0,7);
 FED=null;
 S.view='financas';S.ftab='lanc';S.fvw='mes';S.fac=id;S.fcat='';S.fkd='';FQ='';FTAG='';FRECON='pending';
 S.fmo=(+month.slice(0,4)-today.getFullYear())*12+Number(month.slice(5))-1-today.getMonth();
 ANALYSIS_CUT=cutoff;
 financeReviewStart(month,id,cutoff,start);
 saveUI();
 render();
}
function accountRow(a,del){
 const balance=bal(a);
 return `<div class="item account-row" data-lid="acc:${esc(a.id)}"><div class="t"><strong>${esc(a.n)}</strong>
 <small>${ACT[a.ty]||'Conta'}${finInit().primary===a.id?' · Conta principal':''}</small></div>
 <strong class="${balance<0?'neg':'pos'}">${BRL(balance)}</strong>
 <div class="account-controls">${statementBalancePanel(finInit(),a)}<details class="account-options"><summary>Opções da conta</summary>${accountEdit(a)}<button class="pill tx-delete" data-a="delacc" data-id="${esc(a.id)}" aria-label="Excluir conta ${esc(a.n)}">Excluir conta</button></details></div></div>`;
}
function creditCardTile(a,del){
 const iv=invoice(a),used=Math.max(0,-bal(a)),limit=+a.lim||0;
 const projected=[0,1,2,3].map(k=>{
  const v=invoice(a,S.fmo+k),month=MES[+v.end.slice(5,7)-1];
  return `<div class="cc-pm${k===0?' cur':''}"><span>${month}</span><strong>${BRL(v.tot)}</strong></div>`;
 }).join('');
 return `<article class="cc-card" data-lid="acc:${esc(a.id)}">
 <div class="cc-head"><strong>${esc(a.n)}</strong><span>${iv.closed?'Fatura fechada':'Fatura aberta'}</span></div>
 <p class="cc-amount"><small>Fatura de ${MES[+iv.end.slice(5,7)-1]}</small><strong class="cc-val">${BRL(iv.tot)}</strong></p>
 <small>Fecha ${fmt(iv.end)} · Vence ${fmt(iv.due)}</small>
 ${iv.credit?`<small>Crédito de estorno anterior: ${BRL(iv.credit)}</small>`:''}
 <small>Pago ou agendado: ${BRL(iv.paid)} · Restante: ${BRL(iv.left)}</small>
 ${iv.legacy?'<p class="empty">Confira as transferências antigas sem vínculo.</p>':''}
 ${limit>0?`<small>Limite usado: ${BRL(used)} de ${BRL(limit)}</small><div class="fb ${bst(used/limit*100)}"><i style="width:${Math.min(100,used/limit*100)}%"></i></div>`:''}
 <details><summary>Faturas por mês de fechamento</summary><div class="cc-proj">${projected}</div></details>
 <div class="actions">${iv.left>0?`<button class="pill" data-a="payinv" data-id="${esc(a.id)}">Pagar fatura</button>`:''}${accountEdit(a)}${del('delacc',a.id,'Excluir cartão')}</div>
 ${invoiceLinkForm(a,iv)}</article>`;
}
