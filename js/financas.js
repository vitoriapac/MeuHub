// finanças: contas, cartões, recorrentes, gráficos, importação, regras, relatórios, fluxo de caixa, reserva e divisão de despesas
/* ===== Finanças v2: contas, cartões, recorrentes, gráficos, medidores, importação ===== */
let FED=null,FTAG='',ANALYSIS_CAT='',ANALYSIS_CUT='',IMP=null,RED=null,BED=null,FQ='',FRECON='',FCLEAR=null,FCLEART=0,TXBULKDEL=false,TXBULKT=0,INV_BUSY=false,INV_AT=0,INV_ERR='',INV_YR=today.getFullYear(),INV_BUY=null,INV_SIM=null;
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const dimOf=(y,m)=>new Date(y,m+1,0).getDate();
const addM=(d,n)=>{const x=new Date(d+'T00:00'),day=x.getDate();x.setDate(1);x.setMonth(x.getMonth()+n);x.setDate(Math.min(day,dimOf(x.getFullYear(),x.getMonth())));return ds(x)};
const r2=v=>Math.round(v*100)/100;
const K=v=>PRIV?'•':Math.abs(v)>=1000?(v/1000).toFixed(Math.abs(v)>=1e4?0:1).replace('.',',')+'k':String(Math.round(v));
const PAL8=['var(--pink)','var(--blue)','var(--yellow)','var(--green)','var(--chart-5)','var(--chart-6)','var(--chart-7)','var(--chart-8)','color-mix(in srgb,var(--pink) 65%,var(--blue))','color-mix(in srgb,var(--chart-6) 65%,var(--yellow))','color-mix(in srgb,var(--chart-7) 68%,var(--green))','color-mix(in srgb,var(--chart-8) 65%,var(--pink))','color-mix(in srgb,var(--s1) 60%,var(--blue))'];
const ACT={cc:'Conta corrente',card:'Cartão de crédito',cash:'Dinheiro',inv:'Investimento'};
const hm2=v=>String(v).padStart(2,'0');
function finInit(){const F=S.fin;F.acc=F.acc||[];F.rec=F.rec||[];F.recDismiss=F.recDismiss||[];F.rules=F.rules||[];F.tx=F.tx||[];F.bud=F.bud||{};F.goals=F.goals||[];F.prules=F.prules||[];F.split=F.split||[];F.bills=F.bills||[];F.archives=F.archives||[];if(!F.acc.length)F.acc.push({id:'main',n:'Conta principal',ty:'cc',ini:0});if(F.inv)invInit(F);return F}
function budgetsAt(month,F=finInit()){const out={...F.bud};Object.entries(F.budHist||{}).forEach(([cat,changes])=>{const key=Object.keys(changes).filter(k=>k<=month).sort().pop();if(key){if(changes[key]===null)delete out[cat];else out[cat]=changes[key]}});return out}
function setBudget(cat,month,value){const F=finInit();F.budHist=F.budHist||{};(F.budHist[cat]=F.budHist[cat]||{})[month]=value}
const accId=t=>{const a=S.fin.acc;return t.ac&&a.some(x=>x.id===t.ac)?t.ac:a[0].id};
const accName=id=>{const a=S.fin.acc.find(x=>x.id===id);return a?a.n:'—'};
const WD=[['domingo','dom'],['segunda','seg'],['terca','ter'],['quarta','qua'],['quinta','qui'],['sexta','sex'],['sabado','sab']];
function parseNL(str,o){o=o||{};let t=' '+str+' ',d=null,h=null;const Z=n=>String(n).padStart(2,'0'),nn=x=>norm(x);
 const cut=re=>{const m=re.exec(nn(t));if(!m)return null;t=t.slice(0,m.index)+' '+t.slice(m.index+m[0].length);return m};
 let m;
 if(m=cut(/\bdepois de amanha\b/))d=ds(add(today,2));
 else if(m=cut(/\banteontem\b/))d=ds(add(today,-2));
 else if(m=cut(/\bamanha\b/))d=ds(add(today,1));
 else if(m=cut(/\bontem\b/))d=ds(add(today,-1));
 else if(m=cut(/\bhoje\b/))d=T;
 else if(m=cut(/\bdaqui a (\d{1,3}) dias?\b/))d=ds(add(today,+m[1]));
 else if(m=cut(/\b(semana que vem|proxima semana)\b/))d=ds(add(today,7));
 else if(m=cut(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/)){let y=m[3]?+m[3]:today.getFullYear();if(y<100)y+=2000;const mo=+m[2]-1,dd=+m[1],x=new Date(y,mo,dd);if(mo>=0&&mo<12&&x.getMonth()===mo&&x.getDate()===dd){if(!m[3]&&ds(x)<T)x.setFullYear(y+1);d=ds(x)}else{t=str.length?' '+str+' ':t;return{t:str.trim(),d:null,h:null}}}
 else if(m=cut(/\bdia (\d{1,2})\b/)){const dd=+m[1];if(dd>=1&&dd<=31){let x=new Date(today.getFullYear(),today.getMonth(),dd);if(x.getDate()!==dd||ds(x)<T)x=new Date(today.getFullYear(),today.getMonth()+1,dd);if(x.getDate()===dd)d=ds(x)}}
 else{for(let i=0;i<7;i++){const re=new RegExp('\\b'+WD[i][0]+'(-feira)?\\b');if(m=cut(re)){let k=(i-today.getDay()+7)%7;if(k===0)k=7;d=ds(add(today,k));break}}}
 if(o.time!==false){if(m=cut(/\bas?\s+(\d{1,2})(?:[:h](\d{2}))?\s*h?\b/)||cut(/\b(\d{1,2})(?:h(\d{2})?|:(\d{2}))\b/)){const hh=+m[1],mi=+(m[2]||m[3]||0);if(hh<24&&mi<60)h=Z(hh)+':'+Z(mi)}}
 let r=t.replace(/\s+(as|às|para|pra|em|no|na|de|a)\s*$/i,'').replace(/\s+/g,' ').trim();
 if(!r)return{t:str.trim(),d:null,h:null};return{t:r,d,h}}
const num=s=>{s=String(s==null?'':s).replace(/[^\d,.\-]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return parseFloat(s)};
function parseFinNL(str,vRaw,useDate){
 let s=String(str||'');const tgs=[];
 s=s.replace(/(?:^|\s)#([a-zA-ZÀ-ÿ0-9_-]+)/g,(_,g)=>{tgs.push(g);return ' '}).replace(/\s+/g,' ').trim();
 const nl=useDate!==false?parseNL(s,{time:false}):{t:s,d:null};let t=nl.t,v=vRaw;
 if(!(num(v)>0)){
  const re=/(\d{1,3}(?:\.\d{3})+,\d{1,2}|\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d{1,2})?)/;
  let m=new RegExp('^(.*?)\\s+(?:r\\$\\s*)?'+re.source+'\\s*$','i').exec(t);
  if(m&&m[1].trim()){t=m[1].trim();v=m[2]}
  else if((m=new RegExp('^(?:r\\$\\s*)?'+re.source+'\\s+(.+)$','i').exec(t))&&m[2].trim()){v=m[1];t=m[2].trim()}
  else if((m=new RegExp('\\br\\$\\s*'+re.source+'\\b','i').exec(t))){const r=(t.slice(0,m.index)+' '+t.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim();if(r){v=m[1];t=r}}
 }
 t=t.replace(/\s+(em|no|na|por|de|valor)\s*$/i,'').trim()||nl.t;
 return{t,v,d:nl.d,tg:normTags(tgs.join(', '))}}
function bal(a){let b=+a.ini||0;S.fin.tx.forEach(t=>{if(t.d>T)return;const ac=accId(t),v=+t.v||0;if(t.k==='in'&&ac===a.id)b+=v;else if(t.k==='out'&&ac===a.id)b-=v;else if(t.k==='tr'){if(ac===a.id)b-=v;if(t.to===a.id)b+=v}});return b}
function sumAbated(list){
 const by={};let inc=0,out=0;
 list.forEach(t=>{const v=+t.v||0;if(isIncome(t))inc+=v;else if(isExpense(t)){const c=t.cat||'Outros';out+=v;by[c]=(by[c]||0)+v}});
 list.forEach(t=>{if(t.k==='in'&&t.rb){const c=t.rcat||'Outros',ab=Math.min(by[c]||0,t.v);if(ab>0){by[c]=r2(by[c]-ab);if(by[c]<=0)delete by[c];out=r2(out-ab);inc=r2(inc-ab)}}});
 return{inc,out,by,...investmentTotals(list)};
}
const financeMonthDate=(offset=S.fmo)=>new Date(today.getFullYear(),today.getMonth()+offset,1);
function monthTransactions(period,account=S.fac){
 return finInit().tx.filter(t=>t.d.slice(0,7)===period&&(!account||(t.ac||!isInvestment(t))&&accId(t)===account||t.to===account))
  .sort((a,b)=>a.d===b.d?0:a.d<b.d?1:-1);
}
function finMonth(o,all,account=S.fac){
 const f=financeMonthDate(o??S.fmo),p=ds(f).slice(0,7),tx=monthTransactions(p,all?'':account);
 return{f,p,tx,...sumAbated(tx)};
}
function series(n,base,all){const a=[];for(let i=n-1;i>=0;i--){const m=finMonth(base-i,all);a.push({f:m.f,inc:m.inc,out:m.out})}return a}
const cwid=w=>innerWidth>860?Math.round(w*1.5):w;
function barsSvg(a){
 const W=520,H=230,L=44,R=8,T0=12,B=30,pw=W-L-R,ph=H-T0-B,bals=a.map(x=>x.inc-x.out),hi=Math.max(1,...a.map(x=>Math.max(x.inc,x.out)),...bals),lo=Math.min(0,...bals),y=v=>T0+ph*(hi-v)/((hi-lo)||1),gw=pw/a.length,bw=Math.min(26,gw*.28);
 let g='';for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4;g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${K(v)}</text>`}
 const bar=(x,v,c,t)=>`<rect x="${x}" y="${Math.min(y(v),y(0))}" width="${bw}" height="${Math.max(1,Math.abs(y(0)-y(v)))}" rx="3" fill="${c}"><title>${t}</title></rect>`;
 const bars=a.map((x,i)=>{const cx=L+gw*(i+.5),mn=MES[x.f.getMonth()];return bar(cx-bw-2,x.inc,'var(--s1)',mn+': receitas '+BRL(x.inc))+bar(cx+2,x.out,'var(--s2)',mn+': despesas '+BRL(x.out))+`<text x="${cx}" y="${H-10}" text-anchor="middle">${mn}</text>`}).join('');
 const pts=a.map((x,i)=>[L+gw*(i+.5),y(x.inc-x.out),x.fut]);
 return `<svg class="fs" viewBox="0 0 ${W} ${H}" role="img" aria-label="Receitas, despesas e saldo por mês: ${a.map(x=>MES[x.f.getMonth()]+' receitas '+BRL(x.inc)+', despesas '+BRL(x.out)).join('; ')}">${g}${bars}<polyline points="${pts.filter(p=>!p[2]).map(p=>p[0]+','+p[1]).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2.5"/>${pts.map((p,i)=>p[2]?'':`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--s1d)"><title>Saldo ${BRL(bals[i])}</title></circle>`).join('')}</svg>`}
function monthlyCommitments(month,account=S.fac){
 const F=finInit(),year=month.getFullYear(),m=month.getMonth(),period=ds(month).slice(0,7),last=dimOf(year,m);
 const date=day=>ds(new Date(year,m,Math.min(+day||1,last))),isScoped=ac=>!account||ac===account;
 const existing=new Set(F.tx.map(t=>t.id)),recurrences=new Set(F.rec.map(r=>r.id)),rows=[];
 for(const t of F.tx){
  if(t.k==='out'&&t.d>T&&t.d.slice(0,7)===period&&isScoped(accId(t))){
   rows.push({id:t.id,d:t.d,t:t.t,v:t.v,cat:isInvestment(t)?'':t.cat||'Outros',ac:accId(t),kind:isInvestment(t)?'Aporte agendado':t.pc?'Parcela':t.rc?'Recorrência':'Despesa agendada',action:'finance-review-open'});
  }
 }
 for(const r of F.rec){
  const d=date(r.day),ac=r.ac||F.acc[0].id;
  if(r.k==='out'&&d>T&&isScoped(ac)&&recurringAllowed(r,d)&&!existing.has(recurringId(r,d))){
   rows.push({id:r.id,d,t:r.t,v:r.v,cat:r.cat||'Outros',ac,kind:'Recorrência',action:'att-open',target:'sub'});
  }
 }
 for(const b of F.bills){
  const d=date(b.day);
  if(d>=T&&isScoped(b.ac)&&billInRange(b,d)&&!recurrences.has(b.rec)){
   rows.push({id:b.id,d,t:b.n,v:b.v,cat:b.cat||'',ac:b.ac,kind:'Conta fixa',action:'att-open',target:'bill'});
  }
 }
 return rows.sort((a,b)=>a.d.localeCompare(b.d));
}
function commitmentLink(row,label){
 return `<button class="pill" data-a="${row.action}" data-id="${esc(row.id)}" ${row.target?'data-kind="'+row.target+'"':''}>${esc(label)}</button>`;
}
function commitmentsPanel(){
 const months=[0,1,2].map(i=>new Date(today.getFullYear(),today.getMonth()+i,1));
 return `<section class="panel wide" id="finance-commitments"><h2>Compromissos dos próximos meses</h2>
 <p class="empty">Despesas a partir de hoje, pelo mês do lançamento ou vencimento cadastrado. Compras no cartão entram pela data da parcela.</p>
 ${months.map(month=>{
  const rows=monthlyCommitments(month),total=r2(rows.reduce((n,r)=>n+r.v,0)),unlinked=rows.filter(r=>!r.ac).length,byKind={};
  rows.forEach(r=>{byKind[r.kind]=r2((byKind[r.kind]||0)+r.v)});
  return `<details class="fin-item-details" id="commitments-${ds(month).slice(0,7)}"><summary>${MES[month.getMonth()]} de ${month.getFullYear()} · ${BRL(total)}${unlinked?' · '+unlinked+' sem conta vinculada':''}</summary>
  ${rows.length?`<p class="empty">${Object.entries(byKind).map(([kind,value])=>esc(kind)+': '+BRL(value)).join(' · ')}</p>`:''}${rows.map(r=>`<div class="item"><div class="t"><strong>${esc(r.t)}</strong><small>${datePt(r.d)} · ${r.kind} · ${r.ac?esc(accName(r.ac)):'Sem conta de pagamento'}</small></div><strong>${BRL(r.v)}</strong>${commitmentLink(r,'Conferir')}</div>`).join('')||'<p class="empty">Sem compromissos cadastrados.</p>'}</details>`;
 }).join('')}</section>`;
}
function budgetSplit(month){
 const actual=sumAbated(month.tx.filter(t=>t.d<=T)).by,scheduled={};
 for(const row of monthlyCommitments(month.f))if(row.cat)scheduled[row.cat]=r2((scheduled[row.cat]||0)+row.v);
 return {actual,scheduled};
}
function budgetBatchPlan(F,month,changes){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!changes||!Object.keys(changes).length)throw Error('Informe um mês e ao menos um limite.');
 const before=budgetsAt(month,F),after={...before},rows=[];
 for(const [cat,value] of Object.entries(changes)){if(!FC.includes(cat)||!Number.isSafeInteger(Math.round(value*100))||!Number.isFinite(value)||value<=0)throw Error('Confira as categorias e os valores.');const amount=Math.round(value*100)/100;if(amount<=0)throw Error('Informe valores de pelo menos um centavo.');rows.push({cat,before:before[cat]??null,after:amount});after[cat]=amount}
 const total=obj=>{let cents=0;for(const value of Object.values(obj)){const part=Math.round(Number(value)*100);if(!Number.isSafeInteger(part)||!Number.isSafeInteger(cents+part))throw Error('O total dos limites está fora do intervalo permitido.');cents+=part}return cents/100};
 return {month,rows,beforeTotal:total(before),afterTotal:total(after),signature:JSON.stringify([F.bud,F.budHist||{}])};
}
function budgetBatchForm(month){return `<details id="budget-batch"><summary>Comparar alterações de limites</summary><p class="empty">Preencha apenas categorias que deseja alterar. A prévia mostra o total de todos os limites e preserva meses anteriores.</p><form data-budget-batch><label class="lb">Válido a partir de<input class="in" type="month" name="month" value="${esc(month)}" required></label><div class="bar">${FC.map(c=>`<label class="lb">${esc(c)}<input class="in" data-budget-category="${esc(c)}" data-fin-private inputmode="decimal" placeholder="Manter atual"></label>`).join('')}</div><button type="submit" class="pill">Revisar alterações</button><div data-budget-batch-preview aria-live="polite"></div><button type="button" class="pill dark" data-budget-batch-apply hidden>Aplicar alterações</button></form><details><summary>Histórico de limites</summary>${Object.entries(finInit().budHist||{}).flatMap(([cat,history])=>Object.entries(history).sort(([a],[b])=>b.localeCompare(a)).map(([date,value])=>`<div class="item"><div class="t">${esc(cat)} · ${esc(date)}</div><strong>${value===null?'Limite removido':BRL(value)}</strong></div>`)).join('')||'<p class="empty">Nenhuma alteração de limite registrada.</p>'}</details></details>`}
const budgetBatchPreviews=new WeakMap();
function budgetBatchRead(form){const values={};for(const input of form.querySelectorAll('[data-budget-category]')){const raw=input.value.trim();if(!raw)continue;const value=num(raw);if(!Number.isFinite(value)||value<=0)throw Error('Confira os valores preenchidos.');values[input.dataset.budgetCategory]=value}return {month:form.elements.month.value,values}}
function budgetBatchPreview(form){
 const out=form.querySelector('[data-budget-batch-preview]'),apply=form.querySelector('[data-budget-batch-apply]');
 try{const owner=stateStorageOwner();if(!owner)throw Error('Os dados locais ou a conta mudaram. Reabra o Meu Hub.');const input=budgetBatchRead(form),plan=budgetBatchPlan(finInit(),input.month,input.values);budgetBatchPreviews.set(form,{owner,plan,input:JSON.stringify(input),snapshot:pickJSON()});out.innerHTML=`<p>Válido a partir de ${esc(plan.month)} · Total anterior ${BRL(plan.beforeTotal)} → novo total ${BRL(plan.afterTotal)}.</p>${plan.rows.map(r=>`<div class="item"><div class="t">${esc(r.cat)}</div><span>${r.before===null?'Sem limite':BRL(r.before)} → ${BRL(r.after)}</span></div>`).join('')}`;apply.hidden=false}
 catch(e){budgetBatchPreviews.delete(form);apply.hidden=true;out.textContent=e.message||'Não foi possível preparar a prévia.'}
}
document.addEventListener('submit',e=>{const form=e.target;if(!form?.matches?.('[data-budget-batch]'))return;e.preventDefault();e.stopImmediatePropagation();budgetBatchPreview(form)},true);
document.addEventListener('input',e=>{const form=e.target.form;if(!form?.matches?.('[data-budget-batch]'))return;budgetBatchPreviews.delete(form);form.querySelector('[data-budget-batch-apply]').hidden=true;form.querySelector('[data-budget-batch-preview]').textContent='Os campos mudaram. Gere uma nova prévia.'});
document.addEventListener('click',e=>{
 const suggest=e.target.closest?.('[data-a="budsuggest"]');
 if(suggest){e.preventDefault();e.stopImmediatePropagation();const s=budgetSuggestions(),container=document.getElementById('budget-batch');if(!s||!Object.keys(s.by).length||!container){toast('Sem histórico de despesas suficiente para sugerir orçamentos');return}const form=container.querySelector('form');container.open=true;form.elements.month.value=s.curP;for(const input of form.querySelectorAll('[data-budget-category]'))input.value=s.by[input.dataset.budgetCategory]||'';budgetBatchPreview(form);form.querySelector('[data-budget-batch-preview]')?.scrollIntoView({block:'center'});return}
 const button=e.target.closest?.('[data-budget-batch-apply]');if(!button)return;e.preventDefault();e.stopImmediatePropagation();const form=button.form,p=budgetBatchPreviews.get(form),out=form.querySelector('[data-budget-batch-preview]');let input;
 try{input=budgetBatchRead(form)}catch(e){input=null}
 if(!p||!input||p.owner!==stateStorageOwner()||p.input!==JSON.stringify(input)||p.snapshot!==pickJSON()||p.plan.signature!==JSON.stringify([finInit().bud,finInit().budHist||{}])){budgetBatchPreviews.delete(form);button.hidden=true;out.textContent='Os dados ou a seleção mudaram. Gere uma nova prévia.';return}
 const F=finInit(),previous=F.budHist,history=S.history;F.budHist=JSON.parse(JSON.stringify(F.budHist||{}));for(const row of p.plan.rows)(F.budHist[row.cat]||(F.budHist[row.cat]={}))[p.plan.month]=row.after;
 if(!save()){F.budHist=previous;S.history=history;out.textContent='Não foi possível salvar. Confira o espaço e tente novamente.';return}
 budgetBatchPreviews.delete(form);render({save:false});toast('Limites atualizados a partir de '+p.plan.month+'.');
},true);
function budgetDailyReference(limit,spent,scheduled,days){return days>0?r2(Math.max(0,limit-spent-scheduled)/days):null}
function goalDeadlineSummary(goal,saved){
 if(!goal.targetDate)return '';
 const date=goal.targetDate,months=(+date.slice(0,4)-today.getFullYear())*12+(+date.slice(5,7)-1-today.getMonth())+1,remaining=Math.max(0,r2(goal.target-saved));
 const account=finInit().acc.find(a=>a.id===goal.targetAccount&&a.ty!=='card');
 return `<small style="display:block">Até ${datePt(date)} · ${account?'Referência: '+esc(account.n):goal.targetAccount?'Conta de referência indisponível':'Sem conta de referência'} · ${date<T&&remaining>0?'data ultrapassada':remaining===0?'valor alcançado':BRL(remaining/Math.max(1,months))+' por mês, incluindo o mês atual'}. Estimativa; nenhum lançamento é criado.</small>`;
}
function goalDeadlineEdit(goal,F){return `<details><summary>Editar data e conta de referência</summary><form class="bar" data-goal-target-edit="${esc(goal.id)}"><label class="lb">Data desejada<input class="in" type="date" name="targetDate" value="${esc(goal.targetDate||'')}"></label><label class="lb">Conta de referência<select class="in" name="targetAccount"><option value="">Sem conta</option>${goal.targetAccount&&!F.acc.some(a=>a.id===goal.targetAccount&&a.ty!=='card')?`<option value="${esc(goal.targetAccount)}" selected>Conta indisponível — escolha outra</option>`:''}${F.acc.filter(a=>a.ty!=='card').map(a=>`<option value="${esc(a.id)}" ${a.id===goal.targetAccount?'selected':''}>${esc(a.n)}</option>`).join('')}</select></label><button class="pill">Salvar referência</button></form></details>`}
function budgetWeeklyReference(limit,spent,scheduled,days){return days>0?r2(Math.max(0,limit-spent-scheduled)*Math.min(days,7)/days):null}
function gauge(c,spent,lim,exp,scheduled=0){
 const p=lim?spent/lim:0,col=p>=1?'var(--neg)':p>exp+.0001?'var(--yellow)':'var(--green)',ex=Math.min(1,Math.max(0,exp)),cx=Math.cos(Math.PI*ex),sx=Math.sin(Math.PI*ex);
 const remaining=r2(lim-spent),projected=r2(remaining-scheduled),st=p>1?'Limite excedido':p===1?'Limite atingido':p>exp?'Acima do ritmo':'Dentro do ritmo',days=dimOf(today.getFullYear(),today.getMonth())-today.getDate()+1,daily=S.fmo===0?budgetDailyReference(lim,spent,scheduled,days):null,weekly=daily===null?null:budgetWeeklyReference(lim,spent,scheduled,days);
 return `<div><svg viewBox="0 0 100 60" style="width:100%;max-width:190px" role="img" aria-label="${esc(c)}: ${Math.round(p*100)}% do orçamento"><path d="M10 50A40 40 0 0 1 90 50" pathLength="100" fill="none" stroke="var(--panel)" stroke-width="9"/><path d="M10 50A40 40 0 0 1 90 50" pathLength="100" fill="none" stroke="${col}" stroke-width="9" stroke-dasharray="${Math.min(1,p)*100} 100"/><line x1="${50-33*cx}" y1="${50-33*sx}" x2="${50-47*cx}" y2="${50-47*sx}" stroke="var(--ink)" stroke-width="2"/><text x="50" y="49" text-anchor="middle" style="font-size:14px;font-weight:600;fill:var(--ink)">${Math.round(p*100)}%</text></svg><strong>${esc(c)}</strong><small style="display:block;color:var(--mute)">${BRL(spent)} gastos de ${BRL(lim)}</small><small class="${remaining<0?'neg':'pos'}">${remaining<0?'Excedeu em':'Restam'} ${BRL(Math.abs(remaining))}</small><small style="display:block;color:var(--mute)">ritmo esperado: ${BRL(lim*exp)}</small><small style="display:block">Agendado: ${BRL(scheduled)}</small><small class="${projected<0?'neg':'pos'}">${projected<0?'Excesso previsto:':'Restaria:'} ${BRL(Math.abs(projected))}</small>${daily!==null?`<small style="display:block">Referência para os ${days} dias restantes: ${BRL(daily)}/dia, após agendados. Gastos podem variar.</small><details><summary>Referência semanal</summary><small>Até ${BRL(weekly)} nos próximos ${Math.min(days,7)} dias, após agendados, distribuindo ${BRL(Math.max(0,projected))} pelos ${days} dias restantes. É uma referência, não uma previsão: gastos podem ser irregulares.</small></details>`:``}<span class="chip ${p>=1?'c-p':p>exp?'c-y':'c-g'}" style="margin:var(--space-1) 0 0">${st}</span><button class="x" data-a="delbud" data-id="${esc(c)}" aria-label="Remover orçamento">×</button></div>`}
const catOpts=sel=>`<option value="">Categoria automática</option>${FC.map(c=>`<option ${sel===c?'selected':''}>${c}</option>`).join('')}`;
const accOpts=sel=>S.fin.acc.map(a=>`<option value="${a.id}" ${sel===a.id?'selected':''}>${esc(a.n)}</option>`).join('');
function financeTemplates(){
 const stored=readLocalDraft(localDraftKey('finance-templates'));
 return Array.isArray(stored)?stored.filter(t=>t&&typeof t.id==='string'&&typeof t.name==='string'):[];
}
function templateAccounts(selected=''){
 return finInit().acc.filter(a=>a.ty!=='card').map(a=>`<option value="${esc(a.id)}" ${a.id===selected?'selected':''}>${esc(a.n)}</option>`).join('');
}
function financeTemplatePanel(){
 const entries=financeTemplates(),goals=finInit().goals;
 return `<details id="finance-templates"><summary>Modelos de movimentação</summary>
 ${entries.map(t=>`<div class="item"><button class="pill" data-a="finance-template-use" data-id="${esc(t.id)}">${esc(t.name)}</button><button class="x" data-a="finance-template-remove" data-id="${esc(t.id)}" aria-label="Excluir modelo ${esc(t.name)}">×</button></div>`).join('')}
 <details><summary>Criar modelo</summary><form class="bar" id="finance-template-form">
 <label class="lb">Nome<input class="in" name="name" maxlength="80" required></label>
 <label class="lb">Tipo<select class="in" name="kind"><option value="invest">Aporte</option><option value="transfer">Transferência</option></select></label>
 <label class="lb">Origem<select class="in" name="from">${templateAccounts()}</select></label>
 <label class="lb">Destino<select class="in" name="to"><option value="">Fora das contas cadastradas</option>${templateAccounts()}</select></label>
 <label class="lb">Meta do aporte<select class="in" name="goal"><option value="">Sem meta</option><option value="reserve">Reserva de emergência</option>${goals.filter(g=>!g.res).map(g=>`<option value="${esc(g.id)}">${esc(g.n)}</option>`).join('')}</select></label>
 <button class="pill">Salvar modelo</button></form><p class="empty">Os modelos são guardados neste aparelho. O valor e a data são preenchidos a cada lançamento.</p></details></details>`;
}
function validateFinanceTemplate(t){
 const F=finInit(),valid=id=>F.acc.some(a=>a.id===id&&a.ty!=='card');
 return ['invest','transfer'].includes(t.kind)&&valid(t.from)&&(!t.to||valid(t.to))&&
  (t.kind==='transfer'?!!t.to&&t.from!==t.to:!t.goal||t.goal==='reserve'||F.goals.some(g=>g.id===t.goal));
}
function updateFinanceTemplate(id,values){
 const list=financeTemplates(),key=localDraftKey('finance-templates');
 if(values){
  const entry={id:uid(),name:values.name.trim(),kind:values.kind,from:values.from,to:values.to,goal:values.kind==='invest'?values.goal:''};
  if(!entry.name||entry.name.length>80||!validateFinanceTemplate(entry)){
   toast('Confira o nome e as contas do modelo. Para transferir, escolha duas contas diferentes.');return 'stop';
  }
  list.push(entry);
 }
 if(!writeLocalDraft(key,values?list:list.filter(x=>x.id!==id)))toast('O modelo só ficará disponível enquanto esta página estiver aberta.');
}
function useFinanceTemplate(id){
 const t=financeTemplates().find(x=>x.id===id);
 if(!t||!validateFinanceTemplate(t)){toast('Uma conta ou meta do modelo foi removida. Crie um novo modelo.');return}
 const capture=document.querySelector('#tx-new');
 if(!capture)return;
 capture.open=true;
 const investment=t.kind==='invest';
 const form=capture.querySelector(investment?'[data-fin-invest-move]':'#ffin');
 if(!form)return;
 if(investment){
  form.closest('details').open=true;
  form.elements.op.value='aporte';
  const reserve=finInit().goals.find(g=>g.res);
  form.elements.goal.value=t.goal==='reserve'&&reserve?reserve.id:t.goal;
  form.elements.account.value=t.from;
  form.elements.position.value=t.to;
  form.elements.covered.checked=false;
 }else{
  form.className='bar ktr advo';
  form.elements.k.value='tr';
  form.elements.ac.value=t.from;
  form.elements.to.value=t.to;
  form.querySelector('[name=invoice]')?.remove();
  trValid(form);
 }
 form.elements.t.value=t.name;
 form.elements.v.value='';
 dtSet(form.elements.d,T);
 form.elements.v.focus();
}
function commitmentCalendar(account,expenses){
 const id=account?.id||'',end=ds(add(today,30));
 const transfers=finInit().tx.filter(t=>t.d>T&&t.d<=end&&t.investOp==='aporte'&&['tr','iv'].includes(t.k))
  .map(t=>({d:t.d,t:t.t,v:t.v,k:'investment',txid:t.id,ac:t.ac,to:t.to,account:accName(t.ac)}));
 const scoped=expenses.concat(transfers).filter(e=>!id||e.ac===id||e.to===id).sort((a,b)=>a.d.localeCompare(b.d));
 const weeks=new Map();
 for(const e of scoped){
  const date=new Date(e.d+'T12:00:00');
  const monday=ds(add(date,-((date.getDay()+6)%7)));
  if(!weeks.has(monday))weeks.set(monday,[]);
  weeks.get(monday).push(e);
 }
 const total=events=>events.reduce((sum,e)=>sum+centsOf(e.v),0)/100;
 const peak=[...weeks].sort((a,b)=>total(b[1])-total(a[1]))[0]?.[0];
 return `<details id="commitment-calendar"><summary>Calendário de compromissos</summary>
 <p class="empty">Hoje e próximos 30 dias · ${account?esc(account.n):'Todas as contas e cartões'}.</p>
 ${[...weeks].map(([monday,events])=>`<details ${monday===peak?'open':''}><summary>${fmt(monday)} a ${fmt(ds(add(new Date(monday+'T12:00:00'),6)))} · ${BRL(total(events))}${monday===peak?' · maior total previsto':''}</summary>
 ${events.map(overviewDueRow).join('')}</details>`).join('')||'<p>Nenhum compromisso neste período.</p>'}</details>`;
}
function nextFixedDate(day,from=T){
 const [year,month]=from.split('-').map(Number);
 const thisMonth=ds(new Date(year,month-1,Math.min(+day||1,dimOf(year,month-1))));
 if(thisMonth>=from)return thisMonth;
 const next=new Date(year,month,1);
 return ds(new Date(next.getFullYear(),next.getMonth(),Math.min(+day||1,dimOf(next.getFullYear(),next.getMonth()))));
}
function billInRange(b,d){return (!b.ini||d>=b.ini)&&(!b.end||d<=b.end)}
function nextBillDate(b){return nextFixedDate(b.day,b.ini&&b.ini>T?b.ini:T)}
function billSchedule(b){
 const next=nextBillDate(b);
 return [billInRange(b,next)?'Próximo vencimento: '+fmt(next):'Sem próximo vencimento',b.end?'Repete até '+datePt(b.end):''].filter(Boolean).join(' · ');
}
function datePt(d){return d.split('-').reverse().join('/')}
function repeatUntilField(end='',locked=false){
 return `<label class="lb">Repetir até<input class="in" type="date" name="end" value="${esc(end)}" ${locked?'disabled':''}><small>${locked?'Prazo definido na recorrência.':'Em branco: sem data de término.'}</small></label>`;
}
function finClearPanel(){
 const F=finInit(),hasTx=F.tx.length>0||F.acc.some(a=>(+a.ini||0)!==0);
 const hasAny=hasTx||F.acc.length>1||(F.acc[0]&&(F.acc[0].n!=='Conta principal'||F.acc[0].ty!=='cc'))||F.rec.length>0||F.rules.length>0||Object.keys(F.bud||{}).length>0||Object.keys(F.budHist||{}).length>0||F.goals.length>0||F.prules.length>0||F.split.length>0||F.bills.length>0||!!F.primary||((F.inv?.assets?.length||0)>0)||((F.inv?.divs?.length||0)>0);
 const pastYears={};const curY=today.getFullYear();(F.tx||[]).forEach(t=>{const y=+(t.d||'').slice(0,4);if(Number.isInteger(y)&&y>1900&&y<curY&&!(F.archives||[]).some(a=>a.year===y))pastYears[y]=(pastYears[y]||0)+1});
 const archHtml=(Object.keys(pastYears).length||(F.archives||[]).length)?`<div style="margin-top:var(--space-3);padding-top:var(--space-2);border-top:1px solid var(--line)"><h3 style="margin:0 0 var(--space-1)">Arquivamento anual</h3><p class="empty" style="padding:0 0 var(--space-2)">Consolida lançamentos de anos encerrados no saldo inicial das contas e guarda o histórico no IndexedDB/nuvem.</p><div class="bar">${Object.keys(pastYears).sort().reverse().map(y=>`<button class="pill" data-a="fin-archive" data-id="${y}">Arquivar ${y} (${pastYears[y]})</button>`).join('')}${(F.archives||[]).map(a=>`<button class="pill" data-a="fin-unarchive" data-id="${a.year}">Restaurar ${a.year} (${a.count})</button>`).join('')}</div></div>`:'';
 return `<div class="panel" data-fin-tools style="margin-top:var(--space-3)"><h2>Limpar dados das Finanças</h2><p class="empty" style="padding:0 0 var(--space-2)">Uma versão automática é salva em Backup antes de limpar, e você pode desfazer com Ctrl+Z logo em seguida.</p><div class="bar"><button class="pill${FCLEAR==='tx'?' dark':''}" data-a="fincleartx" ${hasTx?'':'disabled'}>${FCLEAR==='tx'?'Confirmar: limpar lançamentos':'Limpar lançamentos'}</button><button class="pill${FCLEAR==='all'?' dark':''}" data-a="finclearall" ${hasAny?'':'disabled'}>${FCLEAR==='all'?'Confirmar: zerar todas as Finanças':'Zerar todas as Finanças'}</button>${FCLEAR?'<button class="pill" data-a="finclearcancel">Cancelar</button>':''}</div>${archHtml}</div>`;
}
function filteredTx(tx){
 const q=norm(FQ.trim()),kd=S.fkd||'',fc=S.fcat||'';
 return tx.filter(t=>(!ANALYSIS_CUT||t.d<=ANALYSIS_CUT)&&(!FTAG||tagsU(t).includes(FTAG))&&(!FRECON||(FRECON==='checked'?!!t.checked:!t.checked))&&(!kd||(kd==='iv'?isInvestment(t):!isInvestment(t)&&t.k===kd))&&(!fc||(ANALYSIS_CUT?(t.k==='out'&&(t.cat||'Outros')===fc)||(t.k==='in'&&t.rb&&(t.rcat||'Outros')===fc):t.cat===fc))&&(!q||norm(t.t).includes(q)||norm(t.cat).includes(q)||norm(t.sub).includes(q)||norm(t.tg).includes(q)||norm(t.pj).includes(q)||norm(accName(accId(t))).includes(q)||fmt(t.d).includes(q)||String(t.v).includes(q)||String(t.v).replace('.',',').includes(q)));
}
function txListHtml(tx){
 const q=norm(FQ.trim()),kd=S.fkd||'',fc=S.fcat||'',hasF=!!(q||kd||fc||FRECON||FTAG||S.fac);
 const L=filteredTx(tx);
 let stxt='';
 if(hasF&&L.length){
  const sum=L.reduce((s,t)=>s+(t.k==='in'?t.v:t.k==='out'?-t.v:0),0),allOut=L.every(t=>t.k==='out'),allIn=L.every(t=>t.k==='in');
  const parts=investmentTotals(L);
  stxt=kd==='iv'?`Aportes ${BRL(parts.aporte)} · Resgates ${BRL(parts.resgate)} · Rendimentos ${BRL(parts.rendimento)}`:ANALYSIS_CUT&&fc?`Despesas líquidas: <strong>${BRL(sumAbated(L).out)}</strong>`:allOut?'Total: <strong>'+BRL(L.reduce((s,t)=>s+t.v,0))+'</strong>':allIn?'Total: <strong class="pos">+ '+BRL(L.reduce((s,t)=>s+t.v,0))+'</strong>':L.length?'Saldo filtrado: <strong class="'+(sum<0?'neg':'pos')+'">'+BRL(sum)+'</strong>':'';
 }
 const bulkHtml=L.length?`<details data-tx-bulk style="margin-top:var(--space-2)"><summary class="pill" style="display:inline-block;cursor:pointer">Edição em lote (${L.length} ${L.length===1?'lançamento listado':'lançamentos listados'})</summary><form class="bar" id="ftxbulk" style="margin-top:var(--space-2)"><select class="in" name="cat" aria-label="Nova categoria em lote"><option value="">Manter categoria</option>${FC.map(c=>`<option value="${c}">${c}</option>`).join('')}</select><input class="in" name="sub" list="subl" placeholder="Nova subcategoria (opcional)" aria-label="Nova subcategoria em lote"><input class="in" name="tg" list="alltags" placeholder="Adicionar etiqueta (opcional)" aria-label="Adicionar etiqueta em lote"><select class="in" name="ac" aria-label="Nova conta em lote"><option value="">Manter conta</option>${accOpts('')}</select><label><input type="checkbox" name="createRules" value="1"> Criar regras para as descrições</label><button class="pill dark" data-tx-bulk-submit data-label="Aplicar aos ${L.length} listados">Aplicar aos ${L.length} listados</button><button type="button" class="pill${TXBULKDEL?' dark':''}" data-a="txbulkdel">${TXBULKDEL?'Confirmar: excluir os '+L.length+' listados':'Excluir os '+L.length+' listados'}</button>${TXBULKDEL?'<button type="button" class="pill" data-a="txbulkcancel">Cancelar</button>':''}<div data-reserve-review tabindex="-1"></div></form></details>`:'';
 return (hasF?`<p class="empty" style="padding:0 0 var(--space-2)">Mostrando <strong>${L.length}</strong> de ${tx.length} lançamentos${stxt?' · '+stxt:''}${ANALYSIS_CUT?' · realizados até '+fmt(ANALYSIS_CUT):''}. <button class="pill" data-a="fclr">Limpar filtros</button></p>`:'')
 +(L.length?txTable(L.slice(0,pgN(FLK(),80))):hasF?emp('fin','Nenhum lançamento combina com os filtros aplicados.','Limpar filtros','data-a="fclr"'):'<p class="empty">Nenhum lançamento neste mês. Use Novo lançamento para começar.</p>')
 +pgMore(FLK(),L.length,80)+bulkHtml}
function txTable(rows){
 const days=new Map();
 for(const t of rows){
  if(!days.has(t.d))days.set(t.d,[]);
  days.get(t.d).push(t);
 }
 return `<table class="tx-table" aria-label="Extrato" role="table">
 <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Data</th><th scope="col" role="columnheader">Descrição</th><th scope="col" role="columnheader">Categoria</th><th scope="col" role="columnheader">Conta</th><th scope="col" role="columnheader">Valor</th><th scope="col" role="columnheader">Conferido</th><th scope="col" role="columnheader">Ações</th></tr></thead>
 ${[...days].map(([date,items])=>`<tbody role="rowgroup"><tr class="tx-day" role="row"><th colspan="7" scope="rowgroup">${fmt(date)}</th></tr>${items.map(t=>`<tr class="tx-row" role="row" data-tx-row="${esc(t.id)}">
  <td class="tx-date" role="cell"><time datetime="${esc(t.d)}">${fmt(t.d)}</time></td>
  <td class="tx-description" role="cell"><button class="tx-open" data-a="edtx" data-id="${esc(t.id)}" aria-label="Abrir detalhes de ${esc(t.t)}" ${FED===t.id?'aria-current="true"':''}>${esc(t.t)}</button>
  ${t.d>T||t.pc||t.rc||t.rb?`<small>${[t.d>T?'Agendado':'',t.pc?'Parcela '+t.pc.i+'/'+t.pc.n:'',t.rc?'Recorrente':'',t.rb?'Estorno de '+(t.rcat||'Outros'):''].filter(Boolean).map(esc).join(' · ')}</small>`:''}
  ${t.pj?`<small>${esc(t.pj)}</small>`:''}${tagChips(t)}</td>
  <td class="tx-category" role="cell">${esc(isInvestment(t)?INVEST_LABELS[t.investOp]+' · '+t.cat:t.k==='tr'?'Transferência':t.cat||'Sem categoria')}${t.sub?' · '+esc(t.sub):''}</td>
  <td class="tx-account" role="cell">${esc(accName(accId(t)))}${t.k==='tr'?' → '+esc(accName(t.to)):''}</td>
  <td class="tx-amount" role="cell"><strong class="${t.k==='in'?'pos':t.k==='out'?'neg':''}">${t.k==='in'?'+':t.k==='out'?'−':''} ${BRL(t.v)}</strong></td>
  <td class="tx-checked" role="cell"><label><input type="checkbox" data-tx-checked="${esc(t.id)}" ${t.checked?'checked':''} aria-label="Conferido no banco: ${esc(t.t)}"><span>Conferido</span></label></td>
  <td class="tx-actions" role="cell"><button class="pill tx-delete" data-a="deltx" data-id="${esc(t.id)}" aria-label="Excluir lançamento ${esc(t.t)}">Excluir</button>${t.pc?`<button class="pill tx-delete" data-a="deltxg" data-id="${esc(t.pc.g)}" aria-label="Excluir todas as parcelas de ${esc(t.t)}">Excluir parcelas</button>`:''}</td>
 </tr>`).join('')}</tbody>`).join('')}</table>`;
}
function reserveAccountMovements(F,accounts){
 const goals=new Set(['reserve',...F.goals.filter(g=>g.res).map(g=>g.id)]);
 return investmentRows(F).filter(t=>isInvestment(t)&&accounts.has(t.investAccount)&&
  !t.investCovered&&goals.has(t.investGoal));
}
function reservedInAccounts(tracked,until=T){
 const balances=new Map();
 for(const t of tracked){
  if(t.d>until)continue;
  const sign=t.investOp==='resgate'?-1:1;
  balances.set(t.investAccount,(balances.get(t.investAccount)||0)+centsOf(t.v)*sign);
 }
 return [...balances.values()].reduce((total,cents)=>total+Math.max(0,cents),0)/100;
}
function trackedWealth(F,until=T){
 const accounts=new Set(F.acc.map(a=>a.id));
 const accountCents=F.acc.reduce((total,a)=>total+centsOf(a.ini),0);
 const cash=F.tx.reduce((total,t)=>t.d<=until?total+centsOf(cashDelta(t,accounts)):total,accountCents)/100;
 const positions=investmentRows(F).filter(t=>isInvestment(t)&&!t.investAccount&&!t.investCovered&&t.d<=until);
 const {aporte,resgate,rendimento}=investmentTotals(positions);
 const inv=F.inv;
 const assets=until===T&&inv?inv.assets.filter(a=>!accounts.has(a.accountId)).reduce((total,a)=>total+invValBrl(a,invUsd(inv)),0):0;
 return r2(cash+aporte-resgate+rendimento+assets);
}
function wealthComposition(F){
 const amount=type=>{const items=F.acc.filter(a=>(a.ty==='card')===type),ids=new Set(items.map(a=>a.id));return r2((items.reduce((n,a)=>n+centsOf(a.ini),0)+F.tx.reduce((n,t)=>t.d<=T?n+centsOf(cashDelta(t,ids)):n,0))/100)};
 const ids=new Set(F.acc.map(a=>a.id)),positions=investmentRows(F).filter(t=>isInvestment(t)&&!t.investAccount&&!t.investCovered&&t.d<=T),totals=investmentTotals(positions),inv=F.inv;
 return {accounts:amount(false),cards:amount(true),positions:r2(totals.aporte-totals.resgate+totals.rendimento),assets:r2(inv?inv.assets.filter(a=>!ids.has(a.accountId)).reduce((n,a)=>n+invValBrl(a,invUsd(inv)),0):0)};
}
function wealthPanel(F){
 const periods=[],lastArchived=Math.max(0,...F.archives.map(a=>+a.year||0));
 if(F.tx.some(t=>t.d<T)){
  const first=F.tx.map(t=>t.d).filter(d=>d<=T).sort()[0];
  for(let offset=-5;offset<0;offset++){
   const end=ds(add(financeMonthDate(offset+1),-1));
   if(end>=first&&+end.slice(0,4)>lastArchived)periods.push(end);
  }
 }
 const parts=wealthComposition(F);
 return `<section class="panel wide"><h2>Patrimônio registrado</h2><strong>${BRL(trackedWealth(F))}</strong>
 <p class="empty">Hoje · saldos das contas e dos cartões, posições externas registradas e ativos da carteira com cotação cadastrada. Vincule à conta de investimento os ativos que já fazem parte do saldo dela.</p>
 <details><summary>Como o patrimônio é composto</summary><p>Contas: ${BRL(parts.accounts)} · Cartões: ${BRL(parts.cards)} · Posições externas: ${BRL(parts.positions)} · Ativos fora das contas: ${BRL(parts.assets)}.</p><p>A reserva registrada dentro das contas já está incluída nos saldos. Ativos vinculados a uma conta cadastrada não são somados novamente.</p></details>
 ${periods.length?`<details><summary>Evolução dos saldos e posições registradas</summary><p class="empty">Histórico parcial. As cotações atuais da carteira entram somente no total de hoje.</p>
 ${periods.map(d=>`<div class="item"><span class="t">${datePt(d)}</span><strong>${BRL(trackedWealth(F,d))}</strong></div>`).join('')}</details>`:'<p class="empty">Sem cobertura suficiente para exibir os meses anteriores.</p>'}</section>`;
}
function financeOverviewBalance(F,account,f,inc,out,realIn,realOut,alerts,investments){
 const accounts=account?[account]:F.acc.filter(a=>a.ty!=='card'),balance=accounts.reduce((sum,a)=>sum+bal(a),0);
 const date=fmt(T)+' '+T.slice(0,4),period=MES[f.getMonth()]+' de '+f.getFullYear();
 const scope=account?esc(account.n):'Contas sem cartão';
 const reserved=reservedInAccounts(reserveAccountMovements(F,new Set(accounts.map(a=>a.id))));
 const available=r2(balance-reserved);
 const metrics=[['Entradas realizadas',realIn,'pos'],['Saídas realizadas',realOut,'neg'],['Resultado realizado',realIn-realOut,realIn>=realOut?'pos':'neg'],['Aportes',investments.aporte,''],['Resgates',investments.resgate,''],['Rendimentos',investments.rendimento,'']];
 return `<section class="panel finance-balance" aria-labelledby="finance-balance-title">
 <div class="finance-balance-main"><h2 id="finance-balance-title">${account?.ty==='card'?'Saldo do cartão':'Saldo atual'}</h2>
 <strong class="finance-balance-value ${balance<0?'neg':''}">${BRL(balance)}</strong><small>${scope} · ${date}</small>${account?.ty==='card'?'':`<small>Disponível ${BRL(available)}${reserved?' · Reserva na conta '+BRL(reserved):''}</small>`}</div>
 <div class="finance-balance-result"><h3>Resultado de ${esc(period)} <small>· ${account?scope:'Todas as contas e cartões'}</small></h3>
 <dl class="finance-metrics">${metrics.slice(0,3).map(([label,value,cl])=>`<div><dt>${label}</dt><dd class="${cl}">${BRL(value)}</dd></div>`).join('')}</dl>
 <dl class="finance-metrics finance-metrics-secondary" aria-label="Movimentações de investimentos">${metrics.slice(3).map(([label,value,cl])=>`<div><dt>${label}</dt><dd class="${cl}">${BRL(value)}</dd></div>`).join('')}</dl>
 <p class="finance-period-note">${S.fmo<0?'Até o fim do mês.':S.fmo>0?'O período ainda não começou.':'Até hoje no mês selecionado.'}
 ${inc!==realIn||out!==realOut?`O total inclui agendadas: ${BRL(inc)} em entradas e ${BRL(out)} em saídas.`:''}</p></div>
 ${alerts.length?`<div class="bar" role="alert"><strong>Atenção:</strong> ${alerts.map(([c,n])=>`<span class="chip ${n>=100?'c-p':'c-y'}">${esc(c)}: ${n}% do orçamento</span>`).join('')}</div>`:''}</section>`;
}
function overviewDueRow(e){
 const labels={investment:'Aporte agendado',sched:'Despesa agendada',bill:'Conta fixa',card:'Saldo da fatura a pagar',payment:'Pagamento de fatura agendado'};
 const link=e.txid?`data-a="finance-review-open" data-id="${esc(e.txid)}" data-keep-fin-scope`:
   e.rec||e.k==='bill'?`data-a="att-open" data-kind="${e.rec?'sub':'bill'}" data-id="${esc(e.rec||e.id)}"`:
   `data-a="overview-card" data-id="${esc(e.id)}" data-o="${e.o}"`;
  return `<div class="item"><div class="t"><button class="tx-open" ${link}>${esc(e.t)}</button>
   <small>${fmt(e.d)} · ${e.subscription?'Assinatura':labels[e.k]} · ${esc(e.account||'Conta não vinculada')}${e.installment?' · Parcela '+esc(e.installment):''}</small></div><strong>${BRL(e.v)}</strong></div>`;
}
function overviewDues(account){
 const list=dues(30,true).filter(e=>e.k!=='in'&&(!account||e.ac===account.id||e.to===account.id));
 return `<section class="panel finance-dues"><h2>Próximos vencimentos</h2>
 <p class="empty">Hoje e próximos 30 dias · ${account?esc(account.n):'Todas as contas e cartões'}.</p>
 ${list.slice(0,5).map(overviewDueRow).join('')||'<p>Nenhuma saída cadastrada para esse período.</p>'}
 ${list.length>5?`<details><summary>Ver mais ${list.length-5}</summary>${list.slice(5).map(overviewDueRow).join('')}</details>`:''}${commitmentCalendar(account,list)}</section>`;
}
function financeIssuesPanel(F,account){
 const accounts=new Set(F.acc.filter(a=>a.ty!=='card').map(a=>a.id)),items=[];
 const syncConflicts=(SY.conflicts||[]).filter(c=>Array.isArray(c.path)&&c.path[0]==='fin');
 const uncategorized=monthTransactions(ds(financeMonthDate()).slice(0,7),account?.id||'').filter(t=>t.k==='out'&&(!t.cat||t.cat==='Sem categoria'));
 if(uncategorized.length)items.push(`<div class="item"><div class="t">${uncategorized.length} ${uncategorized.length===1?'despesa sem categoria':'despesas sem categoria'} no mês<small>Elas podem dificultar a análise por categoria.</small></div><button class="pill" data-a="finance-review-open" data-id="${esc(uncategorized[0].id)}" data-keep-fin-scope>Conferir lançamento</button></div>`);
 if(syncConflicts.length)items.push(`<div class="item"><div class="t">${syncConflicts.length} ${syncConflicts.length===1?'conflito de sincronização em Finanças':'conflitos de sincronização em Finanças'}<small>Inclui conflitos de qualquer conta e de despesas compartilhadas. Confira as versões em Backup.</small></div><button class="pill" data-v="backup">Conferir conflitos</button></div>`);
 F.acc.filter(a=>a.ty!=='card'&&(!account||a.id===account.id)&&a.stmtDate&&Number.isFinite(a.stmtFin)).forEach(a=>{const c=statementComparison(F,a,a.stmtDate,a.stmtFin);if(c&&c.difference)items.push(`<div class="item"><div class="t">Diferença de saldo em ${esc(a.n)}<small>${datePt(a.stmtDate)} · ${BRL(c.difference)}</small></div><button class="pill" data-a="statement-return" data-statement-issue data-id="${esc(a.id)}">Conferir saldo</button></div>`)});
 F.bills.filter(b=>!accounts.has(b.ac)&&(!b.rec||!F.rec.some(r=>r.id===b.rec))&&billInRange(b,nextBillDate(b))).forEach(b=>items.push(`<div class="item"><div class="t">${esc(b.n)}<small>Conta fixa sem conta de pagamento</small></div><button class="pill" data-a="att-open" data-kind="bill" data-id="${esc(b.id)}">Vincular conta</button></div>`));
 dues(30,true).filter(e=>e.k==='card'&&(!account||e.id===account.id)).forEach(e=>items.push(overviewDueRow(e)));
 const duplicates=shoppingReviewGroups();if(duplicates.length)items.push(`<div class="item"><div class="t">${duplicates.length} ${duplicates.length===1?'grupo de possíveis compras duplicadas':'grupos de possíveis compras duplicadas'}</div><button class="pill" data-v="avisos">Conferir</button></div>`);
 const importProblems=(F.importHistory||[]).filter(batch=>!account||batch.account===account.id).reduce((n,batch)=>n+importBatchReview(batch,S).filter(row=>row.status==='missing-linked').length,0);
 if(importProblems)items.push(`<div class="item"><div class="t">${importProblems} ${importProblems===1?'lançamento importado removido tem vínculo posterior':'lançamentos importados removidos têm vínculos posteriores'}<small>Restaure o original para conferir o vínculo.</small></div><button class="pill" data-a="finance-import-history">Ver histórico</button></div>`);
 if(!items.length)return '';
 return `<section class="panel wide" data-finance-issues><h2>Para conferir</h2><p class="empty">Pendências de saldos, contas, faturas, importações e sincronização. Os valores não são somados aqui.${account?' Algumas pendências são gerais e aparecem mesmo com uma conta selecionada.':''}</p>${items.slice(0,5).join('')}${items.length>5?`<details><summary>Ver mais ${items.length-5}</summary>${items.slice(5).join('')}</details>`:''}</section>`;
}
function overviewCategories(tx){
 const {by,out}=sumAbated(tx),items=Object.entries(by).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,4);
 return `<section class="panel"><div class="top"><h2>Principais categorias</h2><button class="pill" data-a="overview-analysis">Ver análises</button></div>
 <p class="empty">Despesas realizadas no mês selecionado.</p>${items.map(([c,v])=>`<div class="item"><div class="t"><button class="tx-open" data-a="overview-category" data-id="${esc(c)}">${esc(c)}</button>${out>0?`<small>${Math.round(v/out*100)}% das despesas realizadas</small>`:''}</div><strong>${BRL(v)}</strong></div>`).join('')||'<p>Nenhuma despesa realizada neste mês.</p>'}</section>`;
}
function recentTxPanel(tx){
 const list=[...tx].sort((a,b)=>(b.d||'').localeCompare(a.d||'')).slice(0,6);
 return `<div class="panel"><div class="top" style="margin:0 0 var(--space-2)"><h2 style="margin:0">Últimos lançamentos</h2><button class="pill" data-a="overview-category">Ver todos</button></div>${list.map(t=>`<div class="item"><div class="t"><button class="tx-open" data-a="finance-review-open" data-id="${esc(t.id)}" data-keep-fin-scope>${esc(t.t)}</button><small>${fmt(t.d)}${t.cat?' · '+esc(t.cat):''} · ${esc(accName(accId(t)))}</small></div><strong class="${t.k==='in'?'pos':t.k==='out'?'neg':''}">${t.k==='in'?'+':t.k==='out'?'−':''}${BRL(t.v)}</strong></div>`).join('')||'<p class="empty">Nenhum lançamento neste mês ainda.</p>'}</div>`;
}
function financeReviewState(){
 const s=readLocalDraft(localDraftKey('finance-review'));
 return s&&typeof s==='object'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s.month)&&typeof s.account==='string'&&typeof s.cursor==='string'?s:null;
}
function financeReviewRows(state){const rows=state.start?finInit().tx.filter(t=>t.d>=state.start&&t.d<=(state.cutoff||T)&&(!state.account||(t.ac||!isInvestment(t))&&accId(t)===state.account||t.to===state.account)):monthTransactions(state.month,state.account);return rows.filter(t=>!t.checked&&t.d<=(state.cutoff||T)).sort((a,b)=>a.d.localeCompare(b.d)||String(a.id).localeCompare(String(b.id)))}
function financeReviewSignature(t){return JSON.stringify([t.id,t.t,t.v,t.d,t.ac,t.to,t.cat,t.checked,t.investOp,t.investGoal,t.investAccount])}
function financeReviewStart(month,account,cutoff='',start=''){
 const prior=financeReviewState(),state=prior&&prior.month===month&&prior.account===account&&(prior.cutoff||'')===cutoff&&(prior.start||'')===start?{...prior,paused:false}:{month,account,cutoff,start,cursor:'',paused:false};
 writeLocalDraft(localDraftKey('finance-review'),state);
}
function financeReviewSessionPanel(period){
 const state=financeReviewState();
 if(!state||!state.start&&state.month!==period||state.account!==(S.fac||''))return '';
 const rows=financeReviewRows(state),t=rows.find(t=>t.id===state.cursor)||rows[0];
 const notice=localDraftFallback.has(localDraftKey('finance-review'))?'<p role="status">Não foi possível salvar a posição neste navegador. Ela será mantida somente enquanto esta página estiver aberta.</p>':'';
 const account=state.cutoff&&finInit().acc.find(a=>a.id===state.account&&a.stmtDate===state.cutoff&&Number.isFinite(a.stmtFin)),comparison=account&&statementComparison(finInit(),account,account.stmtDate,account.stmtFin);
 const statement=comparison?'<p>Diferença atual em '+datePt(account.stmtDate)+': '+BRL(comparison.difference)+'. A marcação de conferência não altera o saldo.</p><button class="pill" data-a="statement-return" data-statement-back data-id="'+esc(account.id)+'">Voltar à comparação de saldo</button>':state.start?'<p>Não há saldo bancário informado para a data final deste intervalo.</p><button class="pill" data-a="statement-return" data-statement-back data-id="'+esc(state.account)+'">Voltar à conta</button>':'';
 const rangeAccount=state.start&&finInit().acc.find(a=>a.id===state.account),prior=rangeAccount&&statementComparison(finInit(),rangeAccount,ds(add(new Date(state.start+'T12:00:00'),-1)),0),ending=rangeAccount&&statementComparison(finInit(),rangeAccount,state.cutoff,0),range=prior&&ending?'<p>Saldo registrado antes do intervalo: '+BRL(prior.ledger)+' · Movimentações líquidas: '+BRL(r2(ending.ledger-prior.ledger))+' · Saldo registrado ao final: '+BRL(ending.ledger)+'.</p>':'';
 const title=notice+'<h3>Conferência '+(state.start?'do intervalo '+datePt(state.start)+' a '+datePt(state.cutoff):'de '+esc(MES[+state.month.slice(5)-1]+' de '+state.month.slice(0,4)))+' · '+esc(state.account?accName(state.account):'Todas as contas')+'</h3>'+range+statement;
 if(state.paused)return '<section data-finance-review-session>'+title+'<p>Conferência pausada neste aparelho.</p><button class="pill" data-a="finance-review-resume">Retomar conferência</button></section>';
 if(!t)return '<section data-finance-review-session>'+title+'<p role="status">Nenhum lançamento não conferido até hoje neste escopo.</p><button class="pill" data-a="finance-review-end">Encerrar conferência</button></section>';
 return '<section data-finance-review-session>'+title+'<p>'+rows.length+(rows.length===1?' lançamento a conferir até ':' lançamentos a conferir até ')+datePt(state.cutoff||T)+'.'+' Os valores já fazem parte do saldo. Busca, categoria e tipo não limitam esta conferência.</p><article class="panel"><h4 data-priv-text>'+esc(t.t)+'</h4><p>'+fmt(t.d)+' · '+esc(accName(accId(t)))+' · '+esc(t.cat||'Sem categoria')+' · '+BRL(t.v)+'</p><div class="bar"><button class="pill dark" data-a="finance-review-check" data-id="'+esc(t.id)+'" data-signature="'+esc(financeReviewSignature(t))+'">Conferido, próximo</button><button class="pill" data-a="finance-review-skip" data-id="'+esc(t.id)+'">Ver depois</button><button class="pill" data-a="finance-review-open" data-id="'+esc(t.id)+'" data-keep-fin-scope>Abrir lançamento</button><button class="pill" data-a="finance-review-pause">Pausar conferência</button></div></article></section>';
}
function financeReviewStep(id,signature,check){
 const state=financeReviewState();if(!state||state.paused)return;
 const rows=financeReviewRows(state),current=rows.find(t=>t.id===state.cursor)||rows[0];
 if(!current||current.id!==id||check&&financeReviewSignature(current)!==signature){toast('O lançamento mudou. Confira os dados atualizados.');render();return}
 if(check){const previous=current.checked;current.checked=true;if(!save()){current.checked=previous;toast('Não foi possível salvar a conferência.');render({save:false});return}}
 const next=rows[(rows.indexOf(current)+1)%rows.length];
 writeLocalDraft(localDraftKey('finance-review'),{...state,cursor:next?.id||''});render();
}
function subscriptionHistory(rec,transactions,asOf,archives){
 const date=new Date(asOf+'T12:00:00'),start=ds(new Date(date.getFullYear(),date.getMonth()-11,1));
 const rows=transactions.filter(t=>typeof rec.id==='string'&&!!rec.id&&t.rc===rec.id&&t.k==='out'&&typeof t.d==='string'&&t.d>=start&&t.d<=asOf&&Number.isFinite(+t.v)&&+t.v>=0).sort((a,b)=>b.d.localeCompare(a.d));
 const total=rows.reduce((sum,t)=>sum+Math.round(+t.v*100),0)/100,last=rows.length?+rows[0].v:null;
 const partial=(archives||[]).some(a=>Number(a.year)>=Number(start.slice(0,4))&&Number(a.year)<=Number(asOf.slice(0,4)));
 return {start,end:asOf,total,months:new Set(rows.map(t=>t.d.slice(0,7))).size,count:rows.length,last,difference:last===null?null:r2((+rec.v||0)-last),partial};
}
function subscriptionHistoryPanel(rec,F){
 const h=subscriptionHistory(rec,F.tx,T,F.archives);
 return `<details><summary>Histórico e valor atual</summary><p>${datePt(h.start)} a ${datePt(h.end)} · ${BRL(h.total)} em ${h.count} ${h.count===1?'lançamento vinculado':'lançamentos vinculados'}, distribuídos em ${h.months} de 12 meses. O mês atual está em andamento.</p>
 ${h.last===null?'<p>Sem lançamentos vinculados no período para comparar com o valor atual.</p>':`<p>Último lançamento vinculado: ${BRL(h.last)} · valor mensal atual: ${BRL(rec.v)} · diferença: ${h.difference>0?'+':h.difference<0?'−':''}${BRL(Math.abs(h.difference))}.</p>`}
 <p class="empty">Somente lançamentos vinculados a esta recorrência entram no histórico; registros manuais ou importados sem vínculo ficam fora.${h.partial?' Há dados arquivados no período; a cobertura é parcial.':''}</p></details>`;
}
function financasMes(tab){
 const F=finInit();genRec();if(FED&&!F.tx.some(t=>t.id===FED))FED=null;if(RED&&!F.rec.some(r=>r.id===RED))RED=null;if(BED&&!F.bills.some(b=>b.id===BED))BED=null;
 tab=FTABS.some(x=>x[0]===tab)?tab:(FTABS.some(x=>x[0]===S.ftab)?S.ftab:'lanc');
 const f=financeMonthDate(),period=ds(f).slice(0,7),e=FED?F.tx.find(t=>t.id===FED):null,k0=e?e.k:'out';
 const tx=['geral','lanc','orc'].includes(tab)?monthTransactions(period):[];
 const selA=S.fac?F.acc.find(a=>a.id===S.fac):null;
 const del=(a,id,l)=>`<button class="x" data-a="${a}" data-id="${esc(id)}" aria-label="${l}">×</button>`;
 const head=`<div class="top finance-header${tab==='lanc'?' tx-heading':''}"><div><span class="crumb">MEU HUB / FINANÇAS</span><h1>${tab==='lanc'?'Lançamentos':`Finanças<span class="sub-ed">${FTABS.find(([id])=>id===tab)[1]}</span>`}</h1></div><div class="finance-period-controls">${vwToggle()}${tab==='lanc'?'':`<select class="in" data-fac="1" aria-label="Filtrar por conta"><option value="">Todas as contas</option>${accOpts(S.fac)}</select>`}<span class="finance-month-controls"><button class="pill" data-a="fmn" data-n="-1" aria-label="Mês anterior">‹</button><strong>${MES[f.getMonth()]} ${f.getFullYear()}</strong><button class="pill" data-a="fmn" data-n="1" aria-label="Próximo mês">›</button></span><button class="pill${S.fmo===0?' current-month':''}" data-a="fmn" data-n="0">Este mês</button></div></div>`;
 let monthlySummary='';
 const formHtml=e&&isInvestment(e)?investmentForm(F,e)+investmentReview(F,e):(tab==='geral'||tab==='lanc'||!!e)?`<form class="bar k${k0}${e?' advo':''}" id="ffin" data-tx-edit-id="${esc(e?.id||'')}" style="margin-top:var(--space-3)"><select class="in" name="k" aria-label="Tipo"><option value="out" ${k0==='out'?'selected':''}>Despesa</option><option value="in" ${k0==='in'?'selected':''}>Receita</option><option value="tr" ${k0==='tr'?'selected':''}>Transferência</option></select><label class="lb capture-label grow">Descrição<input class="in grow" name="t" placeholder="Descrição (ex.: mercado 85,90 ontem)" value="${e?esc(e.t):''}" required></label><label class="lb capture-label">Valor<input data-fin-private class="in" name="v" type="text" inputmode="decimal" autocomplete="off" placeholder="Valor" value="${e?e.v:''}" style="width:120px"></label><select class="in" name="cat" aria-label="Categoria">${catOpts(e&&e.cat)}</select>${F.acc.length>1?`<select class="in" name="ac" aria-label="Conta ou cartão">${accOpts(e&&accId(e))}</select>`:''}<span class="adv"><input class="in" type="date" name="d" value="${e?e.d:T}" required aria-label="Data">${F.acc.length>1?'':`<select class="in" name="ac" aria-label="Conta ou cartão">${accOpts(e&&accId(e))}</select>`}<select class="in f-to" name="to" aria-label="Conta de destino">${accOpts(e&&e.to)}</select><input class="in" name="sub" list="subl" placeholder="Subcategoria" value="${e?esc(e.sub||''):''}" aria-label="Subcategoria">${subList()}<input class="in" name="tg" list="alltags" placeholder="Etiquetas" value="${e?esc(e.tg||''):''}" aria-label="Etiquetas"><input class="in" name="pj" list="pjl" placeholder="Projeto (opcional)" value="${e?esc(e.pj||''):''}" aria-label="Projeto">${pjList()}<input class="in f-pc" name="pc" type="number" min="1" value="1" title="Parcelas" aria-label="Parcelas" style="width:90px" ${e?'disabled':''}>${e?'<label class="lb" style="margin:0"><input type="checkbox" name="applySame" value="1"> Aplicar aos demais com mesma descrição e criar regra</label>':''}</span><button class="pill dark">${e?'Salvar alterações':'Lançar'}</button><button type="button" class="pill" data-a="adv">${e?'Menos opções':'Mais opções'}</button>${e?'<button type="button" class="pill" data-a="fcancel">Cancelar</button>':''}</form>`:'';
 const tabsHtml=`<div class="finance-sections"><label class="finance-section-picker"><span>Seção de Finanças</span><select class="in" data-fin-section>${FTABS.map(([id,name])=>`<option value="${id}" ${id===tab?'selected':''}>${name}</option>`).join('')}</select></label><span class="finance-sections-label">Seções de Finanças</span><span class="finance-scroll-hint">Deslize para ver mais seções →</span><div class="bar ftabs" role="group" aria-label="Seções das Finanças">${FTABS.map(x=>`<button class="pill ${x[0]===tab?'on':''}" aria-pressed="${x[0]===tab}" data-a="ftab" data-id="${x[0]}">${x[1]}</button>`).join('')}</div></div>`;
 let body='';
 if(tab==='geral'){
  const {inc,out,by}=sumAbated(tx),realized=tx.filter(t=>t.d<=T),{inc:realIn,out:realOut}=sumAbated(realized);
  monthlySummary=financeOverviewBalance(F,selA,f,inc,out,realIn,realOut,finAlerts(by,period),investmentTotals(realized));
  body=`${financeIssuesPanel(F,selA)}<div class="finance-overview wide">${overviewDues(selA)}${monthCashPanel(f,selA)}</div>
  ${nextIncomePanel()}${summaryPanel()}
  ${commitmentsPanel()}
  ${recentTxPanel(realized)}
  ${overviewCategories(realized)}
  ${selA?'':wealthPanel(F)}`;
 }else if(tab==='inv'){
  body=invPanel();
 }else if(tab==='analise'){
  const lc=lineChart(),ser=series(S.fn,S.fmo);
  body=`<nav class="bar wide analysis-jump" aria-label="Seções de Análises"><span>Ir para</span><a class="pill" href="#finance-category-analysis">Categorias</a><a class="pill" href="#finance-evolution">Evolução</a><a class="pill" href="#finance-projections">Projeções</a></nav>
  <section class="panel wide">${analysisCategories()}</section>
  <section class="analysis-group wide" aria-labelledby="finance-evolution"><h2 id="finance-evolution">Evolução</h2><div class="cards">
    <div class="panel"><div class="top" style="margin:0 0 var(--space-2)"><h2 style="margin:0">Receitas e despesas mês a mês</h2><span class="actions">${[6,12].map(n=>`<button class="pill ${S.fn===n?'on':''}" data-a="fn" data-id="${n}">${n} meses</button>`).join(' ')}</span></div>${barsSvg(ser)}<div class="bar" style="margin:var(--space-2) 0 0;font-size:var(--type-small)"><span><i class="lg" style="background:var(--s1)"></i>Receitas</span><span><i class="lg" style="background:var(--s2)"></i>Despesas</span><span><i class="lg" style="background:var(--ink)"></i>Saldo do mês</span></div></div>
  <div class="panel">${waterPanel()}</div>
  <div class="panel wide">${yoyPanel()}</div>
  <div class="panel">${evoPanel()}</div><div class="panel">${heatPanel()}</div>
  <div class="panel"><h2>Calendário financeiro</h2>${calPanel()}</div><div class="panel">${merchantsPanel()}</div>
  <div class="panel c4">${subPanel()}</div><div class="panel c2">${projPanel()}</div></div></section>
  <section class="analysis-group wide" aria-labelledby="finance-projections"><h2 id="finance-projections">Projeções</h2><div class="cards">
    <div class="panel wide"><div class="top" style="margin:0 0 var(--space-2)"><h2 style="margin:0">${S.flm==='sal'?'Saldo acumulado e projeção':'Resultado acumulado e projeção'}</h2><span style="display:flex;gap:var(--space-2)">${[['res','Resultado'],['sal','Saldo']].map(x=>`<button class="pill ${(S.flm||'res')===x[0]?'on':''}" data-a="flm" data-id="${x[0]}">${x[1]}</button>`).join('')}</span></div>${lc.svg}<div class="bar" style="margin:var(--space-2) 0 0;font-size:var(--type-small)"><span><i class="lg" style="background:var(--s1)"></i>Realizado</span><span><i class="lg" style="background:${lc.end<0?'var(--neg)':'var(--s1d)'}"></i>Projeção</span></div><p class="empty" style="padding:var(--space-1) 0 0">${S.fmo>0?'Mês futuro: considera só lançamentos e recorrências agendados. ':''}${S.flm==='sal'?'Saldo':'Resultado'} até agora: <strong class="${lc.now<0?'neg':'pos'}">${BRL(lc.now)}</strong>${lc.proj?` · projeção para o fim do mês: <strong class="${lc.end<0?'neg':'pos'}">${BRL(lc.end)}</strong>. Inclui parcelas e recorrências ainda por vir${lc.avg?` e a média dos gastos variáveis (${BRL(lc.avg)} por dia, em ${lc.days} ${lc.days===1?'dia decorrido':'dias decorridos'}, com despesas variáveis em ${lc.expenseDays})`:''}.${lc.limited?' Estimativa sensível a poucos dias ou registros; pode mudar bastante.':''}`:'.'}</p></div>
  <div class="panel wide" id="cash-flow-panel">${cashPanel()}</div></div></section>`;
 }else if(tab==='lanc'){
  const scope=[selA?.n,{out:'Despesas',in:'Receitas',tr:'Transferências',iv:'Investimentos'}[S.fkd],S.fcat,{pending:'Não conferidos',checked:'Conferidos'}[FRECON],FTAG?'#'+FTAG:''].filter(Boolean);
  const filterTags=[...new Set([...tx.flatMap(tagsU),FTAG].filter(Boolean))].sort();
  body=`<div class="tx-workspace wide"><section class="panel tx-ledger"><div class="top" style="margin:0 0 var(--space-2)"><h2 id="tx-list-heading" tabindex="-1" style="margin:0">Extrato</h2><span class="actions tx-types" role="group" aria-label="Tipo de lançamento"><span class="tx-types-label">Tipo:</span>${[['','Todos'],['out','Despesas'],['in','Receitas'],['tr','Transferências'],['iv','Investimentos']].map(x=>`<button class="pill ${(S.fkd||'')===x[0]?'on':''}" data-a="fkd" data-id="${x[0]}" aria-pressed="${(S.fkd||'')===x[0]}">${x[1]}</button>`).join('')}</span></div><div class="tx-search"><input class="in grow" id="fq" data-query-private placeholder="Buscar nos lançamentos" value="${esc(FQ)}" aria-label="Buscar nos lançamentos"></div>
 <div class="tx-tools">${e?'':`<details id="tx-new"><summary class="pill dark">Novo lançamento</summary>${formHtml}<details><summary>Registrar investimento</summary>${investmentForm(F)}</details>${financeTemplatePanel()}<button class="pill" data-a="new-fin-rec">Cadastrar recorrência</button></details>`}<details class="tx-filters" id="tx-filters"><summary class="pill">Filtros</summary><div class="bar tx-filter-fields"><label class="lb">Conta<select class="in" data-fac="1" aria-label="Filtrar por conta"><option value="">Todas as contas</option>${accOpts(S.fac)}</select></label><label class="lb tx-type-select">Tipo<select class="in" data-fin-kind aria-label="Filtrar por tipo">${[['','Todos os tipos'],['out','Despesas'],['in','Receitas'],['tr','Transferências'],['iv','Investimentos']].map(([k,label])=>`<option value="${k}" ${(S.fkd||'')===k?'selected':''}>${label}</option>`).join('')}</select></label><label class="lb">Categoria<select class="in" data-fcat="1" aria-label="Filtrar por categoria"><option value="">Todas as categorias</option>${FC.map(c=>`<option value="${c}" ${S.fcat===c?'selected':''}>${c}</option>`).join('')}</select></label><label class="lb">Conferência<select class="in" data-reconcile-filter aria-label="Conferência"><option value="">Todos os lançamentos</option><option value="pending" ${FRECON==='pending'?'selected':''}>Não conferidos</option><option value="checked" ${FRECON==='checked'?'selected':''}>Conferidos</option></select></label><label class="lb">Etiqueta<select class="in" data-fin-tag><option value="">Todas as etiquetas</option>${filterTags.map(tag=>`<option value="${esc(tag)}" ${tag===FTAG?'selected':''}>${esc(tag)}</option>`).join('')}</select></label></div><button class="pill" data-a="finance-review-start">Conferir este mês</button>${favoriteQueries('lanc')}</details></div>
 ${scope.length?`<p class="tx-active-scope" data-tx-scope>${esc(scope.join(" · "))}</p>`:''}
 ${financeReviewSessionPanel(period)}<div id="txlist">${txListHtml(tx)}</div></section>
 ${e?`<aside class="panel tx-detail" data-tx-detail="${esc(e.id)}" aria-labelledby="tx-detail-title"><div class="top" style="margin:0 0 var(--space-2)"><h2 tabindex="-1" id="tx-detail-title">Detalhes do lançamento</h2><button class="pill" data-a="fcancel">Voltar ao extrato</button></div><p>${esc(e.t)} · ${fmt(e.d)}</p>${formHtml}${isInvestment(e)?'':investmentReview(F,e)}</aside>`:''}</div>
  <div class="panel">${installmentsPanel()}</div>
  <div class="panel">${splitPanel()}</div>`;
 }else if(tab==='orc'){
  const {actual,scheduled}=budgetSplit({f,tx}),closing=closingProjection(F);
  const dim=dimOf(f.getFullYear(),f.getMonth()),exp=S.fmo<0?1:S.fmo>0?0:today.getDate()/dim,limits=Object.entries(budgetsAt(ds(f).slice(0,7)));
  body=`<div class="panel wide" id="finance-budgets"><div class="top"><h2>Orçamentos</h2><button class="pill" data-a="fin-config-open" data-id="fin-budget-form">Definir limite</button></div>${limits.length?'<p class="empty">Gastos registrados e despesas agendadas do mês. Contas fixas sem categoria ficam fora dos limites por categoria.</p>':''}<div class="gg">${limits.sort(([a,x],[b,y])=>((actual[b]||0)+(scheduled[b]||0))/y-((actual[a]||0)+(scheduled[a]||0))/x).map(([c,l])=>gauge(c,actual[c]||0,l,exp,scheduled[c]||0)).join('')||'<p class="empty">Nenhum limite definido. Escolha “Definir limite” para começar.</p>'}</div></div>
  <div class="panel"><h2>Metas de economia</h2>${F.goals.filter(g=>!g.res).map(g=>{const saved=closingGoalBalance(g,closing),p=Math.min(100,Math.round(saved/(g.target||1)*100));return `<div class="item"><div class="t">${esc(g.n)}<small>${BRL(saved)} de ${BRL(g.target)} (${p}%)</small>${goalDeadlineSummary(g,saved)}${goalDeadlineEdit(g,F)}${glink(g)}<div class="fb" style="margin-top:var(--space-2)"><i style="width:${p}%"></i></div></div><input data-fin-private class="in" data-gdep="${g.id}" type="number" step="any" placeholder="+ depositar" aria-label="Depositar" style="width:140px">${del('delgoal',g.id,'Excluir meta')}</div>`}).join('')||'<p class="empty">Crie uma meta, como viagem ou reserva de emergência.</p>'}<details id="fin-goal-form"><summary>Criar meta de economia</summary><form class="bar" id="fgoal" style="margin:var(--space-2) 0 0"><input class="in grow" name="n" placeholder="Nome da meta" required><input data-fin-private class="in" name="v" type="text" inputmode="decimal" autocomplete="off" placeholder="Valor alvo" required style="width:120px"><label class="lb">Data desejada (opcional)<input class="in" type="date" name="targetDate" min="${T}"></label><label class="lb">Conta de referência (opcional)<select class="in" name="targetAccount"><option value="">Sem conta</option>${F.acc.filter(a=>a.ty!=='card').map(a=>`<option value="${esc(a.id)}">${esc(a.n)}</option>`).join('')}</select></label><button class="pill">Criar</button></form></details></div>
  <div class="panel">${reservaPanel(closing)}</div>
  <div class="panel">${closingPanel(closing)}</div>
  <div class="panel">${prPanel()}</div>
  <details class="panel wide" id="fin-budget-form"><summary>Configurar limites mensais</summary><p class="empty">Os limites consideram gastos registrados e agendados. Contas fixas sem categoria ficam fora dos limites por categoria.</p><form class="bar" id="fbud" style="margin:var(--space-3) 0 0"><select class="in" name="cat" aria-label="Categoria">${opts(FC)}</select><input data-fin-private class="in grow" name="v" type="text" inputmode="decimal" autocomplete="off" placeholder="Limite mensal" required><label class="lb">Válido a partir de<input class="in" type="month" name="month" value="${ds(f).slice(0,7)}" required></label><span class="empty" data-budget-preview aria-live="polite"></span><button class="pill">Definir orçamento</button></form><div class="bar" style="margin:var(--space-2) 0 0"><button type="button" class="pill" data-a="budsuggest">Preencher prévia com a média histórica</button></div><p class="empty">O valor vale a partir do mês escolhido e preserva os limites anteriores.</p>${budgetBatchForm(ds(f).slice(0,7))}</details>`;
 }else if(tab==='contas'){
  const er=RED?F.rec.find(r=>r.id===RED):null,eb=BED?F.bills.find(b=>b.id===BED):null;
  const subscriptions=F.rec.filter(r=>r.k==='out'&&r.cat==='Assinaturas'&&(!r.ini||r.ini<=T)&&(!r.end||r.end>=T));
  const subscriptionIds=new Set(subscriptions.map(r=>r.id)),monthly=subscriptions.reduce((sum,r)=>sum+(+r.v||0),0);
  const editedBillRec=eb&&F.rec.find(r=>r.id===eb.rec);
  const fixedBills=F.bills.map(b=>{const linked=F.rec.find(r=>r.id===b.rec);return linked?{...b,end:linked.end||''}:b});
  const bills=fixedBills.reduce((a,b)=>a+(billInRange(b,nextBillDate(b))?(+b.v||0):0),0);
  const accounts=F.acc.filter(a=>a.ty!=='card'),cards=F.acc.filter(a=>a.ty==='card');
  body=`${forecastReturnPanel()}<section class="panel wide" id="fin-accounts"><div class="top"><h2>Saldos das contas</h2><button class="pill" data-a="fin-config-open" data-id="fin-account-form">Cadastrar conta ou cartão</button></div>
  <p class="account-total">Saldo registrado até hoje: <strong>${BRL(accounts.reduce((sum,a)=>sum+bal(a),0))}</strong></p>
  ${accounts.map(a=>accountRow(a,del)).join('')||'<p class="empty">Nenhuma conta cadastrada.</p>'}</section>
  <div class="wide fin-card-workspace${cards.length<=1?' fin-card-workspace-compact':''}">
  <section class="panel" id="fin-cards"><h2>Cartões e faturas</h2>
  ${cards.length?`<div class="cc-grid">${cards.map(a=>creditCardTile(a,del)).join('')}</div>`:'<p class="empty">Nenhum cartão cadastrado.</p>'}
  </section>
  ${overviewDues(null)}</div>
  ${subscriptions.length?`<section class="panel wide"><h2>Revisão de assinaturas</h2><p class="empty">Escolha quando quer rever cada assinatura. Nenhuma cobrança é cancelada automaticamente.</p>${subscriptions.map(r=>`<div class="item"><div class="t"><strong>${esc(r.t)}</strong><small>Dia ${r.day} · ${esc(accName(r.ac||F.acc[0].id))} · ${BRL(r.v)} por mês</small>${subscriptionHistoryPanel(r,F)}</div><label class="lb">Revisar em <input class="in" type="date" data-sub-review-date="${esc(r.id)}" value="${esc(r.reviewDate||'')}"></label><button class="x" data-a="edrec" data-id="${esc(r.id)}" aria-label="Editar ${esc(r.t)}">✎</button></div>`).join('')}</section>`:''}
  <section class="panel" id="fin-recurring"><h2>Lançamentos recorrentes</h2>${subscriptions.length?`<p class="empty">Assinaturas ativas: <strong>${subscriptions.length}</strong> · ${BRL(monthly)} por mês · ${BRL(monthly*12)} por ano no ritmo atual.</p>`:''}${F.rec.map(r=>{const al=recPriceAlert(r);return `<div class="item"><div class="t">${esc(r.t)}${al?` <span class="chip ${al.diff>0?'c-p':'c-g'}">${al.diff>0?'subiu +':'caiu −'}${BRL(Math.abs(al.diff))}</span>`:''}<small>${r.k==='in'?'Receita':subscriptionIds.has(r.id)?'Assinatura ativa':'Despesa'} · dia ${r.day} de cada mês · ${esc(accName(r.ac||F.acc[0].id))}${recurringEndLabel(r)} · ${recurringInfo(r)}</small>${recurringControls(r)}</div><strong class="${r.k==='in'?'pos':'neg'}">${BRL(r.v)}</strong>${al?`<button class="pill" data-a="rec-upd-val" data-id="${esc(r.id)}">Atualizar para ${BRL(al.last.v)}</button>`:''}${subscriptionIds.has(r.id)?`<button class="pill" data-a="sub-review" data-id="${esc(r.id)}">${r.review?'Concluir revisão':'Marcar para revisão'}</button>${r.review?`<button class="pill" data-a="sub-task" data-id="${esc(r.id)}">Criar tarefa</button>`:''}`:''}<button class="x" data-a="edrec" data-id="${r.id}" aria-label="Editar recorrência">✎</button>${del('delrec',r.id,'Excluir recorrência')}</div>`}).join('')||'<p class="empty">Salário, aluguel, assinaturas: cadastre uma vez e o lançamento aparece sozinho todo mês.</p>'}${detectedRecPanel()}<details id="fin-rec-form" ${er?'open':''}><summary>${er?'Editar recorrência':'Cadastrar recorrência'}</summary><form class="bar" id="frec" style="margin:var(--space-2) 0 0"><select class="in" name="k" aria-label="Tipo"><option value="out" ${!er||er.k==='out'?'selected':''}>Despesa</option><option value="in" ${er&&er.k==='in'?'selected':''}>Receita</option></select><input class="in grow" name="t" placeholder="Descrição" value="${er?esc(er.t):''}" required><input data-fin-private class="in" name="v" type="text" inputmode="decimal" autocomplete="off" placeholder="Valor" value="${er?er.v:''}" required style="width:110px"><select class="in" name="cat" aria-label="Categoria">${catOpts(er&&er.cat)}</select><select class="in" name="ac" aria-label="Conta">${accOpts(er&&(er.ac||F.acc[0].id))}</select><label class="lb">Dia do vencimento<input class="in" name="day" type="number" min="1" max="31" value="${er?er.day:''}" required style="width:80px"></label>${repeatUntilField(er?.end)}${!er?'<label><input type="checkbox" name="reminder" value="1"> Criar lembrete mensal na agenda (despesas)</label>':''}<button class="pill${er?' dark':''}">${er?'Salvar recorrência':'Criar'}</button>${er?'<button type="button" class="pill" data-a="reccancel">Cancelar</button>':''}</form></details></section>
  <section class="panel" id="fin-fixed"><h2>Contas fixas</h2>${fixedBills.map(b=>`<div class="item"><div class="t">${esc(b.n)}<small>${billSchedule(b)} · ${b.ac?esc(accName(b.ac)):'sem conta de pagamento'}</small></div><strong>${BRL(b.v)}</strong><button class="x" data-a="edbill" data-id="${b.id}" aria-label="Editar conta">✎</button>${del('delbill',b.id,'Excluir conta')}</div>`).join('')||'<p class="empty">Cadastre contas que se repetem. Elas entram na agenda todo mês.</p>'}${F.bills.length?`<p class="empty" style="margin:0 0 var(--space-2)">Total fixo: ${BRL(bills)} por mês. Estes lembretes podem ser independentes ou ligados a uma recorrência.</p>`:''}<details id="fin-bill-form" ${eb?'open':''}><summary>${eb?'Editar conta fixa':'Cadastrar conta fixa'}</summary><form class="bar" id="fbill" style="margin:var(--space-2) 0 0"><input class="in grow" name="n" placeholder="Nome" value="${eb?esc(eb.n):''}" required><input data-fin-private class="in" name="v" type="text" inputmode="decimal" autocomplete="off" placeholder="Valor" value="${eb?eb.v:''}" required style="width:110px"><label class="lb">Dia do vencimento<input class="in" name="day" type="number" min="1" max="31" value="${eb?eb.day:''}" required style="width:80px"></label>${repeatUntilField(editedBillRec?editedBillRec.end:eb?.end,!!editedBillRec)}<label class="lb">Conta de pagamento<select class="in" name="ac" ${eb&&eb.rec?'disabled':''}><option value="">Sem conta vinculada</option>${F.acc.filter(a=>a.ty!=='card').map(a=>`<option value="${esc(a.id)}" ${eb&&eb.ac===a.id?'selected':''}>${esc(a.n)}</option>`).join('')}</select></label>${eb&&eb.rec?'<small class="empty">Conta definida pela recorrência; edite-a em Lançamentos recorrentes.</small>':''}<button class="pill${eb?' dark':''}">${eb?'Salvar conta':'Adicionar'}</button>${eb?'<button type="button" class="pill" data-a="billcancel">Cancelar</button>':''}</form></details></section>
  ${installmentPanel()}
  <details class="panel wide" id="fin-account-form"><summary>Cadastrar conta ou cartão</summary><form class="bar" id="facc" style="margin:var(--space-2) 0 0"><input class="in grow" name="n" placeholder="Nome da conta ou cartão" required><select class="in" name="ty" aria-label="Tipo">${Object.entries(ACT).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select><input data-fin-private class="in" name="ini" type="number" step="any" placeholder="Saldo inicial" style="width:130px"><input data-fin-private class="in f-card" name="lim" type="number" min="0" placeholder="Limite" style="width:110px"><input class="in f-card" name="close" type="number" min="1" max="31" placeholder="Fecha dia" style="width:100px"><input class="in f-card" name="due" type="number" min="1" max="31" placeholder="Vence dia" style="width:100px"><button class="pill">Adicionar conta</button></form></details>`;
 }else if(tab==='regras'){
  body=`<section class="panel wide" id="fin-import"><h2>Importar extrato (CSV ou OFX)</h2>${impPanel()}</section>
  <section class="panel wide" id="fin-rules">${rulesPanel()}</section>`;
 }
 return head+tabsHtml+monthlySummary+(tab==='lanc'||tab==='geral'?'':formHtml)+`<div class="cards">${body}</div>`+(tab==='geral'?`<details class="panel" id="overview-capture"><summary>Novo lançamento</summary>${formHtml}</details>`:'');
}
document.addEventListener('change',async e=>{
 const i=e.target;if(!i||!i.dataset)return;
 if(i.dataset.subReviewDate){const r=finInit().rec.find(x=>x.id===i.dataset.subReviewDate),value=i.value;if(!r||value&&pdate(value,'ymd')!==value)return;const before=r.reviewDate;r.reviewDate=value;if(!save()){r.reviewDate=before;i.value=before||'';toast('Não foi possível salvar a data de revisão.');return}render({save:false});return}
 if(i.id==='csvf'&&i.files[0]){
  const fl=i.files[0],buf=await fl.arrayBuffer();let txt;try{txt=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(x){txt=new TextDecoder('windows-1252').decode(buf)}
  if(prepCSV(txt,fl.name))render();
  e.target.value='';return}
 if(i.hasAttribute('data-imp-filter')&&IMP){IMP.rowFilter=i.value;render();return}
 if(i.dataset.impReview&&IMP){
  const review=(IMP.review=IMP.review||{});
  if(i.value)review[i.dataset.impReview]=i.value;
  else delete review[i.dataset.impReview];
  render();return;
 }
 if(i.dataset.imp&&IMP){const k=i.dataset.imp;if(['hdr','inv','df','ac','d','t','v','ref','clean','skipRes','trRes','skipCardPay'].includes(k))IMP.review={};if(['hdr','inv','df','ac','d','t','v','ref','skipRes','trRes','skipCardPay','genInst'].includes(k))IMP.include=[];if(['inv','hdr','clean','setIni','genInst','skipRes','trRes','skipCardPay','saveRules'].includes(k)){IMP[k]=i.checked;if(k==='trRes'&&i.checked)IMP.skipRes=false;if(k==='skipRes'&&i.checked)IMP.trRes=false}else if(k==='df'||k==='ac'){IMP[k]=i.value;if(k==='ac'){const a=finInit().acc.find(x=>x.id===i.value);IMP.isCard=!!(a&&a.ty==='card')}}else IMP.map[k]=+i.value;render();return}
 if(i.dataset.impCat!==undefined&&IMP){IMP.cats=IMP.cats||{};if(i.value)IMP.cats[i.dataset.impCat]=i.value;else delete IMP.cats[i.dataset.impCat];render();return}
 if(i.dataset.impInclude&&IMP){const n=+i.dataset.impInclude;IMP.include=(IMP.include||[]).filter(x=>x!==n);if(i.checked)IMP.include.push(n);render();return}
 if(i.dataset.txChecked){const t=finInit().tx.find(x=>x.id===i.dataset.txChecked);if(t)t.checked=i.checked;renderKeepDraft();return}
 if(i.form?.id==='ftxbulk'&&i.name==='cat'){
  const submit=i.form.querySelector('[data-tx-bulk-submit]'),review=i.form.querySelector('[data-reserve-review]');
  submit.textContent=i.value==='Reserva'?'Revisar aportes para Reserva':submit.dataset.label;
  review.replaceChildren();
  delete review.dataset.snapshot;
  return;
 }
 if(i.dataset.finKind!==undefined){ANALYSIS_CUT='';S.fkd=i.value;TXBULKDEL=false;renderKeepDraft();return}
 if(i.dataset.finSection!==undefined&&FTABS.some(([id])=>id===i.value)){S.ftab=i.value;S.fvw='mes';saveUI();TXBULKDEL=false;clearTimeout(TXBULKT);render();document.querySelector('[data-fin-section]')?.focus({preventScroll:true});return}
 if(i.dataset.finTag!==undefined){FTAG=i.value;TXBULKDEL=false;renderKeepDraft();return}
 if(i.dataset.reconcileFilter!==undefined){FRECON=i.value;TXBULKDEL=false;render();return}
 if(i.dataset.facYear!==undefined){S.fay=i.value;render();return}
 if(i.dataset.fac!==undefined){ANALYSIS_CUT='';S.fac=i.value;TXBULKDEL=false;render();return}
 if(i.dataset.fcat!==undefined){ANALYSIS_CUT='';S.fcat=i.value;TXBULKDEL=false;render();return}
 if(invHandleChange(i)){renderKeepDraft();return}
 if(i.name==='k'&&i.form?.id==='ffin')syncTransactionFormKind(i.form);
 if(i.name==='ty'&&i.form&&i.form.id==='facc')i.form.classList.toggle('facard',i.value==='card');
});
document.addEventListener('input',e=>{const i=e.target;if(i.form?.dataset.partAdjust||i.form?.dataset.partRefund)previewPart(i.form);if(i.form?.dataset.recSchedule)previewRecurring(i.form);if(i.form?.id==='fin-installment'&&['v','pc','d','ac','cat'].includes(i.name))previewInstallment(i.form);if(i&&i.id==='fq'){FQ=i.value;TXBULKDEL=false;const el=$('#txlist');if(el)el.innerHTML=txListHtml(monthTransactions(ds(financeMonthDate()).slice(0,7)))}if(i&&i.name==='v'&&i.form&&i.form.id==='fbud'){const el=i.form.querySelector('[data-budget-preview]'),v=num(i.value);if(el)el.textContent=i.value.trim()?(Number.isFinite(v)&&v>0?'Valor interpretado: '+BRL(v):'Informe um valor maior que zero.'):''}if(i&&i.form&&i.form.dataset.accEdit&&['close','due'].includes(i.name))accountImpact(i.form)});

/* ===== Integração das finanças com o resto do painel ===== */
function projData(){
 const F=finInit(),p=ds(new Date(today.getFullYear(),today.getMonth()+S.fmo,1)).slice(0,7),inM=d=>S.fpm==='all'||d.slice(0,7)===p,m={},g=k=>(m[k]=m[k]||{inc:0,out:0,min:0});
 F.tx.forEach(t=>{if(t.k==='tr'||isInvestment(t)||!t.pj||!inM(t.d))return;const o=g(t.pj);if(t.k==='in')o.inc+=t.v;else o.out+=t.v});
 Object.entries(S.fpj||{}).forEach(([k,days])=>Object.entries(days).forEach(([d,v])=>{if(inM(d))g(k).min+=v}));
 let inc=0,out=0,fo=0;F.tx.forEach(t=>{if(t.k==='tr'||isInvestment(t)||!inM(t.d))return;if(t.k==='in')inc+=t.v;else out+=t.v});
 Object.entries(S.fm||{}).forEach(([d,v])=>{if(inM(d))fo+=v});
 return{m,inc,out,fo}}
const hh=min=>Math.floor(min/60)+'h'+String(Math.round(min%60)).padStart(2,'0');
function projPanel(){
 const {m,inc,out,fo}=projData(),ks=Object.keys(m).sort((a,b)=>(m[b].inc+m[b].out)-(m[a].inc+m[a].out)),mx=Math.max(1,...ks.map(k=>Math.max(m[k].inc,m[k].out))),h=fo/60;
 const tg=`<span style="display:flex;gap:var(--space-2)">${[['m','Mês selecionado'],['all','Tudo']].map(x=>`<button class="pill ${S.fpm===x[0]?'on':''}" data-a="fpm" data-id="${x[0]}">${x[1]}</button>`).join('')}</span>`;
 return `<div class="top" style="margin:0 0 var(--space-2)"><h2 style="margin:0">Projetos: receita, gasto e horas de foco</h2>${tg}</div>
 <p class="empty" style="padding:0 0 var(--space-2)">${fo?`Foco total: <strong>${hh(fo)}</strong> · gasto por hora de foco: <strong>${BRL(out/h)}</strong>${inc?` · receita por hora de foco: <strong>${BRL(inc/h)}</strong>`:''}.`:'Use o modo foco (▶ nas tarefas) para registrar horas e ver o gasto e a receita por hora.'}</p>
 ${ks.map(k=>{const o=m[k],hp=o.min/60;return `<div class="item"><div class="t">${esc(k)}<small>Receita ${BRL(o.inc)} · Gasto ${BRL(o.out)} · Resultado <span class="${o.inc-o.out<0?'neg':'pos'}">${BRL(o.inc-o.out)}</span></small><small>${o.min?hh(o.min)+' de foco'+(o.inc?' · '+BRL(o.inc/hp)+' de receita por hora':'')+(o.out?' · '+BRL(o.out/hp)+' de gasto por hora':''):'Sem horas de foco registradas neste período'}</small><div class="fb" style="margin-top:var(--space-2)"><i style="width:${o.inc/mx*100}%"></i></div><div class="fb o" style="margin-top:var(--space-1)"><i style="width:${o.out/mx*100}%"></i></div></div></div>`}).join('')||'<p class="empty">Marque lançamentos com um projeto (campo "Projeto" do formulário) para ver receita e gasto por projeto. Projetos são os mesmos das tarefas.</p>'}`}
const pjList=()=>`<datalist id="pjl">${[...new Set([...S.tasks.map(t=>t.pj),...finInit().tx.map(t=>t.pj)].filter(Boolean))].map(p=>`<option value="${esc(p)}">`).join('')}</datalist>`;
function moodSpend(){
 const F=finInit(),sp={};F.tx.forEach(t=>{if(isExpense(t)&&!t.rc&&!t.pc)sp[t.d]=(sp[t.d]||0)+t.v});
 const days=Object.keys(S.dia).filter(d=>S.dia[d].m&&d<=T),avg=a=>a.length?a.reduce((s,d)=>s+(sp[d]||0),0)/a.length:null;
 const grp=[1,2,3,4,5].map(n=>days.filter(d=>S.dia[d].m===n)),av=grp.map(avg),mx=Math.max(1,...av.map(x=>x||0));
 const lo=days.filter(d=>S.dia[d].m<=2),hi=days.filter(d=>S.dia[d].m>=4),al=avg(lo),ah=avg(hi);
 let msg='Registre o humor em pelo menos 3 dias ruins (1 ou 2) e 3 dias bons (4 ou 5) para comparar.';
 if(lo.length>=3&&hi.length>=3){const r=ah>0?Math.round((al/ah-1)*100):null;msg=al>ah*1.1?`Em dias ruins (humor 1 ou 2) você gastou em média ${BRL(al)} por dia${r!==null?', '+r+'% a mais':''} do que nos dias bons (${BRL(ah)}).`:al<ah*.9?`Em dias ruins você gastou menos (${BRL(al)} por dia) do que nos dias bons (${BRL(ah)}).`:`Seu gasto diário é parecido em dias ruins (${BRL(al)}) e bons (${BRL(ah)}).`}
 const hasSpend=days.some(d=>(sp[d]||0)>0),enough=lo.length>=3&&hi.length>=3;
 if(enough&&!hasSpend)msg='Nenhuma despesa variável registrada nos dias com humor.';
 const W=300,H=150,L=8,pw=W-2*L,gw=pw/5,bw=gw*.6;
 const svg=`<svg class="fs" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gasto médio diário por nível de humor">${av.map((v,i)=>{const hgt=v?Math.max(2,(H-50)*v/mx):0,x=L+gw*i+(gw-bw)/2;return `<rect x="${x}" y="${H-30-hgt}" width="${bw}" height="${hgt}" rx="4" fill="${MC[i]}"><title>Humor ${i+1}: ${v===null?'sem dias':BRL(v)+' por dia ('+grp[i].length+' dias)'}</title></rect><text x="${x+bw/2}" y="${H-30-hgt-4}" text-anchor="middle">${v===null?'':K(v)}</text><text x="${x+bw/2}" y="${H-14}" text-anchor="middle" style="fill:var(--ink)">${i+1}</text><text x="${x+bw/2}" y="${H-3}" text-anchor="middle">${grp[i].length} d</text>`}).join('')}</svg>`;
 return `<div class="panel wide" data-mood-spend><h2>Humor e gastos</h2>${enough&&hasSpend?svg:''}<p class="empty" style="padding:var(--space-1) 0 0">${msg} Conta só os gastos variáveis: não inclui recorrências nem parcelas.</p></div>`}
const glink=g=>{const ls=S.metas.filter(m=>m.kr.some(k=>k.ty==='sv'&&k.ref===g.id)),free=S.metas.filter(m=>!m.archived&&!ls.includes(m));return (ls.length?`<small>Ligada à meta ${ls.map(m=>'"'+esc(m.t)+'"').join(', ')}</small>`:'')+(free.length?`<form class="bar" data-gl="${g.id}" style="margin:var(--space-2) 0 0"><select class="in" name="m" aria-label="Meta">${free.map(m=>`<option value="${m.id}">${esc(m.t)}</option>`).join('')}</select><button class="pill">Ligar à meta</button></form>`:(!S.metas.length?'<small>Crie uma meta na aba Metas para ligar esta economia a ela.</small>':''))};
function finCard(){
 finInit();genRec();const sf=S.fmo,sa=S.fac;S.fmo=0;S.fac='';const lc=lineChart();S.fmo=sf;S.fac=sa;
 const {inc,out,by}=finMonth(0,true),sal=inc-out,a=series(6,0,true),mx=Math.max(1,...a.map(x=>Math.max(x.inc,x.out))),cs=Object.keys(by).sort((x,y)=>by[y]-by[x]).slice(0,3);
 const mini=`<svg class="fs mini lab" viewBox="0 0 240 72" style="max-width:100%" role="img" aria-label="Receitas e despesas dos últimos 6 meses">${a.map((x,i)=>{const hi=Math.max(1,48*x.inc/mx),ho=Math.max(1,48*x.out/mx),c=i===a.length-1;return `<rect x="${i*40+6}" y="${52-hi}" width="13" height="${hi}" rx="4" fill="var(--s1)"/><rect x="${i*40+21}" y="${52-ho}" width="13" height="${ho}" rx="4" fill="var(--s2)"/><text x="${i*40+20}" y="67" text-anchor="middle" font-size="10" fill="currentColor" opacity="${c?1:.65}" font-weight="${c?700:400}">${MES[x.f.getMonth()]}</text>`}).join('')}</svg>`;
 const f0=new Date(today.getFullYear(),today.getMonth(),1),ND=dimOf(f0.getFullYear(),f0.getMonth()),pm=T.slice(0,7),dd=Array(ND+1).fill(0),tdn=today.getDate();
 S.fin.tx.forEach(t=>{if(isExpense(t)&&t.d.slice(0,7)===pm)dd[+t.d.slice(8)]+=+t.v||0});
 const dmx=Math.max(1,...dd),avg=dd.slice(1,tdn+1).reduce((p,q)=>p+q,0)/tdn,bw=300/ND,ay=64-56*avg/dmx;
 const dly=`<svg class="fs mini lab" viewBox="0 0 300 80" style="max-width:100%" role="img" aria-label="Gastos por dia no mês, com a média diária">${dd.slice(1).map((v,i)=>{const d=i+1,h=v>0?Math.max(2,56*v/dmx):0;return d>tdn?`<rect x="${(i*bw+1).toFixed(1)}" y="62" width="${(bw-2).toFixed(1)}" height="2" rx="1" fill="currentColor" opacity=".15"/>`:`<rect x="${(i*bw+1).toFixed(1)}" y="${(64-h).toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${d===tdn?'var(--s1d)':'var(--s1)'}" opacity="${d===tdn?1:.75}"/>`}).join('')}<line x1="0" x2="300" y1="64" y2="64" stroke="currentColor" opacity=".25"/>${avg>0?`<line x1="0" x2="300" y1="${ay.toFixed(1)}" y2="${ay.toFixed(1)}" stroke="var(--neg)" stroke-width="1.5" stroke-dasharray="4 3"/>`:''}${[1,10,20,ND].filter((d,i,l)=>l.indexOf(d)===i).map(d=>`<text x="${((d-.5)*bw).toFixed(1)}" y="77" text-anchor="middle" font-size="9" fill="currentColor" opacity=".65">${d}</text>`).join('')}</svg>`;
 const prox=typeof dues==='function'?dues(7).filter(x=>x.k!=='in'):[],proxTot=r2(prox.reduce((s,x)=>s+(+x.v||0),0));
 const proxBox=prox.length?`<div class="item" style="margin-top:var(--space-2)"><div class="t">Vencimentos (7 dias)<small>${prox.slice(0,2).map(x=>esc(x.t)+' ('+fmt(x.d)+')').join(' · ')}${prox.length>2?' e +'+(prox.length-2):''}</small></div><strong>${BRL(proxTot)}</strong></div>`:'';
 const acts=`<div class="bar" style="margin:var(--space-2) 0 0"><button class="pill" data-v="financas">Abrir Finanças</button><button class="pill" data-a="qat" data-id="dp">+ Despesa</button><button class="pill" data-a="qat" data-id="rc">+ Receita</button></div>`;
 if(!S.fin.tx.length)return `<div class="panel" data-card="fin"><h2>Finanças do mês</h2>${emp('fin','Nenhum lançamento ainda. Registre gastos e receitas para ver gráficos aqui.','Abrir Finanças','data-v="financas"')}${proxBox}${acts}</div>`;
 return `<div class="panel" data-card="fin"><h2>Finanças do mês</h2><div class="two" style="gap:var(--space-4)"><div><div class="item"><div class="t">Resultado<small>${BRL(inc)} entradas · ${BRL(out)} saídas</small></div><strong class="${sal<0?'neg':'pos'}">${BRL(sal)}</strong></div>${cs.map((c,i)=>`<div class="cat" style="grid-template-columns:96px 1fr auto"><span>${esc(c)}</span><div class="fb"><i style="width:${by[c]/out*100}%;background:${PAL8[i]}"></i></div><small>${BRL(by[c])}</small></div>`).join('')}${finAlerts(by,T.slice(0,7)).map(x=>`<p class="empty neg" style="padding:var(--space-1);margin:0">⚠ ${esc(x[0])}: ${x[1]}% do orçamento</p>`).join('')}${proxBox}</div><div><div class="lb" style="margin:0 0 var(--space-1)">Gastos por dia</div>${dly}<p class="empty" style="padding:var(--space-1) 0 var(--space-2)">Média de ${BRL(avg)} por dia${lc.proj?` · resultado projetado do mês: <strong class="${lc.end<0?'neg':'pos'}">${BRL(lc.end)}</strong>${lc.limited?' (estimativa sensível a poucos dias ou registros)':''}`:''}</p><div class="lb" style="margin:var(--space-2) 0 var(--space-1)">Últimos 6 meses</div>${mini}<p class="lgd"><span><i class="lg g"></i>receitas</span><span><i class="lg p"></i>despesas</span></p></div></div>${acts}</div>`}
document.addEventListener('submit',e=>{const f=e.target;if(!f.dataset||!f.dataset.gl)return;e.preventDefault();const v=Object.fromEntries(new FormData(f)),m=S.metas.find(x=>x.id===v.m),g=S.fin.goals.find(x=>x.id===f.dataset.gl);if(m&&g){m.kr.push({id:uid(),ty:'sv',ref:g.id,t:'Economizar para "'+g.n+'"',tg:1,un:'',cur:0});toast('Meta de economia ligada à meta "'+esc(m.t)+'"');render()}},true);

/* ===== Finanças v3: saldo, mapa de calor, evolução, calendário, subcategorias, resumo e regras ===== */
let FRE=null,RARM=false;
const DOW=['seg','ter','qua','qui','sex','sáb','dom'],DOWF=['segundas','terças','quartas','quintas','sextas','sábados','domingos'];
const subList=()=>`<datalist id="subl">${[...new Set([...finInit().tx.map(t=>t.sub),...finInit().rules.map(r=>r.sub)].filter(Boolean))].map(s=>`<option value="${esc(s)}">`).join('')}</datalist>`;
function openBal(start){const F=finInit(),fa=S.fac;let b=0;(fa?F.acc.filter(a=>a.id===fa):F.acc).forEach(a=>{b+=+a.ini||0});F.tx.forEach(t=>{if(t.d>=start)return;const ac=accId(t);if(t.k==='in'&&(!fa||ac===fa))b+=t.v;else if(t.k==='out'&&(!fa||ac===fa))b-=t.v;else if(t.k==='tr'&&fa){if(ac===fa)b-=t.v;if(t.to===fa)b+=t.v}});return b}
function finSubmit(v){
 const F=finInit(),e=FED?F.tx.find(t=>t.id===FED):null,oldT=e?e.t:'';
 if(e&&isInvestment(e)){toast('Abra a edição do investimento para mudar a operação.');return 'stop'}
 if(!e){const p=parseFinNL(v.t,v.v,v.parseDate!==false&&(!v.d||v.d===T));v=Object.assign({},v,{t:p.t,v:p.v,d:p.d||v.d||T,tg:normTags([v.tg,p.tg].filter(Boolean).join(', '))})}
 const x=Math.round(num(v.v)*100)/100;if(!(x>0)){toast('Informe um valor maior que zero');return}if(v.k==='tr'&&(v.ac===v.to||F.acc.length<2)){toast(F.acc.length<2?'Cadastre uma segunda conta para transferir':'A conta de destino precisa ser diferente da origem');return}
 const invEnd=v.invoice||(e&&e.k==='tr'&&v.k==='tr'&&e.to===v.to?e.invoice:'');if(invEnd){const a=F.acc.find(a=>a.id===v.to&&a.ty==='card'),offset=(+invEnd.slice(0,4)-today.getFullYear())*12+(+invEnd.slice(5,7)-1-today.getMonth()),iv=a&&invoice(a,offset),remaining=iv?iv.left+(e&&e.invoice===invEnd?e.v:0):0;if(!iv||iv.end!==invEnd||v.k!=='tr'||x>remaining+.001){toast('Confira o cartão e o valor restante da fatura');return}}
 const k=v.k,R=(!v.cat&&k!=='tr'&&!e)?ruleOf({t:v.t,v:x,k,ac:v.ac}):null,H=(!v.cat&&!R&&k!=='tr'&&!e)?histCat(v.t,k):null;
 const cat=k==='in'?'Receita':k==='tr'?'Transferência':(v.cat||(R&&R.cat)||(H&&H.cat)||dictCat(v.t)),ex={pj:(v.pj||'').trim()||(R&&R.pj)||(H&&H.pj)||'',sub:(v.sub||'').trim()||(R&&R.sub)||(H&&H.sub)||(!v.cat&&!e?dictSub(v.t,k,cat):'')||'',tg:normTags(v.tg)||(R&&R.tg)||(H&&H.tg)||''};
 if(e){
  Object.assign(e,{k,t:v.t.trim(),v:x,cat,d:v.d,ac:v.ac,...ex});
  if(k==='tr')e.to=v.to;else delete e.to;if(!invEnd)delete e.invoice;
  let extra=0;
  if(v.applySame&&k!=='tr'){
   const nt1=norm(oldT),nt2=norm(cleanDesc(v.t));
   F.tx.forEach(q=>{
    if(q.id===e.id||q.k!==k)return;
    const match=(nt1&&norm(q.t)===nt1)||(nt2&&norm(cleanDesc(q.t))===nt2);
    if(!match)return;
    if(k==='out')q.cat=cat;
    if(ex.sub)q.sub=ex.sub;
    if(ex.tg)q.tg=normTags((q.tg||'')+','+ex.tg);
    if(ex.pj)q.pj=ex.pj;
    extra++;
   });
   const cl=cleanDesc(v.t),pat=cl.length>=3?cl:v.t.trim();
   if(pat){
    const exRule=F.rules.find(r=>(r.ty||'out')===k&&norm(r.m)===norm(pat)&&(r.md||'c')==='c');
    if(exRule)Object.assign(exRule,{cat,sub:ex.sub,tg:ex.tg,pj:ex.pj,on:true});
    else F.rules.push({id:uid(),on:true,m:pat,md:'c',ty:k,min:'',max:'',ac:'',cat,sub:ex.sub,tg:ex.tg,pj:ex.pj});
   }
  }
  FED=null;toast('Lançamento atualizado'+(v.applySame&&k!=='tr'?' (aplicado a '+extra+' outro'+(extra===1?'':'s')+' e regra salva)':''));return
 }
 const investment=k==='out'&&cat==='Reserva';
 if(investment&&(F.acc.find(a=>a.id===(v.ac||F.acc[0].id))?.ty==='card'||+v.pc>1)){
  toast('Registre o aporte em uma conta sem cartão, em uma única movimentação.');return 'stop';
 }
 const n=k==='out'&&!investment?Math.min(48,Math.max(1,Math.trunc(+v.pc)||1)):1,t=v.t.trim();
 if(n>1){const g=uid();installmentSchedule(v.d,Math.round(x*100),n).forEach((row,i)=>F.tx.unshift({id:uid(),k,t,...row,cat,ac:v.ac,...ex,pc:{g,i:i+1,n}}));toast(n+' parcelas lançadas'+(+v.pc>48?' (limite de 48 parcelas)':''))}
 else{const o={id:uid(),k,t,v:x,cat,d:v.d,ac:v.ac,...ex};if(k==='tr')o.to=v.to;if(invEnd)o.invoice=invEnd;if(investment)Object.assign(o,{investOp:'aporte',investGoal:F.goals.find(g=>g.res)?.id||'reserve'});F.tx.unshift(o);toast(investment?'Aporte para a reserva registrado':k==='in'?'Receita lançada':k==='tr'?'Transferência registrada':'Despesa lançada'+(R?' ('+esc(cat)+(ex.sub?' › '+esc(ex.sub):'')+' pela regra)':''))}}
function reviewReserveBatch(form,v,confirming=false){
 const box=form.querySelector('[data-reserve-review]');
 if(v.cat!=='Reserva'||v.sub||v.tg||v.ac||v.createRules){
  toast('Ao mover aportes para Reserva, selecione somente a categoria.');return;
 }
 const eligible=filteredTx(finMonth().tx).filter(t=>t.id&&t.k==='out'&&t.cat==='Outros');
 const snapshot=JSON.stringify(eligible.map(t=>[t.id,t.t,t.d,t.v,t.ac]));
 if(!confirming||box.dataset.snapshot!==snapshot){
  box.dataset.snapshot=snapshot;
  box.innerHTML=eligible.length?`<fieldset><legend>Selecione os aportes classificados em Outros</legend>
   ${confirming?'<p role="status">A lista mudou. Confira novamente antes de confirmar.</p>':''}
   ${eligible.map(t=>`<label class="item"><input type="checkbox" name="reservePick" value="${esc(t.id)}"><span class="t">${esc(t.t)}<small>${fmt(t.d)} · ${esc(accName(accId(t)))} · ${BRL(t.v)}</small></span></label>`).join('')}
   <button type="button" class="pill dark" data-a="reserve-confirm">Confirmar mudança para Reserva</button></fieldset>`:'<p class="empty">Nenhuma despesa em Outros nos filtros atuais.</p>';
  box.focus();
  return;
 }
 const selected=new Set(new FormData(form).getAll('reservePick'));
 const records=eligible.filter(t=>selected.has(t.id));
 if(!records.length){toast('Selecione ao menos um aporte para confirmar.');return}
 records.forEach(t=>{t.cat='Reserva'});
 toast(records.length+(records.length===1?' despesa movida para Reserva.':' despesas movidas para Reserva.'));
 render();
}
function txBulkApply(v){
 const F=finInit(),L=filteredTx(finMonth().tx);if(!L.length)return;
 const cat=(v.cat||'').trim(),sub=(v.sub||'').trim(),tg=normTags(v.tg||''),ac=(v.ac||'').trim(),createRules=!!v.createRules;
 if(!cat&&!sub&&!tg&&!ac&&!createRules){toast('Escolha uma alteração (categoria, subcategoria, etiqueta ou conta)');return 'stop'}
 let ch=0;const rulesSeen=new Set();
 L.forEach(t=>{
  if(isInvestment(t))return;
  let m=false;
  if(cat&&isExpense(t)&&t.cat!==cat){t.cat=cat;m=true}
  if(sub&&t.k!=='tr'&&t.sub!==sub){t.sub=sub;m=true}
  if(tg){const nt=normTags((t.tg||'')+','+tg);if(nt!==(t.tg||'')){t.tg=nt;m=true}}
  if(ac&&accId(t)!==ac&&!(t.k==='tr'&&t.to===ac)){t.ac=ac;m=true}
  if(m)ch++;
  if(createRules&&t.k!=='tr'){
   const targetCat=t.k==='out'?(cat||t.cat):'Receita';
   if(targetCat&&targetCat!=='Outros'){
    const cl=cleanDesc(t.t),pat=cl.length>=3?cl:t.t.trim(),rk=t.k+'|'+norm(pat);
    if(pat&&!rulesSeen.has(rk)&&!F.rules.some(r=>(r.ty||'out')===t.k&&norm(r.m)===norm(pat)&&(r.md||'c')==='c')){
     F.rules.push({id:uid(),on:true,m:pat,md:'c',ty:t.k,min:'',max:'',ac:'',cat:targetCat,sub:sub||t.sub||'',tg:tg||'',pj:''});
     rulesSeen.add(rk);
    }
   }
  }
 });
 TXBULKDEL=false;clearTimeout(TXBULKT);
 toast(ch+' lançamentos atualizados'+(rulesSeen.size?' · '+rulesSeen.size+(rulesSeen.size===1?' regra criada':' regras criadas'):''));
}
function parseInstDesc(s){
 const raw=String(s||''),re=/(^|[\s\-*])(?:parcela|parc\.?)?\s*0*(\d{1,2})\s*\/\s*0*(\d{1,2})(?![\/\-.]\d)(?=$|[\s\-\)*])/gi;
 let m;
 while((m=re.exec(raw))!==null){
  const pre=raw.slice(Math.max(0,m.index-8),m.index).toLowerCase();
  if(/\b(?:dia|em|data)\s*$/.test(pre))continue;
  const i=+m[2],n=+m[3];
  if(i>=1&&n>=2&&n<=48&&i<=n)return{i,n,rem:n-i};
 }
 return null;
}
function merchantsPanel(){
 const F=finInit(),per=S.fmm==='y'?'y':'m',pix=!!S.fmpix;
 const refD=new Date(today.getFullYear(),today.getMonth()+S.fmo,1),yr=refD.getFullYear(),p=ds(refD).slice(0,7);
 const isRes=t=>/^(reserva por gasto|reserva programada|dinheiro reservado)\b/.test(norm(t));
 const isPix=t=>/\bpix\b|transfer[eê]ncia\s+enviada/i.test(t.t)||t.sub==='Pix';
 const list=F.tx.filter(t=>isExpense(t)&&(!S.fac||accId(t)===S.fac)&&(!S.fcat||t.cat===S.fcat)&&!isRes(t.t)&&(per==='y'?+t.d.slice(0,4)===yr:t.d.slice(0,7)===p)&&(!pix||isPix(t)));
 const grp={};
 list.forEach(t=>{
  const disp=cleanDesc(t.t)||t.t,key=norm(disp)||norm(t.t);
  const g=grp[key]||(grp[key]={name:disp,v:0,n:0,cats:{}});
  if(disp.length<g.name.length)g.name=disp;
  g.v+=t.v;g.n++;g.cats[t.cat]=(g.cats[t.cat]||0)+1;
 });
 const rows=Object.values(grp).map(g=>({...g,v:r2(g.v),cat:Object.keys(g.cats).sort((a,b)=>g.cats[b]-g.cats[a])[0]||'Outros'})).sort((a,b)=>b.v-a.v).slice(0,10);
 const mx=Math.max(1,...rows.map(x=>x.v));
 const hd=`<div class="top" style="margin:0 0 var(--space-2)"><h2 style="margin:0">Maiores estabelecimentos e favorecidos</h2><span style="display:flex;gap:var(--space-2);flex-wrap:wrap"><button class="pill ${per==='m'?'on':''}" data-a="fmm" data-id="m" aria-pressed="${per==='m'}">${MES[refD.getMonth()]}</button><button class="pill ${per==='y'?'on':''}" data-a="fmm" data-id="y" aria-pressed="${per==='y'}">${yr}</button><button class="pill ${pix?'on':''}" data-a="fmpix" aria-pressed="${pix}">Só Pix e transferências</button></span></div>`;
 return hd+(rows.length?rows.map((g,i)=>`<div class="item"><div class="t"><strong>${esc(g.name)}</strong><small>${g.n} ${g.n===1?'lançamento':'lançamentos'} · média ${BRL(g.v/g.n)} · ${esc(g.cat)}</small><div class="fb" style="margin-top:var(--space-1)"><i style="width:${g.v/mx*100}%;background:${PAL8[i%8]}"></i></div></div><strong class="neg">− ${BRL(g.v)}</strong><button class="pill" data-a="fmerch" data-id="${esc(g.name)}">Ver</button></div>`).join(''):`<p class="empty">Nenhuma despesa ${pix?'via Pix ou transferência ':''}${per==='y'?'em '+yr:'neste mês'} para agrupar.</p>`);
}
function budgetSuggestions(){
 const F=finInit(),f=new Date(today.getFullYear(),today.getMonth()+S.fmo,1),curP=ds(f).slice(0,7);
 let months=[1,2,3].map(i=>finMonth(S.fmo-i,true)).filter(m=>m.out>0);
 if(!months.length){
  const avail=[...new Set(F.tx.filter(t=>t.k==='out'&&t.d.slice(0,7)<=curP).map(t=>t.d.slice(0,7)))].sort().reverse().slice(0,3);
  months=avail.map(p=>finMonth((+p.slice(0,4)-today.getFullYear())*12+(+p.slice(5,7)-1-today.getMonth()),true)).filter(m=>m.out>0);
 }
 if(!months.length)return null;
 const tot={};months.forEach(m=>Object.entries(m.by).forEach(([c,v])=>{if(FC.includes(c))tot[c]=(tot[c]||0)+v}));
 const out={};Object.entries(tot).forEach(([c,v])=>{const avg=v/months.length;if(avg>0)out[c]=avg>=10?Math.round(avg):r2(avg)});
 return{months:months.length,by:out,curP};
}
document.addEventListener('input',e=>{const i=e.target;if(!i||(i.id!=='rtest'&&i.id!=='rtv'))return;const q=($('#rtest')||{}).value||'',vv=parseFloat(($('#rtv')||{}).value),o=$('#rtestout');if(!o)return;
 if(!q){o.textContent='';return}const R=ruleOf({t:q,v:isNaN(vv)?0:vv,k:'out',ac:finInit().acc[0].id});
 o.textContent=R?'→ '+[R.cat,R.sub].filter(Boolean).join(' › ')+(R.tg?' · #'+R.tg.split(', ').join(' #'):'')+(R.pj?' · projeto '+R.pj:'')+' (regra '+(finInit().rules.indexOf(R)+1)+')':'Nenhuma regra combina com esta descrição.'});

/* ===== Finanças: cascata e relatório anual ===== */
const vwToggle=()=>`<span style="display:flex;gap:var(--space-1)">${[['mes','Mês'],['ano','Ano']].map(x=>`<button class="pill ${(S.fvw||'mes')===x[0]?'on':''}" data-a="fvw" data-id="${x[0]}">${x[1]}</button>`).join('')}</span>`;
function partMonth(o,day){const m=finMonth(o),s=sumAbated(m.tx.filter(t=>+t.d.slice(8)<=day));return{out:s.out,by:s.by}}
function summaryPanel(){
 const F=finInit(),c0=finMonth(),pv=finMonth(S.fmo-1),mn=MES[c0.f.getMonth()],pn=MES[pv.f.getMonth()],cur=S.fmo===0,dd=today.getDate(),L=[];
 const real=c0.tx.filter(t=>!cur||t.d<=T),{inc,out,by}=sumAbated(real);
 if(!real.length)return `<div class="panel c4 hero"><h2>Resumo de ${mn}</h2><p class="empty">Ainda não há lançamentos neste mês.</p></div>`;
 const c={f:c0.f,inc,out,by,tx:real},pp=cur?partMonth(S.fmo-1,dd):{out:pv.out,by:pv.by},pt=cur?` no mesmo ponto do mês, até o dia ${dd}`:'';
 const sal=c.inc-c.out,rate=c.inc>0?Math.round(sal/c.inc*100):null;
 L.push(`${cur?'Até agora, em':'Em'} ${mn}, você recebeu ${BRL(c.inc)} e gastou ${BRL(c.out)}, ${sal>=0?'sobrando':'faltando'} ${BRL(Math.abs(sal))}${rate!==null&&sal>=0?` (taxa de poupança de ${rate}%)`:''}.`);
 if(pp.out>0){const d=Math.round((c.out/pp.out-1)*100);L.push(Math.abs(d)<3?`Seus gastos estão praticamente iguais aos de ${pn}${pt} (${BRL(pp.out)}).`:`Seus gastos estão ${Math.abs(d)}% ${d>0?'acima':'abaixo'} dos de ${pn}${pt}: ${BRL(c.out)} contra ${BRL(pp.out)}.`)}
 const cats=Object.keys(c.by).sort((a,b)=>c.by[b]-c.by[a]);
 if(cats.length){L.push(`A maior categoria é ${cats[0]}, com ${Math.round(c.by[cats[0]]/c.out*100)}% dos gastos (${BRL(c.by[cats[0]])}).`);
  if(pp.out>0){const ch=[...new Set([...cats,...Object.keys(pp.by)])].map(k=>[k,(c.by[k]||0)-(pp.by[k]||0)]).sort((a,b)=>b[1]-a[1]);
   if(ch[0][1]>0)L.push(`O maior aumento${cur?' em relação ao mesmo ponto de '+pn:''} foi em ${ch[0][0]} (+${BRL(ch[0][1])}).`);
   const dr=ch[ch.length-1];if(dr[1]<0&&dr[0]!==ch[0][0])L.push(`A maior queda foi em ${dr[0]} (−${BRL(-dr[1])}).`)}}
 const big=real.filter(isExpense).sort((a,b)=>b.v-a.v)[0];if(big)L.push(`O maior gasto foi "${big.t}", ${BRL(big.v)}, em ${fmt(big.d)}.`);
 const dim=dimOf(c0.f.getFullYear(),c0.f.getMonth()),exp=S.fmo<0?1:S.fmo>0?0:dd/dim,bu=Object.entries(budgetsAt(ds(c0.f).slice(0,7))).map(([k,l])=>[k,(c.by[k]||0)/l]);
 if(bu.length){const bad=bu.filter(x=>x[1]>=1).map(x=>x[0]),warn=bu.filter(x=>x[1]<1&&x[1]>exp).map(x=>x[0]);L.push(!bad.length&&!warn.length?'Todos os orçamentos estão dentro do ritmo.':`Orçamentos: ${bad.length?bad.join(', ')+' estourou'+(bad.length>1?'aram':''):''}${bad.length&&warn.length?'; ':''}${warn.length?warn.join(', ')+' está'+(warn.length>1?'ão':'')+' acima do ritmo':''}.`)}
 const fut=F.tx.filter(t=>t.k==='out'&&t.d>T&&t.d<=ds(add(today,30))).reduce((a,t)=>a+t.v,0);if(fut>0)L.push(`Nos próximos 30 dias já há ${BRL(fut)} comprometidos em parcelas e lançamentos agendados.`);
 if(cur){const sv=S.flm;S.flm='res';const lc=lineChart();S.flm=sv;L.push(`Você gasta em média ${BRL(c.out/dd)} por dia${lc.proj?`; estimativa para o resultado do mês: ${BRL(lc.end)}${lc.limited?' (sensível a poucos dias ou registros)':''}`:''}.`)}
 return `<div class="panel c4 hero"><h2>Resumo de ${mn}</h2>${L.map(s=>`<p style="margin:0 0 var(--space-2)">${esc(s)}</p>`).join('')}</div>`}
function syncTransactionFormKind(form){
 form.classList.remove('kout','kin','ktr');
 form.classList.add('k'+form.elements.k.value);
}
function trValid(f){if(!f||f.id!=='ffin')return;const to=f.querySelector('[name=to]'),ac=f.querySelector('[name=ac]');if(!to||!ac)return;to.setCustomValidity(f.classList.contains('ktr')?(S.fin.acc.length<2?'Cadastre uma segunda conta em "Contas e recorrentes" para fazer transferências':ac.value===to.value?'Escolha uma conta de destino diferente da origem':''):'')}
document.addEventListener('change',e=>{const i=e.target;if(i&&i.form&&i.form.id==='ffin'&&(i.name==='k'||i.name==='ac'||i.name==='to'))trValid(i.form)});

/* ===== Pacote E: reserva, metas por percentual e divisão de despesas ===== */
const mNet=o=>finMonth(o,true);
function avgOut3(){const a=[1,2,3].map(i=>{const m=mNet(-i);return m.out-(m.by.Reserva||0)}).filter(v=>v>0);return a.length?a.reduce((s,v)=>s+v,0)/a.length:0}
function avgSave3(){return [1,2,3].reduce((s,i)=>{const m=mNet(-i);return s+m.inc-m.out},0)/3}
function reserveRecordedContributions(transactions,month,cutoff){
 return r2(transactions.filter(t=>t.investOp==='aporte'&&typeof t.d==='string'&&t.d.slice(0,7)===month&&t.d<=cutoff).reduce((total,t)=>total+(+t.v||0),0));
}
function reservaPanel(projection=closingProjection()){
 const F=finInit(),R=F.goals.filter(g=>g.res),avg=avgOut3(),sv=avgSave3();
 const p=ds(financeMonthDate()).slice(0,7);
 const legacy=monthTransactions(p,'').filter(t=>isExpense(t)&&t.cat==='Reserva');
 const review=legacy.length?`<details><summary>Revisar ${legacy.length} lançamentos antigos em Reserva</summary>${legacy.map(t=>`<div class="item"><span class="t">${datePt(t.d)} · ${BRL(t.v)}</span>${commitmentLink({id:t.id,action:'finance-review-open'},t.t)}</div>`).join('')}</details>`:'';
 const head='<h2>Reserva de emergência</h2>';
 const form=`<form class="bar" id="fres" style="margin:var(--space-2) 0 0"><select class="in" name="rm" aria-label="Meses de cobertura">${[3,6,9,12].map(n=>`<option value="${n}" ${n===6?'selected':''}>${n} meses de despesas</option>`).join('')}</select><input data-fin-private class="in" name="saved" type="text" inputmode="decimal" autocomplete="off" placeholder="Já guardado (opcional)" style="width:170px"><input data-fin-private class="in" name="v" type="text" inputmode="decimal" autocomplete="off" placeholder="Valor alvo (opcional)" style="width:160px"><button class="pill dark">Criar reserva</button></form>`;
 if(!R.length)return head+`<p class="empty reserve-intro">Guarde uma reserva para cobrir despesas imprevistas.</p>`+`<details id="fin-reserve-form"><summary>Criar reserva de emergência</summary><p class="empty">O alvo é calculado pela média de despesas dos últimos 3 meses, sem contar os aportes na categoria Reserva${avg?' (hoje, '+BRL(avg)+' por mês)':''}.</p>${form}</details>`+review;
 return head+review+R.map(g=>{
  const saved=closingGoalBalance(g,projection),tg=+g.target||0,p=tg?Math.min(100,Math.round(saved/tg*100)):0,cov=avg?saved/avg:0,rest=Math.max(0,tg-saved),drift=avg&&tg?Math.abs((g.rm||6)*avg-tg)/tg>.1:false;
  const month=ds(financeMonthDate()).slice(0,7), rows=investmentRows(F).filter(t=>t.d.startsWith(month)&&t.d<=T&&(t.investGoal===g.id||t.investGoal==='reserve'&&R[0]===g));
  const contributed=reserveRecordedContributions(rows,month,T),monthlyTarget=+g.monthlyTarget||0;
  let eta='';if(rest<=0)eta='Reserva completa.';else if(sv>0){const n=Math.ceil(rest/sv),d=new Date(today.getFullYear(),today.getMonth()+n,1);eta=`Se toda a sobra média dos últimos 3 meses (${BRL(sv)} por mês) for destinada à reserva, faltariam aproximadamente <strong>${n} ${n===1?'mês':'meses'}</strong> (${MES[d.getMonth()]}/${d.getFullYear()}). Essa é uma simulação, não o histórico de aportes.`}else eta='A sobra média recente é zero ou negativa, então ainda não dá para simular o prazo.';
  return `<div class="item" style="flex-wrap:wrap"><div class="t"><strong>${esc(g.n)}</strong><small>${BRL(saved)} de ${BRL(tg)} (${p}%)</small>${avg?`<p class="reserve-coverage"><strong>${cov.toFixed(1).replace('.',',')}</strong> meses de despesas cobertos</p>`:'<small>Sem base de despesas para estimar a cobertura.</small>'}<div class="fb" style="margin:var(--space-2) 0"><i style="width:${p}%"></i></div><small>${eta}</small>${monthlyTarget?`<small>Aportes em ${esc(month)}: ${BRL(contributed)} de ${BRL(monthlyTarget)} · ${contributed>=monthlyTarget?'meta alcançada':'faltam '+BRL(monthlyTarget-contributed)}. Considera lançamentos até hoje, em todas as contas; depósitos manuais na meta não entram.</small>`:''}${drift?`<small class="late">Sua média de despesas mudou: a meta de ${g.rm||6} meses seria ${BRL((g.rm||6)*avg)}. <button class="pill" data-a="resrec" data-id="${g.id}">Recalcular meta</button></small>`:''}</div></div><details><summary>Registrar movimento de reserva</summary>${investmentForm(F,null,false,g.id)}</details>${rows.map(t=>`<div class="item"><span class="t">${esc(t.t)} · ${INVEST_LABELS[t.investOp]} · ${fmt(t.d)}</span><strong>${BRL(t.v)}</strong>${F.tx.includes(t)?commitmentLink({id:t.id,action:'finance-review-open'},'Abrir'):''}</div>`).join('')}<details><summary>Configurar reserva</summary><div class="bar"><select class="in" data-rm="${g.id}" aria-label="Meses de cobertura">${[3,6,9,12].map(n=>`<option value="${n}" ${(g.rm||6)===n?'selected':''}>${n} meses</option>`).join('')}</select><input data-fin-private class="in" data-gdep="${g.id}" type="text" inputmode="decimal" autocomplete="off" placeholder="+ depositar" aria-label="Depositar na reserva" style="width:130px"><label class="lb">Meta mensal de aporte<input data-fin-private class="in" data-reserve-monthly="${esc(g.id)}" type="text" inputmode="decimal" value="${monthlyTarget||''}" placeholder="Opcional" style="width:130px"></label></div></details>`}).join('')}
const prName=r=>r.k==='save'?'Poupar '+r.pc+'% da renda':(r.cat||'Categoria')+' até '+r.pc+'% da renda';
function prEval(r,o){const m=mNet(o);if(!(m.inc>0))return null;const sp=r.k==='save'?m.out:(m.by[r.cat]||0),pct=r.k==='save'?(m.inc-m.out)/m.inc*100:sp/m.inc*100;return{pct,ok:r.k==='save'?pct>=r.pc:pct<=r.pc,inc:m.inc,sp}}
function prMonths(r){let n=0,met=0;for(let o=-1;o>=-6;o--){const e=prEval(r,o);if(e){n++;if(e.ok)met++}}return{n,met}}
function prStreak(r){let s=0;for(let o=-1;o>=-24;o--){const e=prEval(r,o);if(!e||!e.ok)break;s++}return s}
function prPanel(){
 const F=finInit(),P=F.prules;
 const form=`<form class="bar" id="fpr" style="margin:var(--space-2) 0 0"><select class="in" name="tgt" aria-label="Tipo de meta"><option value="save">Poupar no mínimo</option><optgroup label="Gastar no máximo em…">${FC.map(c=>`<option value="cat:${c}">${c}</option>`).join('')}</optgroup></select><input data-fin-private class="in" name="pc" type="text" inputmode="decimal" autocomplete="off" placeholder="% da renda" required style="width:110px"><button class="pill dark">Criar meta</button></form>`;
 const rows=P.map(r=>{
  const cur=prEval(r,0),ms=prMonths(r),st=prStreak(r);
  let status='Sem receita neste mês ainda para avaliar.';
  if(cur){const allow=r.k==='save'?cur.inc*(1-r.pc/100)-cur.sp:cur.inc*r.pc/100-cur.sp;
   status=r.k==='save'?`Este mês: <strong>${Math.round(cur.pct)}%</strong> da renda poupada. ${allow>=0?'Você ainda pode gastar '+BRL(allow)+' e manter a meta.':'Para atingir a meta, faltam '+BRL(-allow)+' a menos de gastos.'}`:`Este mês: <strong>${Math.round(cur.pct)}%</strong> da renda (${BRL(cur.sp)}). ${allow>=0?'Ainda cabem '+BRL(allow)+'.':'Passou '+BRL(-allow)+' do limite.'}`}
  const cells=[-5,-4,-3,-2,-1,0].map(o=>{const e=prEval(r,o),d=new Date(today.getFullYear(),today.getMonth()+o,1),lb=MES[d.getMonth()]+': '+(e?Math.round(e.pct)+'% ('+(o===0?(e.ok?'no caminho':'fora do ritmo'):e.ok?'cumprida':'não cumprida')+')':'sem receita');return `<span class="chip${e?e.ok?' c-g':' c-p':''}" role="img" aria-label="${lb}" title="${lb}"${o===0?' style="outline:1px dashed var(--ink)"':''}>${MES[d.getMonth()]} ${e?Math.round(e.pct)+'%':'–'}</span>`}).join(' ');
  return `<div class="item" style="flex-wrap:wrap"><div class="t"><strong>${esc(prName(r))}</strong><small>${status}</small><div style="margin-top:var(--space-2);display:flex;gap:var(--space-1);flex-wrap:wrap">${cells}</div><small>${ms.n?ms.met+' de '+ms.n+' meses cumpridos'+(st>1?' · '+st+' seguidos':''):'Ainda sem meses fechados com receita.'}</small></div><button class="x" data-a="prdel" data-id="${r.id}" aria-label="Excluir meta ${esc(prName(r))}">×</button></div>`}).join('');
 return `<h2>Metas por percentual da renda</h2><p class="empty" style="padding:0 0 var(--space-2)">Defina quanto da renda quer poupar ou gastar numa categoria. O hub confere mês a mês (receitas e despesas do mês, todas as contas). Para somar ao progresso de uma meta, adicione como resultado na aba Metas.</p>${rows||''}${form}`}
/* divisão de despesas */
const splList=()=>finInit().split;
function splBal(){const m={};splList().filter(e=>!e.st).forEach(e=>{m[e.p]=r2((m[e.p]||0)+(e.dir==='recv'?e.v:-e.v))});return m}
function splitPanel(){
 const F=finInit(),L=splList(),bal0=splBal(),ppl=Object.keys(bal0).sort(),recv=ppl.reduce((s,p)=>s+Math.max(0,bal0[p]),0),owe=ppl.reduce((s,p)=>s+Math.max(0,-bal0[p]),0);
 const form=`<form class="bar" id="fsp" style="margin:var(--space-2) 0 0"><input class="in grow" name="t" aria-label="O que foi dividido" placeholder="O que foi dividido (ex.: jantar)" required><input data-fin-private class="in" name="v" type="text" inputmode="decimal" autocomplete="off" placeholder="Valor total" required style="width:120px"><input class="in grow" name="who" placeholder="Com quem (Ana, Bruno)" required><select class="in" name="by" aria-label="Quem pagou"><option value="me">Eu paguei</option><option value="oth">A 1ª pessoa pagou</option></select><span class="adv"><input data-fin-private class="in" name="mine" type="text" inputmode="decimal" autocomplete="off" placeholder="Minha parte (padrão: igual)" style="width:190px"><input class="in" type="date" name="d" value="${T}" aria-label="Data"><select class="in" name="cat" aria-label="Categoria">${catOpts()}</select><select class="in" name="ac" aria-label="Conta usada">${accOpts()}</select></span><button type="button" class="pill" data-a="adv">Mais opções</button><button class="pill dark">Registrar divisão</button></form>`;
 const person=p=>{const b=bal0[p],ents=L.filter(e=>!e.st&&e.p===p).sort((a,c)=>a.d.localeCompare(c.d));
  return `<div class="item" style="flex-wrap:wrap"><div class="t"><strong>${esc(p)}</strong> <span class="chip c-${b>0?'g':b<0?'p':'b'}">${b>0?'te deve '+BRL(b):b<0?'você deve '+BRL(-b):'quites'}</span>${ents.map(e=>`<small>${fmt(e.d)} · ${esc(e.t)} · ${e.dir==='recv'?'ele deve':'você deve'} ${BRL(e.v)} <button class="x" data-a="spone" data-id="${e.id}" aria-label="Marcar como pago: ${esc(e.t)}" title="Marcar como pago e lançar">✓</button><button class="x" data-a="spdel" data-id="${e.id}" aria-label="Excluir ${esc(e.t)}">×</button></small>`).join('')}</div><button class="pill" data-a="spset" data-id="${esc(p)}">${b>0?'Receber':b<0?'Pagar':'Quitar'}</button></div>`};
 const hist=L.filter(e=>e.st).sort((a,c)=>(c.sd||'').localeCompare(a.sd||'')).slice(0,6);
 return `<h2>Divisão de despesas</h2><p class="empty" style="padding:0 0 var(--space-2)">${ppl.length?`A receber: <strong class="pos">${BRL(recv)}</strong> · A pagar: <strong class="${owe?'neg':''}">${BRL(owe)}</strong>`:'Divida um gasto com amigos, família ou colegas e acompanhe quem deve a quem.'}</p>${ppl.map(person).join('')}${sharedExpensePanel()}${form}${hist.length?`<details style="margin-top:var(--space-2)"><summary>Acertos recentes (${hist.length})</summary>${hist.map(e=>`<div class="item"><div class="t">${esc(e.p)} · ${esc(e.t)}<small>${BRL(e.v)} · acertado em ${fmt(e.sd||e.d)}</small></div></div>`).join('')}</details>`:''}<p class="empty" style="padding:var(--space-2) 0 0">Ao dividir um gasto que você pagou, o valor total entra como despesa. Quando a pessoa devolve, o acerto entra como receita, e o resultado do mês fica correto.</p>`}
function splitAdd(v){
 const F=finInit(),names=String(v.who||'').split(',').map(s=>s.trim()).filter(Boolean),tot=r2(num(v.v));if(!names.length||!(tot>0)){toast('Informe o valor total e com quem dividiu');return}
 const n=names.length;let mine=v.mine&&String(v.mine).trim()?r2(num(v.mine)):r2(tot/(n+1));if(!(mine>=0)||mine>tot){toast('Minha parte inválida');return}
 const d=v.d||T,t=v.t.trim(),cat=v.cat||dictCat(t);
 if(v.by==='oth'){const p=names[0];F.split.push({id:uid(),p,v:mine,t,d,cat,dir:'owe',st:0});toast(`Você deve ${BRL(mine)} a ${esc(p)}`);return}
 const txid=uid();F.tx.push({id:txid,k:'out',t,v:tot,cat,d,ac:v.ac||F.acc[0].id,pj:'',sub:'',tg:'',sp:1});
 const each=r2((tot-mine)/n);let left=r2(tot-mine);names.forEach((p,i)=>{const x=i===n-1?r2(left):each;left=r2(left-x);F.split.push({id:uid(),p,v:x,t,d,cat,dir:'recv',st:0,tx:txid})});
 toast(`Divisão registrada: ${names.map(esc).join(', ')} ${n>1?'devem':'deve'} ${BRL(each)}${n>1?' cada':''}`)}
function splSettle(ids,p,net){
 const F=finInit(),acc=F.acc.find(a=>a.ty!=='card');if(!acc||stateStorageOwner()===null){toast('Confira a conta e os dados locais antes de acertar.');return}
 let plan;try{plan=sharedSettlementPlan(F,ids,acc.id,T)}catch(e){toast('Os dados mudaram ou o acerto já existe. Confira novamente.');return}
 if(!snapPut('Antes de registrar acerto compartilhado')){toast('Não foi possível guardar uma versão anterior. Faça um backup e tente novamente.');return}
 const previous=JSON.stringify(S.fin);F.tx.push(...plan.transactions);plan.entries.forEach((e,i)=>{e.st=1;e.sd=T;e.receipt=plan.transactions[i].id});
 if(!save()){S.fin=JSON.parse(previous);toast('Não foi possível salvar o acerto.');return}
 toast(Math.abs(net)<.01?'Contas quites com '+esc(p):(net>0?'Recebido de ':'Pago a ')+esc(p)+': '+BRL(Math.abs(net)))}
document.addEventListener('change',e=>{const i=e.target;if(!i||!i.dataset||!i.dataset.rm)return;const g=finInit().goals.find(x=>x.id===i.dataset.rm);if(g){g.rm=+i.value;const a=avgOut3();if(a>0)g.target=Math.round(g.rm*a);save();render()}});


const FTABS=[['lanc','Lançamentos','ledger'],['geral','Visão geral','overview'],['contas','Contas e recorrentes','bank'],['orc','Orçamentos e metas','budget'],['inv','Investimentos','trend'],['analise','Análises','chart'],['regras','Regras e importação','rules']];
function financas(){
 if(S.fvw==='ano')return relAnual();
 const tab=FTABS.some(x=>x[0]===S.ftab)?S.ftab:'lanc';
 const tail=tab==='analise'?`<div class="fin-tail">${simulationPanel()}${cashStressPanel()}</div>`:tab==='regras'?finClearPanel():'';
 return financasMes(tab)+tail;
}
/* vencimentos na tela Hoje */
function dues(n,includePayments=false){
 const F=finInit(),out=[],end=ds(add(today,n)),push=(d,t,v,k,x)=>out.push({d,t,v,k,...(x||{})});
 F.bills.filter(b=>!b.rec||!F.rec.some(r=>r.id===b.rec)).forEach(b=>{for(let i=0;i<=n;i++){const d=add(today,i),dd=Math.min(+b.day||1,dimOf(d.getFullYear(),d.getMonth()));if(d.getDate()===dd&&billInRange(b,ds(d)))push(ds(d),b.n,b.v,'bill',{id:b.id,ac:b.ac,account:b.ac?accName(b.ac):'Conta não vinculada'})}});
 F.acc.filter(a=>a.ty==='card').forEach(a=>[-1,0,1].forEach(o=>{const iv=invoice(a,o);if(iv.left>0&&iv.due>=T&&iv.due<=end)push(iv.due,'Fatura '+a.n,iv.left,'card',{id:a.id,ac:a.id,o,account:'Conta de pagamento não vinculada'})}));
 F.tx.forEach(t=>{if(t.k==='tr'||t.k==='iv'||t.d<=T||t.d>end)return;const a=F.acc.find(x=>x.id===accId(t));if(a&&a.ty==='card')return;push(t.d,t.t,t.v,t.k==='in'?'in':isInvestment(t)?'investment':'sched',{txid:t.id,ac:accId(t),account:t.ac?accName(t.ac):'Conta não vinculada',subscription:t.k==='out'&&t.cat==='Assinaturas'&&!!t.rc,installment:t.pc?t.pc.i+'/'+t.pc.n:''})});
 F.rec.forEach(r=>{for(let i=1;i<=n;i++){const d=add(today,i),iso=ds(d),dd=Math.min(+r.day||1,dimOf(d.getFullYear(),d.getMonth())),id='r_'+r.id+'_'+iso.slice(0,7);if(d.getDate()===dd&&recurringAllowed(r,iso)&&!F.tx.some(t=>t.id===id))push(iso,r.t,r.v,r.k==='in'?'in':'sched',{rec:r.id,ac:r.ac||F.acc[0].id,account:r.ac?accName(r.ac):'Conta não vinculada',subscription:r.k==='out'&&r.cat==='Assinaturas'})}});
 if(includePayments)F.tx.filter(t=>t.k==='tr'&&t.invoice&&t.d>T&&t.d<=end).forEach(t=>push(t.d,t.t,t.v,'payment',{txid:t.id,ac:accId(t),to:t.to,account:accName(accId(t))}));
 return out.sort((a,b)=>a.d.localeCompare(b.d))}
function duesPanel(){
 const L=dues(7),td=L.filter(x=>x.d===T),wk=L.filter(x=>x.d>T),month=dues(30).filter(x=>x.k!=='in'),tot=a=>a.filter(x=>x.k!=='in').reduce((s,x)=>s+x.v,0);
 const row=x=>{const dd=mDays(x.d),when=dd===0?'hoje':dd===1?'amanhã':DIA[new Date(x.d+'T00:00').getDay()]+', '+fmt(x.d);
  return `<div class="item"><span class="chip c-${x.k==='card'?'b':x.k==='bill'?'y':x.k==='in'?'g':'p'}">${when}</span><div class="t">${esc(x.t)}<small>${x.subscription?'Assinatura':{card:'Vencimento de fatura',bill:'Conta fixa',sched:'Despesa agendada',in:'Receita prevista'}[x.k]}${x.installment?' · Parcela '+esc(x.installment):''} · ${esc(x.account||'Conta não vinculada')}</small></div><strong class="${x.k==='in'?'pos':''}">${x.k==='in'?'+ ':''}${BRL(x.v)}</strong>${x.k==='card'?`<button class="pill" data-a="payfat" data-id="${x.id}" data-o="${x.o}">Pagar</button>`:''}</div>`};
 return `<div class="panel"><h2>Contas e vencimentos</h2>${L.length?`<p class="empty" style="padding:0 0 var(--space-2)">${td.length?'Hoje: <strong>'+BRL(tot(td))+'</strong> a pagar. ':'Nada vence hoje. '}Próximos 7 dias: <strong>${BRL(tot(wk))}</strong>.</p>${L.map(row).join('')}`:'<p class="empty">Nada a pagar ou receber nos próximos 7 dias. Cadastre contas fixas, recorrentes e cartões em Finanças.</p>'}<p class="empty">Próximos 30 dias: <strong>${BRL(tot(month))}</strong> em valores previstos. Uma conta fixa e uma recorrente podem representar a mesma despesa; confira antes de somar. Lançamentos comuns de hoje não entram nesta previsão.</p>${month.length?`<details><summary>Ver valores previstos</summary>${month.map(row).join('')}</details>`:''}</div>`}
