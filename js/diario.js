const MC=['var(--pink)','var(--mood-2)','var(--yellow)','var(--blue)','var(--green)'],MN=['Péssimo','Ruim','Ok','Bom','Ótimo'],EN=['Exausto','Baixa','Média','Alta','Máxima'];
const moodBtns=(d,k)=>`<div class="mood">${[1,2,3,4,5].map(n=>`<button class="mb${(S.dia[d]||{})[k]===n?' on':''}" style="--mood-color:${MC[n-1]}" data-a="mood" data-id="${n}" data-d="${d}" data-k="${k}" aria-pressed="${(S.dia[d]||{})[k]===n}">${n}<small>${(k==='m'?MN:EN)[n-1]}</small></button>`).join('')}</div>`;
function humorCard(){const e=S.dia[T]||{};return `<div class="panel" data-card="humor"><h2>Humor de hoje</h2>${moodBtns(T,'m')}<p class="empty" style="margin:var(--space-2) 0 0">${e.m?'Registrado: '+MN[e.m-1]+'. ':'Como você está hoje? '}<button class="pill" data-v="diario">Abrir diário</button></p></div>`}
const dAvg=(k,n)=>{const v=[...Array(n)].map((_,i)=>(S.dia[ds(add(today,-i))]||{})[k]).filter(Boolean);return v.length?(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1):'–'};
const trend=k=>`<div class="mchart" role="img" aria-label="${k==='m'?'Humor':'Energia'} dos últimos 30 dias">${[...Array(30)].map((_,i)=>{const d=ds(add(today,i-29)),v=(S.dia[d]||{})[k]||0;return `<i title="${fmt(d)}: ${v||'sem registro'}" style="height:${v?v/5*100:3}%;background:${v?MC[v-1]:'var(--card)'}"></i>`}).join('')}</div>`;
function insights(){
 const days=Object.keys(S.dia).filter(k=>S.dia[k].m),avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
 const cmp=(l,p)=>{
  const A=[],B=[];
  for(const k of days){const result=p(k);if(result!==null)(result?A:B).push(S.dia[k].m)}
  return A.length<3||B.length<3?null:`${l}: humor médio ${avg(A).toFixed(1)} em ${A.length} dias, contra ${avg(B).toFixed(1)} em ${B.length} outros dias. Comparação dos registros disponíveis; não indica causa.`;
 };
 const results=[cmp('Dias com todos os hábitos previstos feitos',k=>{const due=habitDue(k);return due.length?due.every(h=>habitMarked(h,k)):null}),cmp('Dias com sessão de foco',k=>(S.fm[k]||0)>0),cmp('Dias em que bati a meta de tarefas',k=>doneOn(k)>=S.goal)].filter(Boolean);if(results.length&&days.length){const sorted=[...days].sort();results.unshift(`Período dos registros de humor: ${fmt(sorted[0])} ${sorted[0].slice(0,4)} a ${fmt(sorted.at(-1))} ${sorted.at(-1).slice(0,4)}. Dias sem registro ficam fora.`)}return results}
function diaArchiveYear(year){
 const y=+year,curY=today.getFullYear();
 if(!Number.isInteger(y)||y>=curY)return false;
 S.diaArchives=S.diaArchives||[];
 if(S.diaArchives.some(x=>x.year===y))return false;
 const pref=y+'-',entries={};let count=0;
 Object.keys(S.dia||{}).forEach(k=>{if(k.startsWith(pref)){entries[k]=S.dia[k];count++}});
 if(!count)return false;
 if(typeof snapPut==='function')snapPut('Antes de arquivar Diário '+y);
 const payload={year:y,entries,archivedAt:Date.now(),count};
 idbPut('dia-archive-'+y,JSON.stringify(payload));
 if(typeof DBr!=='undefined'&&DBr&&typeof P==='string')DBr.doc(P+'dia-archive-'+y).set(payload).catch(()=>{});
 Object.keys(entries).forEach(k=>delete S.dia[k]);
 S.diaArchives.push({year:y,count,archivedAt:payload.archivedAt});
 S.diaArchives.sort((a,b)=>b.year-a.year);
 return true;
}
async function diaUnarchiveYear(year){
 const y=+year;
 let payload=null;
 const raw=await idbGet('dia-archive-'+y);
 if(raw&&typeof raw==='string')try{payload=JSON.parse(raw)}catch(e){}
 if(!payload&&typeof DBr!=='undefined'&&DBr&&typeof P==='string'){try{const doc=await DBr.doc(P+'dia-archive-'+y).get();if(doc.exists)payload=doc.data()}catch(e){}}
 if(!payload||!payload.entries||typeof payload.entries!=='object'){toast('Arquivo do Diário de '+y+' não encontrado.');return false}
 S.dia=S.dia||{};let restored=0;
 Object.entries(payload.entries).forEach(([k,v])=>{if(!(k in S.dia)){S.dia[k]=v;restored++}});
 S.diaArchives=(S.diaArchives||[]).filter(x=>x.year!==y);
 render();toast('Diário de '+y+' restaurado ('+restored+' entradas).');
 return true;
}
function diario(){
 if(S.dvw==='ano')return diarioAno();
 const dt=add(today,S.ddo),d=ds(dt),e=S.dia[d]||{},has=v=>v.m||v.e||v.a||v.b||v.c||v.focus||(v.routine&&Object.keys(v.routine).length),ks=Object.keys(S.dia).filter(k=>has(S.dia[k])).sort().reverse().slice(0,8),ins=insights();
 const ta=(k,l,ph)=>`<label class="lb">${l}<textarea class="in ta" data-dk="${k}" data-dd="${d}" placeholder="${ph}">${esc(e[k]||'')}</textarea></label>`;
 return `<div class="top"><div><span class="crumb">MEU HUB / DIÁRIO</span><h1>Diário e humor<span class="sub-ed">Reflexões e registros</span></h1></div><div style="display:flex;gap:var(--space-2)"><button class="pill" data-a="dnav" data-n="-1" aria-label="Dia anterior">‹</button><button class="pill" data-a="dnav" data-n="0">Hoje</button><button class="pill" data-a="dnav" data-n="1" aria-label="Próximo dia" ${S.ddo>=0?'disabled':''}>›</button><button class="pill" data-a="dvw" data-id="ano">Revisão do ano</button></div></div>
 <div class="cards"><div class="panel wide diary-entry"><h2>${DIAF[dt.getDay()]}, ${dt.getDate()} de ${MESF[dt.getMonth()]}</h2><section class="diary-feelings" aria-label="Como você está"><h3>Como você está</h3><div class="lb" style="margin-top:0">Humor geral</div>${moodBtns(d,'m')}<div class="lb">Energia geral</div>${moodBtns(d,'e')}</section>${e.routine?`<div class="item"><div class="t">Registros da rotina<small>${[['m','Manhã'],['n','Noite']].map(([k,l])=>{const r=e.routine[k]||{};return l+': humor '+(MN[(r.m||0)-1]||'não registrado')+', energia '+(EN[(r.e||0)-1]||'não registrada')}).join(' · ')}</small></div></div>`:''}${e.focus?`<p>Foco do dia: ${esc(e.focus)}</p>`:''}<div class="diary-writing">${ta('a','Como foi o dia','Escreva livremente…')}<div class="diary-prompts">${ta('b','Três vitórias','Pequenas ou grandes…')}${ta('c','Gratidão','Pelo que você é grato hoje?')}</div></div></div><div class="panel wide" data-diary-recent><h2>Entradas recentes</h2>${ks.map(k=>{const v=S.dia[k];return `<button class="item" style="width:100%;border:0;text-align:left;cursor:pointer;color:inherit" data-a="dgo" data-id="${k}"><div class="t">${fmt(k)}${v.m?` <span class="chip" style="background:${MC[v.m-1]}">${MN[v.m-1]}</span>`:''}<small>${esc(plain(v.a||v.b||v.c||'').slice(0,100))}</small></div></button>`}).join('')||emp('dia','Nenhuma entrada ainda. Comece registrando seu humor de hoje.','Registrar hoje','data-a="dnav" data-n="0"')}</div>
 <div class="panel"><h2>Últimos 30 dias</h2><div class="lb" style="margin-top:0">Humor (média 7 dias: ${dAvg('m',7)} · 30 dias: ${dAvg('m',30)})</div>${trend('m')}<div class="lb">Energia (média 7 dias: ${dAvg('e',7)} · 30 dias: ${dAvg('e',30)})</div>${trend('e')}</div>
 <div class="panel"><h2>Padrões</h2>${ins.length?ins.map(x=>`<div class="item"><div class="t">${esc(x)}</div></div>`).join(''):'<p class="empty">Registre o humor por alguns dias, com e sem hábitos, foco e metas cumpridas (mínimo de 3 dias de cada), e os padrões aparecem aqui.</p>'}</div>
 ${moodSpend()}${(()=>{const curY=today.getFullYear(),py={};Object.keys(S.dia||{}).forEach(k=>{const y=+k.slice(0,4);if(Number.isInteger(y)&&y>1900&&y<curY&&!(S.diaArchives||[]).some(a=>a.year===y))py[y]=(py[y]||0)+1});const arch=S.diaArchives||[];if(!Object.keys(py).length&&!arch.length)return '';return `<div class="panel wide"><h2>Arquivamento anual do Diário</h2><p class="empty" style="padding:0 0 var(--space-2)">Guarda entradas de anos encerrados no IndexedDB/nuvem para manter o dia a dia leve.</p><div class="bar">${Object.keys(py).sort().reverse().map(y=>`<button class="pill" data-a="dia-archive" data-id="${y}">Arquivar ${y} (${py[y]})</button>`).join('')}${arch.map(a=>`<button class="pill" data-a="dia-unarchive" data-id="${a.year}">Restaurar ${a.year} (${a.count})</button>`).join('')}</div></div>`})()}</div>`;
}
document.addEventListener('keydown',e=>{const g=e.target.closest&&e.target.closest('.mood');if(g&&/^Arrow(Left|Right|Up|Down)$/.test(e.key)){const bs=[...g.querySelectorAll('button')],i=bs.indexOf(e.target),n=bs[(i+(/Left|Up/.test(e.key)?-1:1)+bs.length)%bs.length];if(n){e.preventDefault();bs.forEach(x=>x.tabIndex=-1);n.tabIndex=0;n.focus()}}});
/* revisão anual do diário */
function diarioAno(){
 const Y=today.getFullYear()+(S.dyr||0),cur=Y===today.getFullYear(),end=cur?T:Y+'-12-31',days=[];
 for(let d=new Date(Y,0,1);ds(d)<=end;d=add(d,1))days.push(ds(d));
 const E=days.map(k=>({k,e:S.dia[k]||{}})),has=x=>x.e.m||x.e.e||x.e.a||x.e.b||x.e.c,reg=E.filter(has),mo=E.filter(x=>x.e.m),en=E.filter(x=>x.e.e);
 const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0,f1=n=>n.toFixed(1).replace('.',',');
 const head=`<div class="top"><h1>Revisão de ${Y}</h1><div style="display:flex;gap:var(--space-2);flex-wrap:wrap"><button class="pill" data-a="dyn" data-n="-1" aria-label="Ano anterior">‹</button><button class="pill" data-a="dyn" data-n="0">Este ano</button><button class="pill" data-a="dyn" data-n="1" aria-label="Próximo ano" ${cur?'disabled':''}>›</button><button class="pill dark" data-a="dvw" data-id="dia">Voltar ao diário</button></div></div>`;
 if(!reg.length)return head+`<div class="panel">${emp('dia','Ainda não há registros neste ano. Anote o humor e escreva no diário, e a revisão aparece aqui.','Ir para o diário','data-a="dvw" data-id="dia"')}</div>`;
 const mm2=[...Array(12)].map((_,m)=>{const a=mo.filter(x=>+x.k.slice(5,7)===m+1).map(x=>x.e.m);return{m,n:a.length,v:mean(a)}}),mv=mm2.filter(x=>x.n);
 const best=mv.length?mv.reduce((a,b)=>b.v>a.v?b:a):null,wd=[...Array(7)].map((_,g)=>{const a=mo.filter(x=>new Date(x.k+'T00:00').getDay()===g).map(x=>x.e.m);return{g,n:a.length,v:mean(a)}}),wv=wd.filter(x=>x.n>=3),bw=wv.length?wv.reduce((a,b)=>b.v>a.v?b:a):null;
 const pad=(new Date(Y,0,1).getDay()+6)%7,W=Math.ceil((pad+days.length)/7);
 const heat=`<div class="hmap" style="grid-template-columns:repeat(${W},1fr);width:100%;max-width:${W*18}px" role="img" aria-label="Humor dia a dia em ${Y}">${'<i class="hm" style="visibility:hidden"></i>'.repeat(pad)}${E.map(x=>`<i class="hm" style="background:${x.e.m?MC[x.e.m-1]:'var(--card)'}" title="${fmt(x.k)}: ${x.e.m?MN[x.e.m-1]:'sem registro'}"></i>`).join('')}</div><p class="empty" style="padding:var(--space-2) 0 0">${MC.map((c,i)=>`<span class="lg" style="background:${c}"></span>${MN[i]}`).join(' &nbsp; ')} &nbsp; <span class="lg" style="background:var(--card);border:1px solid var(--line)"></span>sem registro</p>`;
 const bars=`<div class="chart" role="img" aria-label="Humor médio por mês: ${mm2.map(x=>MES[x.m]+' '+(x.n?f1(x.v):'sem dados')).join(', ')}">${mm2.map(x=>`<div class="col"><small>${x.n?f1(x.v):'–'}</small><div class="bar-w"><i style="height:${x.v/5*100}%;background:${x.n?MC[Math.min(4,Math.max(0,Math.round(x.v)-1))]:'transparent'}"></i></div><small>${MES[x.m]}</small></div>`).join('')}</div>`;
 const wdr=`${wd.map(x=>`<div class="cat" style="grid-template-columns:34px 1fr auto;margin-bottom:var(--space-1)"><span>${DIA[x.g]}</span><div class="fb" aria-hidden="true"><i style="width:${x.v/5*100}%"></i></div><small>${x.n?f1(x.v):'–'}</small></div>`).join('')}`;
 const hab=S.habits.map(h=>{let c=0,bs=0,r=0;days.forEach(k=>{if(h.log[k]){c++;r++;bs=Math.max(bs,r)}else r=0});const i0=days.findIndex(k=>h.log[k]);return{h,c,bs,pc:i0<0?0:Math.round(c/(days.length-i0)*100)}}).filter(x=>x.c).sort((a,b)=>b.c-a.c).slice(0,6);
 const top=mo.filter(x=>x.e.m>=4).sort((a,b)=>b.e.m-a.e.m||(b.e.e||0)-(a.e.e||0)||b.k.localeCompare(a.k)).slice(0,5);
 const win=reg.filter(x=>(x.e.b||'').trim()).slice(-6).reverse(),gr=reg.filter(x=>(x.e.c||'').trim()).length;
 const tkY=S.tasks.filter(t=>t.done&&(t.dd||'').startsWith(String(Y))).length,fmY=Object.keys(S.fm).filter(k=>k.startsWith(String(Y))).reduce((s,k)=>s+S.fm[k],0),rdY=(S.reads||[]).filter(r=>r.st==='f'&&(r.df||'').startsWith(String(Y))).length;
 const sn=x=>esc(plain(x.e.a||x.e.b||x.e.c||'').slice(0,110));
 const txt=`Em ${Y} você registrou <strong>${reg.length}</strong> ${reg.length===1?'dia':'dias'} no diário (${Math.round(reg.length/days.length*100)}% do período)${mo.length?`, com humor médio de <strong>${f1(mean(mo.map(x=>x.e.m)))}</strong> de 5`:''}${en.length?` e energia média de <strong>${f1(mean(en.map(x=>x.e.e)))}</strong>`:''}.${best?` O melhor mês foi <strong>${MESF[best.m]}</strong> (${f1(best.v)}).`:''}${bw?` Seu dia mais leve costuma ser <strong>${DIAF[bw.g]}</strong>.`:''}`;
 return head+`<div class="cards"><div class="panel wide"><h2>Resumo</h2><p style="margin:0">${txt}</p></div>
 <div class="rv4 wide" style="grid-column:1/-1"><div class="stat c-p"><span>Dias registrados</span><strong>${reg.length}</strong></div><div class="stat c-b"><span>Tarefas concluídas</span><strong>${tkY}</strong></div><div class="stat c-y"><span>Foco</span><strong>${Math.round(fmY/60)} h</strong></div><div class="stat c-g"><span>Leituras concluídas</span><strong>${rdY}</strong></div></div>
 <div class="panel wide"><h2>O ano em cores</h2>${heat}</div>
 <div class="panel"><h2>Humor médio por mês</h2>${bars}</div><div class="panel"><h2>Humor por dia da semana</h2>${wdr}<p class="empty" style="padding:var(--space-2) 0 0">Média de 1 a 5, nos dias com humor registrado.</p></div>
 <div class="panel"><h2>Hábitos mais constantes</h2>${hab.map(x=>`<div class="cat" style="grid-template-columns:1fr 1fr auto"><span>${esc(x.h.n)}</span>${habitChanges(x.h).length||x.h.perWeek?`<span></span><small>${x.c} ${x.c===1?'dia registrado':'dias registrados'}${habitChanges(x.h).length?'':' · meta semanal'}</small>`:`<div class="fb" aria-hidden="true"><i style="width:${x.pc}%"></i></div><small>${x.c} ${x.c===1?'dia':'dias'} (${x.pc}% desde o 1º registro) · melhor sequência ${x.bs}</small>`}</div>`).join('')||'<p class="empty">Nenhum hábito marcado neste ano.</p>'}</div>
 <div class="panel"><h2>Melhores dias</h2>${top.map(x=>`<div class="item"><span class="chip" style="background:${MC[x.e.m-1]}">${MN[x.e.m-1]}</span><div class="t">${fmt(x.k)}<small data-priv-text>${sn(x)}</small></div></div>`).join('')||'<p class="empty">Nenhum dia com humor “Bom” ou “Ótimo” registrado.</p>'}</div>
 <div class="panel wide"><h2>Vitórias e gratidão</h2><p class="empty" style="padding:0 0 var(--space-2)">${gr} ${gr===1?'dia com gratidão registrada':'dias com gratidão registrada'}. Últimas vitórias anotadas:</p>${win.map(x=>`<div class="item"><div class="t">${fmt(x.k)}<small data-priv-text>${esc(plain(x.e.b).slice(0,160))}</small></div></div>`).join('')||'<p class="empty">Nenhuma vitória anotada.</p>'}</div></div>`}
