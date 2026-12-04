const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

function load(){
 const context={T:'2026-01-01',r2:n=>Math.round(n*100)/100,document:{addEventListener(){}},simulatedCardCycle:d=>({closing:d,payment:d})};
 vm.createContext(context);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/financas-parcelas.js'),'utf8'),context);
 return vm.runInContext('simulateAdvanceInstallments',context);
}

test('antecipação seleciona parcelas futuras elegíveis e calcula a economia sem alterar origens',()=>{
 const simulate=load(),rows=[{id:'a',d:'2026-02-01',v:50,ac:'card',pc:{i:1,n:3}},{id:'b',d:'2026-03-01',v:50,ac:'card',pc:{i:2,n:3}},{id:'c',d:'2026-04-01',v:50,ac:'card',checked:true,pc:{i:3,n:3}}],before=JSON.stringify(rows);
 const result=simulate(rows,2,90,'2026-01-02',[{id:'card',ty:'card'}]);
 assert.equal(result.original,100);assert.equal(result.saving,10);assert.equal(result.selected.length,2);assert.equal(result.affected.length,2);assert.equal(JSON.stringify(rows),before);
});

test('antecipação rejeita quantidade, valor e data inválidos',()=>{
 const simulate=load(),rows=[{id:'a',d:'2026-02-01',v:50,ac:'a'}];
 for(const [count,quote,date] of [[0,40,'2026-01-01'],[2,40,'2026-01-01'],[1,-1,'2026-01-01'],[1,40,'2025-12-31'],[1,40,'2026-02-31']])assert.throws(()=>simulate(rows,count,quote,date,[]));
});

test('antecipação não inclui parcelas que vencem antes do pagamento',()=>{
 const simulate=load(),rows=[{id:'a',d:'2026-02-01',v:50,ac:'a'},{id:'b',d:'2026-04-01',v:40,ac:'a'}];
 const result=simulate(rows,1,35,'2026-03-01',[{id:'a',ty:'cc',n:'Conta'}]);
 assert.equal(result.selected[0].id,'b');
});
