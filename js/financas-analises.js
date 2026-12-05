function analysisExpenses(){
 const current=finMonth(),previous=finMonth(S.fmo-1),last=f=>dimOf(f.getFullYear(),f.getMonth());
 const count=S.fmo===0?today.getDate():S.fmo<0?last(current.f):0;
 const oldCount=S.fmo===0?Math.min(count,last(previous.f)):last(previous.f);
 const summarize=(m,days)=>sumAbated(m.tx.filter(t=>+t.d.slice(8)<=days));
 const now=summarize(current,count),before=summarize(previous,oldCount);
 const rows=[...new Set([...Object.keys(now.by),...Object.keys(before.by)])].filter(c=>now.by[c]||before.by[c])
  .map(c=>({c,v:now.by[c]||0,p:before.by[c]||0})).sort((a,b)=>b.v-a.v||b.p-a.p||a.c.localeCompare(b.c));
 const interval=(f,days)=>`1 a ${days} ${MES[f.getMonth()]} ${f.getFullYear()}`;
 return {current,now,before,rows,count,cut:count?ds(add(current.f,count-1)):'',
  currentLabel:count?interval(current.f,count):'',previousLabel:interval(previous.f,oldCount)};
}
function analysisDifference(current,previous){
 const change=r2(current-previous),amount=(change>0?'+':change<0?'−':'')+BRL(Math.abs(change));
 if(!(previous>0)||current<0)return `${amount} · sem base percentual`;
 const pct=Math.round(change/previous*100);
 return `${amount} (${PRIV?'percentual oculto':(pct>0?'+':'')+pct+'%'})`;
}
function analysisRecentChanges(now,count,cut){
 if(S.fmo!==0||!count)return '';
 const prior=[1,2,3].map(i=>{const month=finMonth(-i),days=Math.min(count,dimOf(month.f.getFullYear(),month.f.getMonth())),tx=month.tx.filter(t=>+t.d.slice(8)<=days);return {month,days,tx,sum:sumAbated(tx)}}).filter(x=>x.tx.some(isExpense));
 if(prior.length<2)return '';
 const categories=new Set([...Object.keys(now.by),...prior.flatMap(x=>Object.keys(x.sum.by))]);
 const changes=[...categories].map(c=>{const avg=prior.reduce((n,x)=>n+(x.sum.by[c]||0),0)/prior.length,value=now.by[c]||0;return {c,avg,value,delta:value-avg}}).filter(x=>x.avg>0&&x.value>=0&&Math.abs(x.delta)>=20&&Math.abs(x.delta)/x.avg>=.3).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)).slice(0,3);
 if(!changes.length)return '';
 return `<details data-analysis-recent><summary>Mudanças para conferir</summary><p class="empty">Comparação até o dia ${count}, com ${prior.length} de 3 meses anteriores que têm despesas registradas. Mostra diferenças de pelo menos R$ 20 e 30%; meses podem estar incompletos. Não é uma previsão.</p>${changes.map(x=>`<div class="item"><div class="t">${esc(x.c)}<small>Média dos períodos: ${BRL(x.avg)} · agora: ${BRL(x.value)} · diferença: ${analysisDifference(x.value,x.avg)}</small></div>${x.value?`<button class="pill" data-a="analysis-extract" data-id="${esc(x.c)}" data-cut="${cut}">Ver lançamentos</button>`:''}</div>`).join('')}</details>`;
}
function analysisCategories(){
 const {current,now,before,rows,count,cut,currentLabel,previousLabel}=analysisExpenses();
 const header='<h2 id="finance-category-analysis" tabindex="-1">Despesas por categoria</h2>';
 if(!count)return header+'<p class="empty">O mês selecionado ainda não começou. Consulte as movimentações agendadas no extrato ou em Projeções.</p>';
 if(!rows.length&&now.out===0&&before.out===0)return `${header}<p class="empty">${currentLabel} × ${previousLabel} · ${S.fac?esc(accName(S.fac)):'Todas as contas e cartões'}.</p><p class="empty">Sem despesas nos dois períodos. A comparação usa lançamentos disponíveis; a ausência de registro não garante ausência de gasto.${finInit().archives?.length?' Há dados arquivados fora desta comparação.':''}</p>`;
 const expenses=current.tx.filter(t=>isExpense(t)&&t.d<=cut),uncategorized=expenses.filter(t=>!String(t.cat||'').trim()),gross=expenses.reduce((n,t)=>n+Math.max(0,+t.v||0),0),missing=uncategorized.reduce((n,t)=>n+Math.max(0,+t.v||0),0);
 const coverage=expenses.length?`<p class="empty">Cobertura de categorias: ${uncategorized.length} de ${expenses.length} despesas sem categoria${gross&&!PRIV?` (${Math.round(missing/gross*100)}% do valor bruto)` : ''}. Estornos não entram nessa proporção. ${uncategorized.length?'Confira os lançamentos antes de interpretar tendências.':''}</p>${uncategorized.length?`<button class="pill" data-a="finance-review-open" data-id="${esc(uncategorized[0].id)}">Conferir despesa sem categoria</button>`:''}`:'';
 const selection=rows.find(r=>r.c===ANALYSIS_CAT),positive=rows.filter(r=>r.v>0),R=69,C=2*Math.PI*R;
 const diff=analysisDifference(now.out,before.out),signed=rows.some(r=>r.v<0);
 const drivers=rows.map(r=>({...r,delta:r2(r.v-r.p)})).filter(r=>r.delta!==0).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)||a.c.localeCompare(b.c)).slice(0,3);
 let start=0;
 const slices=positive.map(r=>{
  const i=rows.indexOf(r),len=r.v/now.out*C,offset=start;start+=len;
  return `<circle class="analysis-slice${selection&&r.c!==selection.c?' muted':''}" data-a="analysis-cat" data-id="${esc(r.c)}" cx="100" cy="100" r="${R}" fill="none" stroke="${PAL8[i%PAL8.length]}" stroke-width="26" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-offset}" transform="rotate(-90 100 100)"><title>${esc(r.c)}: ${BRL(r.v)}</title></circle>`;
 }).join('');
 const chart=!signed&&positive.length&&now.out>0?`<svg class="fs analysis-donut" viewBox="0 0 200 200" role="img" aria-label="Despesas por categoria. As categorias também podem ser selecionadas na lista.">${slices}
  <text x="100" y="94" text-anchor="middle">${selection?esc(selection.c.length>22?selection.c.slice(0,21)+'…':selection.c):'Despesas realizadas'}</text>
  <text x="100" y="116" text-anchor="middle" class="analysis-donut-value">${BRL(selection?selection.v:now.out)}</text></svg>`:
  signed?'<p class="empty">Há despesas com valor negativo. Confira os totais na lista.</p>':'<p class="empty">Sem despesas realizadas neste período.</p>';
 return `${header}<p class="empty">${currentLabel} × ${previousLabel} · ${S.fac?esc(accName(S.fac)):'Todas as contas e cartões'}. Considera apenas lançamentos disponíveis; ausência de registro não garante ausência de gasto.${finInit().archives?.length?' Há dados arquivados fora desta comparação.':''}</p>
 ${coverage}<p class="empty">Análise calculada com os registros disponíveis agora; alterações e sincronizações podem mudar os resultados.</p><div class="analysis-net"><div><small>Despesas líquidas</small><strong>${BRL(now.out)}</strong></div><div><small>Variação frente ao período anterior</small><strong>${diff}</strong></div></div>
 ${rows.length?`<div class="analysis-categories"><div>${chart}</div><div>
 <h3>Por categoria</h3>
 ${rows.map((r,i)=>`<button class="analysis-category-row item" data-a="analysis-cat" data-id="${esc(r.c)}" aria-pressed="${selection?.c===r.c}">
  <span class="analysis-dot" style="background:${PAL8[i%PAL8.length]}"></span>
  <span class="t">${esc(r.c)}<small>${analysisDifference(r.v,r.p)}</small></span><span class="analysis-value"><strong>${BRL(r.v)}</strong>${!signed&&now.out>0&&!PRIV?`<small>${Math.round(r.v/now.out*100)}% do total</small>`:''}</span></button>`).join('')}
 ${selection&&selection.v>0?`<button class="pill dark" data-a="analysis-extract" data-id="${esc(selection.c)}" data-cut="${cut}">Ver lançamentos de ${esc(selection.c)}</button>`:''}
 </div></div>`:'<p class="empty">Sem despesas nos dois períodos.</p>'}
 ${analysisRecentChanges(now,count,cut)}${drivers.length?`<details><summary>O que mais mudou nas categorias</summary><p class="empty">${currentLabel} comparado com ${previousLabel}. Diferenças individuais podem se compensar.${S.fmo===0?' O mês está em andamento; a comparação usa os mesmos dias do mês anterior.':''}</p>${drivers.map(r=>`<div class="item"><div class="t">${esc(r.c)}<small>${BRL(r.p)} → ${BRL(r.v)} · ${analysisDifference(r.v,r.p)}</small></div>${r.v?`<button class="pill" data-a="analysis-extract" data-id="${esc(r.c)}" data-cut="${cut}">Ver lançamentos atuais</button>`:''}</div>`).join('')}</details>`:''}`;
}
function yoyPanel(){
 const F=finInit(),f=new Date(today.getFullYear(),today.getMonth()+S.fmo,1),Y=f.getFullYear(),m=f.getMonth(),part=S.fmo===0,dc=part?today.getDate():31,exp=(S.fyo||'out')==='out';
 const ok=t=>!S.fac||accId(t)===S.fac||t.to===S.fac;
 const sum=(y,m1,m2,dm)=>sumAbated(F.tx.filter(t=>{if(!ok(t))return false;const yy=+t.d.slice(0,4),mo=+t.d.slice(5,7)-1,dd=+t.d.slice(8);return yy===y&&mo>=m1&&mo<=m2&&(mo<m2||dd<=dm)}));
 const c1=sum(Y,m,m,dc),p1=sum(Y-1,m,m,dc),c2=sum(Y,0,m,dc),p2=sum(Y-1,0,m,dc),mn=MES[m],per=mn+' '+Y+' × '+mn+' '+(Y-1)+(part?' (até o dia '+dc+')':'');
 const head=`<h2>Comparação com o ano anterior</h2><p class="empty" style="padding:0 0 var(--space-2)">${per}</p>`;
 if(!(p1.inc+p1.out)&&!(p2.inc+p2.out))return head+`<p class="empty">Ainda não há lançamentos em ${Y-1} para comparar. Importe um extrato antigo na aba Regras e importação para ver a comparação.</p>`;
 const dl=(c,p,bad)=>{if(!p)return c?'<span class="empty" style="padding:0">novo</span>':'–';const v=Math.round((c-p)/p*100);return `<span class="${v===0?'':(bad?v>0:v<0)?'neg':'pos'}">${v>0?'+':''}${v}%</span>`};
 const row=(l,c,p,bad)=>`<tr><th scope="row" style="text-align:left;font-weight:400">${l}</th><td>${BRL(p)}</td><td>${BRL(c)}</td><td>${dl(c,p,bad)}</td></tr>`;
 const r1=c1.inc-c1.out,r0=p1.inc-p1.out,y1=c2.inc-c2.out,y0=p2.inc-p2.out;
 const cats=[...new Set([...Object.keys(c1.by),...Object.keys(p1.by)])].map(k=>({k,c:c1.by[k]||0,p:p1.by[k]||0})).sort((a,b)=>Math.max(b.c,b.p)-Math.max(a.c,a.p)).slice(0,8);
 const up=[...cats].sort((a,b)=>(b.c-b.p)-(a.c-a.p)),ins=[];
 if(p1.out>0)ins.push(`Despesas ${c1.out>=p1.out?(Math.round((c1.out/p1.out-1)*100)+'% maiores'):(Math.round((1-c1.out/p1.out)*100)+'% menores')} que no mesmo período de ${Y-1}.`);
 if(up[0]&&up[0].c-up[0].p>0)ins.push(`Maior aumento: <strong>${esc(up[0].k)}</strong> (+${BRL(up[0].c-up[0].p)}).`);
 const dn=up[up.length-1];if(dn&&dn.c-dn.p<0)ins.push(`Maior queda: <strong>${esc(dn.k)}</strong> (−${BRL(dn.p-dn.c)}).`);
 return head+`${ins.length?`<p style="margin:0 0 var(--space-2)">${ins.join(' ')}</p>`:''}<div class="two" style="gap:var(--space-4)"><div><div style="overflow-x:auto"><table class="yt"><thead><tr><th scope="col"></th><th scope="col">${Y-1}</th><th scope="col">${Y}</th><th scope="col">Variação</th></tr></thead><tbody>${row('Receitas do mês',c1.inc,p1.inc,false)}${row('Despesas do mês',c1.out,p1.out,true)}${row('Resultado do mês',r1,r0,false)}${row('Receitas jan–'+mn,c2.inc,p2.inc,false)}${row('Despesas jan–'+mn,c2.out,p2.out,true)}${row('Resultado jan–'+mn,y1,y0,false)}</tbody></table></div>
 <h3 class="gh">Despesas por categoria</h3>${cats.map(x=>{const mx=Math.max(x.c,x.p,1);return `<div class="cat" style="grid-template-columns:110px 1fr auto"><span>${esc(x.k)}</span><div aria-hidden="true"><div class="fb" style="height:7px;margin-bottom:var(--space-1)"><i style="width:${x.p/mx*100}%;background:var(--mute)"></i></div><div class="fb" style="height:7px"><i style="width:${x.c/mx*100}%;background:var(--pink)"></i></div></div><small>${BRL(x.p)} → ${BRL(x.c)} ${dl(x.c,x.p,true)}</small></div>`}).join('')||'<p class="empty">Sem despesas nesses períodos.</p>'}</div>
 <div><div class="top" style="margin:0 0 var(--space-2)"><h3 class="gh" style="margin:0">Mês a mês: ${Y-1} × ${Y}</h3><span style="display:flex;gap:var(--space-2)"><button class="pill ${exp?'on':''}" data-a="fyo" data-id="out" aria-pressed="${exp}">Despesas</button><button class="pill ${!exp?'on':''}" data-a="fyo" data-id="in" aria-pressed="${!exp}">Receitas</button></span></div>${yoySvg(Y,exp)}<div class="bar" style="margin:var(--space-2) 0 0;font-size:var(--type-small)"><span><i class="lg" style="background:var(--mute)"></i>${Y-1}</span><span><i class="lg" style="background:${exp?'var(--pink)':'var(--green)'}"></i>${Y}</span></div></div></div>`}
function yoySvg(Y,exp){
 const F=finInit(),ok=t=>!S.fac||accId(t)===S.fac||t.to===S.fac,k=exp?'out':'in',ser=y=>{const a=Array(12).fill(0);F.tx.forEach(t=>{if(t.k===k&&ok(t)&&+t.d.slice(0,4)===y)a[+t.d.slice(5,7)-1]+=t.v});return a};
 const A=ser(Y-1),B=ser(Y),mx=Math.max(1,...A,...B),W=520,H=235,L=42,R=8,T0=12,Bt=26,pw=W-L-R,ph=H-T0-Bt,gw=pw/12,bw=Math.min(18,gw/2-3),y=v=>T0+ph*(1-v/mx);
 let g='';for(let i=0;i<=4;i++){const v=mx*i/4;g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${K(v)}</text>`}
 const bar=(x0,v,fill,lb)=>v>0?`<rect x="${x0}" y="${y(v)}" width="${bw}" height="${T0+ph-y(v)}" rx="2" fill="${fill}"><title>${lb}: ${BRL(v)}</title></rect>`:'';
 const bars=A.map((a,i)=>{const cx=L+gw*(i+.5);return bar(cx-bw-1,a,'var(--mute)',MES[i]+' '+(Y-1))+bar(cx+1,B[i],exp?'var(--pink)':'var(--green)',MES[i]+' '+Y)+`<text x="${cx}" y="${H-10}" text-anchor="middle">${MES[i]}</text>`}).join('');
 const tt=a=>a.reduce((s,v)=>s+v,0);
 return `<svg class="fs" viewBox="0 0 ${W} ${H}" role="img" aria-label="${exp?'Despesas':'Receitas'} por mês, ${Y-1} e ${Y}. Total ${Y-1}: ${BRL(tt(A))}. Total ${Y}: ${BRL(tt(B))}">${g}${bars}</svg>`}

function lineChart(){
 const F=finInit(),f=new Date(today.getFullYear(),today.getMonth()+S.fmo,1),y0=f.getFullYear(),m0=f.getMonth(),N=dimOf(y0,m0),p=ds(f).slice(0,7),cut=S.fmo===0?today.getDate():S.fmo<0?N:0,sal=S.flm==='sal',fa=S.fac;
 const okf=t=>!fa||accId(t)===fa||(t.k==='tr'&&t.to===fa),act=Array(N+1).fill(0),sch=Array(N+1).fill(0),expenseDays=new Set();let varSum=0;
 F.tx.forEach(t=>{if(t.d.slice(0,7)!==p||!okf(t))return;if(t.k==='tr'&&!(sal&&fa))return;const d=+t.d.slice(8),v=t.k==='iv'?0:t.k==='in'?t.v:t.k==='out'?-t.v:((accId(t)===fa?-t.v:0)+(t.to===fa?t.v:0));if(t.d>T)sch[d]+=v;else{act[d]+=v;if(isExpense(t)&&!t.rc&&!t.pc){varSum+=t.v;expenseDays.add(t.d)}}});
 F.rec.forEach(r=>{if(fa&&r.ac!==fa&&!(fa===F.acc[0].id&&!r.ac))return;const dd=Math.min(+r.day||1,N),d=ds(new Date(y0,m0,dd)),id='r_'+r.id+'_'+p;if(d>T&&recurringAllowed(r,d)&&!F.tx.some(t=>t.id===id))sch[dd]+=r.k==='in'?r.v:-r.v});
 const off=sal?openBal(p+'-01'):0,avg=S.fmo===0&&cut>0?varSum/cut:0,A=[off];let c=off;for(let d=1;d<=cut;d++){c+=act[d];A.push(c)}
 const now=A[cut]!==undefined?A[cut]:off,Pj=[[cut,now]];let c2=now;for(let d=cut+1;d<=N;d++){c2+=sch[d]-avg;Pj.push([d,c2])}
 const W=420,H=240,L=42,R=8,T0=12,B=26,pw=W-L-R,ph=H-T0-B,vals=[0,...A,...Pj.map(q=>q[1])],hi=Math.max(4,...vals),lo=Math.min(0,...vals),y=v=>T0+ph*(hi-v)/((hi-lo)||1),x=d=>L+pw*d/N;
 let g='';for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4;g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${K(v)}</text>`}
 for(let d=5;d<=N;d+=5)g+=`<text x="${x(d)}" y="${H-8}" text-anchor="middle">${d}</text>`;
 const pa=A.map((v,d)=>x(d)+','+y(v)).join(' '),pp=Pj.map(q=>x(q[0])+','+y(q[1])).join(' '),end=Pj[Pj.length-1][1];
 const svg=`<svg class="fs" viewBox="0 0 ${W} ${H}" role="img" aria-label="${sal?'Saldo':'Resultado'} acumulado no mês com projeção">${g}<line x1="${L}" x2="${W-R}" y1="${y(0)}" y2="${y(0)}" stroke="var(--mute)" stroke-dasharray="2 4"/>${S.fmo===0?`<line x1="${x(cut)}" x2="${x(cut)}" y1="${T0}" y2="${H-B}" stroke="var(--mute)" stroke-dasharray="2 4"/>`:''}<polyline points="${pa}" fill="none" stroke="var(--s1)" stroke-width="2.5"/><polyline points="${pp}" fill="none" stroke="${end<0?'var(--neg)':'var(--s1d)'}" stroke-width="2.5" stroke-dasharray="6 5"/><circle cx="${x(cut)}" cy="${y(now)}" r="4" fill="var(--s1d)"/></svg>`;
 return{svg,now,end,avg,days:cut,expenseDays:expenseDays.size,limited:S.fmo===0&&(cut<7||expenseDays.size<3),proj:S.fmo>=0&&cut<N}}
function heatPanel(){
 const F=finInit(),f=new Date(today.getFullYear(),today.getMonth()+S.fmo,1),last=ds(new Date(f.getFullYear(),f.getMonth()+1,0)),end=S.fmo===0?T:last,ed=new Date(end+'T00:00'),W=16,start=add(ed,-((ed.getDay()+6)%7)-(W-1)*7),sp={};
 F.tx.forEach(t=>{if(!isExpense(t)||(S.fac&&accId(t)!==S.fac))return;sp[t.d]=(sp[t.d]||0)+t.v});
 const cells=[],dw=Array(7).fill(0),dn=Array(7).fill(0);let mx=0;
 for(let i=0;i<W*7;i++){const d=ds(add(start,i)),v=sp[d]||0,fut=d>end;cells.push({d,v,fut});if(!fut){mx=Math.max(mx,v);dw[i%7]+=v;dn[i%7]++}}
 const lv=v=>v<=0?0:Math.ceil(4*v/mx),avg=dw.map((v,i)=>dn[i]?v/dn[i]:0),ma=Math.max(...avg),top=avg.indexOf(ma),recorded=cells.filter(c=>!c.fut&&c.v>0).length;
 return `<h2>Mapa de calor de gastos</h2><div class="hmap" style="grid-template-columns:repeat(${W},1fr);width:100%;max-width:${W*26}px" role="img" aria-label="Gasto por dia nas últimas ${W} semanas">${cells.map(c=>`<i class="hm p${lv(c.v)}${c.fut?' fut':''}" title="${fmt(c.d)}: ${BRL(c.v)}" data-a="fday" data-id="${c.d}"></i>`).join('')}</div>
 <p class="empty" style="padding:var(--space-2) 0">Cada quadrado é um dia (colunas: semanas, de segunda a domingo; cor mais forte = mais gasto). Clique num dia para ver os detalhes no calendário.</p>
 <p class="empty" style="padding:0 0 var(--space-2)">Período: ${fmt(ds(start))} a ${fmt(end)} · ${recorded} ${recorded===1?'dia com despesas registradas':'dias com despesas registradas'}. Médias incluem dias sem despesas registradas.${recorded<4?' Ainda há poucos dias com despesas para apontar um padrão.':ma>0?` Maior média no período: <strong>${DOWF[top]}</strong> (${BRL(ma)}).`:''}</p>${DOW.map((n,i)=>`<div class="cat" style="grid-template-columns:34px 1fr auto;margin-bottom:var(--space-1)"><span>${n}</span><div class="fb"><i style="width:${ma?avg[i]/ma*100:0}%;background:${i===top&&ma?'var(--s1)':'var(--pink)'}"></i></div><small>${BRL(avg[i])}</small></div>`).join('')}`}
function evoPanel(){
 const n=6,ms=[];for(let i=n-1;i>=0;i--)ms.push(finMonth(S.fmo-i));
 const tot=c=>ms.reduce((a,m)=>a+(m.by[c]||0),0),cats=[...new Set(ms.flatMap(m=>Object.keys(m.by)))].sort((a,b)=>(ms[n-1].by[b]||0)-(ms[n-1].by[a]||0)||tot(b)-tot(a)).slice(0,8),mn=MES[ms[n-1].f.getMonth()];
 if(!cats.length)return '<h2>Evolução por categoria</h2><p class="empty">Sem despesas nos últimos 6 meses.</p>';
 return `<h2>Evolução por categoria</h2><p class="empty" style="padding:0 0 var(--space-2)">Últimos 6 meses, até ${mn}. A etiqueta compara com o mês anterior.</p>${cats.map(c=>{const v=ms.map(m=>m.by[c]||0),mx=Math.max(1,...v),cur=v[n-1],pr=v[n-2],pts=v.map((x,i)=>[4+i*(112/(n-1)),24-20*x/mx]),pct=pr>0?Math.round((cur/pr-1)*100):null,lp=pts[n-1];
  const badge=pr>0?(Math.abs(pct)<5?'<span class="chip c-b">≈ igual</span>':`<span class="chip ${pct>0?'c-p':'c-g'}">${pct>0?'+':''}${pct}%</span>`):cur>0?'<span class="chip c-y">novo</span>':'';
  return `<div class="item"><div class="t">${esc(c)}<small>${BRL(cur)} em ${mn}${pr>0?' · mês anterior '+BRL(pr):''}</small></div><svg class="fs mini" viewBox="0 0 120 28" style="width:110px;flex:none" role="img" aria-label="Evolução de ${esc(c)}"><polyline points="${pts.map(q=>q.join(',')).join(' ')}" fill="none" stroke="var(--s1)" stroke-width="2"/><circle cx="${lp[0]}" cy="${lp[1]}" r="3" fill="var(--s1d)"/></svg>${badge}</div>`}).join('')}`}
function calPanel(){
 const F=finInit(),f=new Date(today.getFullYear(),today.getMonth()+S.fmo,1),y=f.getFullYear(),m=f.getMonth(),N=dimOf(y,m),p=ds(f).slice(0,7),off=(f.getDay()+6)%7,ok=t=>!S.fac||accId(t)===S.fac||t.to===S.fac,days={};
 const g=d=>(days[d]=days[d]||{inc:0,out:0,ev:[],tx:[]});
 F.tx.forEach(t=>{if(t.d.slice(0,7)!==p||!ok(t))return;const o=g(+t.d.slice(8));o.tx.push(t);if(isIncome(t))o.inc+=t.v;else if(isExpense(t))o.out+=t.v});
 F.bills.filter(b=>(!b.rec||!F.rec.some(r=>r.id===b.rec))&&(!S.fac||b.ac===S.fac)).forEach(b=>{const day=Math.min(+b.day||1,N);if(billInRange(b,ds(new Date(y,m,day))))g(day).ev.push({t:'Conta: '+b.n,v:b.v,c:'y'})});
 F.rec.forEach(r=>{const dd=Math.min(+r.day||1,N),d=ds(new Date(y,m,dd)),id='r_'+r.id+'_'+p;if((!S.fac||(r.ac||F.acc[0].id)===S.fac)&&d>T&&recurringAllowed(r,d)&&!F.tx.some(t=>t.id===id))g(dd).ev.push({t:r.t+' (agendado)',v:r.v,c:r.k==='in'?'g':'p'})});
 F.acc.filter(a=>a.ty==='card'&&(!S.fac||a.id===S.fac)).forEach(a=>[-1,0].forEach(o=>{const iv=invoice(a,S.fmo+o);if(iv.due.slice(0,7)===p&&iv.left>0)g(+iv.due.slice(8)).ev.push({t:'Vence a fatura '+a.n,v:iv.left,c:'b'})}));
 const sel=S.fday&&S.fday.slice(0,7)===p?S.fday:(S.fmo===0?T:''),cells=[];
 for(let i=0;i<off;i++)cells.push('<span></span>');
 for(let d=1;d<=N;d++){const iso=ds(new Date(y,m,d)),o=days[d],net=o?o.inc-o.out:0;cells.push(`<button class="fcell${iso===T?' td':''}${iso===sel?' sel':''}" data-a="fday" data-id="${iso}" aria-label="${d} de ${MES[m]}"><b>${d}</b>${o&&(o.inc||o.out)?`<span class="${net<0?'neg':'pos'}">${K(net)}</span>`:''}<span class="dots">${(o?o.ev:[]).slice(0,4).map(e=>`<i class="dot c-${e.c}"></i>`).join('')}</span></button>`)}
 const sd=sel?days[+sel.slice(8)]:null;
 const det=sel?`<h2 class="gh" style="margin-top:var(--space-3)">${+sel.slice(8)} de ${MESF[m]}</h2>${sd&&(sd.tx.length||sd.ev.length)?sd.tx.map(t=>`<div class="item"><div class="t">${esc(t.t)}<small>${t.k==='tr'?'Transferência':esc(t.cat)+(t.sub?' › '+esc(t.sub):'')} · ${esc(accName(accId(t)))}</small></div><strong class="${t.k==='in'?'pos':t.k==='tr'?'':'neg'}">${t.k==='in'?'+':t.k==='tr'?'':'−'} ${BRL(t.v)}</strong></div>`).join('')+sd.ev.map(e=>`<div class="item"><span class="dot c-${e.c}"></span><div class="t">${esc(e.t)}</div><strong>${BRL(e.v)}</strong></div>`).join(''):'<p class="empty">Nada registrado neste dia.</p>'}`:'<p class="empty">Escolha um dia para ver os detalhes.</p>';
 return `<div class="fcal">${DOW.map(n=>`<div class="fch">${n}</div>`).join('')}${cells.join('')}</div><div class="bar" style="margin:var(--space-2) 0 0;font-size:var(--type-small)"><span><i class="dot c-y"></i>conta fixa</span><span><i class="dot c-b"></i>vencimento de fatura</span><span><i class="dot c-p"></i>despesa agendada</span><span><i class="dot c-g"></i>receita agendada</span></div>${det}`}
function subPanel(){
 const {tx}=finMonth(),sb={},tg={};
 tx.forEach(t=>{if(t.k!=='out'||(S.fcat&&t.cat!==S.fcat))return;const k=t.sub?(S.fcat?t.sub:t.cat+' › '+t.sub):(S.fcat?'(sem subcategoria)':null);if(k)sb[k]=(sb[k]||0)+t.v;tagsU(t).forEach(x=>{tg[x]=(tg[x]||0)+t.v})});
 const bars=(o,fn)=>{const ks=Object.keys(o).sort((a,b)=>o[b]-o[a]).slice(0,8),mx=Math.max(1,...ks.map(k=>o[k]));return ks.map((k,i)=>`<div class="cat" style="grid-template-columns:minmax(90px,130px) 1fr auto"><span>${fn(k)}</span><div class="fb"><i style="width:${o[k]/mx*100}%;background:${PAL8[i%8]}"></i></div><small>${BRL(o[k])}</small></div>`).join('')};
 return `<div class="two" style="gap:var(--space-4)"><div><h2>${S.fcat?'Subcategorias de '+esc(S.fcat):'Subcategorias'}</h2>${bars(sb,esc)||'<p class="empty">Preencha o campo "Subcategoria" nos lançamentos, ou crie regras que a definam, para ver o detalhe dentro de cada categoria. Clique numa categoria da rosca para filtrar.</p>'}</div><div><h2>Gastos por etiqueta</h2>${bars(tg,k=>`<button class="chip tgc" data-a="tagv" data-id="${esc(k)}">#${esc(k)}</button>`)||'<p class="empty">Etiquete lançamentos (por exemplo #viagem) para ver o total gasto por etiqueta. As etiquetas são as mesmas do resto do painel.</p>'}</div></div>`}
function waterSteps(by,inc,out,open,cashAdjustment=0){
 const cs=Object.keys(by).sort((a,b)=>by[b]-by[a]),top=cs.slice(0,6),rest=cs.slice(6).reduce((a,k)=>a+by[k],0),st=[];
 if(open!==undefined)st.push({l:'Saldo inicial',v:open,t:'tot'});
 st.push({l:'Receitas',v:inc,t:'up'});top.forEach(k=>st.push({l:k,v:-by[k],t:'dn'}));if(rest>0)st.push({l:'Outras',v:-rest,t:'dn'});
 if(cashAdjustment)st.push({l:'Investimentos e transferências',v:cashAdjustment,t:cashAdjustment>0?'up':'dn'});
 st.push({l:open!==undefined?'Saldo final':'Resultado',v:(open||0)+inc-out+cashAdjustment,t:'tot'});return st}
function waterSvg(st){
 const W=520,H=250,L=44,R=8,T0=18,B=54,pw=W-L-R,ph=H-T0-B,n=st.length;let run=0;
 const bars=st.map(s=>{let a,b;if(s.t==='tot'){a=0;b=s.v;run=s.v}else{a=run;b=run+s.v;run=b}return{...s,a,b,run}});
 const vals=bars.flatMap(x=>[x.a,x.b]),hi=Math.max(4,...vals),lo=Math.min(0,...vals),y=v=>T0+ph*(hi-v)/((hi-lo)||1),gw=pw/n,bw=Math.min(54,gw*.62);
 let g='';for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4;g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${K(v)}</text>`}
 const body=bars.map((s,i)=>{const x=L+gw*i+(gw-bw)/2,top=Math.min(y(s.a),y(s.b)),h=Math.max(1,Math.abs(y(s.a)-y(s.b))),fill=s.t==='up'?'var(--s1)':s.t==='dn'?'var(--s2)':(s.run>=0?'var(--s1d)':'var(--neg)'),cx=x+bw/2;
  const lbl=s.l.length>11?s.l.slice(0,10)+'…':s.l,txt=(s.t==='up'?'+':'')+K(s.v),nxt=bars[i+1];
  return `<rect x="${x}" y="${top}" width="${bw}" height="${h}" rx="3" fill="${fill}"><title>${esc(s.l)}: ${BRL(s.v)}</title></rect>${nxt?`<line x1="${x+bw}" x2="${L+gw*(i+1)+(gw-bw)/2}" y1="${y(s.run)}" y2="${y(s.run)}" stroke="var(--mute)" stroke-dasharray="3 3"/>`:''}<text x="${cx}" y="${top-4}" text-anchor="middle" style="fill:var(--ink)">${txt}</text><text transform="rotate(-30 ${cx} ${H-B+14})" x="${cx}" y="${H-B+14}" text-anchor="end">${esc(lbl)}</text>`}).join('');
 return `<svg class="fs" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de cascata: ${st.map(s=>esc(s.l)+' '+BRL(s.v)).join('; ')}">${g}${body}</svg>`}
function waterPanel(){
 const {f,inc,out,by,tx}=finMonth(),sal=S.fwm==='sal';
 const accounts=new Set(finInit().acc.filter(a=>!S.fac||a.id===S.fac).map(a=>a.id));
 const adjustment=sal?r2(tx.reduce((total,t)=>total+cashDelta(t,accounts),0)-(inc-out)):0;
 const st=waterSteps(by,inc,out,sal?openBal(ds(f)):undefined,adjustment);
 return `<div class="top" style="margin:0 0 var(--space-2)"><h2 style="margin:0">Cascata de ${MES[f.getMonth()]}</h2><span style="display:flex;gap:var(--space-2)">${[['res','Resultado'],['sal','Saldo']].map(x=>`<button class="pill ${(S.fwm||'res')===x[0]?'on':''}" data-a="fwm" data-id="${x[0]}">${x[1]}</button>`).join('')}</span></div>${inc||out||adjustment?waterSvg(st):'<p class="empty">Sem receitas ou despesas neste mês.</p>'}<p class="empty" style="padding:var(--space-1) 0 0">${sal?'O saldo inicial é o das contas no dia 1. Movimentações de investimento e transferências aparecem quando alteram o saldo.':'O resultado mostra receitas menos despesas.'}</p>`}
