/* ===== Pacote A: lixeira e lembretes ===== */
const TRD=30*864e5;
const TRC={prj:{n:'Projeto',g:()=>S.projects||(S.projects=[]),l:x=>x.t},inbox:{n:'Captura',g:()=>S.inbox||(S.inbox=[]),l:x=>x.t},ev:{n:'Evento',g:()=>S.events,l:x=>x.t},nt:{n:'Nota',g:()=>S.notes,l:x=>x.t||'Nota sem título'},tk:{n:'Tarefa',g:()=>S.tasks,l:x=>x.t},lk:{n:'Link',g:()=>S.links,l:x=>x.n},hb:{n:'Hábito',g:()=>S.habits,l:x=>x.n},mt:{n:'Meta',g:()=>S.metas,l:x=>x.t},tx:{n:'Lançamento',g:()=>finInit().tx,l:x=>x.t+' · '+BRL(x.v)},bl:{n:'Conta fixa',g:()=>finInit().bills,l:x=>x.n},gl:{n:'Meta de economia',g:()=>finInit().goals,l:x=>x.n},rc:{n:'Recorrente',g:()=>finInit().rec,l:x=>x.t},rl:{n:'Regra',g:()=>finInit().rules,l:x=>x.m||'Regra'},sp:{n:'Divisão',g:()=>finInit().split,l:x=>x.p+' · '+x.t},pr:{n:'Meta de renda',g:()=>finInit().prules,l:x=>prName(x)},rd:{n:'Leitura',g:()=>S.reads||(S.reads=[]),l:x=>x.t}};
function trashSnap(){const o={};for(const k in TRC)o[k]=new Map((TRC[k].g()||[]).map(x=>[x.id,x]));return o}
function trashFlush(B){
 if(!B)return;const b=uid(),now=Date.now(),add2=[];
 for(const k in TRC){const cur=new Set((TRC[k].g()||[]).map(x=>x.id));B[k].forEach((it,id)=>{if(!cur.has(id))add2.push({id:k+':'+id,ty:k,it:JSON.parse(JSON.stringify(it)),at:now,b,lb:String(TRC[k].l(it)||'').slice(0,80)})})}
 if(!add2.length)return;const ids=new Set(add2.map(x=>x.id));
 S.trash=[...add2,...(S.trash||[]).filter(x=>!ids.has(x.id))].slice(0,400)}
function trashSweep(){
 if(!Array.isArray(S.trash)){S.trash=[];return}
 const now=Date.now(),keep=S.trash.filter(e=>e&&e.it&&now-e.at<TRD&&TRC[e.ty]&&!(TRC[e.ty].g()||[]).some(x=>x.id===e.it.id));
 if(keep.length!==S.trash.length)S.trash=keep;lkPrune()}
function trashRestore(bid){
 const L=(S.trash||[]).filter(x=>x.b===bid);if(!L.length)return;let restored=0;
 L.forEach(e=>{const arr=TRC[e.ty].g();if(!arr.some(x=>x.id===e.it.id)){arr.push(e.it);restored++;if(e.ty==='tx'&&e.it.rc){const r=finInit().rec.find(x=>x.id===e.it.rc);if(r&&r.skip)r.skip=r.skip.filter(i=>i!==e.it.id)}}});
 S.trash=S.trash.filter(x=>x.b!==bid);if(restored)auditLog('trashRestore');toast('Restaurado: '+esc(L[0].lb)+(L.length>1?' e mais '+(L.length-1):''))}
function lixeira(){
 trashSweep();const bs=[];(S.trash||[]).forEach(e=>{let g=bs.find(x=>x.b===e.b);if(!g){g={b:e.b,at:e.at,L:[]};bs.push(g)}g.L.push(e)});
 const row=g=>{const f=g.L[0],d=Math.floor((Date.now()-g.at)/864e5),left=Math.max(0,30-d),same=g.L.every(x=>x.ty===f.ty),ty=g.L.length>1?(same?g.L.length+' '+TRC[f.ty].n.toLowerCase()+'s':g.L.length+' itens'):TRC[f.ty].n;
  return `<div class="item"><span class="chip c-b">${esc(ty)}</span><div class="t">${esc(f.lb)}${g.L.length>1?' e mais '+(g.L.length-1):''}<small>Excluído ${d===0?'hoje':d===1?'ontem':'há '+d+' dias'} · some em ${left} ${left===1?'dia':'dias'}</small></div><button class="pill" data-a="trres" data-id="${g.b}">Restaurar</button><button class="x" data-a="trdel" data-id="${g.b}" aria-label="Excluir de vez" title="Excluir de vez">×</button></div>`};
 return `<div class="top"><h1>Lixeira</h1>${bs.length?'<button class="pill" data-a="trall">Esvaziar lixeira</button>':''}</div><p class="empty" style="padding:0 0 var(--space-2)">Tarefas, eventos, notas, links, hábitos, metas e lançamentos excluídos ficam aqui por 30 dias. Depois somem sozinhos.</p><div class="panel">${bs.map(row).join('')||'<p class="empty">A lixeira está vazia.</p>'}</div>`}
