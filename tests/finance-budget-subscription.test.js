const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync(require('node:path').join(__dirname, '../js/financas.js'), 'utf8');
function extract(name, next) {
 const start=code.indexOf('function '+name+'('), end=code.indexOf('\nfunction '+next+'(',start+1);
 assert.ok(start>=0&&end>start, 'Função '+name+' ausente');
 return code.slice(start,end);
}
test('referência semanal usa valor disponível sem arredondar a referência diária', () => {
 const ctx={r2:n=>Math.round(n*100)/100};vm.createContext(ctx);
 vm.runInContext(extract('budgetWeeklyReference','gauge'),ctx);
 assert.equal(ctx.budgetWeeklyReference(1000,400,200,10),280);
 assert.equal(ctx.budgetWeeklyReference(10,0,0,3),10);
 assert.equal(ctx.budgetWeeklyReference(100,90,20,3),0);
 assert.equal(ctx.budgetWeeklyReference(100,0,0,0),null);
});
test('assinatura usa somente ocorrências vinculadas e informa cobertura', () => {
 const ctx={r2:n=>Math.round(n*100)/100,ds:d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};vm.createContext(ctx);
 vm.runInContext(extract('subscriptionHistory','subscriptionHistoryPanel'),ctx);
 const result=ctx.subscriptionHistory({id:'a',v:40},[
  {rc:'a',k:'out',d:'2026-12-01',v:30}, {rc:'a',k:'out',d:'2026-11-01',v:25},
  {rc:'b',k:'out',d:'2026-11-01',v:100}, {rc:'a',k:'out',d:'2025-12-01',v:100},
  {rc:'a',k:'out',d:'2026-12-31',v:100}, {rc:'a',k:'in',d:'2026-11-01',v:99}
 ],'2026-12-03', [{year:2026}]);
 assert.equal(result.total,55);assert.equal(result.months,2);assert.equal(result.last,30);assert.equal(result.difference,10);assert.equal(result.partial,true);
 const noId=ctx.subscriptionHistory({v:40},[{k:'out',d:'2026-12-01',v:100}],'2026-12-03',[]);assert.equal(noId.total,0);
});
