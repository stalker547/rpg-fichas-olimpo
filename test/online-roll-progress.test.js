const test=require('node:test');
const assert=require('node:assert/strict');

const load=()=>import('../server/src/roll-progress.js');
const roll=(extra={})=>({id:'roll-1',outcome:'success',progressType:'skill',items:[],effects:[],...extra});

test('histórico da criação informa quanto avançou e quanto resta',async()=>{
 const {applyRollProgress}=await load();
 const result=applyRollProgress({creations:[{name:'Rastro marcado',current:5,requirement:40}],rollHistory:[]},roll({outcome:'critical',progressType:'creation',items:[{name:'Rastro marcado',kind:'creation'}]}));
 assert.equal(result.data.creations[0].current,2);
 assert.deepEqual(result.data.rollHistory[0].progressNotes,['Rastro marcado: progresso +3 (2 restantes)']);
});

test('rolagem conclui quest 10 e preserva outras informações',async()=>{
 const {applyRollProgress}=await load();
 const latest={extraInfo:'Texto da outra sessão',quests:[{id:'q1',name:'Controle',value:10,current:9,goal:10}],skills:[],rollHistory:[]};
 const result=applyRollProgress(latest,roll({items:[{name:'Controle',kind:'quest'}]}));
 assert.equal(result.data.extraInfo,latest.extraInfo);
 assert.equal(result.data.quests.length,0);
 assert.equal(result.data.skills[0].value,10);
 assert.equal(result.data.skills[0].bonus,3);
 assert.equal(result.data.rollHistory.length,1);
 assert.equal(latest.quests[0].current,9);
});
test('rolagem conclui quest importada com valor zero no nível 10',async()=>{
 const {applyRollProgress}=await load();
 const latest={quests:[{id:'q1',name:'Percepção',value:0,current:8,goal:10}],skills:[],rollHistory:[]};
 const result=applyRollProgress(latest,roll({items:[{name:'Percepção',kind:'quest'}]}));
 assert.equal(result.data.quests.length,0);
 assert.deepEqual([result.data.skills[0].value,result.data.skills[0].bonus],[10,3]);
});
test('quest 10 online soma dois no sucesso e um na falha',async()=>{
 const {applyRollProgress}=await load();
 const quest={id:'q10',name:'Armas a distância',value:10,current:8,goal:10};
 const success=applyRollProgress({skills:[],quests:[quest],rollHistory:[]},roll({items:[{name:quest.name,kind:'quest'}]}));
 assert.equal(success.data.quests.length,0);
 assert.equal(success.data.skills[0].value,10);
 assert.equal(success.data.skills[0].bonus,3);
 const failure=applyRollProgress({skills:[],quests:[quest],rollHistory:[]},roll({outcome:'failure',items:[{name:quest.name,kind:'quest'}]}));
 assert.equal(failure.data.quests[0].current,9);
});
test('quest 30 online precisa de dois sucessos para subir um ponto',async()=>{
 const {applyRollProgress}=await load();
 const character={skills:[],quests:[{id:'q30',name:'Treinamento',value:30,current:7,goal:20,successCount:0}],rollHistory:[]};
 const first=applyRollProgress(character,roll({items:[{name:'Treinamento',kind:'quest'}]}));
 assert.equal(first.data.quests[0].current,7);
 assert.equal(first.data.quests[0].successCount,1);
 assert.match(first.failures[0],/1\/2 sucessos/);
 const second=applyRollProgress(first.data,roll({id:'roll-2',items:[{name:'Treinamento',kind:'quest'}]}));
 assert.equal(second.data.quests[0].current,8);
 assert.equal(second.data.quests[0].successCount,0);
});
test('falhas da quest 20 e 30 são registradas sem aumentar o progresso',async()=>{
 const {applyRollProgress}=await load();
 for(const [tier,required] of [[20,2],[30,3]]){
  const name=`Quest ${tier}`;let data={skills:[],quests:[{id:`q${tier}`,name,value:tier,bonus:tier===20?3:7,current:4,goal:10}],rollHistory:[]};
  for(let attempt=1;attempt<=required;attempt++){
   const result=applyRollProgress(data,roll({id:`roll-${tier}-${attempt}`,outcome:'failure',items:[{name,kind:'quest'}]}));
   data=result.data;
   assert.equal(data.quests[0].current,4);
   assert.equal(data.quests[0].failureCount||0,0);
   assert.match(result.failures[0],/falha não aumenta esta quest/);
   assert.match(result.data.rollHistory[0].progressNotes[0],/Falha não aumentou/);
  }
 }
});
test('histórico registra quando a rolagem eleva a perícia',async()=>{
 const {applyRollProgress}=await load();
 const result=applyRollProgress({skills:[{id:'s1',name:'Percepção',value:3}],quests:[],rollHistory:[]},roll({items:[{name:'Percepção',kind:'skill'}]}));
 assert.equal(result.data.skills[0].value,5);
 assert.deepEqual(result.data.rollHistory[0].progressNotes,['Percepção subiu para 5']);
});
test('rolagem finaliza quest antiga sem meta gravada',async()=>{
 const {applyRollProgress}=await load();
 const latest={quests:[{name:'Controle',value:10,current:9}],skills:[],rollHistory:[]};
 const result=applyRollProgress(latest,roll({items:[{name:'Controle',kind:'quest'}]}));
 assert.equal(result.data.quests.length,0);
 assert.equal(result.data.skills[0].value,10);
 assert.equal(result.data.skills[0].bonus,3);
});

test('rolagem que conclui aprendizado cria perícia de nível 1',async()=>{
 const {applyRollProgress}=await load();
 const result=applyRollProgress({learning:[{id:'l1',name:'Botânica',current:9,goal:10}],skills:[],quests:[]},roll({items:[{name:'Botânica',kind:'learning'}]}));
 assert.equal(result.data.learning.length,0);
 assert.equal(result.data.skills[0].value,1);
});

test('repetir a mesma rolagem não conta progresso duas vezes',async()=>{
 const {applyRollProgress}=await load();
 const first=applyRollProgress({skills:[{id:'s1',name:'Caça',value:1}],quests:[]},roll({items:[{name:'Caça',kind:'skill'}]}));
 const second=applyRollProgress(first.data,roll({items:[{name:'Caça',kind:'skill'}]}));
 assert.equal(second.duplicate,true);
 assert.equal(second.data.skills[0].value,3);
 assert.equal(second.data.rollHistory.length,1);
});

test('rolagem usa a ficha recente sem conflito com texto',async()=>{
 const {applyRollProgress}=await load();
 const latest={extraInfo:'Texto novo',skills:[{id:'s1',name:'Caça',value:3}],quests:[],rollHistory:[]};
 const result=applyRollProgress(latest,roll({items:[{name:'Caça',kind:'skill'}]}));
 assert.equal(result.data.extraInfo,'Texto novo');
 assert.equal(result.data.skills[0].value,5);
});

test('rolagem continua evolução após corrigir quest antiga com bônus +7',async()=>{
 const {applyRollProgress}=await load();
 const latest={skills:[],quests:[{id:'q1',name:'Controle',value:20,bonus:7,current:3,goal:10}],rollHistory:[]};
 const first=applyRollProgress(latest,roll({items:[{name:'Controle',kind:'skill'}]}));
 assert.equal(first.data.quests.length,0);
 assert.equal(first.data.skills[0].value,20);
 assert.equal(first.data.skills[0].successCount,1);
 const second=applyRollProgress(first.data,roll({id:'roll-2',items:[{name:'Controle',kind:'skill'}]}));
 assert.equal(second.data.skills[0].value,21);
 assert.equal(second.data.skills[0].bonus,7);
});

test('rolagem completa quest 20 e libera perícia 20 com bônus +7',async()=>{
 const {applyRollProgress}=await load();
 const current={skills:[],quests:[{id:'q20',name:'Poder divino',value:20,bonus:3,current:9,goal:10,successCount:1}],rollHistory:[]};
 const result=applyRollProgress(current,roll({items:[{name:'Poder divino',kind:'quest'}]}));
 assert.equal(result.data.quests.length,0);
 assert.equal(result.data.skills[0].value,20);
 assert.equal(result.data.skills[0].bonus,7);
});

test('rolagem marcada como perícia avança quest iniciada no servidor',async()=>{
 const {applyRollProgress}=await load();
 const current={skills:[{name:'Controle',value:10,bonus:0}],quests:[],rollHistory:[]};
 const result=applyRollProgress(current,roll({items:[{name:'Controle',kind:'skill'}]}));
 assert.equal(result.data.skills.length,0);
 assert.equal(result.data.quests[0].current,2);
 assert.equal(result.data.rollHistory.length,1);
});

test('rolagem marcada como quest continua perícia concluída em outra sessão',async()=>{
 const {applyRollProgress}=await load();
 const current={skills:[{name:'Controle',value:10,bonus:3,completedQuestTier:10}],quests:[],rollHistory:[]};
 const result=applyRollProgress(current,roll({items:[{name:'Controle',kind:'quest'}]}));
 assert.equal(result.data.quests.length,0);
 assert.equal(result.data.skills[0].value,11);
 assert.equal(result.data.rollHistory.length,1);
});

test('rolagem de perícia ainda em aprendizado usa o progresso atual',async()=>{
 const {applyRollProgress}=await load();
 const current={skills:[],quests:[],learning:[{name:'Botânica',current:8,goal:10}],rollHistory:[]};
 const result=applyRollProgress(current,roll({items:[{name:'Botânica',kind:'temporary'}]}));
 assert.equal(result.data.learning.length,0);
 assert.equal(result.data.skills[0].value,1);
 assert.equal(result.data.rollHistory.length,1);
});
