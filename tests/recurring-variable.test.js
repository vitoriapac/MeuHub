const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

function load(){
 const c={document:{addEventListener(){}},ds:d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/financas-recorrencias.js'),'utf8'),c);return c.variableRecurringHistory;
}
test('histórico variável usa vínculos explícitos e indica cobertura',()=>{
 const fn=load(),rows=[{id:'a',rc:'r',k:'out',d:'2026-12-01',v:90},{id:'b',rc:'r',k:'out',d:'2026-10-01',v:120},{id:'c',k:'out',d:'2026-11-01',v:1},{id:'d',rc:'r',k:'out',d:'2025-11-01',v:999}];
 const r=fn({id:'r',k:'out'},rows,'2026-12-03',[{year:2026}]);
 assert.equal(r.count,2);assert.equal(r.min,90);assert.equal(r.max,120);assert.equal(r.months,2);assert.equal(r.partial,true);assert.deepEqual(Array.from(r.rows,x=>x.id),['a','b']);
 assert.equal(fn({k:'out'},rows,'2026-12-03',[]).count,0);
});
test('atualizar previsão exige escolha vinculada, protege dados alterados e reverte falha de gravação',()=>{
 let submit,saved=true,renders=0;
 const F={rec:[{id:'r',k:'out',v:100}],tx:[{id:'t',rc:'r',k:'out',v:120,d:'2026-11-01'}],bills:[{rec:'r',v:100}]};
 const c={document:{addEventListener(type,fn){if(type==='submit')submit=fn}},finInit:()=>F,stateStorageOwner:()=> 'user',save:()=>saved,toast:()=>{},renderKeepDraft:()=>{renders++}};
 vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/financas-recorrencias.js'),'utf8'),c);
 const option={value:'t',dataset:{value:'120',date:'2026-11-01'}},form={dataset:{variableRec:'r',owner:'user',current:'100'},elements:{tx:{selectedOptions:[option]}}},event={target:form,preventDefault(){},stopImmediatePropagation(){}};
 saved=false;submit(event);assert.equal(F.rec[0].v,100);assert.equal(F.bills[0].v,100);assert.equal(renders,0);
 saved=true;F.tx[0].v=130;submit(event);assert.equal(F.rec[0].v,100);
 F.tx[0].v=120;submit(event);assert.equal(F.rec[0].v,120);assert.equal(F.bills[0].v,120);assert.equal(renders,1);
});
