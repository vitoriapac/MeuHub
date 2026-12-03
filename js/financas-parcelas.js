function installmentSchedule(first,cents,count){
 const share=Math.floor(cents/count);
 return Array.from({length:count},(_,i)=>({d:addM(first,i),v:(i===count-1?cents-share*(count-1):share)/100}));
}
const editableInstallment=t=>t.d>T&&!t.checked&&!t.statementKey;
function installmentAccount(t,date=t.d){
 const a=finInit().acc.find(a=>a.id===accId(t));
 if(a?.ty!=='card')return a?.n||'Conta não vinculada';
 const {payment}=simulatedCardCycle(date,a);
 return a.n+' · fatura com vencimento em '+datePt(payment);
}
function refundAvailable(t){
 const refunded=finInit().tx.filter(x=>x.refundOf===t.id).reduce((sum,x)=>sum+x.v,0);
 return Math.max(0,r2(t.v-refunded));
}
function installmentDetails(group){
 const future=group.filter(t=>t.d>T),cancelable=future.filter(editableInstallment),sum=items=>r2(items.reduce((n,t)=>n+t.v,0));
 return `<details class="fin-item-details" id="fin-parts-${esc(group[0].pc.g)}"><summary>Gerenciar parcelas</summary>
 <p>${future.length===1?'1 parcela futura':future.length+' parcelas futuras'} · <strong>${BRL(sum(future))} restantes</strong></p>
 ${group.map(t=>`<div class="item"><div class="t"><strong>Parcela ${t.pc.i}/${t.pc.n} · ${BRL(t.v)}</strong><small>${datePt(t.d)} · ${esc(installmentAccount(t))}</small>
 ${editableInstallment(t)?`<details id="fin-adjust-part-${esc(t.id)}"><summary>Ajustar parcela</summary><form class="bar" data-part-adjust="${esc(t.id)}">
 <label class="lb">Novo valor<input data-fin-private class="in" name="v" inputmode="decimal" value="${t.v.toFixed(2).replace('.',',')}" required></label>
 <label class="lb">Nova data<input class="in" type="date" name="d" value="${t.d}" min="${T}" required></label>
 <output class="fin-live" aria-live="polite"></output><button class="pill">Salvar ajuste</button></form></details>`:t.d<=T&&refundAvailable(t)>0?`<details id="fin-refund-part-${esc(t.id)}"><summary>Registrar estorno</summary><form class="bar" data-part-refund="${esc(t.id)}">
 <label class="lb">Valor do estorno<input data-fin-private class="in" name="v" inputmode="decimal" required></label>
 <label class="lb">Data do crédito<input class="in" type="date" name="d" value="${T}" min="${t.d}" max="${T}" required></label>
 <small>Até ${BRL(refundAvailable(t))} em ${esc(accName(accId(t)))}.</small>
 <output class="fin-live" aria-live="polite"></output><button class="pill">Registrar estorno</button></form></details>`:''}</div></div>`).join('')}
 ${cancelable.length?`<details><summary>Cancelar parcelas futuras</summary><form class="bar" data-part-cancel="${esc(group[0].pc.g)}"><p>${cancelable.length} parcelas serão removidas da previsão, liberando ${BRL(sum(cancelable))}. Parcelas registradas ou conferidas serão preservadas.</p>
 ${cancelable.map(t=>`<input type="hidden" name="part" value="${esc(t.id)}">`).join('')}
 <label><input type="checkbox" required> Confirmo o cancelamento</label><button class="pill">Confirmar cancelamento</button></form></details>`:''}</details>`;
}
function previewPart(form){
 const t=finInit().tx.find(x=>x.id===(form.dataset.partAdjust||form.dataset.partRefund));
 if(!t)return;
 const {v,d}=Object.fromEntries(new FormData(form)),amount=r2(num(v));
 const output=form.querySelector('output');
 if(!d||!(amount>0)){output.textContent='Informe valor e data para ver o impacto.';return}
 if(form.dataset.partRefund){output.textContent=amount>refundAvailable(t)?'O valor supera o saldo disponível para estorno.':'Crédito de '+BRL(amount)+' em '+installmentAccount(t,d)+'.';return}
 const delta=r2(amount-t.v);
 output.textContent='Novo vencimento: '+datePt(d)+' · '+installmentAccount(t,d)+' · '+(delta===0?'Valor total restante sem alteração.':(delta>0?'Aumenta ':'Reduz ')+BRL(Math.abs(delta))+' no total restante.');
}
function installmentPanel(){
 const F=finInit(),groups=new Map();
 for(const t of F.tx){
  if(t.k!=='out'||!t.pc||(S.fac&&accId(t)!==S.fac))continue;
  if(!groups.has(t.pc.g))groups.set(t.pc.g,[]);
  groups.get(t.pc.g).push(t);
 }
 const rows=[...groups.values()].map(group=>{
  group.sort((a,b)=>a.d.localeCompare(b.d));
  const first=group[0],next=group.find(t=>t.d>T),registered=group.filter(t=>t.d<=T).length;
  return {first,next,registered,group};
 }).sort((a,b)=>(a.next?.d||'9999').localeCompare(b.next?.d||'9999')||b.first.d.localeCompare(a.first.d));
 return `<section class="panel wide"><div class="top"><h2>Despesas parceladas</h2><button class="pill dark" data-a="fin-config-open" data-id="fin-installment-form">Parcelar despesa</button></div>
 ${rows.length?rows.slice(0,pgN('fin-installment-groups',20)).map(({first,next,registered,group})=>`<div class="item"><div class="t"><strong>${esc(first.t)}</strong><small>${registered} de ${first.pc.n} parcelas registradas · ${next?'Próxima em '+datePt(next.d):'Sem próximas parcelas'} · ${esc(accName(accId(next||first)))}</small>${installmentDetails(group)}</div>${next?`<strong>${BRL(next.v)}</strong><button class="pill" data-a="finance-review-open" data-id="${esc(next.id)}">Ver próxima parcela</button>`:`<button class="pill" data-a="finance-review-open" data-id="${esc(first.id)}">Ver lançamento</button>`}</div>`).join(''):'<p class="empty">Nenhuma despesa parcelada neste escopo.</p>'}
 ${pgMore('fin-installment-groups',rows.length,20)}
 <details id="fin-installment-form"><summary>Nova despesa parcelada</summary>
 <form id="fin-installment" class="bar">
 <label class="lb">Descrição<input class="in" name="t" required></label>
 <label class="lb">Valor total<input data-fin-private class="in" name="v" inputmode="decimal" required></label>
 <label class="lb">Parcelas<input class="in" name="pc" type="number" min="2" max="48" value="2" required></label>
 <label class="lb">Data da primeira parcela<input class="in" name="d" type="date" value="${T}" required></label>
 <label class="lb">Conta ou cartão<select class="in" name="ac">${accOpts(S.fac)}</select></label>
 <label class="lb">Categoria<select class="in" name="cat">${catOpts()}</select></label>
 <div class="fin-installment-summary"><output class="fin-installment-preview" aria-live="polite"></output><button class="pill dark">Salvar parcelamento</button></div>
 </form></details></section>`;
}
function installmentPlan(v){
 const cents=Math.round(num(v.v)*100),count=+v.pc;
 if(!Number.isSafeInteger(cents)||!Number.isInteger(count)||count<2||count>48||cents<count||!v.d)return [];
 return installmentSchedule(v.d,cents,count);
}
function installmentPreviewRows(values,account){return installmentPlan(values).map(row=>{const cycle=account?.ty==='card'?simulatedCardCycle(row.d,account):null;return {...row,payment:cycle?.payment||'',closing:cycle?.closing||''}})}
function installmentInvoiceGroups(rows){const groups=new Map();for(const row of rows){if(!row.closing)continue;const g=groups.get(row.closing)||{closing:row.closing,payment:row.payment,value:0};g.value=r2(g.value+row.v);groups.set(row.closing,g)}return [...groups.values()]}
function previewInstallment(form){
 const v=Object.fromEntries(new FormData(form)),account=finInit().acc.find(a=>a.id===v.ac),rows=installmentPreviewRows(v,account),output=form.querySelector('output');
 const budgetRows=rows.map(row=>({purchase:row.d,value:Math.round(row.v*100)}));
 const invoices=installmentInvoiceGroups(rows).map(g=>{const offset=(+g.closing.slice(0,4)-today.getFullYear())*12+(+g.closing.slice(5,7)-1-today.getMonth()),current=invoice(account,offset);return `<li>Vence ${datePt(g.payment)}: ${BRL(current.tot)} registrados + ${BRL(g.value)} desta compra = ${BRL(r2(current.tot+g.value))}.</li>`}).join('');
 output.innerHTML=rows.length?`<strong>Prévia das parcelas</strong><ol>${rows.map(row=>`<li>${datePt(row.d)} · ${BRL(row.v)}${row.payment?' · fatura vence em '+datePt(row.payment):''}</li>`).join('')}</ol>${invoices?`<strong>Impacto nas faturas</strong><ul>${invoices}</ul><small>Totais da fatura antes de descontar pagamentos; estornos futuros podem alterar a composição.</small>`:''}${simulationBudget(v.cat,budgetRows)}<small>Os valores e limites são referências com base nos registros atuais.</small>`:v.v?'Confira o total, a data e a quantidade de parcelas.':'';
}
function installmentsPanel(){const F=finInit(),tx=F.tx.filter(t=>t.k==='out'&&t.pc&&t.d>T&&(!S.fac||accId(t)===S.fac)),groups={},months={};tx.forEach(t=>{(groups[t.pc.g]=groups[t.pc.g]||[]).push(t);const m=t.d.slice(0,7);months[m]=(months[m]||0)+t.v});const total=tx.reduce((s,t)=>s+t.v,0);return `<h2>Parcelas futuras</h2>${tx.length?`<p>Restam ${BRL(total)} em ${tx.length} parcelas agendadas.</p><details><summary>Ver por mês e compra</summary>${Object.keys(months).sort().map(m=>`<div class="item"><div class="t">${esc(m)}</div><strong>${BRL(months[m])}</strong></div>`).join('')}${Object.values(groups).map(g=>{g.sort((a,b)=>a.d.localeCompare(b.d));return `<div class="item"><div class="t">${esc(g[0].t)}<small>${g.length} parcelas restantes · última em ${fmt(g[g.length-1].d)}</small></div><strong>${BRL(g.reduce((s,t)=>s+t.v,0))}</strong></div>`}).join('')}</details>`:'<p class="empty">Nenhuma parcela futura agendada.</p>'}`}
