// Service Worker do Meu Hub: guarda a casca do app e a fonte para abrir sem internet; Firebase e APIs vão direto à rede
const VER='20261204c',CACHE='meuhub-v'+VER,COVERS='meuhub-covers-v1';
const ASSETS=[
 './',
 './index.html',
 './manifest.webmanifest',
 './css/style.css?v='+VER,
 './js/core.js?v='+VER,
 './js/projetos.js?v='+VER,
 './js/habitos.js?v='+VER,
 './js/diario.js?v='+VER,
 './js/sync.js?v='+VER,
 './js/financas.js?v='+VER,
 './js/financas-compartilhado.js?v='+VER,
 './js/financas-fechamento.js?v='+VER,
 './js/financas-analises.js?v='+VER,
 './js/financas-anual.js?v='+VER,
 './js/financas-contas.js?v='+VER,
 './js/financas-fluxo.js?v='+VER,
 './js/financas-parcelas.js?v='+VER,
 './js/financas-recorrencias.js?v='+VER,
 './js/financas-simulacao.js?v='+VER,
 './js/financas-import.js?v='+VER,
 './js/financas-invest.js?v='+VER,
 './js/menu.js?v='+VER,
 './js/planejamento.js?v='+VER,
 './js/captura.js?v='+VER,
 './js/desfazer.js?v='+VER,
 './js/recursos.js?v='+VER,
 './js/lixeira.js?v='+VER,
 './js/busca.js?v='+VER,
 './js/datas.js?v='+VER,
 './js/conexoes.js?v='+VER,
 './js/versoes.js?v='+VER,
 './js/lembretes.js?v='+VER,
 './js/leituras.js?v='+VER,
 './js/rotina.js?v='+VER,
 './js/inicio.js?v='+VER,
 './js/main.js?v='+VER,
 './img/icon.svg',
 './img/icon-192.png',
 './img/icon-512.png',
 './img/icon-maskable.png',
 './img/apple-touch-icon.png',
 './img/hero-manha-720.webp',
 './img/hero-manha-1440.webp',
 './img/hero-tarde-720.webp',
 './img/hero-tarde-1440.webp',
 './img/hero-noite-720.webp',
 './img/hero-noite-1440.webp',
 './fonts/outfit-latin.woff2',
 './fonts/outfit-latin-ext.woff2',
 './fonts/instrument-serif-italic-latin.woff2',
 './fonts/instrument-serif-italic-latin-ext.woff2'
];
self.addEventListener('install',e=>{
 e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));
});
self.addEventListener('message',e=>{
 if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting();
});
self.addEventListener('activate',e=>{
 e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==COVERS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const u=new URL(req.url);
 if(u.origin!==self.location.origin){
  const isOpenLib=u.protocol==='https:'&&u.hostname==='covers.openlibrary.org'&&/^\/b\/id\/\d+-(S|M)\.jpg$/.test(u.pathname);
  const isItunes=u.protocol==='https:'&&/^is[1-5]-ssl\.mzstatic\.com$/i.test(u.hostname)&&/\.(jpg|jpeg|png|webp)$/i.test(u.pathname);
  const isWiki=u.protocol==='https:'&&u.hostname==='upload.wikimedia.org'&&/\.(jpg|jpeg|png|webp)$/i.test(u.pathname);
  if(isOpenLib||isItunes||isWiki){
   e.respondWith(caches.open(COVERS).then(async c=>{const hit=await c.match(req);if(hit)return hit;const res=await fetch(req);if(res.ok&&res.type==='cors'){try{await c.put(req,res.clone());const keys=await c.keys();if(keys.length>120)await c.delete(keys[0])}catch(x){}}return res}));return;
  }
  return;
 }
 if(req.mode==='navigate'){
  e.respondWith(fetch(req).then(res=>{if(res.ok&&!u.search){const cl=res.clone();caches.open(CACHE).then(c=>c.put('./index.html',cl))}return res}).catch(()=>caches.match('./index.html').then(r=>r||caches.match('./'))));
  return;
 }
 e.respondWith(caches.match(req).then(hit=>hit||fetch(req)));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
  const w=cs.find(c=>c.url.startsWith(self.registration.scope));
  return w?w.focus():self.clients.openWindow('./');
 }));
});
