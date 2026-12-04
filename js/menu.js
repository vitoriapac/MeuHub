/* ===== Menu lateral agrupado e personalizável ===== */
const ICO={"home": "<path d=\"M3 11.5L12 4l9 7.5\"/><path d=\"M5.5 10v10h13V10\"/>", "today": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><circle cx=\"12\" cy=\"12\" r=\"3.5\"/>", "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6\"/>", "bell": "<path d=\"M6 9a6 6 0 0112 0c0 6.5 2.5 8 2.5 8h-17S6 15.5 6 9\"/><path d=\"M10 20.5a2.2 2.2 0 004 0\"/>", "cal": "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"15.5\" rx=\"3\"/><path d=\"M3.5 10h17M8 3v4M16 3v4\"/>", "check": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8 12.5l3 3 5-6\"/>", "flag": "<path d=\"M5.5 21V4\"/><path d=\"M5.5 4.5h12l-2.2 4 2.2 4h-12\"/>", "repeat": "<path d=\"M17 3l4 4-4 4\"/><path d=\"M3 11V9.5A2.5 2.5 0 015.5 7H21\"/><path d=\"M7 21l-4-4 4-4\"/><path d=\"M21 13v1.5a2.5 2.5 0 01-2.5 2.5H3\"/>", "note": "<path d=\"M6 3h8.5L19 7.5V21H6z\"/><path d=\"M14 3v5h5M9 13h6M9 17h6\"/>", "book": "<path d=\"M3 5.5c3-1.2 6-.8 9 1.3 3-2.1 6-2.5 9-1.3v13c-3-1.2-6-.8-9 1.3-3-2.1-6-2.5-9-1.3z\"/><path d=\"M12 6.8v13\"/>", "smile": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8.2 14.2s1.5 2.3 3.8 2.3 3.8-2.3 3.8-2.3\"/><path d=\"M9 9.7h.01M15 9.7h.01\"/>", "link": "<path d=\"M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1\"/><path d=\"M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1\"/>", "tag": "<path d=\"M3 12.5V4h8.5L21 13.5 13.5 21z\"/><circle cx=\"7.5\" cy=\"8.5\" r=\"1.2\"/>", "wallet": "<rect x=\"3\" y=\"6\" width=\"18\" height=\"14\" rx=\"3\"/><path d=\"M3 10.5h18M16.5 15h1.5\"/><path d=\"M6 6V5a2 2 0 012-2h8\"/>", "spark": "<path d=\"M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z\"/><path d=\"M18.5 16.5v4M16.5 18.5h4\"/>", "save": "<path d=\"M12 3.5v11\"/><path d=\"M7.5 10.5l4.5 4.5 4.5-4.5\"/><path d=\"M4.5 19.5h15\"/>", "trash": "<path d=\"M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13\"/>", "sliders": "<path d=\"M4 7h9M17 7h3M4 17h3M11 17h9\"/><circle cx=\"15\" cy=\"7\" r=\"2\"/><circle cx=\"9\" cy=\"17\" r=\"2\"/>", "star": "<path d=\"M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z\"/>", "starfill": "<path fill=\"currentColor\" d=\"M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z\"/>", "dots": "<circle cx=\"5.5\" cy=\"12\" r=\"1.3\" fill=\"currentColor\"/><circle cx=\"12\" cy=\"12\" r=\"1.3\" fill=\"currentColor\"/><circle cx=\"18.5\" cy=\"12\" r=\"1.3\" fill=\"currentColor\"/>", "skip": "<path d=\"M4 12h11M11 7l5 5-5 5M20 5v14\"/>", "play": "<path d=\"M8 5.5l11 6.5-11 6.5z\"/>", "edit": "<path d=\"M4 20l4.2-1L19.5 7.7a2 2 0 000-2.8l-.4-.4a2 2 0 00-2.8 0L5 15.8z\"/>", "up": "<path d=\"M6 14l6-6 6 6\"/>", "down": "<path d=\"M6 10l6 6 6-6\"/>"};
ICO.pause='<path d="M9 5v14M15 5v14"/>';
const ic=(n,z)=>`<svg class="ic" viewBox="0 0 24 24" width="${z||18}" height="${z||18}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]||''}</svg>`;
Object.assign(ICO,{
 project:'<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7V5a1 1 0 011-1h6a1 1 0 011 1v2M3 12h18M10 12v2h4v-2"/>',
 archive:'<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10a1 1 0 001 1h12a1 1 0 001-1V9M10 13h4"/>',
 backup:'<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13a8 3 0 0016 0v-13M4 12a8 3 0 0016 0"/>',
 apps:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
 overview:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M10 10v10"/>',
 trend:'<path d="M3 18l6-6 4 4 8-8M15 8h6v6"/>',
 chart:'<path d="M3 20h18M6 16v-4m6 4V5m6 11V9"/>',
 ledger:'<path d="M6 3h12a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2zM8 8h8M8 12h8M8 16h5"/>',
 budget:'<path d="M11 3a9 9 0 109 10h-9zM14 3v7h7a8 8 0 00-7-7z"/>',
 bank:'<path d="M3 9l9-5 9 5H3zM6 12v5m6-5v5m6-5v5M3 20h18"/>',
 rules:'<path d="M4 5h16l-6 7v6l-4 2v-8z"/>'
});
const NAV={
 dash:{n:'Início',icon:'home'},hoje:{n:'Hoje',icon:'today'},rotina:{n:'Rotina',icon:'sun'},avisos:{n:'Lembretes',icon:'bell'},
 agenda:{n:'Agenda',icon:'cal'},tarefas:{n:'Tarefas',icon:'check'},projetos:{n:'Projetos',icon:'project'},metas:{n:'Metas',icon:'flag'},
 habitos:{n:'Hábitos',icon:'repeat'},notas:{n:'Notas',icon:'note'},arquivados:{n:'Arquivados',icon:'archive'},leituras:{n:'Leituras',icon:'book'},
 diario:{n:'Diário',icon:'smile'},links:{n:'Links',icon:'link'},etiquetas:{n:'Etiquetas',icon:'tag'},financas:{n:'Finanças',icon:'wallet'},
 aparencia:{n:'Aparência',icon:'spark'},backup:{n:'Backup',icon:'backup'},lixeira:{n:'Lixeira',icon:'trash'},menu:{n:'Personalizar menu',icon:'sliders'}
};
const navSymbol=icon=>'<b aria-hidden="true">'+ic(icon,20)+'</b>';
const navContent=k=>navSymbol(NAV[k].icon)+'<span>'+NAV[k].n+'</span>';
const LOCK=['dash','menu'],BARMAX=5;
const menuDef=()=>({groups:[{id:'day',n:'Dia a dia',items:['dash','hoje','agenda','tarefas','financas']},{id:'plan',n:'Planejar',items:['rotina','avisos','projetos','metas','habitos']},{id:'reg',n:'Registrar',items:['notas','arquivados','leituras','diario','links','etiquetas']},{id:'sis',n:'Sistema',items:['aparencia','backup','lixeira','menu']}],hidden:[],bar:['dash','hoje','agenda','notas','tarefas']});
function menuCfg(){const m=S.menu&&Array.isArray(S.menu.groups)?JSON.parse(JSON.stringify(S.menu)):menuDef();m.hidden=(m.hidden||[]).filter(k=>NAV[k]&&!LOCK.includes(k));m.bar=(m.bar||[]).filter(k=>NAV[k]).slice(0,BARMAX);
 m.groups.forEach(g=>{g.items=g.items.filter(k=>NAV[k])});const all=new Set(m.groups.flatMap(g=>g.items)),miss=Object.keys(NAV).filter(k=>!all.has(k));
 if(miss.includes('projetos')){(m.groups.find(g=>g.id==='plan')||m.groups[m.groups.length-1]).items.push('projetos');miss.splice(miss.indexOf('projetos'),1)}if(miss.length)(m.groups.find(g=>g.id==='sis')||m.groups[m.groups.length-1]).items.push(...miss);return m}
function menuEdit(fn){const m=menuCfg();fn(m);S.menu=m}
function navBadge(k){
 let n=0;
 if(k==='tarefas')n=(S.tasks||[]).filter(t=>taskReady(t)).length;
 else if(k==='hoje')n=(S.tasks||[]).filter(t=>taskReady(t)&&(t.hd===T||(t.due&&t.due<=T))).length;
 else if(k==='agenda'&&typeof evOn==='function')n=evOn(T).length;
 return n>0?`<span class="nbadge" aria-hidden="true">${n>99?'99+':n}</span>`:'';
}
function fitMobileNav(){
 const bar=$('#mobile-bar');
 if(!bar?.clientWidth)return;
 const width=bar.clientWidth-parseFloat(getComputedStyle(bar).paddingInlineStart)-parseFloat(getComputedStyle(bar).paddingInlineEnd);
 const buttons=[...bar.querySelectorAll('[data-v]')],more=bar.querySelector('.more');
 if(!more)return;
 const context=fitMobileNav.canvas||(fitMobileNav.canvas=document.createElement('canvas').getContext('2d'));
 const minWidth=button=>{
  const label=button.querySelector('span'),font=getComputedStyle(label);
  context.font=font.fontWeight+' '+font.fontSize+' '+font.fontFamily;
  return Math.min(width,Math.max(44,Math.ceil(context.measureText(label.textContent).width)+8));
 };
 const sizes=new Map([...buttons,more].map(button=>[button,minWidth(button)]));
 const active=buttons.find(button=>button.dataset.v===S.view),keep=new Set();
 let remaining=width-sizes.get(more);
 for(const button of active?[active,...buttons.filter(item=>item!==active)]:buttons){
  const size=sizes.get(button);
  if(size<=remaining){keep.add(button.dataset.v);remaining-=size}
 }
 for(const button of [...buttons,more]){
  const hidden=button!==more&&!keep.has(button.dataset.v);
  if(hidden&&button===document.activeElement)more.focus({preventScroll:true});
  button.hidden=hidden;button.style.flexBasis=sizes.get(button)+'px';
 }
 for(const group of document.querySelectorAll('#mobile-menu-content section:has(.mobile-menu-items)')){
  const links=[...group.querySelectorAll('[data-v]')];
  links.forEach(link=>{link.hidden=keep.has(link.dataset.v)});
  group.hidden=links.every(link=>link.hidden);
 }
 const size=Math.ceil(bar.getBoundingClientRect().height)+'px';
 if(size!==document.documentElement.style.getPropertyValue('--mobile-bar-size'))document.documentElement.style.setProperty('--mobile-bar-size',size);
}
function observeMobileNav(){
 const bar=$('#mobile-bar');
 if(!bar||fitMobileNav.observing)return;
 fitMobileNav.observing=true;
 if(typeof ResizeObserver!=='undefined'){
  const observer=new ResizeObserver(fitMobileNav);
  observer.observe(bar);const scale=$('#mobile-nav-scale');if(scale)observer.observe(scale);
 }
 window.addEventListener('resize',fitMobileNav);
 document.fonts?.ready.then(fitMobileNav);
}
function renderMenu(){
 const m=menuCfg(),hid=new Set(m.hidden),bar=new Set(m.bar),col=new Set(S.mcol||[]);
 const html=m.groups.map(g=>{const items=g.items.filter(k=>!hid.has(k));if(!items.length)return '';const c=col.has(g.id);
  return `<div class="mg"><button class="mgh" data-a="mcol" data-id="${g.id}" aria-expanded="${!c}"><span>${esc(g.n)}</span><i>${c?'▸':'▾'}</i></button>${items.filter(k=>!c||k===S.view).map(k=>`<button class="nav${bar.has(k)?'':' sec'}" data-v="${k}">${navContent(k)}${navBadge(k)}</button>`).join('')}</div>`}).join('');
 const theme=$('#theme');if(theme&&!theme.querySelector('svg'))theme.innerHTML=navSymbol('moon')+'<span>Tema</span>';
 const nv=$('#nv');if(nv&&nv.dataset.sig!==html){nv.innerHTML=html;nv.dataset.sig=html}
 const button=k=>`<button class="nav${S.view===k?' on':''}" data-v="${k}"${S.view===k?' aria-current="page"':''}>${navContent(k)}</button>`;
 const mb=$('#mobile-bar'),barHtml=m.groups.flatMap(g=>g.items).filter(k=>bar.has(k)&&!hid.has(k)).map(button).join('')+`<button class="nav more" data-a="more" aria-haspopup="dialog" aria-controls="mobile-menu">${navSymbol('apps')}<span>Mais</span></button>`;
 if(mb&&mb.dataset.sig!==barHtml){mb.innerHTML=barHtml;mb.dataset.sig=barHtml}mobileSyncMark();
 const content=$('#mobile-menu-content'),mobileHtml=m.groups.map(g=>{const items=g.items.filter(k=>!hid.has(k));return items.length?`<section><h3>${esc(g.n)}</h3><div class="mobile-menu-items">${items.map(button).join('')}</div></section>`:''}).join('')+`<section><h3>Preferências</h3><button class="nav" data-a="mobile-theme">${navSymbol('moon')}<span>Tema</span></button><p class="empty" id="mobile-sync"></p></section>`;
 if(content&&content.dataset.sig!==mobileHtml){content.innerHTML=mobileHtml;content.dataset.sig=mobileHtml}
 observeMobileNav();fitMobileNav();
}
const PROFILE_KEY='hub-view-profiles';
const profileCopy=x=>JSON.parse(JSON.stringify(x));
function profileRead(){const raw=localStorage.getItem(PROFILE_KEY),v=raw?JSON.parse(raw):{active:'',items:[]};if(!v||!Array.isArray(v.items)||v.items.length>40||typeof v.active!=='string'||v.items.some(p=>!p||typeof p.id!=='string'||typeof p.name!=='string'||!(p.cards===null||Array.isArray(p.cards)&&p.cards.every(c=>c&&typeof c.id==='string'))||!(p.menu===null||p.menu&&Array.isArray(p.menu.groups)&&p.menu.groups.every(g=>g&&Array.isArray(g.items)))))throw Error('Perfis inválidos');return v}
const profileCurrent=()=>profileCopy({cards:S.cards||null,menu:S.menu||null});
function profileSaveCurrent(v){const p=v.items.find(x=>x.id===v.active);if(p)Object.assign(p,profileCurrent());else if(S.cards||S.menu){if(v.items.length>=40)throw Error('Limite de perfis');v.items.push({id:'p'+uid()+uid(),name:'Configuração anterior',...profileCurrent()})}}
function profileCreate(name){if(LOCAL_CORRUPT)throw Error('Recupere os dados antes de alterar perfis');name=String(name||'').trim();if(!name||name.length>60)throw Error('Informe um nome de até 60 caracteres');const v=profileRead();if(v.items.length>=40)throw Error('Limite de 40 perfis');if(v.active){const p=v.items.find(x=>x.id===v.active);if(p)Object.assign(p,profileCurrent())}const p={id:'p'+uid()+uid(),name,...profileCurrent()};v.items.push(p);v.active=p.id;localStorage.setItem(PROFILE_KEY,JSON.stringify(v))}
function profileSwitch(id){if(LOCAL_CORRUPT)throw Error('Recupere os dados antes de alterar perfis');const old=localStorage.getItem(PROFILE_KEY),v=profileRead(),target=id==='default'?{cards:null,menu:null}:v.items.find(x=>x.id===id);if(!target)throw Error('Perfil não encontrado');if(id===v.active)return;const copy=profileCopy(target);profileSaveCurrent(v);v.active=id==='default'?'':id;localStorage.setItem(PROFILE_KEY,JSON.stringify(v));const before=profileCurrent();S.cards=copy.cards;S.menu=copy.menu;if(!save()){S.cards=before.cards;S.menu=before.menu;try{if(old===null)localStorage.removeItem(PROFILE_KEY);else localStorage.setItem(PROFILE_KEY,old)}catch(e){}throw Error('Não foi possível salvar a troca de perfil')}}
function profilePanel(){let v;try{v=profileRead()}catch(e){return '<div class="panel"><h2>Perfis de visualização</h2><p role="alert">Não foi possível ler os perfis locais. A configuração atual foi mantida.</p></div>'}return `<div class="panel"><h2>Perfis de visualização</h2><p class="empty">Salvos neste navegador e separados por conta; não entram no backup. O perfil ativo é atualizado ao trocar. Aplicar um perfil altera cards e menu, que continuam sincronizados com sua conta. A troca é sempre manual.</p><p>Perfil: <strong>${esc((v.items.find(x=>x.id===v.active)||{}).name||'Padrão ou configuração atual')}</strong></p><div class="bar"><button class="pill" data-a="profile-switch" data-id="default">Usar padrão do MeuHub</button>${v.items.map(p=>`<button class="pill ${p.id===v.active?'on':''}" data-a="profile-switch" data-id="${esc(p.id)}" aria-pressed="${p.id===v.active}">${esc(p.name)}</button>`).join('')}</div><form class="bar" id="profile-create"><label class="lb">Salvar configuração atual como perfil<input class="in" name="name" maxlength="60" required></label><button class="pill">Salvar perfil</button></form></div>`}
function menuView(){
 const m=menuCfg(),hid=new Set(m.hidden),bar=new Set(m.bar);
 return `<div class="top"><h1>Personalizar menu</h1><button class="pill" data-a="mreset">Restaurar padrão</button></div>
 <p class="empty" style="padding:0 0 var(--space-2)">Escolha o que aparece no menu lateral, a ordem e os grupos. No celular, a barra inferior mostra até ${BARMAX} itens (${bar.size} escolhidos) e o resto fica em "Mais". Início e esta tela não podem ser escondidos.</p>
 <div class="panel mobile-shortcuts"><h2>Atalhos da barra</h2><p>Escolha até ${BARMAX} atalhos. Os demais ficam em Mais.</p><div class="mobile-shortcut-list">${m.groups.flatMap(g=>g.items).filter(k=>!hid.has(k)).map(k=>`<label><input type="checkbox" data-a="mbar" data-id="${k}" ${bar.has(k)?'checked':''}> ${NAV[k].n}</label>`).join('')}</div></div>
 <div class="cards">${m.groups.map((g,gi)=>`<div class="panel wide"><div class="top" style="margin:0 0 var(--space-2)"><input class="in" data-gname="${g.id}" value="${esc(g.n)}" aria-label="Nome do grupo" style="font-weight:600;max-width:60%"><span style="display:flex;gap:var(--space-1)"><button class="x" data-a="mgmv" data-id="${g.id}" data-n="-1" ${gi?'':'disabled'} aria-label="Subir grupo">▲</button><button class="x" data-a="mgmv" data-id="${g.id}" data-n="1" ${gi<m.groups.length-1?'':'disabled'} aria-label="Descer grupo">▼</button><button class="x" data-a="mdelg" data-id="${g.id}" ${g.items.length||m.groups.length<2?'disabled':''} aria-label="Excluir grupo vazio" title="Só grupos vazios podem ser excluídos">×</button></span></div>${g.items.map((k,i)=>`<div class="item"><input type="checkbox" class="chk" data-a="mshow" data-id="${k}" ${hid.has(k)?'':'checked'} ${LOCK.includes(k)?'disabled':''} aria-label="Mostrar ${NAV[k].n} no menu"><div class="t menu-item-name">${navContent(k)}</div><label class="lb" style="margin:0;white-space:nowrap"><input type="checkbox" data-a="mbar" data-id="${k}" ${bar.has(k)?'checked':''}> barra inferior</label><select class="in" data-mmv="${k}" aria-label="Mover ${NAV[k].n} para o grupo" style="max-width:130px">${m.groups.map(x=>`<option value="${x.id}" ${x.id===g.id?'selected':''}>${esc(x.n)}</option>`).join('')}</select><button class="x" data-a="mimv" data-id="${k}" data-n="-1" ${i?'':'disabled'} aria-label="Subir">▲</button><button class="x" data-a="mimv" data-id="${k}" data-n="1" ${i<g.items.length-1?'':'disabled'} aria-label="Descer">▼</button></div>`).join('')||'<p class="empty">Grupo vazio. Use "Mover" num item de outro grupo para trazê-lo para cá.</p>'}</div>`).join('')}
 <div class="panel wide"><form class="bar" id="fmgrp" style="margin:0"><input class="in grow" name="n" placeholder="Nome de um novo grupo" required><button class="pill">Criar grupo</button></form></div></div>${profilePanel()}`}
document.addEventListener('change',e=>{const i=e.target;if(!i||!i.dataset)return;
 if(i.dataset.a==='mshow'){menuEdit(m=>{const s=new Set(m.hidden);if(i.checked)s.delete(i.dataset.id);else s.add(i.dataset.id);m.hidden=[...s]});render();return}
 if(i.dataset.a==='mbar'){const m0=menuCfg();if(i.checked&&m0.bar.length>=BARMAX&&!m0.bar.includes(i.dataset.id)){i.checked=false;toast('A barra inferior comporta até '+BARMAX+' itens. Desmarque outro primeiro.');return}menuEdit(m=>{const s=m.bar.filter(k=>k!==i.dataset.id);if(i.checked)s.push(i.dataset.id);m.bar=s});render();return}
 if(i.dataset.mmv){menuEdit(m=>{m.groups.forEach(g=>{g.items=g.items.filter(k=>k!==i.dataset.mmv)});const t=m.groups.find(g=>g.id===i.value);if(t)t.items.push(i.dataset.mmv)});render();return}
 if(i.dataset.gname){const n=i.value.trim();if(n)menuEdit(m=>{const g=m.groups.find(x=>x.id===i.dataset.gname);if(g)g.n=n});render()}});

document.addEventListener('click',e=>{document.querySelectorAll('details.mnu[open]').forEach(d=>{if(!d.contains(e.target)||e.target.closest('.mm .mi'))d.removeAttribute('open')})},true);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const d=document.querySelector('details.mnu[open]');if(d){d.removeAttribute('open');const sm=d.querySelector('summary');if(sm)sm.focus();e.stopPropagation()}},true);
