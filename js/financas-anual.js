function finYearNetCents(F,year){
 const pref=year+'-',net={};F.acc.forEach(a=>net[a.id]=0);
 const defId=F.acc[0]&&F.acc[0].id;
 for(const t of F.tx||[]){
  if(!t.d||!t.d.startsWith(pref))continue;
  const ac=F.acc.some(a=>a.id===t.ac)?t.ac:defId,c=Math.round((+t.v||0)*100);
  if(t.k==='in'&&ac)net[ac]=(net[ac]||0)+c;
  else if(t.k==='out'&&ac)net[ac]=(net[ac]||0)-c;
  else if(t.k==='tr'){if(ac)net[ac]=(net[ac]||0)-c;if(t.to&&F.acc.some(a=>a.id===t.to))net[t.to]=(net[t.to]||0)+c}
 }
 return net;
}
function finArchiveYear(year){
 const F=finInit(),y=+year,curY=today.getFullYear();
 if(!Number.isInteger(y)||y>=curY)return false;
 if(F.archives.some(x=>x.year===y))return false;
 const pref=y+'-',archivedTx=F.tx.filter(t=>t.d&&t.d.startsWith(pref));
 if(!archivedTx.length)return false;
 if(typeof snapPut==='function')snapPut('Antes de arquivar Finanças '+y);
 const closingMonths=new Set((F.closings||[]).filter(e=>e.month.startsWith(pref)).map(e=>e.month));
 const closingCaps=Object.fromEntries(closingNet(F,closingMonths));
 for(const month of closingMonths)if(!(month in closingCaps))closingCaps[month]=F.closingRetained?.[month]||0;
 const net=finYearNetCents(F,y),payload={year:y,tx:archivedTx,net,archivedAt:Date.now(),count:archivedTx.length};
 if(typeof idbPut==='function')idbPut('fin-archive-'+y,JSON.stringify(payload));
 if(typeof DBr!=='undefined'&&DBr&&typeof P==='string')DBr.doc(P+'fin-archive-'+y).set(payload).catch(()=>{});
 F.acc.forEach(a=>{a.ini=r2((+a.ini||0)+(net[a.id]||0)/100)});
 F.tx=F.tx.filter(t=>!t.d||!t.d.startsWith(pref));
 F.archives.push({year:y,count:archivedTx.length,archivedAt:payload.archivedAt,closingCaps,investments:archivedTx.filter(isInvestment)});
 F.archives.sort((a,b)=>b.year-a.year);
 return true;
}
async function finUnarchiveYear(year){
 const F=finInit(),y=+year;
 let payload=null;
 if(typeof idbGet==='function'){const raw=await idbGet('fin-archive-'+y);if(raw&&typeof raw==='string')try{payload=JSON.parse(raw)}catch(e){}}
 if(!payload&&typeof DBr!=='undefined'&&DBr&&typeof P==='string'){try{const doc=await DBr.doc(P+'fin-archive-'+y).get();if(doc.exists)payload=doc.data()}catch(e){}}
 if(!payload||!Array.isArray(payload.tx)){toast('Arquivo de '+y+' não encontrado neste aparelho nem na nuvem.');return false}
 const seen=new Set(F.tx.map(t=>t.id)),restored=payload.tx.filter(t=>t&&!seen.has(t.id));
 F.tx.push(...restored);
 const net=payload.net||finYearNetCents({acc:F.acc,tx:restored},y);
 F.acc.forEach(a=>{a.ini=r2((+a.ini||0)-(net[a.id]||0)/100)});
 F.archives=F.archives.filter(x=>x.year!==y);
 render();toast('Lançamentos de '+y+' restaurados ('+restored.length+').');
 return true;
}

function finYear(y,account=S.fay??S.fac){
 const ms=[];for(let m=0;m<12;m++)ms.push(y===today.getFullYear()&&m>today.getMonth()?{f:new Date(y,m,1),p:'',tx:[],inc:0,out:0,by:{}}:finMonth((y-today.getFullYear())*12+m-today.getMonth(),false,account));
 const investments=investmentTotals(ms.flatMap(m=>m.tx));
 const by={},inc=ms.reduce((a,x)=>a+x.inc,0),out=ms.reduce((a,x)=>a+x.out,0);ms.forEach(x=>Object.entries(x.by).forEach(([k,v])=>{by[k]=(by[k]||0)+v}));
 return{y,ms,inc,out,by,...investments,tx:ms.flatMap(x=>x.tx)}}
function yearSummary(d,pv,cur){
 const L=[],sal=d.inc-d.out,rate=d.inc>0?Math.round(sal/d.inc*100):null,act=d.ms.map((m,i)=>({i,m,r:m.inc-m.out})).filter(x=>x.m.inc||x.m.out),n=act.length;
 if(!n)return [d.aporte||d.resgate||d.rendimento?'Há movimentações de investimento no período.':'Ainda não há lançamentos neste ano.'];
 L.push(`${cur?'Até agora, em':'Em'} ${d.y}, você recebeu ${BRL(d.inc)} e gastou ${BRL(d.out)}, ${sal>=0?'sobrando':'faltando'} ${BRL(Math.abs(sal))}${rate!==null&&sal>=0?` (taxa de poupança de ${rate}%)`:''}.`);
 if(pv.inc||pv.out){const lim=cur?today.getMonth()+1:12,sp=(x,k)=>x.ms.slice(0,lim).reduce((a,m)=>a+m[k],0),pc=(a,b)=>b>0?Math.round((a/b-1)*100):null,go=pc(sp(d,'out'),sp(pv,'out')),gi=pc(sp(d,'inc'),sp(pv,'inc'));L.push(`Em relação ${cur?'ao mesmo período de':'a'} ${d.y-1}${cur?' (jan a '+MES[today.getMonth()]+')':''}, os gastos ${go===null?'não têm base de comparação':Math.abs(go)<3?'ficaram praticamente iguais':(go>0?'subiram ':'caíram ')+Math.abs(go)+'%'} e as receitas ${gi===null?'não têm base de comparação':Math.abs(gi)<3?'ficaram praticamente iguais':(gi>0?'subiram ':'caíram ')+Math.abs(gi)+'%'}.`)}
 L.push(`Seu gasto médio é de ${BRL(d.out/n)} por mês, considerando os ${n} meses com lançamentos.`);
 const best=[...act].sort((a,b)=>b.r-a.r)[0],worst=[...act].sort((a,b)=>a.r-b.r)[0],big=[...act].sort((a,b)=>b.m.out-a.m.out)[0];
 if(n>1)L.push(`O melhor mês foi ${MES[best.i]} (${best.r>=0?'+':'−'}${BRL(Math.abs(best.r))}) e o pior foi ${MES[worst.i]} (${worst.r>=0?'+':'−'}${BRL(Math.abs(worst.r))}). O mês de maior gasto foi ${MES[big.i]} (${BRL(big.m.out)}).`);
 const pos=act.filter(x=>x.r>0).length;L.push(`Você fechou no positivo em ${pos} de ${n} meses.`);
 const cs=Object.keys(d.by).sort((a,b)=>d.by[b]-d.by[a]);if(cs.length)L.push(`A categoria que mais pesou foi ${cs[0]}, com ${Math.round(d.by[cs[0]]/d.out*100)}% dos gastos (${BRL(d.by[cs[0]])}, cerca de ${BRL(d.by[cs[0]]/n)} por mês).`);
 const gross=d.tx.filter(isExpense).reduce((a,t)=>a+(+t.v||0),0),fx=d.tx.filter(t=>isExpense(t)&&(t.rc||t.pc)).reduce((a,t)=>a+(+t.v||0),0);if(gross>0&&fx>0)L.push(`Antes dos estornos, ${Math.round(fx/gross*100)}% das despesas são recorrências ou parcelas.`);
 const bg=d.tx.filter(isExpense).sort((a,b)=>b.v-a.v)[0];if(bg)L.push(`O maior gasto isolado foi "${bg.t}", ${BRL(bg.v)}, em ${fmt(bg.d)}.`);
 const fut=finInit().tx.filter(t=>t.k==='out'&&t.pc&&t.d>T).reduce((a,t)=>a+t.v,0);if(cur&&fut>0)L.push(`Ainda há ${BRL(fut)} em parcelas a vencer.`);
 return L}
function relAnual(){
 const F=finInit();genRec();const Y=today.getFullYear()+S.fyr,d=finYear(Y),pv=finYear(Y-1),cur=Y===today.getFullYear(),sal=d.inc-d.out,rate=d.inc>0?Math.round(sal/d.inc*100):null;
 const act=d.ms.map((m,i)=>({i,m,r:m.inc-m.out})).filter(x=>x.m.inc||x.m.out),nAct=act.length||1,best=act.length>1?[...act].sort((a,b)=>b.r-a.r)[0].i:-1,worst=act.length>1?[...act].sort((a,b)=>a.r-b.r)[0].i:-1;
 const cs=Object.keys(d.by).sort((a,b)=>d.by[b]-d.by[a]).slice(0,14),maxr=c=>Math.max(1,...d.ms.map(m=>m.by[c]||0));
 const bigs=d.tx.filter(isExpense).sort((a,b)=>b.v-a.v).slice(0,10);
 const gross=d.tx.filter(isExpense).reduce((s,t)=>s+(+t.v||0),0);
 const fx=d.tx.filter(t=>isExpense(t)&&(t.rc||t.pc)).reduce((s,t)=>s+(+t.v||0),0),vr=gross-fx;
 const agg=o=>{const ks=Object.keys(o).sort((a,b)=>o[b]-o[a]).slice(0,8),mx=Math.max(1,...ks.map(k=>o[k]));return ks.map((k,i)=>`<div class="cat" style="grid-template-columns:minmax(80px,115px) 1fr auto"><span>${k.startsWith('#')?`<button class="chip tgc" data-a="tagv" data-id="${esc(k.slice(1))}">${esc(k)}</button>`:esc(k)}</span><div class="fb"><i style="width:${o[k]/mx*100}%;background:${PAL8[i%8]}"></i></div><small>${BRL(o[k])}</small></div>`).join('')};
 const sb={},tg={};d.tx.forEach(t=>{if(t.k!=='out')return;if(t.sub)sb[t.cat+' › '+t.sub]=(sb[t.cat+' › '+t.sub]||0)+t.v;tagsU(t).forEach(x=>{tg['#'+x]=(tg['#'+x]||0)+t.v})});
 const sum=yearSummary(d,pv,cur),csv=n=>String(n.toFixed(2)).replace('.',',');
 return `<div class="top"><div><span class="crumb">MEU HUB / FINANÇAS</span><h1>Finanças<span class="sub-ed">Relatório anual</span></h1></div><div class="actions"><button class="pill" data-a="fvw" data-id="mes">Voltar ao mês</button><select class="in" data-fac-year="1" aria-label="Filtrar relatório por conta"><option value="">Todas as contas</option>${accOpts(S.fay??S.fac)}</select><span style="display:inline-flex;gap:var(--space-2);align-items:center"><button class="pill" data-a="fyn" data-n="-1" aria-label="Ano anterior">‹</button><strong>${Y}</strong><button class="pill" data-a="fyn" data-n="1" aria-label="Próximo ano">›</button></span><button class="pill" data-a="fyn" data-n="0">Este ano</button><button class="pill dark" data-a="fexp">Exportar CSV</button></div></div><p id="fexpm" class="empty" role="status"></p>
 <div class="rv4"><div class="stat c-g"><span>Receitas de ${Y}</span><strong>${BRL(d.inc)}</strong></div><div class="stat c-p"><span>Despesas de ${Y}</span><strong>${BRL(d.out)}</strong></div><div class="stat ${sal<0?'c-y':'c-b'}"><span>Resultado do ano${rate!==null?' · poupança '+rate+'%':''}</span><strong>${BRL(sal)}</strong></div><div class="stat c-y"><span>Gasto médio por mês</span><strong>${BRL(d.out/nAct)}</strong></div></div>
 <div class="cards" style="margin-top:var(--space-3)">
 <div class="panel c4"><h2>Resumo de ${Y}</h2><p>Aportes ${BRL(d.aporte)} · Resgates ${BRL(d.resgate)} · Rendimentos ${BRL(d.rendimento)}</p>${sum.map(s=>`<p style="margin:0 0 var(--space-2)">${esc(s)}</p>`).join('')}</div>
 <div class="panel c2"><h2>Fixo e variável</h2>${gross>0?`<div class="cat" style="grid-template-columns:80px 1fr auto"><span>Fixo</span><div class="fb"><i style="width:${fx/gross*100}%;background:var(--blue)"></i></div><small>${BRL(fx)} (${Math.round(fx/gross*100)}%)</small></div><div class="cat" style="grid-template-columns:80px 1fr auto"><span>Variável</span><div class="fb"><i style="width:${vr/gross*100}%;background:var(--pink)"></i></div><small>${BRL(vr)} (${Math.round(vr/gross*100)}%)</small></div><p class="empty" style="padding:0">Valores antes dos estornos. Fixo inclui recorrências e parcelas.</p>`:'<p class="empty">Sem despesas neste ano.</p>'}</div>
 <div class="panel"><h2>Receitas e despesas mês a mês</h2>${barsSvg(d.ms.map((m,i)=>({f:m.f,inc:m.inc,out:m.out,fut:cur&&i>today.getMonth()})))}<div class="bar" style="margin:var(--space-2) 0 0;font-size:var(--type-small)"><span><i class="lg" style="background:var(--s1)"></i>Receitas</span><span><i class="lg" style="background:var(--s2)"></i>Despesas</span><span><i class="lg" style="background:var(--ink)"></i>Saldo do mês</span></div></div>
 <div class="panel"><h2>Cascata do ano</h2>${d.inc||d.out?waterSvg(waterSteps(d.by,d.inc,d.out)):'<p class="empty">Sem lançamentos neste ano.</p>'}<p class="empty" style="padding:var(--space-1) 0 0">Das receitas do ano, quanto foi para cada categoria até chegar ao resultado.</p></div>
 <div class="panel"><h2>Mês a mês</h2><div style="overflow-x:auto"><table class="yt"><thead><tr><th>Mês</th><th>Receitas</th><th>Despesas</th><th>Resultado</th><th>Poupança</th></tr></thead><tbody>${d.ms.map((m,i)=>{const r=m.inc-m.out;return `<tr><td>${MES[i]}${i===best?' <span class="chip c-g">melhor</span>':i===worst?' <span class="chip c-p">pior</span>':''}</td><td>${BRL(m.inc)}</td><td>${BRL(m.out)}</td><td class="${r<0?'neg':'pos'}">${m.inc||m.out?BRL(r):'–'}</td><td>${m.inc>0?Math.round(r/m.inc*100)+'%':'–'}</td></tr>`}).join('')}<tr style="font-weight:600"><td>Total</td><td>${BRL(d.inc)}</td><td>${BRL(d.out)}</td><td class="${sal<0?'neg':'pos'}">${BRL(sal)}</td><td>${rate!==null?rate+'%':'–'}</td></tr></tbody></table></div></div>
 <div class="panel"><h2>Categorias ao longo do ano</h2>${cs.length?`<div style="overflow-x:auto"><div class="ymx" style="min-width:560px"><span></span>${MES.map(m=>`<small class="ymh">${m}</small>`).join('')}<span class="ymh">Total</span>${cs.map(c=>{const mx=maxr(c);return `<span class="ymc">${esc(c)}</span>${d.ms.map((m,i)=>{const v=m.by[c]||0,l=v>0?Math.ceil(4*v/mx):0;return `<i class="hm p${l}" title="${MES[i]} · ${esc(c)}: ${BRL(v)}"></i>`}).join('')}<small class="ymt">${BRL(d.by[c])}</small>`}).join('')}</div></div><p class="empty" style="padding:var(--space-2) 0 0">Cada linha tem a própria escala: o quadrado mais escuro é o mês de maior gasto daquela categoria. Média por mês com movimento: ${cs.slice(0,3).map(c=>esc(c)+' '+BRL(d.by[c]/nAct)).join(' · ')}.</p>`:'<p class="empty">Sem despesas neste ano.</p>'}</div>
 <div class="panel c2"><h2>Maiores gastos do ano</h2>${bigs.map(t=>`<div class="item"><div class="t">${esc(t.t)}<small>${fmt(t.d)} · ${esc(t.cat)}${t.sub?' › '+esc(t.sub):''}</small></div><strong class="neg">− ${BRL(t.v)}</strong></div>`).join('')||'<p class="empty">Sem despesas neste ano.</p>'}</div>
 <div class="panel c2"><h2>Subcategorias do ano</h2>${agg(sb)||'<p class="empty">Preencha a subcategoria nos lançamentos para ver o detalhe.</p>'}</div>
 <div class="panel c2"><h2>Etiquetas do ano</h2>${agg(tg)||'<p class="empty">Etiquete lançamentos para ver o total por etiqueta.</p>'}</div>
 </div>`}
function exportYear(){
 const Y=today.getFullYear()+S.fyr,d=finYear(Y),m=$('#fexpm'),nAct=d.ms.filter(x=>x.inc||x.out).length||1,f=n=>String(n.toFixed(2)).replace('.',',');
 const rows=[['Relatório financeiro',Y],[],['Mês','Receitas','Despesas','Resultado','Aportes','Resgates','Rendimentos'],...d.ms.map((x,i)=>[MES[i],f(x.inc),f(x.out),f(x.inc-x.out),f(x.aporte||0),f(x.resgate||0),f(x.rendimento||0)]),['Total',f(d.inc),f(d.out),f(d.inc-d.out),f(d.aporte),f(d.resgate),f(d.rendimento)],[],['Categoria','Total','Média por mês com movimento','% dos gastos'],...Object.keys(d.by).sort((a,b)=>d.by[b]-d.by[a]).map(c=>[c,f(d.by[c]),f(d.by[c]/nAct),d.out?Math.round(d.by[c]/d.out*100)+'%':'0%'])];
 const csv='\uFEFF'+rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(';')).join('\r\n');
 siteSave('relatorio-financeiro-'+Y+'.csv',csv,'text/csv');if(m)m.textContent='Relatório baixado.';
}

/* ===== Correções: resumo comparável e validação de transferência ===== */
