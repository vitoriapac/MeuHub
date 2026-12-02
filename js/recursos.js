// recursos compartilhados: acessibilidade, instalação, revisão anual e privacidade
/* ===== Acessibilidade: nomes, foco, teclado, contraste e preferências ===== */
const SMOOTH=()=>S.rmo==='on'||matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
const A11Y={d:'Data',h:'Horário de início',h2:'Horário de término',c:'Cor',r:'Repetição',rm:'Lembrete',t:'Título',v:'Valor',due:'Prazo',p:'Prioridade',pj:'Projeto',rc:'Repetição',tg:'Etiquetas',k:'Atalho de teclado',cat:'Categoria',src:'Origem do progresso',un:'Unidade',fim:'Prazo',n:'Nome',u:'Endereço do link',day:'Dia do mês',ty:'Tipo',md:'Condição',min:'Valor mínimo',max:'Valor máximo',ac:'Conta',to:'Conta de destino',sub:'Subcategoria',nw:'Novo nome',m:'Texto',tk:'Tarefa',end:'Termina em',pc:'Parcelas',ini:'Saldo inicial'};
function toast(m,u,act){let t=$('#toast');
 if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');t.setAttribute('aria-live','polite');document.body.appendChild(t);
  const hold=()=>clearTimeout(UT),rel=()=>{clearTimeout(UT);UT=setTimeout(()=>t.classList.remove('on'),4000)};
  t.addEventListener('mouseenter',hold);t.addEventListener('focusin',hold);t.addEventListener('mouseleave',rel);t.addEventListener('focusout',rel)}
 const btn=u?'<button data-a="undo">Desfazer</button>':act&&act.a?`<button data-a="${esc(act.a)}">${esc(act.label||'Atualizar')}</button>`:'';
 t.innerHTML=`<span>${m}</span>${btn}`;t.classList.add('on');clearTimeout(UT);UT=setTimeout(()=>t.classList.remove('on'),u||act?10000:6000)}
function focusKey(){const a=document.activeElement;if(!a||!a.closest||!a.closest('#main')||a===$('#main'))return null;const d=a.dataset||{};
 return{tag:a.tagName,id:a.id||'',name:a.name||'',form:a.form?.id||'',a:d.a||'',did:d.id||'',s:d.s||'',n:d.n||'',k:d.k||'',dd:d.d||'',lab:a.getAttribute('aria-label')||'',txt:a.tagName==='BUTTON'?(a.textContent||'').trim().slice(0,30):'',idx:[...document.querySelectorAll('#main '+a.tagName.toLowerCase())].indexOf(a)}}
function focusRestore(k,exact){const q=[...document.querySelectorAll('#main '+k.tag.toLowerCase())];
 let el=q.find(e=>{const d=e.dataset||{};return(!k.id||e.id===k.id)&&(!k.name||e.name===k.name)&&(!k.form||e.form?.id===k.form)&&(d.a||'')===k.a&&(d.id||'')===k.did&&(d.s||'')===k.s&&(d.n||'')===k.n&&(d.k||'')===k.k&&(d.d||'')===k.dd&&(e.getAttribute('aria-label')||'')===k.lab&&(k.tag!=='BUTTON'||(e.textContent||'').trim().slice(0,30)===k.txt)});
 if(!el&&!exact)el=q[Math.min(k.idx,q.length-1)];if(!el)return false;if(el!==document.activeElement)el.focus({preventScroll:true});return true}
let lastVK=null;
const VK=()=>[S.view,S.fvw,S.ftab,S.mode,S.fyr,Q?'q':''].join('|');
function a11y(fk){
 const nm=e=>(e.getAttribute('aria-label')||(e.labels&&e.labels.length&&e.labels[0].textContent.trim())||((e.tagName==='BUTTON'||e.tagName==='A')&&e.textContent.trim())||e.title||'').trim();
 document.querySelectorAll('#main input:not([type=hidden]),#main select,#main textarea,#main button,#side button').forEach(e=>{if(nm(e))return;const l=e.placeholder||e.title||A11Y[e.name];if(l)e.setAttribute('aria-label',l)});
 document.querySelectorAll('#main .pill.on').forEach(on=>[...on.parentElement.children].filter(x=>x.classList.contains('pill')).forEach(x=>x.setAttribute('aria-pressed',x.classList.contains('on'))));
 document.querySelectorAll('#main .fb').forEach(e=>e.setAttribute('aria-hidden','true'));
 document.querySelectorAll('#main th:not([scope])').forEach(e=>e.setAttribute('scope','col'));
 document.querySelectorAll('#main .mood').forEach(g=>{const bs=[...g.querySelectorAll('button')],cur=bs.find(x=>x.classList.contains('on'))||bs[0];bs.forEach(x=>x.tabIndex=x===cur?0:-1);const b=g.querySelector('[data-k]');g.setAttribute('role','group');g.setAttribute('aria-label',b&&b.dataset.k==='e'?'Energia, de 1 a 5':'Humor, de 1 a 5')});
 document.querySelectorAll('.nav[data-v]').forEach(b=>{if(b.classList.contains('on'))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 document.title=(Q?'Busca':NAV[S.view]?NAV[S.view].n:'')+' · Meu Hub';
 const vk=VK(),first=lastVK===null,changed=!first&&vk!==lastVK;lastVK=vk;
 if(fk&&focusRestore(fk,changed))return;
 if(changed&&!Q){const a=document.activeElement;if(a===document.body||(a.closest&&a.closest('#side'))){const h=$('#main h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}}}
function applyA11y(){const r=document.documentElement;r.dataset.hc=S.hc?'1':'0';r.dataset.rmo=S.rmo==='on'?'1':'0'}
document.addEventListener('change',e=>{const i=e.target;if(!i||!i.dataset||!i.dataset.opt)return;const k=i.dataset.opt;
 if(k==='keys')S.keys=i.checked;else if(k==='hc')S.hc=i.checked;else S.rmo=i.checked?'on':'auto';applyA11y();save();toast(k==='keys'?(i.checked?'Atalhos de uma tecla ligados':'Atalhos de uma tecla desligados'):k==='hc'?(i.checked?'Alto contraste ligado':'Alto contraste desligado'):(i.checked?'Animações reduzidas':'Animações seguem o sistema'))});
const a11yPanel=()=>`<div class="panel" style="margin-top:var(--space-3)"><h2>Acessibilidade</h2>
 <label class="item"><input type="checkbox" class="chk" data-opt="keys" ${S.keys!==false?'checked':''}><div class="t">Atalhos de uma tecla<small>N, T, E, D, C, / e os números dos links. Desligue se usa ditado ou leitor de voz, para não acionar sem querer. Atalhos com Ctrl continuam funcionando.</small></div></label>
 <label class="item"><input type="checkbox" class="chk" data-opt="hc" ${S.hc?'checked':''}><div class="t">Alto contraste<small>Escurece o texto secundário e reforça as bordas.</small></div></label>
 <label class="item"><input type="checkbox" class="chk" data-opt="rmo" ${S.rmo==='on'?'checked':''}><div class="t">Reduzir animações<small>Também segue a preferência do seu sistema.</small></div></label>
 <p class="empty" style="padding:var(--space-2) 0 0">Teclado: Tab navega, Enter e Espaço ativam, Esc fecha a captura rápida e Ctrl+Z desfaz. Ctrl+K (ou Cmd+K) abre a paleta de comandos. O zoom do navegador funciona até 400%.</p></div>`;
applyA11y();
/* aplicativo (PWA): instalação na tela inicial ou área de trabalho */
let PWA_P=null;
const isPWA=()=>matchMedia('(display-mode: standalone)').matches||!!navigator.standalone;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();PWA_P=e;if(S.view==='aparencia'||S.view==='backup')render()});
window.addEventListener('appinstalled',()=>{PWA_P=null;toast('Aplicativo instalado!');if(S.view==='aparencia'||S.view==='backup')render()});
function pwaInstall(){
 if(isPWA()){toast('O Meu Hub já está aberto como aplicativo.');return}
 if(!PWA_P){toast('No iPhone/iPad (Safari): Compartilhar → Adicionar à Tela de Início. No computador ou Android: use o ícone de instalar na barra de endereço.');return}
 PWA_P.prompt();PWA_P.userChoice.then(()=>{PWA_P=null;render()}).catch(()=>{})}
const pwaPanel=()=>`<div class="panel" style="margin-top:var(--space-3)"><h2>Aplicativo</h2>${isPWA()?'<p class="empty" style="padding:0">Instalado neste aparelho. O Meu Hub abre em janela própria e funciona mesmo sem internet.</p>':PWA_P?'<p class="empty" style="padding:0 0 var(--space-2)">Instale o Meu Hub para abrir direto da tela inicial ou área de trabalho, em janela própria e com acesso mesmo sem internet.</p><div class="bar" style="margin:0"><button class="pill dark" data-a="pwainst">Instalar aplicativo</button></div>':'<p class="empty" style="padding:0">Para instalar como aplicativo: no <strong>iPhone/iPad (Safari)</strong>, toque em Compartilhar e em <em>Adicionar à Tela de Início</em>. No <strong>computador ou Android (Chrome/Edge)</strong>, use o ícone de instalar na barra de endereço ou o menu do navegador.</p>'}</div>`;

/* ===== Pacote F: paleta de comandos, privacidade e versões automáticas ===== */
Object.assign(ICO,{
 plus:'<path d="M12 5v14M5 12h14"/>',
 eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
 eyeoff:'<path d="M3 3l18 18"/><path d="M10.6 5.7A9.5 9.5 0 0112 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 01-3.2 4M6.6 7.3A16 16 0 002.5 12S6 18.5 12 18.5c1.5 0 2.9-.4 4.1-1"/><path d="M9.9 9.9a2.8 2.8 0 004 4"/>',
 moon:'<path d="M20 14.5A8.5 8.5 0 119.5 4 7 7 0 0020 14.5z"/>',
 undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>',
 expense:'<path d="M4 4v16h16M7 7l10 10m-6 0h6v-6"/>',
 income:'<path d="M4 20h16M7 16 17 6m-6 0h6v6"/>',
 eventAdd:'<path d="M20 10V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2h6M3 10h17M7 3v4m9-4v4m1 6v8m-4-4h8"/>',
 noteAdd:'<path d="M11 21H5V3h9l5 5v3m-5-8v5h5m-2 5v8m-4-4h8"/>',
 refresh:'<path d="M20 10a8 8 0 00-13-4L4 9m0-5v5h5m-5 5a8 8 0 0013 4l3-3m0 5v-5h-5"/>',
 demo:'<path d="M9 3h6m-5 0v7l-5 8a2 2 0 002 3h10a2 2 0 002-3l-5-8V3M8 15h8"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>'});
/* privacidade */
function setPriv(){const b=$('#pv');if(!b)return;b.innerHTML=ic(PRIV?'eyeoff':'eye',18);b.setAttribute('aria-pressed',PRIV?'true':'false');const t=PRIV?'Mostrar valores e textos':'Ocultar valores e textos';b.setAttribute('aria-label',t);b.title=t;document.documentElement.dataset.priv=PRIV?'1':'0'}
function togglePriv(){PRIV=!PRIV;try{localStorage.setItem('hub-priv',PRIV?'1':'0')}catch(e){}setPriv();renderKeepDraft();toast(PRIV?'Valores e textos ocultos neste aparelho.':'Valores e textos visíveis.')}
setTimeout(setPriv,0);
