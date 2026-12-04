const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');

test('histórico registra a importação, resiste ao backup e falha de gravação preserva a prévia',()=>{
 const directory=__dirname,temporary=path.join(directory,`_import_history_${process.pid}.js`);
 const runner=fs.readFileSync(path.join(directory,'run.js'),'utf8');
 const scenario=`['histórico de importação isolado', async () => {
  await fresh();await login('A');
  const result=await ev(\`(()=>{const a=S.fin.acc[0];IMP={name:'exemplo.csv',hdr:true,inv:false,ac:a.id,df:'dmy',map:{d:0,t:1,v:2},rows:[['data','descrição','valor'],[T,'Mercado','-10']]};S.view='financas';S.ftab='regras';render();document.querySelector('[data-a=impgo]').click();const history=S.fin.importHistory,valid=validBackup(pick()),created=history?.[0]?.created?.length,tx=S.fin.tx[0];tx.v=11;render();const status=document.querySelector('[data-import-history]')?.textContent||'';const invalid=JSON.parse(JSON.stringify(pick())),badSnapshot=JSON.parse(JSON.stringify(pick()));invalid.fin.acc[0].statementCheckpoint={date:'2026-02-30',balance:1};badSnapshot.fin.importHistory[0].created[0].d='2026-02-30';return {created,valid,bad:validBackup(invalid),badSnapshot:validBackup(badSnapshot),status}})()\`);
  assert.strictEqual(result.created,1);assert.ok(result.valid);assert.strictEqual(result.bad,false);assert.strictEqual(result.badSnapshot,false);assert.match(result.status,/Alterado depois/);
 }],`;
 try{
  assert.ok(runner.includes('  const scenarios = ['));
  fs.writeFileSync(temporary,runner.replace('  const scenarios = [','  const scenarios = [\n    '+scenario));
  const result=spawnSync(process.execPath,[temporary,'--filter=histórico de importação isolado'],{encoding:'utf8',timeout:30000});
  assert.equal(result.status,0,result.stdout+'\n'+result.stderr);
 }finally{if(fs.existsSync(temporary))fs.unlinkSync(temporary)}
});

test('histórico remove apenas os lançamentos selecionados ainda intactos',()=>{
 const temporary=path.join(__dirname,`_import_selection_${process.pid}.js`);
 const runner=fs.readFileSync(path.join(__dirname,'run.js'),'utf8');
 const scenario=`['seleção de importação isolada', async () => {
  await fresh();await login('A');
  const result=await ev(\`(()=>{const a=S.fin.acc[0];IMP={name:'exemplo.csv',hdr:true,inv:false,ac:a.id,df:'dmy',map:{d:0,t:1,v:2},rows:[['data','descrição','valor'],[T,'Mercado','-10'],[T,'Farmácia','-20']]};S.view='financas';S.ftab='regras';render();document.querySelector('[data-a=impgo]').click();const ids=S.fin.importHistory.at(-1).created.map(x=>x.id);const form=document.querySelector('[data-import-remove]');const inputs=form.querySelectorAll('[name=record]');inputs[1].checked=false;form.elements.confirm.checked=true;form.requestSubmit();return {ids,remaining:S.fin.tx.map(t=>t.id)}})()\`);
  assert.deepEqual(result.remaining,[result.ids[1]]);
 }],`;
 try{fs.writeFileSync(temporary,runner.replace('  const scenarios = [','  const scenarios = [\n    '+scenario));const result=spawnSync(process.execPath,[temporary,'--filter=seleção de importação isolada'],{encoding:'utf8',timeout:30000});assert.equal(result.status,0,result.stdout+'\n'+result.stderr)}finally{if(fs.existsSync(temporary))fs.unlinkSync(temporary)}
});
