const test=require('node:test');const assert=require('node:assert/strict');
const {applyProgression}=require('../src/progression');
const rules=require('../src/rpg-rules');
test('zero remaining releases the slot but keeps the idea for manual finalization',()=>{
 const c={creations:[{ideaId:'a',name:'Rastro',requirement:40,current:0}],ideas:[{id:'a',name:'Rastro',status:'Em desenvolvimento'}],abilities:[]};
 applyProgression(c);assert.equal(c.creations.length,0);assert.equal(c.ideas.length,1);assert.equal(c.ideas[0].creationCompleted,true);assert.equal(c.abilities.length,0);
 assert.equal(applyProgression(c),false);
});
test('manual legacy creation becomes a completed idea without losing its name',()=>{
 const c={creations:[{name:'Rastro',requirement:40,current:0}]};applyProgression(c);
 assert.equal(c.ideas[0].name,'Rastro');assert.equal(c.ideas[0].completedCreation.requirement,40);
});
test('evolution automatically increases level once and starts the next cycle',()=>{
 const c={abilities:[{name:'Mochila infinita',type:'passive',level:1,useCurrent:25,useGoal:25}]};
 applyProgression(c);assert.equal(c.abilities[0].level,2);assert.equal(c.abilities[0].useCurrent,0);assert.equal(c.abilities[0].useGoal,30);assert.equal(applyProgression(c),false);
});
test('ability goals rise by five at every level',()=>{
 const c={abilities:[{name:'Ataque',type:'active',level:2,useCurrent:30,useGoal:25}]};
 applyProgression(c);assert.equal(c.abilities[0].level,3);assert.equal(c.abilities[0].useCurrent,0);assert.equal(c.abilities[0].useGoal,35);
});
test('passives stop at level 5 and active abilities stop at level 10',()=>{
 const c={abilities:[{type:'passive',level:4,useCurrent:45,useGoal:40},{type:'active',level:9,useCurrent:70,useGoal:65}]};
 applyProgression(c);assert.deepEqual(c.abilities.map(a=>[a.level,a.useCurrent,a.useGoal]),[[5,0,45],[10,0,70]]);assert.equal(applyProgression(c),false);
});
test('ultimate rises by five uses per level and stops at level 15',()=>{
 const c={abilities:[{type:'ultimate',level:1,useCurrent:25,useGoal:25}]};
 applyProgression(c);assert.deepEqual([c.abilities[0].level,c.abilities[0].useCurrent,c.abilities[0].useGoal],[2,0,30]);
 c.abilities[0]={type:'ultimate',level:14,useCurrent:95,useGoal:90};
 applyProgression(c);assert.deepEqual([c.abilities[0].level,c.abilities[0].useCurrent,c.abilities[0].useGoal],[15,0,95]);
 c.abilities[0].useCurrent=100;applyProgression(c);assert.equal(c.abilities[0].level,15);assert.equal(c.abilities[0].useCurrent,0);
});
test('incomplete and uninitialized progress remains unchanged',()=>{
 const c={creations:[{current:0,requirement:0},{current:1,requirement:40}],abilities:[{level:1,useCurrent:24,useGoal:25}]};
 assert.equal(applyProgression(c),false);assert.equal(c.creations.length,2);assert.equal(c.abilities[0].level,1);
});

test('quest concluída volta para perícias no valor da faixa concluída',()=>{
 const c={skills:[],quests:[{id:'training',name:'Treinamento',value:10,bonus:0,current:10,goal:10}],creations:[],ideas:[],abilities:[]};
 assert.equal(applyProgression(c),true);assert.equal(c.quests.length,0);assert.equal(c.skills.length,1);assert.equal(c.skills[0].name,'Treinamento');assert.equal(c.skills[0].value,10);assert.equal(c.skills[0].bonus,3);
 assert.equal(applyProgression(c),false);assert.equal(c.skills[0].value,10);
});
test('quest antiga sem meta gravada conclui ao chegar em 10',()=>{
 const c={skills:[],quests:[{name:'Controle',value:10,current:10}],creations:[],ideas:[],abilities:[]};
 applyProgression(c);
 assert.equal(c.quests.length,0);
 assert.equal(c.skills[0].value,10);
 assert.equal(c.skills[0].bonus,3);
});

test('quest 20 concluída volta como perícia 20',()=>{
 const c={skills:[],quests:[{id:'medicine',name:'Medicina',value:20,bonus:3,current:10,goal:10}],creations:[],ideas:[],abilities:[]};
 applyProgression(c);assert.equal(c.skills[0].value,20);assert.equal(c.skills[0].bonus,7);
});

test('quest 30 concluída na meta 20 concede +11',()=>{
 const c={skills:[],quests:[{name:'Controle',value:30,bonus:7,current:20,goal:20}],creations:[],ideas:[],abilities:[]};
 applyProgression(c);assert.equal(c.skills[0].bonus,11);
});

for(const [tier,previous,earned] of [[40,11,15],[50,15,20]]){
 test(`quest ${tier} só concede +${earned} depois de concluída`,()=>{
  const c={skills:[],quests:[{name:'Controle',value:tier,bonus:previous,current:4,goal:10}],creations:[],ideas:[],abilities:[]};
  applyProgression(c);assert.equal(c.quests[0].bonus,previous);
  c.quests[0].current=tier===40?35:50;applyProgression(c);
  assert.equal(c.skills[0].bonus,earned);assert.equal(c.skills[0].completedQuestTier,tier);
 });
}

for(const [value,bonus] of [[35,11],[45,15]]){
 test(`perícia antiga de nível ${value} recupera bônus +${bonus}`,()=>{
  const c={skills:[{name:'Controle',value,bonus:0}],quests:[],creations:[],ideas:[],abilities:[]};
  applyProgression(c);assert.equal(c.skills[0].bonus,bonus);
 });
}

test('perícia antiga no nível 50 não recebe +20 antes de concluir a quest',()=>{
 const c={skills:[{name:'Controle',value:50,bonus:15}],quests:[],creations:[],ideas:[],abilities:[]};
 applyProgression(c);assert.equal(c.quests[0].bonus,15);
 c.quests[0].current=50;applyProgression(c);assert.equal(c.skills[0].bonus,20);
});
test('quest 30 antiga em andamento recebe meta 20 sem concluir cedo',()=>{
 const c={skills:[],quests:[{name:'Controle',value:30,current:10,goal:10}],creations:[],ideas:[],abilities:[]};
 applyProgression(c);assert.equal(c.quests.length,1);assert.equal(c.quests[0].current,10);assert.equal(c.quests[0].goal,20);
});

test('perícia antiga entre 10 e 19 recebe +3 após concluir quest 10',()=>{
 const c={skills:[{name:'Controle',value:15,bonus:0}],quests:[],creations:[],ideas:[],abilities:[]};
 assert.equal(applyProgression(c),true);assert.equal(c.skills[0].bonus,3);
 assert.equal(applyProgression(c),false);
});

test('quest 20 em andamento mantém +3 até a conclusão',()=>{
 const c={skills:[],quests:[{name:'Controle',value:20,bonus:0,current:4,goal:10}],creations:[],ideas:[],abilities:[]};
 applyProgression(c);assert.equal(c.quests[0].bonus,3);
 c.quests[0].current=10;applyProgression(c);assert.equal(c.skills[0].bonus,7);
});

test('nível 10 sem quest concluída não recebe bônus antes da hora',()=>{
 const c={skills:[{name:'Controle',value:10,bonus:0}],quests:[],creations:[],ideas:[],abilities:[]};
 applyProgression(c);assert.equal(c.quests[0].bonus,0);
});

test('perícia antiga no nível 20 com bônus +7 não repete a quest 20',()=>{
 const c={skills:[{name:'Controle',value:20,bonus:7}],quests:[],creations:[],ideas:[],abilities:[]};
 assert.equal(applyProgression(c),true);
 assert.equal(c.quests.length,0);
 assert.equal(c.skills[0].completedQuestTier,20);
 assert.equal(applyProgression(c),false);
});

test('quest antiga com bônus +7 volta sozinha para perícias no nível 20',()=>{
 const c={skills:[],quests:[{id:'q1',name:'Controle',value:20,bonus:7,current:3,goal:10}],creations:[],ideas:[],abilities:[]};
 assert.equal(applyProgression(c),true);
 assert.equal(c.quests.length,0);
 assert.equal(c.skills[0].value,20);
 assert.equal(c.skills[0].bonus,7);
 assert.equal(c.skills[0].completedQuestTier,20);
});

test('perícia que alcança 10 entra automaticamente na quest 10',()=>{
 const c={skills:[{id:'acting',name:'Atuação',value:10,bonus:2}],quests:[],creations:[],ideas:[],abilities:[]};
 assert.equal(applyProgression(c),true);assert.equal(c.skills.length,0);assert.deepEqual(c.quests.map(q=>[q.name,q.value,q.current,q.goal]),[['Atuação',10,0,10]]);
});

test('excesso do sucesso no nível 9 inicia a quest 10 em 1/10',()=>{
 const skill={id:'acting',name:'Atuação',value:9,bonus:0};rules.advanceSkill(skill,true);
 const c={skills:[skill],quests:[],creations:[],ideas:[],abilities:[]};applyProgression(c);assert.equal(c.quests[0].current,1);
});

test('falha no nível 9 inicia a quest 10 em 0/10',()=>{
 const skill={id:'acting',name:'Atuação',value:9,bonus:0};rules.advanceSkill(skill,false);
 const c={skills:[skill],quests:[],creations:[],ideas:[],abilities:[]};applyProgression(c);assert.equal(c.quests[0].current,0);
});

test('quest concluída não reentra até alcançar a próxima faixa',()=>{
 const c={skills:[],quests:[{id:'acting',name:'Atuação',value:10,bonus:2,current:10,goal:10}],creations:[],ideas:[],abilities:[]};
 applyProgression(c);assert.equal(c.quests.length,0);assert.equal(c.skills[0].value,10);assert.equal(c.skills[0].completedQuestTier,10);assert.equal(applyProgression(c),false);
 c.skills[0].value=20;assert.equal(applyProgression(c),true);assert.equal(c.skills.length,0);assert.equal(c.quests[0].value,20);
});

test('quest antiga importada com valor zero conclui como nível 10 e bônus +3',()=>{
 const c={skills:[],quests:[{id:'q1',name:'Percepção',value:0,current:10,goal:10}],creations:[],ideas:[],abilities:[]};
 applyProgression(c);
 assert.equal(c.quests.length,0);
 assert.deepEqual([c.skills[0].value,c.skills[0].bonus,c.skills[0].completedQuestTier],[10,3,10]);
});
