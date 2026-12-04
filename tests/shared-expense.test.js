const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
function setup(){
 let listener,succeeds=true;
 const F={acc:[{id:'a',n:'Conta',ty:'cc'}],tx:[{id:'t',k:'out',t:'Jantar',v:90,d:'2026-12-01',ac:'a',cat:'Lazer'}],split:[{id:'s1',tx:'t',p:'Ana',v:30,t:'Jantar',d:'2026-12-01',cat:'Lazer',dir:'recv',st:0},{id:'s2',tx:'t',p:'Bia',v:30,t:'Jantar',d:'2026-12-01',cat:'Lazer',dir:'recv',st:1,sd:'2026-12-02'}]};
 const c={document:{addEventListener(type,fn){if(type==='submit')listener=fn}},finInit:()=>F,stateStorageOwner:()=> 'owner',T:'2026-12-03',save:()=>succeeds,snapPut:()=>true,toast:()=>{},renderKeepDraft:()=>{},r2:n=>Math.round(n*100)/100};
 vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/financas-compartilhado.js'),'utf8'),c);
 return {F,c,submit:form=>listener({target:form,preventDefault(){},stopImmediatePropagation(){}}),setSave:v=>{succeeds=v}};
}
test('acompanhamento agrega parcelas por despesa sem somar novamente saldos',()=>{
 const {F,c}=setup(),r=c.sharedExpenseGroups(F)[0];assert.equal(r.original.v,90);assert.equal(r.received,30);assert.equal(r.pending,30);assert.equal(F.tx.length,1);
});
test('recebimento individual é idempotente, vinculado e preservado em falha de gravação',()=>{
 const {F,c,submit,setSave}=setup(),entry=F.split[0],origin=F.tx[0],form={dataset:{sharedReceipt:'s1',owner:'owner',version:c.sharedExpenseVersion(entry,origin)},elements:{account:{value:'a'}}};
 setSave(false);submit(form);assert.equal(entry.st,0);assert.equal(F.tx.length,1);
 setSave(true);submit(form);assert.equal(entry.st,1);assert.equal(F.tx.length,2);assert.equal(F.tx[1].sharedSplit,'s1');assert.equal(F.tx[1].k,'in');assert.equal(F.tx[1].v,30);
 submit(form);assert.equal(F.tx.length,2);
});
test('recebimento exige origem e rejeita mudança após a prévia',()=>{
 const {F,c,submit}=setup(),entry=F.split[0],origin=F.tx[0],form={dataset:{sharedReceipt:'s1',owner:'owner',version:c.sharedExpenseVersion(entry,origin)},elements:{account:{value:'a'}}};
 origin.v=91;submit(form);assert.equal(F.tx.length,1);assert.equal(entry.st,0);
 origin.v=90;F.tx=[];submit(form);assert.equal(F.tx.length,0);assert.equal(entry.st,0);
});
test('identificador estável impede criar segundo reembolso da mesma divisão',()=>{
 const {F,c,submit}=setup(),entry=F.split[0],origin=F.tx[0],form={dataset:{sharedReceipt:'s1',owner:'owner',version:c.sharedExpenseVersion(entry,origin)},elements:{account:{value:'a'}}};
 F.tx.push({id:'shared-settle-s1',k:'in',v:30});submit(form);assert.equal(F.tx.length,2);assert.equal(entry.st,0);
});
test('plano de acerto misto cria identificador estável para cada parcela sem alterar histórico',()=>{
 const {F,c}=setup();F.split.push({id:'s3',p:'Ana',v:10,t:'Café',d:'2026-12-02',cat:'Alimentação',dir:'owe',st:0});
 const before=JSON.stringify(F),plan=c.sharedSettlementPlan(F,['s1','s3'],'a','2026-12-03');
 assert.equal(plan.entries.length,2);assert.equal(plan.transactions.length,2);assert.equal(plan.transactions[0].id,'shared-settle-s1');assert.equal(plan.transactions[1].id,'shared-settle-s3');assert.equal(plan.transactions[0].k,'in');assert.equal(plan.transactions[1].k,'out');assert.equal(JSON.stringify(F),before);
 const again=c.sharedSettlementPlan(F,['s1','s3'],'a','2026-12-03');assert.deepEqual(Array.from(again.transactions,x=>x.id),Array.from(plan.transactions,x=>x.id));
});
test('plano não inclui parcela já acertada ou reembolso já existente',()=>{
 const {F,c}=setup();assert.throws(()=>c.sharedSettlementPlan(F,['s2'],'a','2026-12-03'));
 F.tx.push({id:'shared-settle-s1',k:'in',v:30});assert.throws(()=>c.sharedSettlementPlan(F,['s1'],'a','2026-12-03'));
});
test('identificador do reembolso não interfere no formato de vínculos',()=>{
 const {F,c}=setup();F.split[0].id='x:y';const plan=c.sharedSettlementPlan(F,['x:y'],'a','2026-12-03');assert.ok(!plan.transactions[0].id.includes(':'));
});
test('o identificador não muda se a direção for alterada em outro aparelho',()=>{
 const {F,c}=setup(),first=c.sharedSettlementPlan(F,['s1'],'a','2026-12-03');F.split[0].dir='owe';const second=c.sharedSettlementPlan(F,['s1'],'a','2026-12-03');assert.equal(first.transactions[0].id,second.transactions[0].id);
});
