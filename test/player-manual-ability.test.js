const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

test('jogador vê a opção de adicionar habilidade manualmente',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
 const render=source.slice(source.indexOf('function renderAbilities()'),source.indexOf('function openNewAbilityDialog()'));
 const context={draft:{abilities:[]},collapsedAbilityGroups:new Set(),section:(_title,_description,actions)=>actions,empty:()=>'',isMaster:()=>false};
 vm.createContext(context);
 vm.runInContext(`${render}\nthis.output=renderAbilities()`,context);
 assert.match(context.output,/id="add-ability"/);
 assert.match(context.output,/＋ Nova habilidade/);
});
