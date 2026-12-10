const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

test('perícia particular aparece apenas nas rolagens da ficha atual',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
 const catalog=source.slice(source.indexOf('const skillCatalog=['),source.indexOf('const imageDataCache='));
 const skills=source.slice(source.indexOf('function availableRollSkills(){'),source.indexOf('function availableRollAbilities(){'));
 const sandbox={db:{settings:{customSkillCatalog:[{name:'Global',category:'Outras'}]}},draft:{skills:[],quests:[],learning:[],personalSkillCatalog:[{name:'Só do Thales',category:'Outras'}]},n:value=>Number(value)||0,rollSkillBonus:()=>0,RpgRules:require('../src/rpg-rules'),skillNameKey:value=>String(value||'').toLocaleLowerCase('pt-BR').replace(/\s/g,'')};
 vm.createContext(sandbox);vm.runInContext(catalog+skills,sandbox);
 assert.ok(sandbox.availableRollSkills().some(skill=>skill.name==='Só do Thales'&&skill.temporary));
 sandbox.draft={skills:[],quests:[],learning:[],personalSkillCatalog:[]};
 assert.equal(sandbox.availableRollSkills().some(skill=>skill.name==='Só do Thales'),false);
 assert.ok(sandbox.availableRollSkills().some(skill=>skill.name==='Global'));
 assert.ok(sandbox.availableRollSkills().some(skill=>skill.name==='Visão'&&skill.temporary));
});

test('receptáculo equipado soma bônus na rolagem de perícia ainda não aprendida',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
 const skills=source.slice(source.indexOf('function availableRollSkills(){'),source.indexOf('function availableRollAbilities(){'));
 const sandbox={draft:{skills:[],quests:[],learning:[],receptacles:[{equipped:true,effects:[{attribute:'Audição',targetType:'skill',bonus:10}]}]},n:value=>Number(value)||0,rollSkillBonus:()=>0,RpgRules:require('../src/rpg-rules'),allSkillCatalog:()=>[{name:'Audição',category:'Sensoriais'}],skillNameKey:value=>String(value||'').toLocaleLowerCase('pt-BR').replace(/\s/g,'')};
 vm.createContext(sandbox);vm.runInContext(skills,sandbox);
 assert.equal(sandbox.availableRollSkills()[0].bonus,10);
 sandbox.draft.learning=[{name:'Audição',current:2,goal:10}];
 assert.equal(sandbox.availableRollSkills()[0].bonus,10);
 sandbox.draft.receptacles[0].equipped=false;
 assert.equal(sandbox.availableRollSkills()[0].bonus,0);
});
