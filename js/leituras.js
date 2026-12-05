/* leituras e filmes */
const RK={livro:['Livro','y',['Quero ler','Lendo','Lido','Pausado']],filme:['Filme','p',['Quero ver','Assistindo','Visto','Pausado']],série:['Série','g',['Quero ver','Assistindo','Visto','Pausado']],artigo:['Artigo','b',['Quero ler','Lendo','Lido','Pausado']],podcast:['Podcast','b',['Quero ouvir','Ouvindo','Ouvido','Pausado']]},RS=['q','a','f','p'];
const rdLab=r=>(RK[r.k]||RK.livro)[2][RS.indexOf(r.st)];
const isBook=r=>!r||!r.k||r.k==='livro';
const isVisualMedia=r=>!!(r&&(r.k==='filme'||r.k==='série'));
const isShelfItem=r=>isBook(r)||isVisualMedia(r);
let RD={tab:'collection',q:'',sort:'recent',selected:'',lookup:null,newLookup:null,draftMeta:null,seq:0,shelfKind:'all',shelfYear:'',shelfFav:'',movieMode:'poster',picked:'',fav:'',tag:'',yr:0};
const coverUrl=(id,size='M')=>Number.isSafeInteger(id)&&id>0?`https://covers.openlibrary.org/b/id/${id}-${size}.jpg?default=false`:'';
const validCoverUrl=u=>typeof u==='string'&&/^https:\/\/[^\s"'<>]+$/i.test(u.trim())?u.trim():'';
const mediaImgUrl=(r,size='M')=>(r&&validCoverUrl(r.coverUrl))||(r&&coverUrl(r.cover,size))||'';
const spineWidth=r=>r&&Number.isInteger(r.pages)&&r.pages>0?Math.max(34,Math.min(58,32+Math.round(r.pages/18))):42;
function spineColor(hex){return /^#[0-9a-f]{6}$/i.test(hex||'')?hex:'#74667a'}
function spineInk(hex){const rgb=spineColor(hex).slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4),l=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;return l>.179?'#161616':'#ffffff'}
function coverDominant(data){const bins=new Map();for(let i=0;i<data.length;i+=4){if(data[i+3]<128)continue;const rgb=[data[i],data[i+1],data[i+2]],max=Math.max(...rgb),min=Math.min(...rgb);if(max>242&&min>225)continue;const key=rgb.map(x=>Math.floor(x/32)).join(',');const b=bins.get(key)||{n:0,sum:[0,0,0]};b.n++;rgb.forEach((x,j)=>b.sum[j]+=x);bins.set(key,b)}let best=null;for(const b of bins.values())if(!best||b.n>best.n)best=b;if(!best){const sum=[0,0,0];let n=0;for(let i=0;i<data.length;i+=4)if(data[i+3]>=128){for(let j=0;j<3;j++)sum[j]+=data[i+j];n++}if(n)best={sum,n}}return best?'#'+best.sum.map(x=>Math.round(x/best.n).toString(16).padStart(2,'0')).join(''):null}
function coverPalette(id,cover,customUrl){
 const src=validCoverUrl(customUrl)||coverUrl(cover);if(!src)return;
 const img=new Image();img.crossOrigin='anonymous';
 img.onload=()=>{
  try{
   const canvas=document.createElement('canvas');canvas.width=24;canvas.height=24;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,24,24);
   const color=coverDominant(ctx.getImageData(0,0,24,24).data),r=(S.reads||[]).find(x=>x.id===id);
   if(r&&(r.cover===cover||(customUrl&&r.coverUrl===customUrl))&&color){
    r.coverColor=color;save();
    const el=document.getElementById('spine-'+id);
    if(el){el.style.setProperty('--spine',color);el.style.setProperty('--spine-ink',spineInk(color))}
   }
  }catch(e){toast('Capa salva; não foi possível extrair a cor neste navegador')}
 };
 img.onerror=()=>toast('Capa salva, mas não foi possível carregar sua imagem agora');
 img.src=src;
}
function coverResults(r){
 const state=RD.lookup;if(!state||state.id!==r.id)return '';
 if(state.loading)return '<p role="status">Buscando imagens…</p>';
 if(state.error)return `<p role="status">${esc(state.error)}</p>`;
 if(!state.results.length)return '<p role="status">Nenhum resultado encontrado. Tente outro termo ou cole uma URL.</p>';
 return `<p>Escolha a edição correspondente:</p><div class="cover-results">${state.results.map(x=>{
  const thumb=x.posterThumb||coverUrl(x.cover,'S');
  const attrs=`${x.cover?` data-cover="${x.cover}"`:''}${x.poster?` data-poster="${esc(x.poster)}"`:''}${x.year?` data-year="${esc(String(x.year))}"`:''}${x.mins?` data-mins="${esc(String(x.mins))}"`:''}`;
  return `<button type="button" class="cover-result" data-a="rd-cover-use" data-id="${esc(r.id)}"${attrs}><img src="${esc(thumb)}" alt="" loading="lazy" crossorigin="anonymous" referrerpolicy="no-referrer"><span>${esc(x.title)}<small>${esc(x.author)}${x.year?' · '+esc(String(x.year)):''}${x.mins?' · '+esc(String(x.mins))+' min':''}</small></span></button>`;
 }).join('')}</div>`;
}
function coverEditor(r){
 if(!isShelfItem(r))return '';
 const label=isVisualMedia(r)?'pôster':'capa',hasImg=!!mediaImgUrl(r);
 const query=RD.lookup&&RD.lookup.id===r.id?RD.lookup.q:[r.t,r.a].filter(Boolean).join(' ');
 const srcNote=isVisualMedia(r)?'Pôsteres: catálogo público iTunes / Apple Media.':'Capas: <a href="https://openlibrary.org/" target="_blank" rel="noopener">Open Library</a>.';
 return `<details id="read-cover-${encodeURIComponent(r.id)}"><summary>${hasImg?'Trocar '+label:'Buscar '+label+' ou cor'}</summary>
  <p class="empty">${isVisualMedia(r)?'A busca consulta o catálogo público da Apple (iTunes) para encontrar pôster e ficha.':'A busca envia o texto à Open Library. Confira a edição antes de escolher.'}</p>
  <div class="bar"><input class="in grow" id="cover-query-${esc(r.id)}" value="${esc(query)}" placeholder="${isVisualMedia(r)?'Título ou direção':'Título, autor ou ISBN'}" aria-label="Buscar ${label} de ${esc(r.t)}"><button type="button" class="pill" data-a="rd-cover-find" data-id="${esc(r.id)}">Buscar ${label}</button></div>
  <div id="cover-results-${esc(r.id)}">${coverResults(r)}</div>
  <div class="bar" style="margin-top:var(--space-2)">
   <label class="lb" style="color:inherit">Cor na estante <input type="color" class="in" style="width:52px;height:40px;padding:2px" data-rd-color="${esc(r.id)}" value="${spineColor(r.coverColor)}" aria-label="Cor na estante de ${esc(r.t)}"></label>
   <label class="lb grow" style="color:inherit">URL de imagem (opcional) <input class="in" type="url" data-rd-cover-url="${esc(r.id)}" value="${esc(r.coverUrl||'')}" placeholder="https://..." aria-label="URL da imagem de ${esc(r.t)}"></label>
   ${hasImg?`<button type="button" class="pill" data-a="rd-cover-remove" data-id="${esc(r.id)}">Remover ${label}</button>`:''}
  </div>
  <p class="empty">${srcNote}</p>
 </details>`;
}
async function wikiCoverSearch(q,lang,signal){
 const p=new URLSearchParams({action:'query',generator:'search',gsrsearch:q,gsrlimit:'6',prop:'pageimages|description',piprop:'thumbnail',pithumbsize:'400',format:'json',origin:'*'});
 const res=await fetch('https://'+lang+'.wikipedia.org/w/api.php?'+p,{signal});
 if(!res.ok)return [];
 const data=await res.json(),pages=Object.values((data&&data.query&&data.query.pages)||{});
 return pages.filter(x=>x&&x.thumbnail&&typeof x.thumbnail.source==='string'&&/^https:\/\//i.test(x.thumbnail.source)).slice(0,6).map(x=>({
  poster:x.thumbnail.source,
  posterThumb:x.thumbnail.source,
  title:String(x.title||'Sem título'),
  author:String(x.description||'Wikipédia'),
  year:'',
  mins:''
 }));
}
async function lookupMediaMeta(kind,q,signal,requireCover){
 if(kind==='filme'||kind==='série'){
  const media=kind==='série'?'tvShow':'movie',entity=kind==='série'?'tvSeason':'movie';
  const p=new URLSearchParams({term:q,country:'BR',media,entity,limit:'8'});
  const res=await fetch('https://itunes.apple.com/search?'+p,{signal});
  if(!res.ok)throw Error('rede');const data=await res.json();
  let results=(Array.isArray(data.results)?data.results:[]).filter(x=>typeof x.artworkUrl100==='string'&&/^https:\/\//i.test(x.artworkUrl100)).slice(0,8).map(x=>({
   poster:x.artworkUrl100.replace(/\/100x100bb\.(jpg|png)$/i,'/300x450bb.$1'),
   posterThumb:x.artworkUrl100,
   title:String(x.trackName||x.collectionName||'Sem título'),
   author:String(x.artistName||'Direção não informada'),
   year:x.releaseDate?+String(x.releaseDate).slice(0,4)||'':'',
   mins:x.trackTimeMillis?Math.max(1,Math.round(x.trackTimeMillis/60000)):''
  }));
  if(!results.length){
   try{results=await wikiCoverSearch(q,'pt',signal);if(!results.length)results=await wikiCoverSearch(q,'en',signal)}catch(x){}
  }
  return results;
 }
 const p=new URLSearchParams({q,fields:'key,title,author_name,cover_i,first_publish_year,number_of_pages_median',limit:'8'});
 const res=await fetch('https://openlibrary.org/search.json?'+p,{signal});
 if(!res.ok)throw Error('rede');const data=await res.json();
 return (Array.isArray(data.docs)?data.docs:[]).filter(x=>!requireCover||(Number.isSafeInteger(x.cover_i)&&x.cover_i>0)).slice(0,8).map(x=>({
  cover:Number.isSafeInteger(x.cover_i)&&x.cover_i>0?x.cover_i:0,
  title:String(x.title||'Sem título'),
  author:Array.isArray(x.author_name)?x.author_name.slice(0,2).join(', '):'Autor não informado',
  year:x.first_publish_year||'',
  pages:Number.isInteger(x.number_of_pages_median)&&x.number_of_pages_median>0?x.number_of_pages_median:''
 }));
}
async function findCover(id){
 const r=(S.reads||[]).find(x=>x.id===id),input=document.getElementById('cover-query-'+id);if(!r||!input)return;
 const q=input.value.trim();if(!q){toast('Informe um título para buscar');return}
 const seq=++RD.seq;RD.lookup={id,q,seq,loading:true,results:[]};
 let el=document.getElementById('cover-results-'+id);if(el)el.innerHTML=coverResults(r);
 try{
  const results=await withTimeout(12000,signal=>lookupMediaMeta(r.k||'livro',q,signal,true));
  if(!RD.lookup||RD.lookup.seq!==seq)return;
  RD.lookup.loading=false;RD.lookup.results=results;
 }catch(e){
  if(!RD.lookup||RD.lookup.seq!==seq)return;
  RD.lookup.loading=false;RD.lookup.error='Não foi possível buscar agora. Confira a conexão e tente novamente.';
 }
 el=document.getElementById('cover-results-'+id);if(el)el.innerHTML=coverResults(r);
}
function renderNewReadLookup(){
 const s=RD.newLookup,m=RD.draftMeta;
 if(!s){
  if(m){
   const info=[m.year,m.pages?m.pages+' pág.':'',m.mins?m.mins+' min':''].filter(Boolean).join(' · ')||'Capa vinculada';
   return `<p class="empty" id="frd-lookup" aria-live="polite">Ficha preenchida: ${esc(info)}.</p>`;
  }
  return '<div id="frd-lookup" aria-live="polite"></div>';
 }
 if(s.loading)return '<div id="frd-lookup" class="panel" aria-live="polite"><p role="status">Buscando dados…</p></div>';
 if(s.error)return `<div id="frd-lookup" class="panel" aria-live="polite"><p role="status">${esc(s.error)}</p></div>`;
 if(!s.results.length)return '<div id="frd-lookup" class="panel" aria-live="polite"><p role="status">Nenhum resultado encontrado para preencher.</p></div>';
 return `<div id="frd-lookup" class="panel" aria-live="polite" style="margin-bottom:var(--space-3)"><p style="margin:0 0 var(--space-2)">Escolha um resultado para preencher a ficha:</p><div class="cover-results">${s.results.map((x,i)=>{
  const thumb=x.posterThumb||coverUrl(x.cover,'S');
  return `<button type="button" class="cover-result" data-a="rd-autofill-use" data-id="${i}">${thumb?`<img src="${esc(thumb)}" alt="" loading="lazy" crossorigin="anonymous" referrerpolicy="no-referrer">`:''}<span>${esc(x.title)}<small>${esc(x.author)}${x.year?' · '+esc(String(x.year)):''}${x.pages?' · '+x.pages+' pág.':''}${x.mins?' · '+x.mins+' min':''}</small></span></button>`;
 }).join('')}</div></div>`;
}
async function findNewReadMeta(){
 const f=document.getElementById('frd'),q=(f?.elements.t.value||'').trim(),kind=f?.elements.k.value||'livro';
 if(!q){toast('Informe o título para buscar');return}
 if(kind==='artigo'||kind==='podcast'){toast('Busca automática disponível para livros, filmes e séries');return}
 const seq=++RD.seq;RD.newLookup={q,kind,seq,loading:true,results:[]};RD.draftMeta=null;
 let el=document.getElementById('frd-lookup');if(el)el.outerHTML=renderNewReadLookup();
 try{
  const results=await withTimeout(12000,signal=>lookupMediaMeta(kind,q,signal,false));
  if(!RD.newLookup||RD.newLookup.seq!==seq)return;
  RD.newLookup.loading=false;RD.newLookup.results=results;
 }catch(e){
  if(!RD.newLookup||RD.newLookup.seq!==seq)return;
  RD.newLookup.loading=false;RD.newLookup.error='Não foi possível buscar dados agora. Confira a conexão e tente novamente.';
 }
 el=document.getElementById('frd-lookup');if(el)el.outerHTML=renderNewReadLookup();
}
function renderBookSpine(r,i){
 const color=spineColor(r.coverColor),w=spineWidth(r);
 return `<button type="button" class="book-spine" id="spine-${esc(r.id)}" data-a="rd-open" data-id="${esc(r.id)}" data-fav="${r.r===5?'1':'0'}" aria-pressed="${r.id===RD.selected}" aria-label="Ver ${esc(r.t)}${r.a?', de '+esc(r.a):''}" style="--spine:${color};--spine-ink:${spineInk(color)};--book-h:${150+(i%4)*7}px;--book-w:${w}px"><span>${esc(r.t)}</span><small>${esc(r.a||'')}</small></button>`;
}
function renderMovieItem(r){
 const color=spineColor(r.coverColor),ink=spineInk(color),img=mediaImgUrl(r),K=RK[r.k]||RK.filme;
 const attrs=`id="spine-${esc(r.id)}" data-a="rd-open" data-id="${esc(r.id)}" data-fav="${r.r===5?'1':'0'}" aria-pressed="${r.id===RD.selected}" aria-label="Ver ${K[0].toLowerCase()} ${esc(r.t)}${r.a?', de '+esc(r.a):''}" style="--spine:${color};--spine-ink:${ink}"`;
 if(RD.movieMode==='spine'){
  return `<button type="button" class="movie-item movie-spine" ${attrs}><small class="movie-tag">${r.k==='série'?'SÉRIE':'FILME'}</small><span>${esc(r.t)}</span><small>${esc(r.a||String(r.year||''))}</small></button>`;
 }
 const art=img?`<img class="movie-poster-img" data-book-cover src="${esc(img)}" alt="" loading="lazy" crossorigin="anonymous" referrerpolicy="no-referrer"><span class="movie-poster-fallback" data-cover-fallback hidden>${esc(r.t)}</span>`:`<span class="movie-poster-fallback">${esc(r.t)}${r.a?`<small>${esc(r.a)}</small>`:''}</span>`;
 return `<button type="button" class="movie-item movie-poster" ${attrs}>${art}<span class="movie-caption"><strong class="movie-title">${esc(r.t)}</strong><small class="movie-meta">${r.year?esc(String(r.year)):K[0]}${r.mins?' · '+r.mins+'m':''}${r.r?' · ★'+r.r:''}</small></span></button>`;
}
function groupByShelfYear(list,unitSing,unitPl,renderFn,wrapCls,ariaPrefix){
 if(RD.shelfYear!=='by-year')return `<div class="${wrapCls}" aria-label="${ariaPrefix}">${list.map(renderFn).join('')}</div>`;
 const groups=new Map();
 list.forEach(r=>{const y=/^\d{4}/.test(r.df||'')?r.df.slice(0,4):'Sem ano';if(!groups.has(y))groups.set(y,[]);groups.get(y).push(r)});
 return [...groups.entries()].map(([yr,items])=>`<div class="shelf-group"><div class="shelf-group-head"><span class="shelf-badge">${esc(yr)}</span><small>${items.length} ${items.length===1?unitSing:unitPl}</small></div><div class="${wrapCls}" aria-label="${ariaPrefix} em ${esc(yr)}">${items.map(renderFn).join('')}</div></div>`).join('');
}
function readPaceInfo(r){
 if(!r||r.st!=='a'||!isBook(r)||!(r.pages>0))return '';
 const pg=r.page||0,rem=Math.max(0,r.pages-pg);
 if(!rem)return 'Livro completo — pronto para marcar como concluído';
 if(!pg)return `Faltam ${rem} pág. (registre páginas lidas para ver seu ritmo)`;
 const history=Object.entries(r.pageHistory||{}).filter(([d,n])=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<=T&&daysSince(d)<=30&&Number.isInteger(n)&&n>=0&&n<=r.pages).sort(([a],[b])=>a.localeCompare(b));
 if(history.length<2)return `Faltam ${rem} pág. · Registre o progresso em pelo menos dois dias para estimar seu ritmo.`;
 const [first,last]=[history[0],history.at(-1)],days=daysSince(first[0])-daysSince(last[0]),pages=last[1]-first[1];
 if(days<=0||pages<=0||last[1]!==pg||history.some((entry,i)=>i>0&&entry[1]<history[i-1][1]))return `Faltam ${rem} pág. · O ritmo precisa de registros crescentes e atualizados em dias diferentes.`;
 const pace=pages/days,eta=Math.ceil(rem/pace);
 return `Faltam ${rem} pág. · ${pace.toLocaleString('pt-BR',{maximumFractionDigits:1})} pág./dia entre ${fmt(first[0])} e ${fmt(last[0])} (${history.length} registros). Nesse ritmo, cerca de ${eta} ${eta===1?'dia':'dias'}; é uma estimativa.`;
}
function readPageHistory(r){
 const entries=Object.entries(r.pageHistory||{}).sort(([a],[b])=>b.localeCompare(a));
 if(!entries.length)return '';
 return `<details><summary>Registros de páginas (${entries.length})</summary><p class="empty">Estes registros não alteram as páginas atuais. Corrija ou remova registros usados na estimativa.</p>${entries.map(([day,n])=>`<div class="item"><span class="t">${datePt(day)} · ${n} pág.</span><button type="button" class="pill" data-a="rd-history-remove" data-id="${esc(r.id)}" data-day="${esc(day)}" aria-label="Remover registro de ${datePt(day)}">Remover</button></div>`).join('')}<form class="bar" data-rd-history="${esc(r.id)}"><label class="lb">Data<select class="in" name="day">${entries.map(([day])=>`<option value="${esc(day)}">${datePt(day)}</option>`).join('')}</select></label><label class="lb">Páginas registradas<input class="in" name="page" type="number" min="0" max="${r.pages||100000}" required></label><button class="pill">Corrigir registro</button></form></details>`;
}
function readQuotesEditor(r){
 const qs=Array.isArray(r.quotes)?r.quotes:[];
 return `<details id="read-quotes-${encodeURIComponent(r.id)}"><summary>Citações e destaques${qs.length?' ('+qs.length+')':''}</summary>${qs.map(q=>`<div class="item"><div class="t"><span data-priv-text>“${esc(q.text)}”</span>${q.ref?`<small>${esc(q.ref)}</small>`:''}</div><button type="button" class="x" data-a="rd-quote-del" data-id="${esc(r.id)}" data-q="${esc(q.id)}" aria-label="Excluir citação">×</button></div>`).join('')}<form class="bar" data-rd-quote="${esc(r.id)}" style="margin:var(--space-2) 0 0"><input class="in grow" name="text" placeholder="Trecho ou citação" required aria-label="Citação"><input class="in" name="ref" placeholder="Pág. ou min (opcional)" style="width:140px" aria-label="Referência"><button class="pill">Salvar</button></form></details>`;
}
function readShelf(){
 const A=S.reads||[],inProg=A.filter(r=>isShelfItem(r)&&r.st==='a');
 const allBooks=A.filter(r=>isBook(r)&&r.st==='f').sort((a,b)=>(b.df||'').localeCompare(a.df||''));
 const allMovies=A.filter(r=>isVisualMedia(r)&&r.st==='f').sort((a,b)=>(b.df||'').localeCompare(a.df||''));
 const allFilms=allMovies.filter(r=>r.k==='filme'),allSeries=allMovies.filter(r=>r.k==='série');
 const years=[...new Set([...allBooks,...allMovies].map(r=>(r.df||'').slice(0,4)).filter(y=>/^\d{4}$/.test(y)))].sort().reverse();
 const matchShelf=r=>(!RD.shelfFav||(r.r||0)>=+RD.shelfFav)&&(!/^\d{4}$/.test(RD.shelfYear)||(r.df||'').startsWith(RD.shelfYear));
 const books=(RD.shelfKind==='movies'||RD.shelfKind==='series')?[]:allBooks.filter(matchShelf);
 const movieSource=RD.shelfKind==='movies'?allFilms:RD.shelfKind==='series'?allSeries:allMovies;
 const movies=RD.shelfKind==='books'?[]:movieSource.filter(matchShelf);
 const selected=[...allBooks,...allMovies,...inProg].find(r=>r.id===RD.selected);
 const nowHtml=inProg.length?`<section class="panel shelf-now" aria-label="Em andamento agora"><h2>Na cabeceira agora</h2><div class="now-grid">${inProg.map(r=>{
  const K=RK[r.k]||RK.livro,img=mediaImgUrl(r,'S'),col=spineColor(r.coverColor),pct=r.p||0,pace=readPaceInfo(r);
  const sub=isBook(r)&&r.pages?`${r.page||0} de ${r.pages} pág. (${pct}%)`:r.k==='série'&&(r.season||r.episode||r.episodes)?`T${r.season||1} · Ep. ${r.episode||0}${r.episodes?'/'+r.episodes+' ('+pct+'%)':''}`:`${pct}% concluído`;
  const step=isBook(r)&&r.pages?`<button type="button" class="pill" data-a="rd-step" data-id="${esc(r.id)}" data-d="10">+10 pág.</button>`:r.k==='série'?`<button type="button" class="pill" data-a="rd-step" data-id="${esc(r.id)}" data-d="1">+1 ep.</button>`:'';
  return `<article class="now-card"><div class="now-thumb" style="--spine:${col};--spine-ink:${spineInk(col)}">${img?`<img src="${esc(img)}" alt="" loading="lazy" crossorigin="anonymous" referrerpolicy="no-referrer">`:`<span>${esc((r.t||'').slice(0,2).toUpperCase())}</span>`}</div><div class="now-body"><span class="chip" style="margin:0">${K[0]}</span><strong>${esc(r.t)}</strong><small>${esc(sub)}</small>${pace?`<small>${esc(pace)}</small>`:''}<div class="prog" aria-hidden="true"><i style="width:${pct}%"></i></div><div class="bar" style="margin:var(--space-1) 0 0">${step}<button type="button" class="pill" data-a="rd-finish" data-id="${esc(r.id)}">Concluir</button><button type="button" class="pill" data-a="rd-open" data-id="${esc(r.id)}">Detalhes</button></div></div></article>`;
 }).join('')}</div></section>`:'';
 const pill=(a,id,l,on)=>`<button type="button" class="pill ${on?'on':''}" data-a="${a}" data-id="${esc(id)}" aria-pressed="${on}">${l}</button>`;
 const hasAnyFinished=allBooks.length+allMovies.length>0;
 const controls=hasAnyFinished?`<div class="shelf-controls"><div class="bar" role="group" aria-label="Tipo de mídia na estante">${pill('rd-shelf-kind','all','Tudo',RD.shelfKind==='all')}${pill('rd-shelf-kind','books',`Livros (${allBooks.length})`,RD.shelfKind==='books')}${pill('rd-shelf-kind','movies',`Filmes (${allFilms.length})`,RD.shelfKind==='movies')}${pill('rd-shelf-kind','series',`Séries (${allSeries.length})`,RD.shelfKind==='series')}</div><details id="shelf-filters" ${(RD.shelfFav||RD.shelfYear)?'open':''}><summary>Filtrar por nota ou ano${(RD.shelfFav||RD.shelfYear)?' · ativo':''}</summary><div class="bar">${pill('rd-shelf-fav','','Todas as notas',!RD.shelfFav)}${pill('rd-shelf-fav','4','★ 4+',RD.shelfFav==='4')}${pill('rd-shelf-fav','5','★ 5 Favoritos',RD.shelfFav==='5')}${pill('rd-shelf-year','by-year','Agrupar por ano',RD.shelfYear==='by-year')}${years.map(y=>pill('rd-shelf-year',y,y,RD.shelfYear===y)).join('')}</div></details></div>`:'';
 const bookSec=(RD.shelfKind!=='movies'&&RD.shelfKind!=='series'&&(books.length||allBooks.length||RD.shelfKind==='books'))?`<section class="shelf-section"><h3>Estante de livros (${books.length})</h3>${books.length?groupByShelfYear(books,'livro','livros',renderBookSpine,'bookshelf','Livros concluídos'):'<p class="empty">Nenhum livro concluído corresponde a esses filtros.</p>'}</section>`:'';
 const movieHeading=RD.shelfKind==='movies'?'Prateleira de filmes':RD.shelfKind==='series'?'Prateleira de séries':'Prateleira de filmes e séries';
 const movieMode=allMovies.length?`<div class="bar shelf-movie-mode" role="group" aria-label="Visualização de filmes e séries">${pill('rd-movie-mode','poster','Pôsteres',RD.movieMode==='poster')}${pill('rd-movie-mode','spine','Lombadas',RD.movieMode==='spine')}</div>`:'';
 const movieSec=(RD.shelfKind!=='books'&&(movies.length||movieSource.length||RD.shelfKind==='movies'||RD.shelfKind==='series'))?`<section class="shelf-section"><h3>${movieHeading} (${movies.length})</h3>${movieMode}${movies.length?groupByShelfYear(movies,'título','títulos',renderMovieItem,'movieshelf','Filmes e séries concluídos'):'<p class="empty">Nenhum filme ou série concluído corresponde a esses filtros.</p>'}</section>`:'';
 const selImg=selected?mediaImgUrl(selected):'';
 const srcCaption=selected&&selected.coverUrl?(isVisualMedia(selected)?'Pôster: '+(selected.coverUrl.includes('mzstatic.com')?'iTunes':selected.coverUrl.includes('wikimedia.org')?'Wikipédia':'URL'):'Capa personalizada'):'Capa: Open Library';
 const detailHtml=selected?`<section class="panel book-detail" id="book-detail" tabindex="-1" aria-label="Detalhes de ${esc(selected.t)}"><div class="book-detail-head"><div>${selImg?`<img class="book-cover" data-book-cover src="${esc(selImg)}" alt="Capa de ${esc(selected.t)}" crossorigin="anonymous" referrerpolicy="no-referrer"><p class="book-no-cover" data-cover-fallback hidden>Capa indisponível agora. Tente novamente com internet.</p><p class="empty">${srcCaption}</p>`:'<div class="book-no-cover">Capa não selecionada</div>'}</div><div><h2>${esc(selected.t)}</h2><p>${esc(selected.a||(isVisualMedia(selected)?'Direção não informada':'Autor não informado'))}${selected.year?' · '+esc(String(selected.year)):''}</p><p>${selected.df?'Concluído em '+fmt(selected.df)+' '+esc(selected.df.slice(0,4)):rdLab(selected)}${selected.r?' · Nota '+selected.r+'/5':''}</p>${selected.pages?`<p>${selected.pages} páginas</p>`:''}${selected.mins?`<p>Duração: ${selected.mins} min</p>`:''}${(selected.season||selected.episode||selected.episodes)?`<p>Temporada ${selected.season||1}${selected.episode!=null?' · Episódio '+selected.episode:''}${selected.episodes?'/'+selected.episodes:''}</p>`:''}${selected.rereads?`<p>${isVisualMedia(selected)?'Reassistido':'Relido'} ${selected.rereads}×</p>`:''}${selected.n?`<blockquote class="book-quote" data-priv-text>${esc(selected.n)}</blockquote>`:''}${(selected.quotes||[]).map(q=>`<blockquote class="book-quote" data-priv-text>“${esc(q.text)}”${q.ref?`<small style="display:block;font-style:normal;margin-top:4px">${esc(q.ref)}</small>`:''}</blockquote>`).join('')}<div class="bar"><button type="button" class="pill" data-a="rd-edit" data-id="${esc(selected.id)}">Editar na coleção</button><button type="button" class="pill" data-a="rd-note-create" data-id="${esc(selected.id)}">Criar nota vinculada</button>${selected.st==='f'?`<button type="button" class="pill" data-a="rd-reread" data-id="${esc(selected.id)}">+1 ${isVisualMedia(selected)?'reassistido':'releitura'}</button>`:''}${lkBtn('rd',selected.id)}<button type="button" class="pill" data-a="rd-close">Fechar detalhes</button></div></div></div>${readQuotesEditor(selected)}${coverEditor(selected)}</section>`:'';
 const introText=hasAnyFinished?`${allBooks.length} ${allBooks.length===1?'livro':'livros'} e ${allMovies.length} ${allMovies.length===1?'filme ou série':'filmes e séries'} concluídos. Toque em um título para ver capa, pôster e anotações.`:'Quando você concluir um livro, filme ou série, ele aparecerá aqui.';
 const detailAtNow=selected&&selected.st==='a',detailAtBook=selected&&selected.st==='f'&&isBook(selected)&&bookSec,detailAtMovie=selected&&selected.st==='f'&&isVisualMedia(selected)&&movieSec;
 const emptyAction=!hasAnyFinished?'<div class="shelf-empty" data-shelf-empty><button type="button" class="pill" data-a="rd-tab" data-id="collection">Ir para minha coleção</button></div>':'';
 return `<div class="shelf-intro"><h2>Sua estante</h2><p>${introText}</p>${emptyAction}</div>${nowHtml}${detailAtNow?detailHtml:''}${controls}${bookSec}${detailAtBook?detailHtml:''}${movieSec}${detailAtMovie?detailHtml:''}${selected&&!detailAtNow&&!detailAtBook&&!detailAtMovie?detailHtml:''}`;
}
document.addEventListener('error',e=>{const i=e.target;if(i&&i.matches&&i.matches('[data-book-cover]')){i.hidden=true;const p=i.parentElement.querySelector('[data-cover-fallback]');if(p)p.hidden=false}},true);
function readSummaryPanel(A){
 const allY=RD.yr==='all',YNum=today.getFullYear()+(typeof RD.yr==='number'?RD.yr:0),Y=String(YNum);
 const fin=A.filter(r=>r.st==='f'&&(allY||(r.df||'').startsWith(Y))),rt=fin.filter(r=>r.r),av=rt.length?(rt.reduce((s,r)=>s+r.r,0)/rt.length).toFixed(1).replace('.',','):'–';
 const pagesY=fin.filter(isBook).reduce((s,r)=>s+(+r.pages||0),0),minsY=fin.filter(r=>r.k==='filme').reduce((s,r)=>s+(+r.mins||0),0);
 const by=Object.keys(RK).map(k=>[k,fin.filter(r=>k==='livro'?isBook(r):r.k===k).length]).filter(x=>x[1]);
 const readGoals=(S.metas||[]).filter(g=>!g.archived&&(/\b(livro|livros|página|páginas|leitura|leituras|filme|filmes)\b/i.test(g.t)||(g.kr||[]).some(k=>/\b(livro|livros|página|páginas|leitura|leituras|filme|filmes)\b/i.test(k.t+' '+(k.un||'')))||lkOf('mt:'+g.id).some(r=>r.startsWith('rd:')))).slice(0,2);
 const durTxt=minsY>=60?Math.floor(minsY/60)+'h'+(minsY%60?' '+minsY%60+'min':''):minsY+' min';
 const metaRow=readGoals.length?`<div style="margin-top:var(--space-2)">${readGoals.map(g=>{const pct=Math.round(metaProg(g)*100);return `<div style="margin-top:var(--space-1)"><small>Meta: <strong>${esc(g.t)}</strong> (${pct}%)</small><div class="prog" aria-hidden="true"><i style="width:${pct}%"></i></div></div>`}).join('')}</div>`:'';
 const creators={};fin.forEach(r=>{const a=(r.a||'').trim();if(a)creators[a]=(creators[a]||0)+1});
 const topCreator=Object.entries(creators).sort((a,b)=>b[1]-a[1])[0],favs=fin.filter(r=>r.r===5);
 const extra=(topCreator||favs.length)?`<p class="empty" style="margin:var(--space-1) 0 0;padding:0">${topCreator?`Destaque em autoria/direção: <strong>${esc(topCreator[0])}</strong> (${topCreator[1]})`:''}${topCreator&&favs.length?' · ':''}${favs.length?`Favoritos 5★: <strong>${favs.slice(0,3).map(r=>esc(r.t)).join(', ')}</strong>${favs.length>3?' e mais '+(favs.length-3):''}`:''}.</p>`:'';
 const mCounts=Array(12).fill(0);if(!allY)fin.forEach(r=>{const mo=+(r.df||'').slice(5,7);if(mo>=1&&mo<=12)mCounts[mo-1]++});
 const mMax=Math.max(1,...mCounts);
 const chart=(!allY&&fin.length)?`<div style="display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:4px;align-items:end;height:44px;margin-top:var(--space-2)" role="img" aria-label="Conclusões por mês em ${Y}">${mCounts.map((n,i)=>`<div style="display:flex;flex-direction:column;align-items:center;gap:2px" title="${MES[i]}: ${n}"><div style="width:100%;height:${n?Math.max(4,Math.round(n/mMax*26)):2}px;border-radius:3px;background:${n?'var(--s1)':'var(--line)'}"></div><small style="font-size:10px;opacity:${n?1:.55}">${MES[i][0].toUpperCase()}</small></div>`).join('')}</div>`:'';
 return `<div class="panel" data-read-summary style="margin-bottom:var(--space-3)"><div class="top" style="margin:0 0 var(--space-1)"><h2 style="margin:0">${allY?'Resumo geral':'Em '+Y}</h2><span class="bar" style="margin:0"><button type="button" class="pill" data-a="rd-yr" data-id="-1" aria-label="Ano anterior">‹</button><button type="button" class="pill ${RD.yr===0?'on':''}" data-a="rd-yr" data-id="0">${today.getFullYear()}</button><button type="button" class="pill" data-a="rd-yr" data-id="1" aria-label="Próximo ano" ${!allY&&YNum>=today.getFullYear()?'disabled':''}>›</button><button type="button" class="pill ${allY?'on':''}" data-a="rd-yr" data-id="all">Tudo</button></span></div><p style="margin:0">${fin.length?`<strong>${fin.length}</strong> ${fin.length===1?'concluído':'concluídos'}${by.length?' ('+by.map(x=>x[1]+' '+RK[x[0]][0].toLowerCase()+(x[1]>1?'s':'')).join(', ')+')':''}. Nota média: <strong>${av}</strong>${pagesY?` · <strong>${pagesY}</strong> páginas`:''}${minsY?` · <strong>${durTxt}</strong> de filmes`:''}.`:'Nada concluído ainda '+(allY?'na coleção.':'neste ano.')} ${A.filter(r=>r.st==='a').length?'Em andamento: '+A.filter(r=>r.st==='a').length+'.':''}</p>${extra}${chart}${metaRow}</div>`;
}
function leituras(){
 const A=S.reads=S.reads||[],fk=S.rk||'',fs=S.rs||'';
 const q=norm(RD.q.trim()),L=A.filter(r=>(!fk||(fk==='livro'?isBook(r):r.k===fk))&&(!fs||r.st===fs)&&(!RD.fav||(r.r||0)>=+RD.fav)&&(!RD.tag||tagsU(r).includes(RD.tag))&&(!q||norm([r.t,r.a,r.n,r.tg,...(r.quotes||[]).map(x=>x.text)].join(' ')).includes(q))).sort((a,b)=>{
  if(RD.sort==='title')return String(a.t||'').localeCompare(String(b.t||''),'pt-BR');
  if(RD.sort==='finished')return (b.df||'').localeCompare(a.df||'');
  if(RD.sort==='rating')return (b.r||0)-(a.r||0)||String(a.t||'').localeCompare(String(b.t||''),'pt-BR');
  if(RD.sort==='progress')return (b.p||0)-(a.p||0)||String(a.t||'').localeCompare(String(b.t||''),'pt-BR');
  if(RD.sort==='year')return (b.year||0)-(a.year||0)||String(a.t||'').localeCompare(String(b.t||''),'pt-BR');
  return (Number(b.st==='a')-Number(a.st==='a'))||(b.da||'').localeCompare(a.da||'');
 });
 const rTags=[...new Set(A.flatMap(tagsU))].sort();
 const activeReadFilters=[fk,fs,RD.fav,RD.tag].filter(Boolean).length;
 const chip=(a,id,l,on)=>`<button class="pill ${on?'on':''}" data-a="${a}" data-id="${esc(id)}" aria-pressed="${on}">${l}</button>`;
 const tabs=`<div class="bar" role="group" aria-label="Visualização de leituras"><button class="pill ${RD.tab==='collection'?'on':''}" data-a="rd-tab" data-id="collection" aria-pressed="${RD.tab==='collection'}">Minha coleção</button><button class="pill ${RD.tab==='shelf'?'on':''}" data-a="rd-tab" data-id="shelf" aria-pressed="${RD.tab==='shelf'}">Estante</button>${A.some(r=>r.st==='q')?'<button type="button" class="pill" data-a="rd-pick-random">Sortear da fila</button>':''}</div>`;
 const pickedItem=RD.picked&&A.find(r=>r.id===RD.picked&&r.st==='q');
 const pickedBox=pickedItem?`<div class="panel" data-rd-picked style="margin-bottom:var(--space-3)"><h2>Sugestão da sua fila</h2><p><strong>${esc(pickedItem.t)}</strong> · ${(RK[pickedItem.k]||RK.livro)[0]}${pickedItem.a?' · '+esc(pickedItem.a):''}</p><div class="bar"><button type="button" class="pill dark" data-a="rd-start" data-id="${esc(pickedItem.id)}">Começar agora</button><button type="button" class="pill" data-a="rd-pick-random">Sortear outro</button><button type="button" class="pill" data-a="rd-pick-close">Fechar</button></div></div>`:'';
 if(RD.tab==='shelf')return `<div class="top"><div><span class="crumb">MEU HUB / LEITURAS</span><h1>Leituras e mídia<span class="sub-ed">Estante e cinema</span></h1></div></div>${tabs}${pickedBox}${readShelf()}`;
 const openRead=RD.openDetails;RD.openDetails='';
 const card=r=>{
  const K=RK[r.k]||RK.livro,img=mediaImgUrl(r,'S'),pace=readPaceInfo(r);
  const quickAct=r.st==='a'?`<div class="bar" style="margin:0">${isBook(r)&&r.pages?`<button type="button" class="pill" data-a="rd-step" data-id="${esc(r.id)}" data-d="10">+10 pág.</button>`:r.k==='série'?`<button type="button" class="pill" data-a="rd-step" data-id="${esc(r.id)}" data-d="-1">−1 ep.</button><button type="button" class="pill" data-a="rd-step" data-id="${esc(r.id)}" data-d="1">+1 ep.</button>`:`<button type="button" class="pill" data-a="rd-prog-inc" data-id="${esc(r.id)}">+10%</button>`}<button type="button" class="pill" data-a="rd-plan-today" data-id="${esc(r.id)}">Planejar hoje</button></div>`:'';
  const details=isBook(r)?`<details id="read-extra-${encodeURIComponent(r.id)}"><summary>Progresso em páginas</summary><label class="lb">Total de páginas <input class="in" type="number" min="1" max="100000" data-rd-pages="${esc(r.id)}" value="${r.pages||''}"></label><label class="lb">Páginas lidas <input class="in" type="number" min="0" max="${r.pages||100000}" data-rd-page="${esc(r.id)}" value="${r.page||0}"></label><button type="button" class="pill" data-a="rd-log-page" data-id="${esc(r.id)}">Registrar páginas de hoje</button><p class="empty">Registros opcionais ajudam a estimar o ritmo recente. Registrar novamente hoje substitui o registro de hoje.</p>${readPageHistory(r)}<label class="lb">Ano <input class="in" type="number" min="1800" max="2100" data-rd-year="${esc(r.id)}" value="${r.year||''}"></label></details>`:r.k==='filme'?`<details id="read-extra-${encodeURIComponent(r.id)}"><summary>Ficha do filme</summary><label class="lb">Ano de lançamento <input class="in" type="number" min="1880" max="2100" data-rd-year="${esc(r.id)}" value="${r.year||''}"></label><label class="lb">Duração (min) <input class="in" type="number" min="1" max="10000" data-rd-mins="${esc(r.id)}" value="${r.mins||''}"></label></details>`:r.k==='série'?`<details id="read-extra-${encodeURIComponent(r.id)}"><summary>Temporada e episódios</summary><label class="lb">Temporada atual <input class="in" type="number" min="1" max="999" data-rd-season="${esc(r.id)}" value="${r.season||''}"></label><label class="lb">Episódio atual <input class="in" type="number" min="0" max="9999" data-rd-episode="${esc(r.id)}" value="${r.episode??''}"></label><label class="lb">Total de episódios na temporada <input class="in" type="number" min="1" max="9999" data-rd-episodes="${esc(r.id)}" value="${r.episodes||''}"></label><label class="lb">Ano <input class="in" type="number" min="1920" max="2100" data-rd-year="${esc(r.id)}" value="${r.year||''}"></label></details>`:'';
  return `<div class="note read-card c-${K[1]}" data-lid="rd:${r.id}"><div style="display:flex;gap:var(--space-2);align-items:flex-start">${img?`<img src="${esc(img)}" alt="" data-book-cover loading="lazy" crossorigin="anonymous" referrerpolicy="no-referrer" style="width:44px;height:64px;object-fit:cover;border-radius:6px;flex:none">`:''}<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px"><input data-rdf="t" data-id="${r.id}" value="${esc(r.t)}" placeholder="Título" aria-label="Título"><input data-rdf="a" data-id="${r.id}" value="${esc(r.a||'')}" placeholder="Autor ou diretor" aria-label="Autor ou diretor" style="font-size:var(--type-small);font-weight:400"></div></div><div class="bar" style="margin:0;align-items:center"><span class="chip" style="background:rgba(0,0,0,.12)">${K[0]}</span><select class="in" data-rds="${r.id}" aria-label="Situação de ${esc(r.t)}">${RS.map((s,i)=>`<option value="${s}" ${r.st===s?'selected':''}>${K[2][i]}</option>`).join('')}</select>${r.rereads?`<span class="chip" style="background:rgba(0,0,0,.12)">${r.rereads}×</span>`:''}${r.st==='f'?`<button type="button" class="pill" data-a="rd-reread" data-id="${esc(r.id)}">+1 ${isVisualMedia(r)?'reassistido':'releitura'}</button>`:''}</div>${r.st==='a'?`<label class="lb">Progresso <span>${r.p||0}%</span><input class="read-progress" type="range" min="0" max="100" step="5" value="${r.p||0}" data-rdp="${r.id}" aria-label="Progresso de ${esc(r.t)}" style="width:100%"></label>${pace?`<small>${esc(pace)}</small>`:''}${quickAct}`:''}<details data-read-details id="read-details-${encodeURIComponent(r.id)}" ${openRead===r.id?'open':''}><summary>Mais detalhes</summary><div role="group" aria-label="Nota">${[1,2,3,4,5].map(n=>`<button class="x" data-a="rdr" data-id="${r.id}" data-n="${n}" aria-pressed="${(r.r||0)>=n}" aria-label="${n} de 5 estrelas">${(r.r||0)>=n?'★':'☆'}</button>`).join('')}</div><textarea data-rdf="n" data-id="${r.id}" placeholder="Anotações, comentários, o que achou…" aria-label="Anotações" style="min-height:70px">${esc(r.n||'')}</textarea><input data-rdf="tg" data-id="${r.id}" list="alltags" value="${esc(r.tg||'')}" placeholder="Etiquetas (ex.: ficcao, netflix)" aria-label="Etiquetas" style="font-size:var(--type-small);font-weight:400">${tagsU(r).length?`<div class="bar" style="margin:0">${tagChips(r)}</div>`:''}${details}${readQuotesEditor(r)}${coverEditor(r)}${r.st==='f'?`<label class="lb">Data de conclusão<input class="in" type="date" data-rd-date="${esc(r.id)}" value="${esc(r.df||'')}"></label>`:''}<footer><span>${r.st==='f'&&r.df?'Concluído em '+fmt(r.df):r.da?'Adicionado em '+fmt(r.da):''}</span><span>${r.u?`<a href="${esc(safeUrl(r.u))}" target="_blank" rel="noopener" class="x">abrir ↗</a>`:''}<button type="button" class="x" data-a="rd-note-create" data-id="${esc(r.id)}" title="Criar nota vinculada">+ nota</button>${lkBtn('rd',r.id)}<button class="x" data-a="delrd" data-id="${r.id}" aria-label="Excluir ${esc(r.t)}">Excluir</button></span></footer></details></div>`;
 };
 return `<div class="top"><div><span class="crumb">MEU HUB / LEITURAS</span><h1>Leituras e mídia<span class="sub-ed">Estante e cinema</span></h1></div></div>${tabs}${pickedBox}
 <details id="read-create"><summary class="pill">Adicionar leitura ou mídia</summary><form class="bar" id="frd"><input class="in grow" name="t" placeholder="Título (livro, filme, artigo…)" required><input class="in" name="a" placeholder="Autor ou diretor" aria-label="Autor ou diretor"><select class="in" name="k" aria-label="Tipo">${Object.entries(RK).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select><select class="in" name="st" aria-label="Situação"><option value="q">Quero</option><option value="a">Em andamento</option><option value="p">Pausado</option><option value="f">Concluído</option></select><input class="in" name="tg" list="alltags" placeholder="Etiquetas (opcional)" aria-label="Etiquetas"><input class="in" name="u" type="url" placeholder="Link (opcional)" aria-label="Link"><label class="lb">Data de conclusão (opcional)<input class="in" name="df" type="date"></label><button type="button" class="pill" data-a="rd-autofill">Buscar dados</button><button class="pill dark">Adicionar</button></form>${renderNewReadLookup()}</details>
 <div class="read-collection-tools${A.length||q||activeReadFilters?'':' is-empty'}"><div class="bar read-query"><input class="in grow" id="rd-search" value="${esc(RD.q)}" placeholder="Buscar por título, autor, citações ou anotações" aria-label="Buscar na coleção"><select class="in" id="rd-sort" aria-label="Ordenar coleção"><option value="recent" ${RD.sort==='recent'?'selected':''}>Em andamento primeiro</option><option value="title" ${RD.sort==='title'?'selected':''}>Título</option><option value="finished" ${RD.sort==='finished'?'selected':''}>Conclusão recente</option><option value="rating" ${RD.sort==='rating'?'selected':''}>Maior nota</option><option value="progress" ${RD.sort==='progress'?'selected':''}>Maior progresso</option><option value="year" ${RD.sort==='year'?'selected':''}>Ano de lançamento</option></select></div><details id="read-filters"><summary class="pill">Filtros${activeReadFilters?` · ${activeReadFilters} ${activeReadFilters===1?'ativo':'ativos'}`:''}</summary><div class="bar">${chip('rfk','','Todos',!fk)}${Object.entries(RK).map(([k,v])=>chip('rfk',k,v[0],fk===k)).join('')}</div><div class="bar">${chip('rfs','','Qualquer situação',!fs)}${chip('rfs','q','Quero',fs==='q')}${chip('rfs','a','Em andamento',fs==='a')}${chip('rfs','p','Pausados',fs==='p')}${chip('rfs','f','Concluídos',fs==='f')}${chip('rd-fav','4','★ 4+',RD.fav==='4')}${chip('rd-fav','5','★ 5 Favoritos',RD.fav==='5')}</div>${rTags.length?`<div class="bar">${chip('rd-tag','','Todas as etiquetas',!RD.tag)}${rTags.map(t=>chip('rd-tag',t,'#'+t,RD.tag===t)).join('')}</div>`:''}</details></div>
 <div class="notes${A.length?'':' read-collection-empty'}">${L.map(card).join('')||(q||fk||fs||RD.fav||RD.tag?'<p class="empty">Nenhum item corresponde à busca ou aos filtros.</p>':emp('rd','Sua lista está vazia. Registre o que quer ler ou assistir, acompanhe o que está em andamento e guarde suas notas.','',''))}</div>${A.length?readSummaryPanel(A):`<details id="read-empty-summary"><summary>Resumo de leituras</summary>${readSummaryPanel(A)}</details>`}`}
document.addEventListener('change',e=>{const i=e.target;if(!i||!i.dataset)return;
 if(i.id==='rd-sort'){RD.sort=i.value;renderKeepDraft();return}
 if(i.dataset.rdf==='tg'){const r=(S.reads||[]).find(x=>x.id===i.dataset.id);if(r){r.tg=normTags(i.value);renderKeepDraft()}return}
 if(i.dataset.rdDate){const r=(S.reads||[]).find(x=>x.id===i.dataset.rdDate),v=i.value;if(r){r.df=v;renderKeepDraft()}return}
 if(i.dataset.rdColor){const r=(S.reads||[]).find(x=>x.id===i.dataset.rdColor);if(r&&/^#[0-9a-f]{6}$/i.test(i.value)){r.coverColor=i.value.toLowerCase();renderKeepDraft()}return}
 if(i.dataset.rdCoverUrl){const r=(S.reads||[]).find(x=>x.id===i.dataset.rdCoverUrl);if(!r)return;const u=i.value.trim();if(!u){delete r.coverUrl;renderKeepDraft();return}if(!validCoverUrl(u)){toast('Use um endereço https:// válido para a imagem');renderKeepDraft();return}r.coverUrl=u;delete r.cover;delete r.coverColor;renderKeepDraft();coverPalette(r.id,null,u);return}
 if(i.dataset.rdYear||i.dataset.rdMins||i.dataset.rdSeason||i.dataset.rdEpisode||i.dataset.rdEpisodes){
  const specs=[['rdYear','year',1800,2100],['rdMins','mins',1,10000],['rdSeason','season',1,999],['rdEpisode','episode',0,9999],['rdEpisodes','episodes',1,9999]];
  for(const [dk,fk,lo,hi] of specs){
   if(!i.dataset[dk])continue;
   const r=(S.reads||[]).find(x=>x.id===i.dataset[dk]);if(!r)return;
   const v=i.value.trim();if(!v){delete r[fk];renderKeepDraft();return}
   const n=+v;if(!Number.isInteger(n)||n<lo||n>hi){toast('Informe um número inteiro válido');renderKeepDraft();return}
   r[fk]=n;
   if(r.k==='série'&&r.episodes>0)r.p=r.st==='f'?100:Math.min(100,Math.round(Math.min(r.episode||0,r.episodes)/r.episodes*100));
   renderKeepDraft();return;
  }
 }
 if(i.dataset.rdPages||i.dataset.rdPage){const r=(S.reads||[]).find(x=>x.id===(i.dataset.rdPages||i.dataset.rdPage));if(!r)return;const v=i.value.trim(),n=+v;if(i.dataset.rdPages&&!v){delete r.pages;delete r.page;renderKeepDraft();return}if(!Number.isInteger(n)||n<0||n>100000||(i.dataset.rdPages&&n<1)||(i.dataset.rdPage&&(!r.pages||n>r.pages))||(i.dataset.rdPage&&r.st==='f'&&n!==r.pages)){toast('Confira o total e as páginas lidas; um livro concluído deve estar completo');renderKeepDraft();return}if(i.dataset.rdPages){r.pages=n;r.page=r.st==='f'?n:Math.min(r.page||0,n)}else r.page=n;r.p=r.pages?Math.round(r.page/r.pages*100):r.p;renderKeepDraft();return}
 if(i.dataset.rds){const r=(S.reads||[]).find(x=>x.id===i.dataset.rds);if(r&&RS.includes(i.value)){const was=r.st;r.st=i.value;if(r.st==='f'){r.df=r.df||T;r.p=100;if(r.pages)r.page=r.pages;if(r.k==='série'&&r.episodes)r.episode=r.episodes}else if(was==='f'&&r.p===100&&r.st!=='p'){r.p=0;if(r.pages)r.page=0;if(r.k==='série'&&r.episodes)r.episode=0}renderKeepDraft()}}});
