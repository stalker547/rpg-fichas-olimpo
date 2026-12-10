const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const start=source.indexOf('function receptacleCatalogMatches(');
const end=source.indexOf('\nasync function openReceptacleCatalog(',start);
const context={normalizeName:value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')};
vm.createContext(context);
vm.runInContext(source.slice(start,end),context);

test('busca receptáculo pelo nome e por bônus de atributo em qualquer ordem',()=>{
 const model={name:'Ártemis',detail:'Destreza +2 · Resistência +1',effects:[{attribute:'Destreza',bonus:2},{attribute:'Resistência',bonus:1}]};
 assert.equal(context.receptacleCatalogMatches(model,'artemis'),true);
 assert.equal(context.receptacleCatalogMatches(model,'+2 destreza'),true);
 assert.equal(context.receptacleCatalogMatches(model,'resistencia +1'),true);
 assert.equal(context.receptacleCatalogMatches(model,'+3 destreza'),false);
});
