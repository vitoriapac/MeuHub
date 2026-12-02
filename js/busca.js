/* busca global ampliada */
function busca(){
 const q=norm(Q),h=x=>norm(x).includes(q),F=finInit(),v=n=>`data-v="${n}"`;
 const sec=(ti,arr,fn,go)=>{if(!arr.length)return '';const sh=arr.slice(0,15);return `<h2>${ti} (${arr.length})</h2>`+sh.map(x=>`<button class="item" style="width:100%;border:0;text-align:left;cursor:pointer;color:inherit" ${go(x)}><div class="t">${fn(x)}</div></button>`).join('')+(arr.length>sh.length?`<p class="empty" style="padding:var(--space-1) 0 var(--space-2)">Mais ${arr.length-sh.length} resultados. Refine a busca.</p>`:'')};
 const out=sec('Caixa de entrada',(S.inbox||[]).filter(x=>h(x.t)),x=>esc(x.t),()=>v('hoje'))
 +sec('Tarefas',S.tasks.filter(t=>!taskPaused(t)&&(h(t.t)||h(t.tg)||h(t.pj)||h(t.waitFor))),t=>`${esc(t.t)}<small>${t.done?'Concluída':taskBlocked(t)?TASK_DEPENDENCY_LABELS[taskDependencyStatus(t)]:taskWaiting(t)?'Aguardando':'Pendente'}${t.due?', prazo '+fmt(t.due):''}</small>`,()=>v('tarefas'))
 +sec('Eventos',S.events.filter(e=>h(e.t)||h(e.d)||h(e.tg)),e=>`${esc(e.t)}<small>${fmt(e.d)} às ${e.h}</small>`,()=>v('agenda'))
 +sec('Notas',S.notes.filter(n=>h(n.t)||h(plain(n.b))||h(n.f)||h(n.g)||(n.items||[]).some(x=>h(x.t))),n=>`${esc(n.t||'Sem título')}<small data-priv-text>${esc(plain(n.b).slice(0,90))}</small>`,n=>`data-a="lkgo" data-id="nt:${esc(n.id)}"`)
 +sec('Links',S.links.filter(l=>h(l.n)||h(l.u)||h(l.tg)||h(l.cat)),l=>`${esc(l.n)}<small>${esc(l.u)}</small>`,()=>v('links'))
 +sec('Lançamentos',F.tx.filter(t=>h(t.t)||h(t.cat)||h(t.sub)||h(t.tg)||h(t.pj)||h(t.d)||h(String(t.v))||h(String(t.v).replace('.',','))).sort((a,b)=>b.d.localeCompare(a.d)),t=>`${esc(t.t)}<small>${fmt(t.d)} · ${t.k==='tr'?'Transferência':esc(t.cat)+(t.sub?' › '+esc(t.sub):'')} · ${t.k==='in'?'+':t.k==='tr'?'':'−'} ${BRL(t.v)}</small>`,t=>`data-a="finance-review-open" data-id="${esc(t.id)}"`)
 +sec('Metas',S.metas.filter(g=>!g.archived&&(h(g.t)||g.kr.some(k=>h(k.t)))),g=>`${esc(g.t)}<small>${Math.round(metaProg(g)*100)}% concluída</small>`,()=>v('metas'))
 +sec('Projetos',(S.projects||[]).filter(p=>!p.archived&&h(p.t)),p=>`${esc(p.t)}<small>${p.status==='done'?'Concluído':'Em andamento'}</small>`,p=>`data-a="lkgo" data-id="prj:${esc(p.id)}"`)
 +sec('Leituras',(S.reads||[]).filter(r=>h(r.t)||h(r.a)||h(r.n)),r=>`${esc(r.t)}<small>${esc(RK[r.k]?RK[r.k][0]:'')}${r.a?' · '+esc(r.a):''}</small>`,r=>`data-a="lkgo" data-id="rd:${esc(r.id)}"`)
 +sec('Hábitos',S.habits.filter(x=>h(x.n)),x=>`${esc(x.n)}<small>${habitInfo(x)}</small>`,()=>v('habitos'))
 +sec('Diário',Object.keys(S.dia).filter(d=>{const e=S.dia[d];return h(e.a)||h(e.b)||h(e.c)||h(d)}).sort().reverse(),d=>`${fmt(d)}<small data-priv-text>${esc(plain(S.dia[d].a||S.dia[d].b||S.dia[d].c||'').slice(0,90))}</small>`,d=>`data-a="sgo" data-view="diario" data-ddo="${mDays(d)}"`);
 return `<div class="top"><h1>Resultados</h1></div><p class="vh" role="status">${(n=>n+(n===1?' resultado exibido':' resultados exibidos'))((out.match(/class="item"/g)||[]).length)}</p><div class="res">${out||`<div class="empty">Nada encontrado para “${esc(Q)}”.</div>`}</div>`}
/* paleta de comandos */
let CK=null;
function ckItems(q){
 const out=[],tok=norm(q).split(' ').filter(Boolean),A=(g,l,ico,run,kw)=>{const k=norm(l+' '+(kw||''));if(tok.every(t=>k.includes(t)))out.push({g,l,ico,run,s:k.startsWith(tok[0]||'')?0:1})};
 const go=k=>()=>{$('#side').classList.remove('open');FED=null;S.view=k;Q='';ED=null;$('#q').value='';render()};
 const cap=(t,txt)=>()=>{qa(t);if(!txt)return;if(t==='dp'||t==='rc'){const p=parseFinNL(txt,'',true),it=$('#qa input[name=t]'),iv=$('#qa input[name=v]'),id=$('#qa input[name=d]');if(it)it.value=p.t+(p.tg?' #'+p.tg.split(', ').join(' #'):'');if(iv&&p.v)iv.value=p.v;if(id&&p.d){id.value=p.d;id.dispatchEvent(new Event('change'))}}else{const i=$('#qa input[name=t]');if(i)i.value=txt}};
 if(tok.length&&q.trim().length>=2){const x=q.trim();A('Criar','Criar tarefa: '+x,'plus',cap('tk',x),'');A('Criar','Lançar despesa: '+x,'expense',cap('dp',x),'gasto finanças');A('Criar','Criar evento: '+x,'eventAdd',cap('ev',x),'');A('Criar','Criar nota: '+x,'noteAdd',cap('nt',x),'')}
 A('Ações','Nova tarefa','plus',cap('tk'),'criar adicionar');A('Ações','Novo evento','eventAdd',cap('ev'),'criar adicionar compromisso');A('Ações','Nova nota','noteAdd',cap('nt'),'criar adicionar');
 A('Ações','Lançar despesa','expense',cap('dp'),'gasto finanças');A('Ações','Lançar receita','income',cap('rc'),'entrada salário finanças');
 A('Ações',PRIV?'Mostrar valores':'Ocultar valores',PRIV?'eye':'eyeoff',togglePriv,'privacidade esconder dinheiro');
 A('Ações','Alternar tema claro e escuro','moon',()=>{S.themeMode=isDark()?'light':'dark';applyTheme();save()},'escuro noite');
 A('Ações','Salvar versão agora','clock',()=>{toast(snapPut('Manual')?'Versão salva em Backup.':'Não foi possível salvar a versão. Libere espaço neste navegador.');if(S.view==='backup')render()},'backup');
 A('Ações','Desfazer','undo',undo,'voltar');
 if(typeof DBr!=='undefined'&&DBr&&typeof syncAct==='function')A('Ações','Sincronizar agora','refresh',()=>syncAct('syncnow'),'nuvem sync');
 A('Ações','Rever o tour de boas-vindas','search',()=>tourOpen(0),'ajuda primeiro uso começar');
 if(!isPWA())A('Ações','Instalar aplicativo','save',pwaInstall,'pwa celular tela inicial atalho');
 if(emptyData())A('Ações','Carregar dados de exemplo','demo',exLoad,'demonstração tour');
 if(hasEx())A('Ações','Remover dados de exemplo','trash',exClear,'apagar demonstração');
 if(tok.length){
  const m=(ty,ic2,arr,lab,kw)=>{let n=0;arr.forEach(it=>{if(n>=5)return;const l=lab(it);if(!l)return;const k=norm(l+' '+(kw?kw(it):''));if(tok.every(t=>k.includes(t))){n++;out.push({g:'Itens',l,ico:ic2,run:()=>{lkGo(ty+':'+it.id);render()},s:2})}})};
  m('tk','check',[...S.tasks].sort((a,b)=>(a.done?1:0)-(b.done?1:0)),t=>t.t);m('nt','note',S.notes,n=>n.t||'',n=>(n.b||'').replace(/<[^>]*>/g,' '));m('ev','cal',S.events,e=>e.t);m('lk','link',S.links,l=>l.n);m('rd','book',S.reads||[],r=>r.t);m('mt',NAV.metas.icon,S.metas,g=>g.t);m('prj',NAV.projetos.icon,(S.projects||[]).filter(p=>!p.archived),p=>p.t);
  let ntx=0;finInit().tx.forEach(t=>{if(ntx>=5)return;const l=`${t.t} · ${BRL(t.v)} (${fmt(t.d)})`,k=norm(`${t.t} ${t.cat||''} ${t.sub||''} ${t.tg||''} ${t.pj||''} ${t.d} ${t.v} ${String(t.v).replace('.',',')}`);if(tok.every(w=>k.includes(w))){ntx++;out.push({g:'Itens',l,ico:'wallet',run:()=>{ANALYSIS_CUT='';S.view='financas';S.fvw='mes';S.ftab='lanc';S.fmo=(+t.d.slice(0,4)-today.getFullYear())*12+ +t.d.slice(5,7)-1-today.getMonth();FQ=t.t;Q='';$('#q').value='';render()},s:2})}});
  let ndia=0;Object.keys(S.dia||{}).sort().reverse().forEach(d=>{if(ndia>=5)return;const e=S.dia[d]||{},tx=plain(e.a||e.b||e.c||'').trim(),shown=PRIV&&tx?'•••••':tx.slice(0,50),l=`Diário ${fmt(d)}${shown?': '+shown:''}`,k=norm(`${fmt(d)} ${d} ${e.a||''} ${e.b||''} ${e.c||''}`);if(tok.every(w=>k.includes(w))){ndia++;out.push({g:'Itens',l,ico:'smile',run:()=>{S.view='diario';S.dvw='dia';S.ddo=Math.min(0,mDays(d));Q='';$('#q').value='';render()},s:2})}});
  let nhb=0;(S.habits||[]).forEach(h=>{if(nhb>=5)return;if(tok.every(w=>norm(h.n).includes(w))){nhb++;out.push({g:'Itens',l:h.n,ico:'repeat',run:()=>{S.view='habitos';Q='';$('#q').value='';render()},s:2})}});
 }
 const hid=new Set(menuCfg().hidden);Object.keys(NAV).forEach(k=>A('Ir para','Ir para '+NAV[k].n,NAV[k].icon,go(k),hid.has(k)?'oculto':''));
 FTABS.forEach(([id,n,icon])=>A('Ir para','Finanças › '+n,icon,()=>{$('#side').classList.remove('open');FED=null;S.view='financas';S.fvw='mes';S.ftab=id;Q='';ED=null;$('#q').value='';saveUI();render()},'financas '+n));
 const ord=tok.length?{'Itens':0,'Ações':1,'Ir para':2,'Criar':3}:{'Ações':0,'Ir para':1},ql=x=>x.g==='Criar'?2:tok.every(t=>norm(x.l).includes(t))?0:1;
 return out.map((x,i)=>({...x,i})).sort((a,b)=>tok.length?ql(a)-ql(b)||ord[a.g]-ord[b.g]||a.s-b.s||a.i-b.i:ord[a.g]-ord[b.g]||a.i-b.i).slice(0,tok.length?14:16)}
function ckDraw(){
 const q=$('#ckq').value,L=ckItems(q);CK.list=L;CK.i=Math.min(CK.i,Math.max(0,L.length-1));let g='';
 $('#ckl').innerHTML=L.map((x,i)=>{const h=x.g!==g?(g=x.g,`<div class="ckg" role="presentation">${x.g}</div>`):'';return h+`<div class="cko${i===CK.i?' on':''}" role="option" id="cko${i}" aria-selected="${i===CK.i}" data-ck="${i}">${ic(x.ico,18)}<span>${esc(x.l)}</span></div>`}).join('')||'<p class="ckh">Nada encontrado.</p>';
 $('#ckq').setAttribute('aria-activedescendant',L.length?'cko'+CK.i:'');const on=$('#cko'+CK.i);if(on&&on.scrollIntoView)on.scrollIntoView({block:'nearest'})}
function ckOpen(){
 if(CK)return;const prev=document.activeElement,d=document.createElement('div');d.id='cmdk';
 d.innerHTML=`<div class="ckb" data-ckclose="1"></div><div class="ckp" role="dialog" aria-modal="true" aria-label="Paleta de comandos"><input id="ckq" class="in" role="combobox" aria-expanded="true" aria-controls="ckl" aria-autocomplete="list" placeholder="Digite um comando, uma tela ou o nome de um item…" autocomplete="off" aria-label="Buscar comandos, telas e itens"><div id="ckl" role="listbox" aria-label="Resultados"></div><p class="ckh">↑↓ navegar · Enter abrir · Esc fechar</p></div>`;
 document.body.appendChild(d);CK={el:d,prev,i:0,list:[]};ckDraw();$('#ckq').focus()}
function ckClose(){if(!CK)return;CK.el.remove();const p=CK.prev;CK=null;if(p&&p.focus&&document.contains(p))p.focus()}
function ckRun(i){const x=CK&&CK.list[i];if(!x)return;ckClose();x.run()}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();e.stopPropagation();CK?ckClose():ckOpen();return}
 if(!CK)return;
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();ckClose();return}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();const n=CK.list.length;if(n){CK.i=(CK.i+(e.key==='ArrowDown'?1:-1)+n)%n;ckDraw()}return}
 if(e.key==='Enter'){e.preventDefault();e.stopPropagation();ckRun(CK.i);return}
 if(e.key==='Tab'){e.preventDefault();e.stopPropagation()}},true);
document.addEventListener('input',e=>{if(CK&&e.target.id==='ckq'){CK.i=0;ckDraw();e.stopPropagation()}},true);
document.addEventListener('click',e=>{
 if(CK){const o=e.target.closest('.cko');if(o){e.preventDefault();e.stopPropagation();ckRun(+o.dataset.ck);return}if(e.target.closest('[data-ckclose]')){e.stopPropagation();ckClose();return}}
 const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
 if(a==='priv'){e.stopPropagation();togglePriv()}
 else if(a==='snapnow'){e.stopPropagation();toast(snapPut('Manual')?'Versão salva.':'Não foi possível salvar a versão. Libere espaço neste navegador.');render()}
 else if(a==='snaprest'){e.stopPropagation();snapRestore(+b.dataset.id)}},true);
