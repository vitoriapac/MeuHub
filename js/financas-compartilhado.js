// Acompanhamento de despesas já registradas e recebimentos individuais.
function sharedExpenseVersion(entry,origin){
 return JSON.stringify([entry.id,entry.tx,entry.p,entry.v,entry.cat,entry.dir,entry.st,entry.sd,origin?.id,origin?.k,origin?.v,origin?.d,origin?.ac,origin?.cat]);
}
function sharedSettlementPlan(F,ids,accountId,date){
 const account=(F.acc||[]).find(a=>a.id===accountId&&a.ty!=='card'),parsed=new Date(String(date)+'T12:00:00Z');
 if(!account||!/^\d{4}-\d{2}-\d{2}$/.test(String(date))||Number.isNaN(parsed.getTime())||parsed.toISOString().slice(0,10)!==date||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('Confira a conta, a data e as divisões.');
 const entries=ids.map(id=>(F.split||[]).find(e=>e.id===id));
 if(entries.some(e=>!e||typeof e.id!=='string'||!e.id||typeof e.p!=='string'||!e.p||!['recv','owe'].includes(e.dir)||e.st||!Number.isSafeInteger(Math.round(+e.v*100))||!(+e.v>0)))throw Error('Uma divisão mudou ou já foi acertada.');
 const transactions=entries.map(entry=>{
  const id='shared-settle-'+encodeURIComponent(entry.id),origin=entry.tx&&(F.tx||[]).find(t=>t.id===entry.tx&&t.k==='out');
  if(entry.tx&&!origin)throw Error('A despesa original não está disponível; confira antes de acertar.');
  if((F.tx||[]).some(t=>t.id===id||t.sharedSplit===entry.id))throw Error('Já existe acerto para esta divisão.');
  const base={id,k:entry.dir==='recv'?'in':'out',t:(entry.dir==='recv'?'Reembolso: ':'Acerto com ')+entry.p,v:r2(+entry.v),cat:entry.dir==='recv'?'Receita':entry.cat||'Outros',d:date,ac:account.id,pj:'',sub:'',tg:'',sharedSplit:entry.id,sharedOrigin:entry.tx||''};
  return entry.dir==='recv'?{...base,rb:1,rcat:entry.cat||origin?.cat||'Outros'}:base;
 });
 return {entries,transactions};
}
function sharedExpenseGroups(F){
 const groups=new Map();
 for(const entry of F.split||[]){
  if(!entry||entry.dir!=='recv'||typeof entry.tx!=='string'||!entry.tx||typeof entry.id!=='string'||!entry.id||!Number.isFinite(+entry.v)||+entry.v<=0)continue;
  if(!groups.has(entry.tx))groups.set(entry.tx,[]);groups.get(entry.tx).push(entry);
 }
 return [...groups].map(([id,entries])=>({id,original:(F.tx||[]).find(t=>t.id===id&&t.k==='out')||null,entries,received:r2(entries.filter(e=>e.st).reduce((n,e)=>n+(+e.v||0),0)),pending:r2(entries.filter(e=>!e.st).reduce((n,e)=>n+(+e.v||0),0))}));
}
function sharedExpensePanel(){
 const F=finInit(),groups=sharedExpenseGroups(F),owner=stateStorageOwner(),accounts=F.acc.filter(a=>a.ty!=='card');
 if(!groups.length)return '';
 return `<section aria-labelledby="shared-expense-title"><h3 id="shared-expense-title">Por despesa</h3><p class="empty">Os valores mostram a situação das divisões; a despesa já integra o saldo.</p>${groups.map(group=>`<details><summary>${group.original?esc(group.original.t):'Despesa original indisponível'} · pendente ${BRL(group.pending)}</summary>${group.original?`<p>Total da despesa: ${BRL(group.original.v)} · recebido ou marcado como acertado: ${BRL(group.received)} · a receber: ${BRL(group.pending)}.</p><button class="pill" data-a="finance-review-open" data-id="${esc(group.id)}">Abrir despesa</button>`:'<p>A despesa original não está disponível. Restaure ou confira o registro antes de registrar um recebimento.</p>'}${group.entries.map(entry=>`<div class="item"><div class="t">${esc(entry.p)}<small>${entry.st?'Marcado como acertado':'A receber'} · ${BRL(entry.v)}${entry.sd?' · '+datePt(entry.sd):''}</small></div>${!entry.st&&group.original&&accounts.length&&owner!==null?`<details><summary>Registrar recebimento</summary><form class="bar" data-shared-receipt="${esc(entry.id)}" data-owner="${esc(owner)}" data-version="${esc(sharedExpenseVersion(entry,group.original))}"><p>Confirmar ${BRL(entry.v)} recebido de ${esc(entry.p)}. Será criado um reembolso vinculado a esta divisão.</p><label class="lb">Conta de recebimento<select class="in" name="account" required>${accounts.map(a=>`<option value="${esc(a.id)}">${esc(a.n)}</option>`).join('')}</select></label><button class="pill">Confirmar recebimento</button></form></details>`:''}</div>`).join('')}</details>`).join('')}</section>`;
}
document.addEventListener('submit',e=>{
 const form=e.target;if(!form?.dataset?.sharedReceipt)return;
 e.preventDefault();e.stopImmediatePropagation();
 const F=finInit(),entry=F.split.find(x=>x.id===form.dataset.sharedReceipt),origin=entry&&F.tx.find(t=>t.id===entry.tx&&t.k==='out'),account=F.acc.find(a=>a.id===form.elements.account.value&&a.ty!=='card'),owner=stateStorageOwner();
 if(!entry||entry.dir!=='recv'||entry.st||!origin||!account||owner===null||owner!==form.dataset.owner||sharedExpenseVersion(entry,origin)!==form.dataset.version){toast('Os dados mudaram ou o recebimento já foi registrado. Confira novamente.');return}
 let plan;try{plan=sharedSettlementPlan(F,[entry.id],account.id,T)}catch(err){toast('Os dados mudaram ou o recebimento já foi registrado. Confira novamente.');return}const transaction=plan.transactions[0];
 if(!snapPut('Antes de registrar recebimento compartilhado')){toast('Não foi possível guardar uma versão anterior. Faça um backup e tente novamente.');return}
 const previousTx=F.tx,previousStatus=entry.st,previousDate=entry.sd,previousReceipt=entry.receipt;
 F.tx=[...F.tx,transaction];
 entry.st=1;entry.sd=T;entry.receipt=transaction.id;
 if(!save()){F.tx=previousTx;entry.st=previousStatus;if(previousDate===undefined)delete entry.sd;else entry.sd=previousDate;if(previousReceipt===undefined)delete entry.receipt;else entry.receipt=previousReceipt;toast('Não foi possível salvar o recebimento.');return}
 toast('Recebimento registrado.');renderKeepDraft({save:false},form);
},true);
