function closingReview(month,tx){
 const F=finInit(),pending=tx.filter(t=>!t.checked),groups=new Map();
 for(const t of tx){
  const key=JSON.stringify([t.k,accId(t),t.to||'',t.d,Math.round(t.v*100),norm(cleanDesc(t.t))]);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(t);
 }
 const duplicates=[...groups.values()].filter(g=>g.length>1&&!g.every(t=>t.shoppingReviewed));
 const offset=(month.f.getFullYear()-today.getFullYear())*12+month.f.getMonth()-today.getMonth();
 const open=F.acc.filter(a=>a.ty==='card'&&(!S.fac||a.id===S.fac)).flatMap(a=>{
  const direct=invoice(a,offset),prior=invoice(a,offset-1);
  return [direct,prior].filter(iv=>iv.left>0&&iv.due.startsWith(month.p)).map(iv=>({a,iv}));
 });
 const reserve=tx.filter(t=>isInvestment(t)||t.k==='out'&&t.cat==='Reserva');
 const link=t=>commitmentLink({id:t.id,action:'finance-review-open'},t.t);
 const accounts=F.acc.filter(a=>a.ty!=='card'&&(!S.fac||a.id===S.fac));
 return `<section class="fin-month-check" aria-label="Revisão antes do fechamento"><h3>Revisão do mês</h3><p class="empty">Confira os saldos, lançamentos, faturas e limites antes de decidir o destino da sobra. Você pode sair e voltar; nenhuma etapa altera valores automaticamente.</p>
 <details><summary>1. Saldos das contas · ${accounts.length}</summary>${accounts.map(a=>{const c=a.stmtDate&&Number.isFinite(a.stmtFin)?statementComparison(F,a,a.stmtDate,a.stmtFin):null;return `<div class="item"><div class="t">${esc(a.n)}<small>${c?(c.difference?'Diferença em '+datePt(a.stmtDate)+': '+BRL(c.difference):'Saldo conferido em '+datePt(a.stmtDate)):a.stmtDate&&Number.isFinite(a.stmtFin)?'Referência de saldo indisponível: ano arquivado':'Sem referência de saldo bancário'}</small></div><button class="pill" data-a="statement-return" data-id="${esc(a.id)}">Conferir saldo</button></div>`}).join('')||'<p>Nenhuma conta com saldo cadastrada.</p>'}</details>
 <details id="closing-unchecked"><summary>${pending.length} lançamentos a conferir</summary>
 ${pending.slice(0,5).map(t=>`<div class="item"><div class="t">${datePt(t.d)} · ${BRL(t.v)}</div>${link(t)}</div>`).join('')}
 ${pending.length?`<button class="pill" data-a="closing-pending">Ver lançamentos não conferidos</button>`:'<p class="empty">Nenhuma pendência de conferência.</p>'}</details>
 <details id="closing-duplicates"><summary>${duplicates.length===1?'1 grupo':duplicates.length+' grupos'} de possíveis duplicatas</summary>${duplicates.map(group=>`<div class="item"><div class="t">${esc(group[0].t)} · ${datePt(group[0].d)} · ${BRL(group[0].v)}<div class="bar">${group.map(link).join('')}</div></div></div>`).join('')||'<p class="empty">Nenhuma duplicata exata encontrada.</p>'}</details>
 <details id="closing-invoices"><summary>${open.length} faturas com saldo a pagar</summary>${open.map(({a,iv})=>`<div class="item"><div class="t">${esc(a.n)} · vence em ${datePt(iv.due)}</div><strong>${BRL(iv.left)}</strong><button class="pill" data-a="overview-card" data-id="${esc(a.id)}" data-o="${iv.end.startsWith(month.p)?offset:offset-1}">Ver fatura</button></div>`).join('')||'<p class="empty">Sem faturas com saldo a pagar neste período.</p>'}</details>
 <details><summary>Receitas e despesas realizadas</summary><p>Receitas ${BRL(sumAbated(tx).inc)} · Despesas ${BRL(sumAbated(tx).out)}</p></details>
 <details id="closing-reserve"><summary>Investimentos e reserva · ${reserve.length} lançamentos</summary>${reserve.map(t=>`<div class="item"><div class="t">${datePt(t.d)} · ${INVEST_LABELS[t.investOp]||'Reserva a revisar'} · ${BRL(t.v)}</div>${link(t)}</div>`).join('')||'<p class="empty">Nenhum aporte registrado neste mês.</p>'}</details></section>`;
}
const CLOSING_CASH='__inv_cash';
const centsOf=value=>Math.round((+value||0)*100);
function closingNet(F,months){
 const result=new Map();
 for(const t of F.tx||[]){
  const month=t.d?.slice(0,7);
  if(!months.has(month)||t.d>T)continue;
  if(isInvestment(t)){
   const sign=t.investOp==='aporte'?-1:t.investOp==='resgate'?1:0;
   result.set(month,(result.get(month)||0)+centsOf(t.v)*sign);continue;
  }
  if(t.k!=='in'&&t.k!=='out')continue;
  result.set(month,(result.get(month)||0)+centsOf(t.v)*(t.k==='in'?1:-1));
 }
 return result;
}
function closingProjection(F=finInit()){
 const entries=F.closings||[],months=new Map(),credits=new Map(),status=new Map();
 if(!entries.length)return {months,credits,status};
 const periods=new Set(entries.map(e=>e.month)),net=closingNet(F,periods);
 for(const month of periods){
  const archived=F.archives?.find(a=>String(a.year)===month.slice(0,4));
  const cap=archived?.closingCaps?.[month]??net.get(month)??F.closingRetained?.[month]??0;
  months.set(month,{cap:Math.max(0,cap),used:0});
 }
 // A ordem é estável após a mescla. Um estorno posterior não aprova tentativas que já ficaram sem saldo.
 const events=entries.flatMap(e=>e.reversedAt?[{e,at:e.at,reverse:false},{e,at:e.reversedAt,reverse:true}]:[{e,at:e.at,reverse:false}])
  .sort((a,b)=>a.at-b.at||Number(a.reverse)-Number(b.reverse)||(a.e.id<b.e.id?-1:a.e.id>b.e.id?1:0));
 for(const {e,reverse} of events){
  const month=months.get(e.month),state=status.get(e.id);
  if(reverse){
   if(state==='accepted'){month.used-=e.cents;credits.set(e.goal,(credits.get(e.goal)||0)-e.cents)}
   status.set(e.id,'reversed');continue;
  }
  if(state)continue;
  if(month.used+e.cents>Math.min(month.cap,e.limit)){status.set(e.id,'conflict');continue}
  month.used+=e.cents;credits.set(e.goal,(credits.get(e.goal)||0)+e.cents);status.set(e.id,'accepted');
 }
 return {months,credits,status};
}
function closingGoalBalance(goal,projection=closingProjection()){
 return r2((+goal.saved||0)+(projection.credits.get(goal.id)||0)/100+investmentPosition(finInit(),goal.id)+(goal.res&&finInit().goals.find(g=>g.res)?.id===goal.id?investmentPosition(finInit(),'reserve'):0));
}
function closingCashBalance(inv,projection=closingProjection()){
 return r2((+inv.cfg.cash||0)+(projection.credits.get(CLOSING_CASH)||0)/100);
}
function closingStamp(entries){
 return entries.reduce((latest,e)=>Math.max(latest,e.at+1,(e.reversedAt||0)+1),Date.now());
}
function closingRecordValid(e){
 return !!e&&typeof e.id==='string'&&!!e.id&&/^\d{4}-(0[1-9]|1[0-2])$/.test(e.month)&&e.scope==='all'&&
  typeof e.goal==='string'&&!!e.goal&&typeof e.label==='string'&&Number.isSafeInteger(e.cents)&&e.cents>0&&
  Number.isSafeInteger(e.limit)&&e.limit>=e.cents&&Number.isSafeInteger(e.at)&&e.at>0&&
  (e.reversedAt===undefined||(Number.isSafeInteger(e.reversedAt)&&e.reversedAt>e.at));
}
function closeMonthSubmit(form,v){
 const F=finInit(),month=form.dataset.month,id=form.dataset.operation;
 const amount=centsOf(num(v.v)),goal=F.goals.find(g=>g.id===v.goal);
 if(!id||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month||'')||(!goal&&v.goal!==CLOSING_CASH)||
     !Number.isSafeInteger(amount)||amount<=0){toast('Confira o valor e o destino da sobra');return 'stop'}
 if((F.closings||[]).some(entry=>entry.id===id))return 'stop';
 if(month!==finMonth().p||F.archives.some(a=>String(a.year)===month.slice(0,4))){toast('Reabra o fechamento do mês antes de confirmar');return 'stop'}
 const limit=Math.max(0,closingNet(F,new Set([month])).get(month)||0);
 const used=closingProjection(F).months.get(month)?.used||0;
 if(amount>limit-used){toast('O valor excede a sobra disponível deste mês');return 'stop'}
 const entries=F.closings||(F.closings=[]);
 entries.push({id,month,scope:'all',goal:v.goal,label:goal?.n||'Caixa de Investimentos',cents:amount,limit,at:closingStamp(entries)});
 if(!save()){entries.pop();toast('Não foi possível salvar a destinação neste aparelho. Tente novamente.');return 'stop'}
 render({save:false});toast('Destinação registrada. O saldo das contas não mudou.');
 return 'stop';
}
function closeMonthReverse(id){
 const F=finInit(),e=F.closings?.find(x=>x.id===id);
 if(!e||e.reversedAt){toast('A destinação já foi revertida ou não existe');return 'stop'}
 const projection=closingProjection(F);
 if(e.goal===CLOSING_CASH&&projection.status.get(id)==='accepted'&&centsOf(closingCashBalance(invInit(F),projection))<e.cents){
  toast('O caixa já foi usado. Confira o saldo antes de reverter esta destinação.');return 'stop';
 }
 e.reversedAt=closingStamp(F.closings);
 if(!save()){delete e.reversedAt;toast('Não foi possível salvar a reversão neste aparelho. Tente novamente.');return 'stop'}
 render({save:false});toast('Destinação revertida');return 'stop';
}
function closingHistory(F,month,projection){
 const rows=(F.closings||[]).filter(e=>e.month===month);
 if(!rows.length)return '';
 const labels={accepted:'Destinada',conflict:'Não aplicada: sobra insuficiente após conferência',reversed:'Revertida'};
 return `<section aria-label="Histórico de destinações"><h3>Histórico de destinações</h3>${rows.map(e=>{
  const status=projection.status.get(e.id);
  return `<div class="item"><div class="t"><strong>${esc(e.label)}</strong><small>${labels[status]}</small></div><strong>${BRL(e.cents/100)}</strong>
   ${status!=='reversed'?`<details><summary>${status==='conflict'?'Descartar tentativa':'Reverter destinação'}</summary><form class="bar" data-close-reverse="${esc(e.id)}"><button class="pill">${status==='conflict'?'Confirmar descarte':'Confirmar reversão'}</button></form></details>`:''}</div>`;
 }).join('')}</section>`;
}
function closingNextMonth(F,m,by){
 const next=ds(new Date(m.f.getFullYear(),m.f.getMonth()+1,1)).slice(0,7),over=Object.entries(budgetsAt(m.p)).filter(([c,l])=>(by[c]||0)>l),subs=F.rec.filter(r=>r.k==='out'&&r.cat==='Assinaturas'&&(r.review||r.reviewDate&&r.reviewDate<=next+'-31')&&(!r.end||r.end>=next+'-01'));
 const parts=F.tx.filter(t=>t.k==='out'&&t.pc&&t.d?.startsWith(next)&&(t.pc.i===1||t.pc.i===t.pc.n)&&(!S.fac||accId(t)===S.fac));
 return `<details data-closing-next><summary>Preparar o próximo mês</summary><p class="empty">Referência: ${next.slice(5)}/${next.slice(0,4)}. Revise quando quiser; nada é alterado automaticamente.</p>${over.map(([c,l])=>`<div class="item"><div class="t">${esc(c)} acima do limite em ${BRL(by[c]-l)}</div><button class="pill" data-a="overview-category" data-id="${esc(c)}">Ver despesas</button></div>`).join('')}${subs.map(r=>`<div class="item"><div class="t">Rever ${esc(r.t)}</div><button class="pill" data-a="att-open" data-kind="sub" data-id="${esc(r.id)}">Abrir assinatura</button></div>`).join('')}${parts.map(t=>`<div class="item"><div class="t">${esc(t.t)} · parcela ${t.pc.i===1?'começa':'termina'} em ${datePt(t.d)}</div>${commitmentLink({id:t.id,action:'finance-review-open'},'Ver parcela')}</div>`).join('')}${!over.length&&!subs.length&&!parts.length?'<p class="empty">Nenhum desses itens encontrado nos registros disponíveis.</p>':''}</details>`;
}
function closingPanel(projection=closingProjection()){
 const F=finInit(),m=finMonth(),realized=m.tx.filter(t=>t.d<=T),{inc,out,by}=sumAbated(realized),sal=r2(inc-out),mn=MES[m.f.getMonth()];
 const buds=Object.entries(budgetsAt(m.p)),okBud=buds.filter(([c,l])=>(by[c]||0)<=l).length;
 const goals=[...F.goals].sort((a,b)=>(b.res?1:0)-(a.res?1:0));
 const used=projection.months.get(m.p)?.used||0;
 const limit=Math.max(0,closingNet(F,new Set([m.p])).get(m.p)||0),available=Math.max(0,limit-used);
 const room=!F.archives.some(a=>String(a.year)===m.p.slice(0,4))&&available>0;
 const scoped=inc||out?`Resultado realizado${S.fac?' da conta selecionada':''}: <strong>${BRL(sal)}</strong>.${buds.length?' '+okBud+' de '+buds.length+' orçamentos dentro do limite.':''}`:'Sem movimentações realizadas neste escopo.';
 return `<h2>Fechamento de ${mn}</h2>${closingReview(m,realized)}<p>${scoped}</p>${closingNextMonth(F,m,by)}
 <p>Sobra do mês em todas as contas: <strong>${BRL(limit/100)}</strong>. Já destinado: <strong>${BRL(used/100)}</strong>. Disponível: <strong>${BRL(available/100)}</strong>.</p>
 ${closingHistory(F,m.p,projection)}
 ${room?`<form class="bar" id="fclosemonth" data-month="${m.p}" data-operation="${uid()}" style="margin:var(--space-2) 0 0">
 <label class="lb">Valor a destinar<input data-fin-private class="in" name="v" type="text" inputmode="decimal" autocomplete="off" value="${used?'':(available/100).toFixed(2).replace('.',',')}" required style="width:130px"></label>
 <label class="lb">Destino<select class="in" name="goal">${goals.map(g=>`<option value="${esc(g.id)}">${esc(g.n)} (${BRL(closingGoalBalance(g,projection))}/${BRL(g.target)})</option>`).join('')}<option value="${CLOSING_CASH}">Caixa de Investimentos (para próximo aporte)</option></select></label><button class="pill dark">Destinar sobra</button></form>`:''}`;
}
