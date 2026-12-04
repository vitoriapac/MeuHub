function installmentSchedule(first,cents,count){
 const share=Math.floor(cents/count);
 return Array.from({length:count},(_,i)=>({d:addM(first,i),v:(i===count-1?cents-share*(count-1):share)/100}));
}
const editableInstallment=t=>t.d>T&&!t.checked&&!t.statementKey;
// Projeção de integridade, ainda não integrada aos saldos ou à gravação.
function advanceCanonical(value){
 if(Array.isArray(value))return value.map(advanceCanonical);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,advanceCanonical(value[k])]));
 return value;
}
function advanceIntegrity(events,reversals,transactions,accounts,conflicts){
 const operations=Array.isArray(events)?events.map(e=>e&&typeof e==='object'?e:{}):[],rev=Array.isArray(reversals)?reversals:[],revIds=new Map(),ids=new Map(),usage=new Map();
 for(const r of rev)revIds.set(r?.id,(revIds.get(r?.id)||0)+1);
 const undo=new Set(rev.filter(r=>typeof r?.id==='string'&&!!r.id&&revIds.get(r.id)===1&&typeof r.operation==='string'&&!!r.operation).map(r=>r.operation));
 for(const e of operations)ids.set(e.id,(ids.get(e.id)||0)+1);
 for(const e of operations){if(undo.has(e.id)&&ids.get(e.id)===1)continue;for(const id of new Set((Array.isArray(e.parts)?e.parts:[]).map(t=>t?.id).filter(Boolean)))usage.set(id,(usage.get(id)||0)+1)}
 return operations.map(e=>{
  if(undo.has(e.id)&&ids.get(e.id)===1)return {id:e.id,status:'reversed'};
  const parts=Array.isArray(e.parts)?e.parts:[],partIds=parts.map(t=>t?.id),date=new Date(String(e.date)+'T12:00:00Z');
  const valid=typeof e.id==='string'&&!!e.id&&ids.get(e.id)===1&&parts.length>0&&partIds.every(id=>typeof id==='string'&&!!id)&&new Set(partIds).size===parts.length&&Number.isSafeInteger(e.cents)&&e.cents>0&&/^\d{4}-\d{2}-\d{2}$/.test(e.date||'')&&!Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===e.date&&(accounts||[]).filter(a=>a.id===e.account&&a.ty!=='card').length===1&&!rev.some(r=>r?.operation===e.id&&(!r.id||revIds.get(r.id)!==1));
  const overlap=partIds.some(id=>usage.get(id)>1),changed=parts.some(snapshot=>{const current=(transactions||[]).filter(t=>t.id===snapshot.id);return current.length!==1||JSON.stringify(advanceCanonical(current[0]))!==JSON.stringify(advanceCanonical(snapshot))});
  const disputed=(conflicts||[]).some(c=>Array.isArray(c.path)&&c.path[0]==='fin'&&(c.path.length===1||(c.path[1]==='tx'&&(c.path.length<3||partIds.includes(c.path[2]?.id)))||(c.path[1]==='acc'&&(c.path.length<3||c.path[2]?.id===e.account))));
  return {id:e.id,status:valid&&!overlap&&!changed&&!disputed?'ready':'review'};
 });
}
function simulateAdvanceInstallments(group,count,quote,date,accounts){
 const input=new Date(date+'T12:00:00Z');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(input.getTime())||input.toISOString().slice(0,10)!==date||date<T)throw Error('Escolha uma data válida a partir de hoje.');
 const cents=Math.round(quote*100),eligible=group.filter(t=>{if(!editableInstallment(t))return false;const account=accounts.find(a=>a.id===(t.ac||accounts[0]?.id));return !account||(account.ty==='card'?simulatedCardCycle(t.d,account).payment:t.d)>date}).slice().sort((a,b)=>a.d.localeCompare(b.d)||String(a.id).localeCompare(String(b.id)));
 if(!Number.isSafeInteger(cents)||cents<=0||!Number.isInteger(count)||count<1||count>eligible.length)throw Error('Confira a quantidade e o valor efetivo.');
 const selected=eligible.slice(0,count),affected=new Map();let original=0;
 for(const t of selected){
  const value=Math.round(t.v*100),account=accounts.find(a=>a.id===(t.ac||accounts[0]?.id));
  if(!account||!Number.isSafeInteger(value)||value<=0)throw Error('Confira a conta e o valor das parcelas.');
  original+=value;
  const cycle=account.ty==='card'?simulatedCardCycle(t.d,account):null,key=account.id+'|'+(cycle?.closing||t.d);
  const item=affected.get(key)||{account:account.n,card:account.ty==='card',date:cycle?.payment||t.d,cents:0};item.cents+=value;affected.set(key,item);
 }
 if(!Number.isSafeInteger(original))throw Error('Valor total fora do limite.');
 return {selected,original:original/100,saving:(original-cents)/100,quote:cents/100,date,affected:[...affected.values()]};
}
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
 ${cancelable.length&&finInit().acc.some(a=>a.ty!=='card')?`<details><summary>Simular antecipação</summary><form class="bar" data-part-advance="${esc(group[0].pc.g)}"><p>Simule as próximas parcelas futuras não conferidas. Informe a proposta do banco; nenhum lançamento será alterado.</p>
 <label class="lb">Quantidade<input class="in" type="number" name="count" min="1" max="${cancelable.length}" value="1" required></label>
 <label class="lb">Valor efetivo informado<input class="in" data-fin-private name="quote" inputmode="decimal" required></label>
 <label class="lb">Data do pagamento<input class="in" type="date" name="date" min="${T}" value="${T}" required></label><small>Inclui parcelas com vencimento posterior ao pagamento; no cartão, considera o vencimento da fatura.</small>
 <label class="lb">Conta do pagamento<select class="in" name="account">${finInit().acc.filter(a=>a.ty!=='card').map(a=>`<option value="${esc(a.id)}">${esc(a.n)}</option>`).join('')}</select></label>
 <button class="pill">Simular</button><output class="fin-live" aria-live="polite"></output></form></details>`:''}
 ${cancelable.length?`<details><summary>Cancelar parcelas futuras</summary><form class="bar" data-part-cancel="${esc(group[0].pc.g)}"><p>${cancelable.length} parcelas serão removidas da previsão, liberando ${BRL(sum(cancelable))}. Parcelas registradas ou conferidas serão preservadas.</p>
 ${cancelable.map(t=>`<input type="hidden" name="part" value="${esc(t.id)}">`).join('')}
 <label><input type="checkbox" required> Confirmo o cancelamento</label><button class="pill">Confirmar cancelamento</button></form></details>`:''}</details>`;
}
document.addEventListener('submit',e=>{
 const form=e.target;if(!form?.dataset?.partAdvance)return;
 e.preventDefault();e.stopImmediatePropagation();
 const output=form.querySelector('output'),F=finInit(),values=Object.fromEntries(new FormData(form));
 try{
  const account=F.acc.find(a=>a.id===values.account&&a.ty!=='card');if(!account)throw Error('Escolha uma conta de pagamento disponível.');
  const rows=F.tx.filter(t=>t.k==='out'&&t.pc?.g===form.dataset.partAdvance),result=simulateAdvanceInstallments(rows,Number(values.count),num(values.quote),values.date,F.acc);
  const difference=result.saving>=0?'Economia informada: '+BRL(result.saving):'Custo adicional informado: '+BRL(-result.saving);
  const days=Math.round((new Date(result.date+'T12:00:00')-new Date(T+'T12:00:00'))/864e5),flow=days<=366?cashFlow({days,fac:account.id,vary:false}):null;
  const balance=flow?`<p>Saldo previsto em ${datePt(result.date)}: ${BRL(flow.end)}; após a saída hipotética: ${BRL(r2(flow.end-result.quote))}. Confira se a antecipação já está cadastrada para evitar contá-la duas vezes.</p>`:'<p>Saldo previsto indisponível para datas a mais de 366 dias.</p>';
  output.innerHTML=`<strong>Simulação, sem alteração nos lançamentos</strong><p>Parcelas escolhidas: ${result.selected.length} · total original ${BRL(result.original)} · valor informado ${BRL(result.quote)} · ${difference}.</p><p>Saída hipotética de ${BRL(result.quote)} em ${esc(account.n)} em ${datePt(result.date)}.</p>${balance}<p>Valores originalmente previstos nas contas e faturas afetadas:</p><ul>${result.affected.map(a=>`<li>${esc(a.account)} · ${a.card?'fatura com vencimento em':'data'} ${datePt(a.date)} · ${BRL(a.cents/100)}</li>`).join('')}</ul><p>Os valores representam somente as parcelas selecionadas; confirme com o banco como a antecipação será cobrada e registrada. O saldo considera os lançamentos e compromissos vinculados já cadastrados; faturas sem pagamento agendado e gastos não cadastrados ficam fora. A simulação não altera faturas.</p>`;
 }catch(err){output.textContent=err.message||'Confira os dados da simulação.'}
},true);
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
