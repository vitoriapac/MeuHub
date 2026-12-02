/* versões automáticas (só neste aparelho) */
const SNK='hub-snaps',SNMAX=8,SNLS_MAX=2;
function snaps(){try{const a=JSON.parse(localStorage.getItem(SNK));return Array.isArray(a)?a:[]}catch(e){return[]}}
function snapPut(why,minGap,state){
 try{const data=state||pick(),j=JSON.stringify(data),L=snaps();if(L[0]&&L[0].j===j)return true;if(minGap&&L[0]&&Date.now()-L[0].t<minGap)return false;
  const F=data.fin||{};L.unshift({t:Math.max(Date.now(),L[0]?L[0].t+1:0),why,j,c:{tk:(data.tasks||[]).length,ev:(data.events||[]).length,nt:(data.notes||[]).length,tx:(F.tx||[]).length}});
  while(L.length>SNMAX)L.pop();
  if(typeof idbPut==='function'){
   if(typeof idbGet==='function'){
    idbGet(SNK).then(raw=>{let prev=[];try{if(raw)prev=JSON.parse(raw)}catch(e){}const seen=new Set(L.map(x=>x&&x.t));const full=[...L,...(Array.isArray(prev)?prev:[]).filter(x=>x&&typeof x.t==='number'&&!seen.has(x.t))].sort((a,b)=>b.t-a.t).slice(0,SNMAX);return idbPut(SNK,JSON.stringify(full))}).catch(()=>{});
   }else idbPut(SNK,JSON.stringify(L));
  }
  const lsList=L.slice(0,SNLS_MAX);
  for(;;){try{localStorage.setItem(SNK,JSON.stringify(lsList));return true}catch(e){if(lsList.length<=(state?2:1))return false;lsList.pop()}}}catch(e){return false}}
function snapAuto(){if(LOCAL_CORRUPT)return;const has=(S.tasks||[]).length+(S.events||[]).length+(S.notes||[]).length+(S.inbox||[]).length+((S.fin||{}).tx||[]).length+(S.habits||[]).length>0;const L=snaps();if(!has)return;if(L[0]&&Date.now()-L[0].t<12*36e5)return;snapPut('Automática')}
setTimeout(snapAuto,4000);setInterval(snapAuto,30*60e3);
function snapRestore(t){
 const x=snaps().find(s=>s.t===t);if(!x)return;
 let d;try{d=JSON.parse(x.j)}catch(e){toast('Esta versão está corrompida.');return}
 const previous=JSON.stringify(S),wasCorrupt=LOCAL_CORRUPT;
 if(!wasCorrupt&&!snapPut('Antes de restaurar uma versão')){toast('Não foi possível guardar a versão atual. Exporte um backup e libere espaço.');return}
 if(!('projects' in d))d.projects=[];
 d.history=auditClean([...(S.history||[]),...(Array.isArray(d.history)?d.history:[])]);
 UN=null;UTime=0;
 applyState(d);auditLog('snapshotRestore');LOCAL_CORRUPT=false;
 if(!save()){S=JSON.parse(previous);LOCAL_CORRUPT=wasCorrupt;applyTheme();applyA11y();undoReset();render();toast('Não foi possível salvar a restauração. Os dados anteriores foram mantidos.');return}
 render();toast('Versão de '+snapFmt(t)+' restaurada.'+(wasCorrupt?'':' Os dados anteriores foram guardados como versão.'),!wasCorrupt);
}
const snapFmt=t=>new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
async function restoreIdbSnaps(){
 const raw=typeof idbGet==='function'?await idbGet(SNK):null;
 if(!raw||typeof raw!=='string'){toast('Nenhuma versão encontrada no IndexedDB deste navegador.');return}
 let list=null;try{list=JSON.parse(raw)}catch(e){}
 if(!Array.isArray(list)||!list.length){toast('Nenhuma versão válida encontrada neste navegador.');return}
 const cur=snaps(),seen=new Set(cur.map(x=>x&&x.t));
 const merged=[...cur,...list.filter(x=>x&&typeof x.t==='number'&&typeof x.j==='string'&&!seen.has(x.t))].sort((a,b)=>b.t-a.t).slice(0,SNMAX);
 if(!merged.length){toast('Nenhuma versão válida encontrada neste navegador.');return}
 while(merged.length){try{localStorage.setItem(SNK,JSON.stringify(merged));break}catch(e){if(merged.length<=1){toast('Sem espaço no navegador para restaurar as versões.');return}merged.pop()}}
 render({save:false});toast(merged.length+' versão(ões) recuperada(s) deste navegador.');
}
function snapPanel(){
 const L=snaps();
 return `<details class="backup-versions" id="backup-versions"><summary>Versões automáticas</summary><p class="empty" style="padding:0 0 var(--space-2)">O hub guarda uma versão por dia e antes de trocar seus dados por outros, até ${SNMAX}. Ficam só neste aparelho e não substituem um backup em arquivo.</p>${L.map(x=>`<div class="item"><span class="chip c-b">${ic('clock',14)}</span><div class="t">${snapFmt(x.t)} · ${esc(x.why)}<small>${x.c.tk} tarefas · ${x.c.ev} eventos · ${x.c.nt} notas · ${x.c.tx} lançamentos</small></div><details class="snapshot-restore"><summary>Restaurar esta versão</summary><p>Substitui os dados atuais pela versão de ${snapFmt(x.t)}.</p><button class="pill" data-a="snaprest" data-id="${x.t}">Confirmar restauração</button></details></div>`).join('')||'<p class="empty">Nenhuma versão ainda. A primeira é criada sozinha assim que houver dados.</p>'}<div class="bar" style="margin:var(--space-2) 0 0"><button class="pill dark" data-a="snapnow">Salvar versão agora</button><button class="pill" data-a="idbsnaps" title="Busca versões automáticas guardadas neste navegador">Buscar versões neste navegador</button></div></details>`}
