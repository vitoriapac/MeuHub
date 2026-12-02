/* datas no padrão brasileiro: campo dd/mm/aaaa com seletor de calendário */
const DTI='<svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>';
const dtBR=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.slice(8)+'/'+v.slice(5,7)+'/'+v.slice(0,4):'';
const dtISO=t=>{const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t||'');if(!m)return '';const d=+m[1],mo=+m[2],y=+m[3],x=new Date(y,mo-1,d);return x.getFullYear()===y&&x.getMonth()===mo-1&&x.getDate()===d&&y>=1900&&y<=2200?m[3]+'-'+m[2]+'-'+m[1]:''};
function dtSet(p,iso){if(!p)return;p.value=iso||'';if(p._dtSync)p._dtSync()}
function dtUp(root){
 (root.querySelectorAll?root.querySelectorAll('input[type=date]:not([data-dt])'):[]).forEach(p=>{
  p.dataset.dt='1';const req=p.required,w=document.createElement('span');w.className='dtw';
  const t=document.createElement('input');t.type='text';t.className=(p.className||'in')+' dtt';t.inputMode='numeric';t.autocomplete='off';t.placeholder='dd/mm/aaaa';t.maxLength=10;
  t.defaultValue=dtBR(p.defaultValue);t.value=dtBR(p.value);t.required=req;t.disabled=p.disabled;
  const lb=p.getAttribute('aria-label')||p.labels?.[0]?.textContent.trim()||p.title||'Data';t.setAttribute('aria-label',lb);if(p.title)t.title=p.title;if(p.getAttribute('style'))t.setAttribute('style',p.getAttribute('style'));
  const b=document.createElement('button');b.type='button';b.className='dtb';b.tabIndex=-1;b.disabled=p.disabled;b.setAttribute('aria-label','Abrir calendário: '+lb);b.innerHTML=DTI;
  p.dataset.req=req?'1':'0';p.required=false;p.className='dtp';p.tabIndex=-1;p.setAttribute('aria-hidden','true');p.removeAttribute('style');p.removeAttribute('title');p.removeAttribute('aria-label');
  p.parentNode.insertBefore(w,p);w.append(t,b,p);
  let lastVal=p.value;
  const chk=commit=>{
   const v=dtISO(t.value);p.value=v;
   t.setCustomValidity(t.value&&!v?'Use o formato dia/mês/ano, por exemplo 25/12/2026':'');
   if(commit&&(!t.value||v)&&p.value!==lastVal){
    lastVal=p.value;p._dtInternal=true;
    try{p.dispatchEvent(new Event('change',{bubbles:true}))}finally{p._dtInternal=false}
   }
  };
  p._dtText=t;
  p._dtSync=()=>{t.value=dtBR(p.value);t.disabled=p.disabled;b.disabled=p.disabled;if(p.dataset.req!==undefined)t.required=p.dataset.req==='1';lastVal=p.value;chk(false)};
  t.addEventListener('input',()=>{const d=t.value.replace(/\D/g,'').slice(0,8);t.value=d.length>4?d.slice(0,2)+'/'+d.slice(2,4)+'/'+d.slice(4):d.length>2?d.slice(0,2)+'/'+d.slice(2):d;chk(false)});
  t.addEventListener('change',()=>{chk(true)});
  t.addEventListener('blur',()=>{const m=/^(\d{1,2})\/(\d{1,2})\/(\d{2})$/.exec(t.value);if(m){t.value=m[1].padStart(2,'0')+'/'+m[2].padStart(2,'0')+'/20'+m[3]}chk(true)});
  t.addEventListener('keydown',e=>{if(e.key==='Enter'&&!t.form){e.preventDefault();chk(true)}});
  p.addEventListener('change',()=>{if(p._dtInternal)return;t.value=dtBR(p.value);lastVal=p.value;chk(false)});
  b.addEventListener('click',()=>{if(p.disabled)return;p.value=dtISO(t.value)||p.value;try{p.showPicker()}catch(e){p.focus();p.click()}});
  chk(false);
 });
}
new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(n=>{if(n.nodeType===1)dtUp(n)})}).observe(document.body,{childList:true,subtree:true});
dtUp(document);
