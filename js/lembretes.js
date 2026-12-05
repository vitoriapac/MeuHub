// Lembretes, alertas e resumo diário
const remCfg=()=>Object.assign({on:true,tk:true,fat:true,hab:true,fd:2,hh:'09:00'},S.rem||{});
function attention(){
 const R=remCfg(),o=[],tm=ds(add(today,1));
 if(R.tk)readTaskDependencies(()=>{
  S.tasks.filter(t=>t.due&&t.due<=tm&&taskReady(t)).sort((a,b)=>a.due.localeCompare(b.due)).forEach(t=>o.push({k:'tk',u:t.due<T?0:t.due===T?1:2,t:t.t,id:t.id,d:t.due,s:t.due<T?'Atrasada desde '+fmt(t.due):t.due===T?'Vence hoje':'Vence amanhã',v:'tarefas'}));
  waitingTasks(true).forEach(t=>o.push({k:'tk',u:2,t:t.t,id:t.id,d:t.waitReviewDate,s:'Revisar espera: '+(t.waitFor||'aguardando retorno'),sig:t.waitReviewDate+'|'+(t.waitFor||''),v:'tarefas'}));
 });
 const conflicts=[T,tm].flatMap(d=>{const events=evOn(d).filter(e=>e.e&&mm(e.e)>mm(e.h)&&(d!==T||mm(e.e)>mm(nowH()))),pairs=[];events.forEach((a,i)=>events.slice(i+1).forEach(b=>{if(mm(a.h)<mm(b.e)&&mm(b.h)<mm(a.e))pairs.push({k:'conflict',u:1,id:a.id,d,t:a.t,s:'Conflito em '+fmt(d)+': '+a.h+'–'+a.e+' com '+b.t+' ('+b.h+'–'+b.e+')',sig:[a.id,a.h,a.e,b.id,b.h,b.e].join('|'),v:'agenda'})}));return pairs});o.push(...conflicts);
 if(R.fat){const cf=cashFlow({days:14,fac:'',vary:false});if(cf&&cf.firstNeg)o.push({k:'sal',u:1,t:cf.firstNeg.d===T?'Saldo negativo hoje':'Saldo previsto fica negativo',s:(cf.firstNeg.d===T?'Hoje':'Em '+fmt(cf.firstNeg.d))+' ('+BRL(cf.firstNeg.v)+'). Estimativa para 14 dias, para todas as contas não cartão, com lançamentos previstos, contas fixas e faturas; confira possíveis duplicidades e gastos não cadastrados.',v:'financas'})}
 if(R.fat){dues(+R.fd).filter(x=>x.k==='card'||x.k==='bill').forEach(x=>{const dd=mDays(x.d);o.push({k:x.k,u:dd<=0?1:2,t:(x.k==='card'?'':'Conta: ')+x.t,id:x.id,s:(dd===0?'Vence hoje':dd===1?'Vence amanhã':'Vence em '+dd+' dias')+' · '+BRL(x.v)+' previsto · '+(x.account||'Conta de pagamento não informada'),card:x.k==='card'?x:null,v:'financas'})})}
 if(R.fat){const old=finInit().split.filter(e=>!e.st&&e.dir==='recv'&&e.d<=ds(add(today,-30)));if(old.length)o.push({k:'sal',u:2,t:'Dívidas a receber há mais de 30 dias',s:[...new Set(old.map(e=>e.p))].slice(0,3).join(', ')+' · '+BRL(old.reduce((t,e)=>t+e.v,0)),v:'financas'})}
 if(R.fat){finInit().rec.filter(r=>r.review&&r.k==='out'&&r.cat==='Assinaturas'&&(!r.ini||r.ini<=T)&&(!r.end||r.end>=T)).forEach(r=>o.push({k:'sub',u:3,t:'Revisar assinatura: '+r.t,id:r.id,s:'Marcada por você para revisão.',v:'financas'}))}
 if(R.fat){finInit().rec.filter(r=>!r.review&&r.reviewDate&&r.reviewDate<=T&&r.k==='out'&&r.cat==='Assinaturas'&&(!r.ini||r.ini<=T)&&(!r.end||r.end>=T)).forEach(r=>o.push({k:'sub',u:3,t:'Revisar assinatura: '+r.t,id:r.id,s:'Revisão escolhida para '+fmt(r.reviewDate)+'.',v:'financas'}))}
 if(R.fat){finInit().rec.forEach(r=>{const al=recPriceAlert(r);if(al&&al.diff>0)o.push({k:'sub',u:2,t:'Subiu: '+r.t,id:r.id,s:'Subiu +'+BRL(al.diff)+' (de '+BRL(r.v)+' para '+BRL(al.last.v)+').',v:'financas'})})}
 if(R.hab&&nowH()>=R.hh){const p=habitPending();if(p.length)o.push({k:'hb',u:3,t:p.length+(p.length===1?' hábito de hoje pendente':' hábitos de hoje pendentes'),s:p.slice(0,3).map(h=>h.n).join(', ')+(p.length>3?'…':''),v:'habitos'})}
 return o.map(x=>{if(x.id&&(x.k==='tk'||x.k==='conflict'))x.dismissKey=[x.k,x.id,x.d||'',x.sig||x.s].join('|');return x}).filter(x=>!x.dismissKey||!R.dismiss||R.dismiss[x.dismissKey]!==T).sort((a,b)=>a.u-b.u)}
const attRow=x=>`<div class="item"><span class="chip c-${x.u===0?'p':x.u===1?'y':'b'}">${{tk:'Tarefa',card:'Fatura',bill:'Conta',hb:'Hábitos',sal:'Saldo',conflict:'Agenda',sub:'Assinatura'}[x.k]}</span><div class="t">${esc(x.t)}<small class="${x.u===0?'late':''}">${esc(x.s)}</small></div>${((x.k==='tk'||x.k==='conflict'||x.k==='bill'||x.k==='sub')&&x.id)||(x.k==='sal'&&x.t!=='Dívidas a receber há mais de 30 dias')?`<button class="pill" data-a="att-open" data-id="${esc(x.id)}" data-kind="${x.k}" data-day="${esc(x.d||'')}">Abrir</button>${x.dismissKey?`<button class="pill" data-a="att-dismiss" data-key="${esc(x.dismissKey)}" aria-label="Ocultar ${esc(x.t)} até amanhã">Ocultar até amanhã</button>`:''}`:x.card?`<button class="pill" data-a="payfat" data-id="${x.card.id}" data-o="${x.card.o}">Pagar</button>`:`<button class="pill" data-v="${x.v}">Abrir</button>`}</div>`;
function attBox(){
 if(S.onb||!remCfg().on)return '';const L=attention(),finance=shoppingReviewGroups().length;if(!L.length&&!finance)return '';
 return `<div class="panel" id="attb" role="region" aria-label="Precisa de atenção"><h2>Precisa de atenção</h2>${L.slice(0,4).map(attRow).join('')}${finance?'<button class="pill" data-v="avisos">Conferir possíveis compras duplicadas</button>':''}${L.length>4?`<button class="pill" data-v="avisos">Ver todos (${L.length})</button>`:''}<div id="daily-summary" aria-label="Resumo do dia" hidden></div></div>`}
function shoppingReviewGroups(){
 const groups=new Map();
 for(const t of finInit().tx){
  if(t.k!=='out'||!t.shopping||!t.ac||!t.id||!(+t.v>0))continue;
  const key=JSON.stringify([t.shopping,t.d,t.ac,Math.round(t.v*100)]);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(t);
 }
 return [...groups].filter(([,tx])=>tx.length>1).map(([key,tx])=>({tx,key:JSON.stringify([key,tx.map(t=>t.id).sort()])}))
  .filter(({tx,key})=>tx.some(t=>t.shoppingReviewed!==key)).sort((a,b)=>b.tx[0].d.localeCompare(a.tx[0].d));
}
function financeReviewPanel(){
 const F=finInit(),accounts=new Set(F.acc.filter(a=>a.ty!=='card').map(a=>a.id));
 const bills=F.bills.filter(b=>billInRange(b,nextBillDate(b))&&!accounts.has(b.ac)&&(!b.rec||!F.rec.some(r=>r.id===b.rec)));
 const groups=shoppingReviewGroups();
 const unchecked=F.tx.filter(t=>!t.checked&&t.d>=T.slice(0,7)+'-01'&&t.d<=T).length;
 if(!bills.length&&!groups.length&&!unchecked)return '';
 const billRows=bills.slice(0,pgN('frb',15)).map(b=>`<div class="item"><div class="t">${esc(b.n)}<small>Sem conta de pagamento: fica fora da previsão por conta.</small></div><button class="pill" data-a="att-open" data-kind="bill" data-id="${esc(b.id)}">Vincular conta</button></div>`).join('');
 const groupRows=groups.slice(0,pgN('frs',10)).map(({key,tx})=>`<details><summary>Possível compra duplicada em ${fmt(tx[0].d)} · ${BRL(tx[0].v)} (${tx.length} lançamentos)</summary>
 ${tx.map(t=>`<div class="item"><div class="t">${esc(t.t)}<small>${esc(accName(t.ac))} · ${esc(t.cat||'Sem categoria')} · ${BRL(t.v)}</small></div><button class="pill" data-a="finance-review-open" data-id="${esc(t.id)}" aria-label="Conferir ${esc(t.t)}">Conferir</button></div>`).join('')}
 <button class="pill" data-a="finance-distinct" data-key="${esc(key)}">Confirmar compras distintas</button></details>`).join('');
 return `<section class="panel" id="finance-review"><h2>Conferência financeira</h2>${billRows}${pgMore('frb',bills.length,15)}${groupRows}${pgMore('frs',groups.length,10)}${unchecked?`<div class="item"><div class="t">${unchecked} ${unchecked===1?'lançamento não conferido':'lançamentos não conferidos'} neste mês<small>Confira com seu extrato quando quiser. Os valores já fazem parte do saldo.</small></div><button class="pill" data-a="finance-review-pending">Ver lançamentos</button></div>`:''}</section>`;
}
function avisos(){
 const R=remCfg(),L=R.on?attention():[],np=('Notification' in window)?Notification.permission:'unsupported';
 const sw=(k,l,d)=>`<label class="item"><input type="checkbox" class="chk" data-rem="${k}" ${R[k]?'checked':''}><div class="t">${l}<small>${d}</small></div></label>`;
 return `<div class="top"><h1>Lembretes</h1></div>
 <div class="panel"><h2>Precisa de atenção agora</h2>${L.slice(0,pgN('av',40)).map(attRow).join('')}${pgMore('av',L.length,40)}${L.length?'':`<p class="empty">${R.on?'Nada pendente por enquanto.':'Os lembretes estão desligados.'}</p>`}<div id="daily-summary" aria-label="Resumo do dia" hidden></div></div>
 ${financeReviewPanel()}
 <div class="panel" style="margin-top:var(--space-3)"><h2>Configurar avisos</h2>
 ${sw('on','Avisos ligados','Mostra o painel no Início e envia um resumo diário.')}
 ${sw('tk','Tarefas atrasadas e com prazo próximo','Atrasadas, de hoje e de amanhã.')}
 ${sw('fat','Faturas e contas fixas','Vencimentos nos próximos dias.')}
 ${sw('hab','Hábitos do dia pendentes','Só depois do horário do resumo.')}
 <div class="bar" style="margin:var(--space-2) 0 0"><label class="lb" style="margin:0">Antecedência dos vencimentos <select class="in" data-rem="fd">${[1,2,3,5,7].map(n=>`<option value="${n}" ${+R.fd===n?'selected':''}>${n} ${n===1?'dia':'dias'}</option>`).join('')}</select></label><label class="lb" style="margin:0">Horário do resumo diário <input class="in" type="time" data-rem="hh" value="${R.hh}"></label></div></div>
 <div class="panel" style="margin-top:var(--space-3)"><h2>Notificações do navegador</h2><p class="empty" style="padding:0 0 var(--space-2)">${np==='granted'?'Ativadas. Elas aparecem enquanto o hub estiver aberto em alguma aba.':np==='denied'?'Bloqueadas pelo navegador. Libere nas configurações do site para receber.':np==='unsupported'?'Este navegador não oferece notificações. Os avisos aparecem dentro do hub.':'Ainda não ativadas. Sem elas, os avisos aparecem só dentro do hub.'} O hub não consegue avisar com a página totalmente fechada.</p><div class="bar" style="margin:0">${np==='default'?'<button class="pill dark" data-a="rperm">Ativar notificações</button>':''}<button class="pill" data-a="rtest">Enviar aviso de teste</button></div></div>`}
document.addEventListener('change',e=>{const i=e.target;if(!i||!i.dataset||!i.dataset.rem)return;const k=i.dataset.rem;S.rem=Object.assign({},S.rem||{},{[k]:i.type==='checkbox'?i.checked:k==='fd'?+i.value:i.value||'09:00'});save();if(k==='on'||k==='hh'||k==='fd'||k==='tk'||k==='fat'||k==='hab')render()});
function dailyDigestText(items){
 const n=(k,u)=>items.filter(x=>x.k===k&&(u===undefined||x.u===u)).length,p=[],pl=(c,s,pp)=>c+' '+(c===1?s:pp);
 if(n('tk',0))p.push(pl(n('tk',0),'tarefa atrasada','tarefas atrasadas'));
 if(n('tk',1))p.push(pl(n('tk',1),'tarefa vence hoje','tarefas vencem hoje'));
 const bills=n('card')+n('bill');
 if(bills)p.push(pl(bills,'vencimento financeiro','vencimentos financeiros'));
 if(n('hb'))p.push(items.find(x=>x.k==='hb').t.toLowerCase());
 return p.join('; ')||(items.length+' itens pedem atenção');
}
const digestDismissKey=()=> 'hub-digest-dismiss:'+String(SY.uid||'local');
function refreshDailySummary(){
 const box=$('#daily-summary');if(!box)return;
 const R=remCfg();let dismissed=false;
 try{dismissed=localStorage.getItem(digestDismissKey())===T}catch(e){}
 const items=R.on&&nowH()>=R.hh&&!dismissed?attention():[];
 const html=items.length?(box.closest('#attb')?'<div class="actions"><button class="pill" data-v="avisos">Ver lembretes</button><button class="pill" data-a="dismiss-digest" aria-label="Dispensar resumo do dia">Dispensar resumo</button></div>':S.view==='avisos'?'<div class="actions"><button class="pill" data-a="dismiss-digest" aria-label="Dispensar resumo do dia">Dispensar resumo</button></div>':`<h2>Resumo do dia</h2><p>${esc(dailyDigestText(items))}.</p><div class="actions"><button class="pill" data-a="dismiss-digest" aria-label="Dispensar resumo do dia">Dispensar</button></div>`):'';
 if(box.dataset.sig!==html){box.innerHTML=html;box.dataset.sig=html}
 box.hidden=!html;
}
function dismissDailySummary(){
 try{localStorage.setItem(digestDismissKey(),T)}catch(e){}
 const box=$('#daily-summary');if(box)box.hidden=true;
 const heading=$('#main h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
}
function digest(){
 const R=remCfg();if(!R.on||nowH()<R.hh)return;
 refreshDailySummary();
 const key='hub-rem-last:'+String(SY.uid||'local');let last='';
 try{last=localStorage.getItem(key)||localStorage.getItem('hub-rem-last')||''}catch(e){}
 if(last===T)return;
 const items=attention();if(!items.length)return;
 try{localStorage.setItem(key,T)}catch(e){}
 notifyBrowser('Resumo do dia',dailyDigestText(items));
}
setInterval(digest,60000);setTimeout(digest,3000);
