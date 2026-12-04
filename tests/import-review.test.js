const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../js/financas-import.js'),'utf8');
function load(){const context={document:{addEventListener(){}}};vm.createContext(context);vm.runInContext(source,context);return context}
test('revisão identifica lançamentos inalterados, alterados, vinculados e ausentes',()=>{
 const c=load(),base={id:'a',t:'Café',v:10},other={id:'b',t:'Livro',v:20},linked={id:'c',t:'Curso',v:30};
 const batch={created:[base,other,linked,{id:'d',t:'Ausente',v:5}]};
 const state={fin:{tx:[base,{...other,v:21},linked]},lnk:[{a:'tx:c',b:'nt:n'}],projects:[]};
 const result=c.importBatchReview(batch,state);
 assert.deepEqual(Array.from(result,x=>x.status),['intact','changed','linked','missing']);
});
test('revisão sinaliza vínculo recebido após remoção e não oferece restauração de ano arquivado',()=>{
 const c=load(),a={id:'a',t:'Teste',d:'2025-02-01'},b={id:'b',t:'Outro',d:'2024-01-01'};
 const result=c.importBatchReview({created:[a,b]},{fin:{tx:[],archives:[{year:2024}]},lnk:[{a:'tx:a',b:'nt:n'}],projects:[]});
 assert.deepEqual(Array.from(result,x=>x.status),['missing-linked','archived']);
});

test('revisão protege lançamentos usados em divisões e reembolsos compartilhados',()=>{
 const c=load(),a={id:'a',t:'Jantar',d:'2026-01-01'},b={id:'b',t:'Almoço',d:'2026-01-01'};
 const result=c.importBatchReview({created:[a,b]},{fin:{tx:[a,b,{id:'r',sharedOrigin:'b'}],split:[{id:'s',tx:'a'}]},lnk:[],projects:[]});
 assert.deepEqual(Array.from(result,x=>x.status),['linked','linked']);
});
