const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');

test('categorias que mais mudaram aparecem pela magnitude, com período parcial explicado',()=>{
 const ctx={S:{fmo:0,fac:''},ANALYSIS_CAT:'',PAL8:['red'],PRIV:false,
  esc:s=>s,BRL:n=>`R$ ${n.toFixed(2)}`,r2:n=>Math.round(n*100)/100};
 vm.createContext(ctx);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/financas-analises.js'),'utf8'),ctx);
 ctx.analysisExpenses=()=>({now:{out:70},before:{out:90},rows:[{c:'Mercado',v:50,p:10},{c:'Transporte',v:20,p:80},{c:'Lazer',v:0,p:10}],count:10,cut:'2030-01-10',currentLabel:'Atual',previousLabel:'Anterior'});
 const html=ctx.analysisCategories(),drivers=html.slice(html.indexOf('O que mais mudou'));
 assert.ok(drivers.indexOf('Transporte')<drivers.indexOf('Mercado'));
 assert.match(drivers,/mês está em andamento/);
 assert.match(drivers,/data-id="Mercado"/);
 assert.doesNotMatch(drivers,/data-id="Lazer"/);
});
