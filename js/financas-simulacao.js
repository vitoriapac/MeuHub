function simulatedCardCycle(purchase,card){const date=new Date(purchase+'T12:00:00'),close=+card.close||28,due=+card.due||10;if(!Number.isInteger(close)||close<1||close>31||!Number.isInteger(due)||due<1||due>31)throw Error('Confira fechamento e vencimento do cartão');let y=date.getFullYear(),m=date.getMonth(),closing=ds(new Date(y,m,Math.min(close,dimOf(y,m))));if(purchase>closing){const next=new Date(y,m+1,1);y=next.getFullYear();m=next.getMonth();closing=ds(new Date(y,m,Math.min(close,dimOf(y,m))))}const dm=new Date(y,due>close?m:m+1,1),payment=ds(new Date(dm.getFullYear(),dm.getMonth(),Math.min(due,dimOf(dm.getFullYear(),dm.getMonth()))));return {closing,payment}}
function simulatePurchase(fin,accountId,start,amount,parts,rate,asOf,cardId,until,extraEvents=[]){
 const accounts=fin.acc||[],account=accounts.find(a=>a.id===accountId&&a.ty!=='card');if(!account||!Number.isSafeInteger(amount)||amount<=0||!Number.isInteger(parts)||parts<1||parts>48||!Number.isFinite(rate)||rate<0||rate>100||!/^\d{4}-\d{2}-\d{2}$/.test(start)||start<asOf||Number.isNaN(Date.parse(start+'T12:00:00'))||ds(new Date(start+'T12:00:00'))!==start)throw Error('Dados inválidos');
 const card=cardId?accounts.find(a=>a.id===cardId&&a.ty==='card'):null;if(cardId&&!card)throw Error('Cartão inválido');const total=Math.round(amount*Math.pow(1+rate/100,parts)),share=Math.floor(total/parts),schedule=Array.from({length:parts},(_,i)=>{const d=addM(start,i),cycle=card?simulatedCardCycle(d,card):null;return {purchase:d,closing:cycle&&cycle.closing,d:cycle?cycle.payment:d,value:i===parts-1?total-share*(parts-1):share}}),last=[schedule[schedule.length-1].d,until||asOf].sort().pop(),events=[];let opening=Math.round((+account.ini||0)*100);
 for(const tx of fin.tx||[]){const ac=accounts.some(a=>a.id===tx.ac)?tx.ac:accounts[0]?.id,v=Math.round((+tx.v||0)*100);let delta=0;if(tx.k==='in'&&ac===accountId)delta=v;if(tx.k==='out'&&ac===accountId)delta=-v;if(tx.k==='tr'){if(ac===accountId)delta-=v;if(tx.to===accountId)delta+=v}if(!delta)continue;if(tx.d<asOf)opening+=delta;else if(tx.d<=last)events.push({d:tx.d,delta})}
 extraEvents.filter(e=>e.d>asOf&&e.d<=last&&Number.isFinite(e.v)).forEach(e=>events.push({d:e.d,delta:Math.round(e.v*100)}));
 schedule.forEach(p=>events.push({d:p.d,scenario:-p.value}));
 if(!Number.isSafeInteger(total))throw Error('Valor muito alto');const dates=[...new Set([asOf,last,...events.map(e=>e.d)])].sort();let base=opening,scenario=opening,minBase=opening,minScenario=opening;for(const d of dates){for(const e of events.filter(x=>x.d===d)){base+=e.delta||0;scenario+=(e.delta||0)+(e.scenario||0)}minBase=Math.min(minBase,base);minScenario=Math.min(minScenario,scenario)}return {total,base,scenario,minBase,minScenario,start:asOf,end:last,schedule};
}
function simulationBudget(category,schedule){
 if(!category)return '';
 const costs=new Map();
 for(const p of schedule){
  const month=p.purchase.slice(0,7);
  costs.set(month,(costs.get(month)||0)+p.value/100);
 }
 const results=[];
 for(const [month,extra] of costs){
  const limit=budgetsAt(month,S.fin)[category];
  if(!(limit>0))continue;
  const spent=(S.fin.tx||[]).filter(t=>t.d?.startsWith(month))
   .reduce((sum,t)=>sum+(isExpense(t)&&t.cat===category?t.v:t.k==='in'&&t.rb&&t.rcat===category?-t.v:0),0);
  results.push(`${month.slice(5)}/${month.slice(0,4)} · ${BRL(spent+extra)} de ${BRL(limit)}`);
 }
 return results.length?`<p>Orçamento de ${esc(category)} · ${results.join(' · ')}</p>`:'<p>Sem teto para a categoria nos meses afetados.</p>';
}
function purchaseAccountOptions(card){
 const accounts=(S.fin.acc||[]).filter(a=>(a.ty==='card')===card);
 const debit=card?'<option value="">Débito em conta</option>':'';
 return debit+accounts.map(a=>`<option value="${esc(a.id)}">${card?'Cartão: ':''}${esc(a.n)}</option>`).join('');
}
function simulationPanel(){
 const state=purchaseHypothesesState();
 return `<details class="panel"><summary>Simular compra</summary>
 <p class="empty">Projeção ilustrativa por conta, com lançamentos, recorrências e contas fixas vinculadas já cadastrados. Confira possíveis duplicatas entre contas fixas e lançamentos. Faturas sem pagamento agendado e contas sem vínculo ficam fora. Juros compostos incidem mensalmente sobre o total. Para cartão, a conta escolhida é usada somente nesta simulação: o cadastro não vincula uma conta ao cartão.</p>
 <form id="purchase-simulator" class="bar">
 <label class="lb capture-label">Conta<select class="in" name="account" required>${purchaseAccountOptions(false)}</select></label>
 <label class="lb capture-label">Forma de pagamento<select class="in" name="card">${purchaseAccountOptions(true)}</select></label>
 <label class="lb capture-label">Valor à vista (R$)<input data-fin-private class="in" name="amount" inputmode="decimal" required></label>
 <label class="lb capture-label">Data da compra ou primeiro pagamento<input class="in" type="date" name="date" value="${T}" min="${T}" required></label>
 <label class="lb capture-label">Parcelas<input class="in" name="parts" type="number" min="1" max="48" value="1" required></label>
 <label class="lb capture-label">Juros mensais (%)<input class="in" name="rate" type="number" min="0" max="100" step="0.01" value="0" required></label>
 <label class="lb capture-label">Categoria do orçamento<select class="in" name="category"><option value="">Sem categoria</option>${FC.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select></label>
 <button class="pill" ${(S.fin.acc||[]).some(a=>a.ty!=='card')?'':'disabled'}>Comparar cenários</button>
 </form>
 <div data-simulation-result aria-live="polite" tabindex="-1"></div>
 <section class="purchase-hypotheses" aria-labelledby="purchase-hypotheses-title">
 <h3 id="purchase-hypotheses-title">Hipóteses de compra</h3>
 <p>As hipóteses ficam apenas neste navegador, fora do backup e da sincronização. Ao abrir, a comparação usa os lançamentos atuais.</p>
 <form id="purchase-hypothesis" class="bar">
 <label class="lb capture-label">Nome da hipótese<input class="in" name="name" maxlength="120" autocomplete="off" required></label>
 <button class="pill">Guardar hipótese</button>
 </form>
 <p class="fin-live" role="status" data-purchase-hypothesis-status>${purchaseHypothesesNotice(state)}</p>
 <div data-purchase-hypotheses>${purchaseHypothesesList(state)}</div>
 </section>
 </details>`;
}
function purchaseComparison(form){
 const {account,card,date,amount,parts,rate,category}=form.elements;
 const problems=[];
 if(!(S.fin.acc||[]).some(a=>a.id===account.value&&a.ty!=='card'))problems.push('Conta indisponível. Escolha uma conta.');
 if(card.value&&!(S.fin.acc||[]).some(a=>a.id===card.value&&a.ty==='card'))problems.push('Cartão indisponível. Escolha outra forma de pagamento.');
 if(date.value&&date.value<T)problems.push('A data está no passado. Escolha hoje ou uma data futura.');
 if(problems.length)throw Error(problems.join(' '));
 const invalid='Confira valor, data, parcelas e juros.';
 const value=/^(\d+)(?:[,.](\d{1,2}))?$/.exec(amount.value.trim());
 if(!value||!form.checkValidity())throw Error(invalid);
 const params={
  account:account.value,card:card.value,date:date.value,
  amount:Number(value[1]+(value[2]||'').padEnd(2,'0')),
  parts:Number(parts.value),rate:Number(rate.value),category:category.value
 };
 try{
  const choice=simulatePurchase(S.fin,params.account,params.date,params.amount,params.parts,params.rate,T,params.card);
  return {params,choice};
 }catch(err){throw Error(err.message==='Dados inválidos'?invalid:err.message)}
}
function renderPurchaseComparison(form){
 const out=form.parentElement.querySelector('[data-simulation-result]');
 try{
  const initial=purchaseComparison(form),params=initial.params,days=Math.round((new Date(initial.choice.end+'T12:00:00')-new Date(T+'T12:00:00'))/864e5);
  if(days>1827)throw Error('O horizonte da simulação deve terminar em até cinco anos. Escolha uma data ou quantidade de parcelas menor.');
  const flow=cashFlow({days,fac:params.account,vary:false}),extra=(flow?.evs||[]).filter(e=>e.source==='recurring'||e.source==='bill');
  const choice=simulatePurchase(S.fin,params.account,params.date,params.amount,params.parts,params.rate,T,params.card,initial.choice.end,extra);
  const cash=simulatePurchase(S.fin,params.account,params.date,params.amount,1,0,T,'',choice.end,extra);
  const summary=(title,r,card)=>`<section class="panel"><h3>${title}</h3>
  <p>Total da compra: ${BRL(r.total/100)}. Saldo final com compra: ${BRL(r.scenario/100)}. Menor saldo diário: ${BRL(r.minScenario/100)}. Impacto da compra no saldo final: ${BRL((r.scenario-r.base)/100)}.</p>
  ${card?`<details><summary>Parcelas</summary>${r.schedule.map(x=>`<p>${BRL(x.value/100)} vence ${fmt(x.d)} ${x.d.slice(0,4)} (fecha ${fmt(x.closing)})</p>`).join('')}</details>`:''}
  ${simulationBudget(params.category,r.schedule)}</section>`;
  out.innerHTML=`<p>Referência: ${dtBR(T)}. Projeção até ${dtBR(choice.end)}. Base: saldo final ${BRL(choice.base/100)} e menor saldo diário ${BRL(choice.minBase/100)}.</p>
  ${params.card?'<p>Cartão sem conta de pagamento vinculada: usando a conta escolhida apenas nesta simulação.</p>':''}
  <div class="cards">${summary('À vista em conta',cash,false)}${summary(params.card?'Opção no cartão':'Opção configurada',choice,params.card)}</div>`;
 }catch(err){out.textContent=err.message}
}
const purchaseHypothesisChanges=new Map();
function purchaseHypothesesState(){
 const key=localDraftKey('purchase-hypotheses');
 const changes=purchaseHypothesisChanges.get(key)||new Map();
 let raw,data;
 try{raw=localStorage.getItem(key)}catch(e){return {key,changes,persisted:[],error:'access'}}
 try{data=raw===null?[]:JSON.parse(raw)}catch(e){data=null}
 const valid=x=>x&&typeof x.id==='string'&&x.id&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=120&&
  typeof x.account==='string'&&x.account&&typeof x.card==='string'&&typeof x.category==='string'&&
  typeof x.date==='string'&&x.date&&dtISO(dtBR(x.date))===x.date&&Number.isSafeInteger(x.amount)&&x.amount>0&&
  Number.isInteger(x.parts)&&Number.isFinite(x.rate);
 if(!Array.isArray(data)||!data.every(valid)||new Set(data.map(x=>x.id)).size!==data.length){
  return {key,changes,persisted:[],error:'corrupt'};
 }
 return {key,changes,persisted:data,error:''};
}
function purchaseHypothesesItems({changes,persisted}){
 const added=[...changes.values()].reverse().filter(Boolean);
 return [...added,...persisted.filter(x=>!changes.has(x.id))];
}
function persistPurchaseHypotheses(state,clearCorrupt=false){
 const {key,changes,error}=state;
 // Retém as operações por ID para aplicá-las aos dados mais recentes na próxima tentativa.
 if(changes.size)purchaseHypothesisChanges.set(key,changes);
 else purchaseHypothesisChanges.delete(key);
 if(error&&!(clearCorrupt&&error==='corrupt'))return false;
 if(!changes.size&&!clearCorrupt)return true;
 const items=purchaseHypothesesItems(state);
 try{
  if(items.length)localStorage.setItem(key,JSON.stringify(items));
  else localStorage.removeItem(key);
  purchaseHypothesisChanges.delete(key);
  return true;
 }catch(e){return false}
}
function purchaseHypothesesNotice({error,changes}){
 const notice=error==='access'?'O navegador impediu o acesso às hipóteses guardadas.':
  error==='corrupt'?'As hipóteses guardadas estão ilegíveis. Descarte esses dados para guardar novas hipóteses.':'';
 if(!changes.size)return notice;
 const temporary='As alterações ficam disponíveis enquanto esta página estiver aberta.';
 return (notice||'O navegador não conseguiu guardar a lista.')+' '+temporary;
}
function purchaseHypothesesList(state){
 const items=purchaseHypothesesItems(state);
 const controls=state.error==='corrupt'?'<button class="pill" type="button" data-a="purchase-hypothesis-clear">Descartar dados ilegíveis</button>':
  state.error||state.changes.size?'<button class="pill" type="button" data-a="purchase-hypothesis-retry">Tentar novamente</button>':'';
 const rows=items.map(x=>`<div class="item purchase-hypothesis-row">
 <div class="t"><strong>${esc(x.name)}</strong><small>${BRL(x.amount/100)} · ${dtBR(x.date)}</small></div>
 <div class="purchase-hypothesis-actions">
 <button class="pill" type="button" data-a="purchase-hypothesis-open" data-id="${esc(x.id)}" aria-label="Abrir ${esc(x.name)}">Abrir</button>
 <button class="pill" type="button" data-a="purchase-hypothesis-remove" data-id="${esc(x.id)}" aria-label="Remover ${esc(x.name)}">Remover</button>
 </div>
 </div>`).join('');
 return (controls?`<div class="bar">${controls}</div>`:'')+(rows||(!state.error?'<p class="empty">Nenhuma hipótese guardada.</p>':''));
}
function updatePurchaseHypotheses(panel,state,message=''){
 panel.querySelector('[data-purchase-hypotheses]').innerHTML=purchaseHypothesesList(state);
 panel.querySelector('[data-purchase-hypothesis-status]').textContent=[message,purchaseHypothesesNotice(state)].filter(Boolean).join(' ');
}
function savePurchaseHypothesis(form){
 const panel=form.closest('details');
 const status=panel.querySelector('[data-purchase-hypothesis-status]');
 const name=form.elements.name.value.trim();
 if(!name||name.length>120){status.textContent='Digite um nome de até 120 caracteres.';return}
 let params;
 try{({params}=purchaseComparison(panel.querySelector('#purchase-simulator')))}
 catch(err){status.textContent=err.message;return}
 const state=purchaseHypothesesState();
 if(state.error==='corrupt'){updatePurchaseHypotheses(panel,state);return}
 const id=uid()+uid();
 state.changes.set(id,{id,name,...params});
 const saved=persistPurchaseHypotheses(state);
 updatePurchaseHypotheses(panel,purchaseHypothesesState(),saved?'Hipótese guardada.':'');
}
function openPurchaseHypothesis(button,id){
 const panel=button.closest('details'),state=purchaseHypothesesState();
 const item=purchaseHypothesesItems(state).find(x=>x.id===id);
 if(!item){updatePurchaseHypotheses(panel,state,state.error?'':'Esta hipótese foi removida.');focusPurchaseHypotheses(panel);return}
 const form=panel.querySelector('#purchase-simulator'),fields=form.elements;
 for(const name of ['account','card']){
  const field=fields[name],card=name==='card';
  field.innerHTML=purchaseAccountOptions(card);
  if(![...field.options].some(o=>o.value===item[name])){
   const missing=new Option(card?'Cartão indisponível':'Conta indisponível',item[name]);
   missing.disabled=true;
   field.add(missing);
  }
  field.value=item[name];
 }
 fields.amount.value=Math.floor(item.amount/100)+','+String(item.amount%100).padStart(2,'0');
 fields.parts.value=item.parts;
 fields.rate.value=item.rate;
 fields.category.value=item.category;
 dtUp(form);
 fields.date.min=T;
 dtSet(fields.date,item.date);
 panel.querySelector('#purchase-hypothesis').elements.name.value=item.name;
 updatePurchaseHypotheses(panel,state);
 renderPurchaseComparison(form);
 panel.querySelector('[data-simulation-result]').focus();
}
function removePurchaseHypothesis(button,id){
 const panel=button.closest('details'),state=purchaseHypothesesState();
 let message='';
 if(id===undefined&&state.error==='corrupt'){
  const cleared=persistPurchaseHypotheses(state,true);
  message=cleared?'Dados ilegíveis descartados.':'Não foi possível descartar os dados ilegíveis.';
 }else if(id!==undefined&&purchaseHypothesesItems(state).some(x=>x.id===id)){
  if(state.changes.has(id))state.changes.delete(id);
  else state.changes.set(id,null);
  if(persistPurchaseHypotheses(state))message='Hipótese removida.';
 }else if(id!==undefined&&!state.error)message='Esta hipótese foi removida.';
 updatePurchaseHypotheses(panel,purchaseHypothesesState(),message);
 focusPurchaseHypotheses(panel);
}
function retryPurchaseHypotheses(button){
 const panel=button.closest('details'),state=purchaseHypothesesState();
 const saved=persistPurchaseHypotheses(state);
 updatePurchaseHypotheses(panel,purchaseHypothesesState(),saved?'Hipóteses atualizadas.':'');
 focusPurchaseHypotheses(panel);
}
function focusPurchaseHypotheses(panel){
 (panel.querySelector('[data-purchase-hypotheses] button')||panel.querySelector('#purchase-hypothesis input')).focus();
}
