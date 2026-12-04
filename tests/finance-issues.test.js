const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

test('central destaca conflitos de Finanças sem expor conflitos de outras áreas',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../js/financas.js'),'utf8'),start=source.indexOf('function financeIssuesPanel('),end=source.indexOf('\nfunction overviewCategories(',start);
 assert.ok(start>=0&&end>start);
 const c={SY:{conflicts:[{path:['fin','split',{id:'s'},'v']},{path:['tasks',{id:'t'},'t']}]},dues:()=>[],shoppingReviewGroups:()=>[],importBatchReview:()=>[],statementComparison:()=>null};
 vm.createContext(c);vm.runInContext(source.slice(start,end),c);
 const html=c.financeIssuesPanel({acc:[],bills:[],rec:[],importHistory:[]},null);
 assert.match(html,/1 conflito de sincronização em Finanças/);assert.match(html,/data-v="backup"/);
 c.SY.conflicts=[{path:['tasks',{id:'t'},'t']}];assert.equal(c.financeIssuesPanel({acc:[],bills:[],rec:[],importHistory:[]},null),'');
});
