const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');

const ctx={document:{addEventListener(){}},Math,Number,Date,Map,Set,Array,Object,String};
ctx.r2=n=>Math.round(n*100)/100;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/financas-fluxo.js'),'utf8'),ctx);

test('cobertura informa contas e faturas fora da previsão',()=>{
 assert.match(ctx.forecastCoverage(1,2),/1 conta fixa sem vínculo e 2 faturas sem pagamento agendado/);
 assert.match(ctx.forecastCoverage(0,0),/gastos não cadastrados ficam de fora/);
});

test('ciclo inclui o primeiro dia, termina antes da segunda entrada e não conta eventos fora do intervalo',()=>{
 const flow={start:100,pts:[{d:'2030-01-01',v:100},{d:'2030-01-02',v:550},{d:'2030-01-03',v:500},{d:'2030-01-04',v:1500}],evs:[{d:'2030-01-02',v:500,t:'Salário'},{d:'2030-01-02',v:-50,t:'Conta'},{d:'2030-01-03',v:-50,t:'Mercado'},{d:'2030-01-04',v:1000,t:'Receita seguinte'}]};
 const result=ctx.incomeCycleSummary(flow,'2030-01-02','2030-01-04',120);
 assert.equal(result.balanceAtFirst,550);assert.equal(result.balanceBeforeNext,500);
 assert.equal(result.outgoing,100);assert.equal(result.reserved,120);assert.equal(result.available,380);
 assert.equal(result.events.length,3);
});

test('receita recorrente já lançada não é repetida e conserva a próxima data',()=>{
 ctx.today=new Date('2030-01-01T12:00:00');ctx.T='2030-01-01';
 ctx.ds=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 ctx.dimOf=(y,m)=>new Date(y,m+1,0).getDate();ctx.recurringAllowed=()=>true;
 ctx.isIncome=t=>t.k==='in';ctx.accId=t=>t.ac;
 const a={id:'a'},F={acc:[a],rec:[{id:'r1',k:'in',day:15,v:500,ac:'a'}],tx:[{id:'r_r1_2030-01',d:'2030-01-15',k:'in',v:500,ac:'a'}]};
 const items=ctx.futureCashIncomes(F,a);
 assert.equal(items.filter(x=>x.d==='2030-01-15').length,1);
 assert.equal(items.find(x=>x.d>'2030-01-15').d,'2030-02-15');
});

test('painel lista os movimentos do ciclo e não altera os dados',()=>{
 ctx.T='2030-01-01';ctx.futureCashIncomes=()=>[{d:'2030-01-02',v:500},{d:'2030-01-04',v:1000}];
 ctx.cashFlow=()=>({pts:[{d:'2030-01-01',v:100},{d:'2030-01-02',v:550},{d:'2030-01-03',v:500},{d:'2030-01-04',v:1500}],evs:[{d:'2030-01-02',v:500,t:'Salário'},{d:'2030-01-02',v:-50,t:'Conta'},{d:'2030-01-03',v:-50,t:'Mercado'},{d:'2030-01-04',v:1000,t:'Receita seguinte'}]});
 ctx.add=(d,n)=>new Date(d.getTime()+n*86400000);ctx.reserveAccountMovements=()=>[];ctx.reservedInAccounts=()=>120;
 ctx.esc=s=>s;ctx.datePt=s=>s;ctx.BRL=n=>'R$ '+n.toFixed(2);
 const account={id:'a',n:'Principal'},F={acc:[account]},before=JSON.stringify(F);
 const html=ctx.incomeCyclePanel(F,account);
 assert.match(html,/Mercado/);assert.match(html,/R\$ 500\.00/);assert.match(html,/R\$ 380\.00/);
 assert.doesNotMatch(html,/Receita seguinte/);assert.match(html,/não entram/);assert.equal(JSON.stringify(F),before);
});
