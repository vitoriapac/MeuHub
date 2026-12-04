/* ===== Pacote C: ligações, leituras e revisão anual ===== */
const LKT=['tk','nt','ev','mt','rd','lk'],LKV={tk:'tarefas',nt:'notas',ev:'agenda',mt:'metas',rd:'leituras',lk:'links',prj:'projetos'};
const lkAll=()=>(S.lnk=Array.isArray(S.lnk)?S.lnk:[]);
const lkOf=ref=>lkAll().filter(l=>l.a===ref||l.b===ref).map(l=>l.a===ref?l.b:l.a);
const lkLabel=(ty,it)=>ty==='ev'?it.t+' · '+fmt(it.d):String(TRC[ty].l(it)||'');
function lkItem(ref){const[ty,id]=String(ref).split(':'),c=TRC[ty];if(!c)return null;const it=(c.g()||[]).find(x=>x.id===id);return it?{ty,id,ref,it,lb:lkLabel(ty,it)}:null}
function lkSet(a,b,on){const k=[a,b].sort().join('|'),L=lkAll(),i=L.findIndex(x=>x.id===k);if(on&&i<0)L.push({id:k,a,b,at:Date.now()});if(!on&&i>=0)L.splice(i,1)}
const lkBtn=(ty,id,cls)=>{const n=lkOf(ty+':'+id).filter(r=>lkItem(r)).length;return `<button class="x ${cls||''}" data-a="lkopen" data-id="${ty}:${id}" aria-label="Ligações${n?' ('+n+')':''}" title="Ligações com outros itens">↔${n?' '+n:''}</button>`};
let LKP=null,FLASH=null,LKO=null;
function lkResHtml(){
 const q=norm(LKP.q||''),have=new Set(lkOf(LKP.ref));if(!q)return '<p class="empty">Digite para buscar tarefas, notas, eventos, metas, leituras e links.</p>';
 const res=[];LKT.forEach(ty=>(TRC[ty].g()||[]).forEach(it=>{const ref=ty+':'+it.id,lb=lkLabel(ty,it);if(ref!==LKP.ref&&!have.has(ref)&&norm(lb).includes(q))res.push({ref,ty,lb})}));
 return res.slice(0,8).map(r=>`<button class="item lkres" data-a="lkadd" data-id="${r.ref}"><span class="chip c-g">${TRC[r.ty].n}</span><div class="t">${esc(r.lb)}</div></button>`).join('')||'<p class="empty">Nada encontrado.</p>'}
function lkDraw(){
 let el=$('#lkp');if(!LKP){if(el){el.remove();const o=LKO&&document.querySelector('[data-a="lkopen"][data-id="'+LKO+'"]');if(o)o.focus()}LKO=null;return}
 const cur=lkItem(LKP.ref);if(!cur){LKP=null;if(el)el.remove();return}
 if(!el){el=document.createElement('div');el.id='lkp';document.body.appendChild(el)}
 const rel=lkOf(LKP.ref).map(lkItem).filter(Boolean);
 el.innerHTML=`<div class="lk-back" data-a="lkclose"></div><div class="lkd" role="dialog" aria-modal="true" aria-label="Ligações de ${esc(cur.lb)}"><div class="top" style="margin:0 0 var(--space-2)"><h2 style="margin:0">Ligações</h2><button class="x" data-a="lkclose" aria-label="Fechar">×</button></div><p class="empty" style="padding:0 0 var(--space-2)"><strong>${TRC[cur.ty].n}:</strong> ${esc(cur.lb)}</p>${rel.map(r=>`<div class="item"><span class="chip c-b">${TRC[r.ty].n}</span><button class="lkg" data-a="lkgo" data-id="${r.ref}">${esc(r.lb)}</button><button class="x" data-a="lkdel" data-id="${r.ref}" aria-label="Remover ligação com ${esc(r.lb)}">×</button></div>`).join('')||'<p class="empty">Nada ligado ainda.</p>'}<label class="lb">Ligar a…<input id="lkq" class="in" style="width:100%" placeholder="Buscar item para ligar" value="${esc(LKP.q||'')}" autocomplete="off"></label><div id="lkres">${lkResHtml()}</div></div>`;
 if(LKP.focus){LKP.focus=false;const i=$('#lkq');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}}}
function flashEl(){if(!FLASH)return;const el=document.querySelector('[data-lid="'+FLASH+'"]');FLASH=null;if(el){el.scrollIntoView({block:'center'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),2400)}}
document.addEventListener('input',e=>{if(e.target.id==='lkq'&&LKP){LKP.q=e.target.value;const r=$('#lkres');if(r)r.innerHTML=lkResHtml()}});
function lkGo(ref){
 const r=lkItem(ref);if(!r)return;LKP=null;if((r.ty==='tk'&&taskPaused(r.it))||(r.ty==='mt'&&r.it.archived)||(r.ty==='prj'&&r.it.archived)){archiveQuery='';S.view='arquivados';Q='';ED=null;$('#q').value='';return}S.view=LKV[r.ty];Q='';ED=null;$('#q').value='';FLASH=ref;
 if(r.ty==='ev'){S.mode='day';S.dy=mDays(r.it.d)}else if(r.ty==='nt'){noteReset();if(r.it.archived)NSTATUS='archived';PG={nt:Math.max(30,S.notes.length)};PGV='notas'}else if(r.ty==='tk'){S.filter='all';S.pf='';if(PGV!=='tarefas'){PG={};PGV='tarefas'}const index=taskList().findIndex(t=>t.id===r.id);if(index>=pgN('tk',60))PG.tk=Math.ceil((index+1)/60)*60}else if(r.ty==='lk')S.lc='';else if(r.ty==='rd'){S.rk='';S.rs='';RD.tab='collection';RD.q='';RD.fav='';RD.tag='';RD.openDetails=r.id}}
function lkPrune(){const L=lkAll();if(!L.length)return;const recoverable=new Set((Array.isArray(S.fin?.importHistory)?S.fin.importHistory:[]).flatMap(b=>Array.isArray(b?.created)?b.created.filter(t=>t&&typeof t.id==='string').map(t=>t.id):[]));const ex=ref=>{const[ty,id]=ref.split(':'),c=TRC[ty];return !!c&&((c.g()||[]).some(x=>x.id===id)||(S.trash||[]).some(e=>e.id===ref)||ty==='tx'&&recoverable.has(id))},now=Date.now(),keep=L.filter(l=>(l.at&&now-l.at<864e5)||(ex(l.a)&&ex(l.b)));if(keep.length!==L.length)S.lnk=keep}
