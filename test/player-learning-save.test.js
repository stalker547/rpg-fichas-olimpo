const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const server=fs.readFileSync(path.join(__dirname,'../server/src/server.js'),'utf8');
const source=server.slice(server.indexOf('function protectedPlayerChange('),server.indexOf('function scoreChanges('));
const promotion=fs.readFileSync(path.join(__dirname,'../server/src/quest-promotion.js'),'utf8').replace('export function','function');
const sandbox={
 same:(a,b)=>JSON.stringify(a)===JSON.stringify(b),
 get:(object,key)=>key.split('.').reduce((value,part)=>value?.[part],object),
 consumedEffectBonus:()=>0,
 RpgRules:{capacities:()=>({}),advanceQuest:require('../src/rpg-rules.js').advanceQuest}
};
vm.createContext(sandbox);
vm.runInContext(promotion,sandbox);
vm.runInContext(source,sandbox);
const check=(before,after,options)=>sandbox.protectedPlayerChange({pointPools:{},skills:[],quests:[],gods:{},...before},{pointPools:{},skills:[],quests:[],gods:{},...after},options);

test('jogador não pode renomear uma perícia existente',()=>{
 const before={skills:[{id:'s1',name:'Caça',value:3}]};
 const after={skills:[{id:'s1',name:'Outro nome',value:3}]};
 assert.equal(check(before,after),'o nome de uma perícia existente');
});

test('jogador pode aumentar o valor sem alterar o nome da perícia',()=>{
 const before={skills:[{id:'s1',name:'Caça',value:3}]};
 const after={skills:[{id:'s1',name:'Caça',value:4}]};
 assert.equal(check(before,after),undefined);
});

test('jogador pode concluir um aprendizado e manter outro sem alterar a configuração',()=>{
 const before={learning:[{id:'a',name:'Controle',current:9,goal:10},{id:'b',name:'Audição',current:3,goal:10}]};
 const after={learning:[{id:'b',name:'Audição',current:3,goal:10}],skills:[{id:'new',name:'Controle',value:1}]};
 assert.equal(check(before,after),undefined);
});

test('jogador pode iniciar uma perícia temporária sem confundi-la com outra em aprendizado',()=>{
 const before={learning:[{id:'a',name:'Controle',current:3,goal:10}]};
 const after={learning:[{id:'new',name:'Botânica',current:2,goal:10},{id:'a',name:'Controle',current:3,goal:10}]};
 assert.equal(check(before,after),undefined);
});

test('jogador não pode renomear, mudar a meta ou excluir um aprendizado incompleto',()=>{
 const before={learning:[{id:'a',name:'Controle',current:3,goal:10}]};
 assert.equal(check(before,{learning:[{id:'a',name:'Grego',current:3,goal:10}]}),'a configuração de aprendizado');
 assert.equal(check(before,{learning:[{id:'a',name:'Controle',current:3,goal:5}]}),'a configuração de aprendizado');
 assert.equal(check(before,{learning:[]}), 'a configuração de aprendizado');
});

test('jogador pode salvar a vida quando o nome do aprendizado ganha maiúscula',()=>{
 const before={profile:{healthCurrent:85,healthMax:100},learning:[{name:'controle',current:1,goal:10}]};
 const after={profile:{healthCurrent:86,healthMax:100},learning:[{name:'Controle',current:1,goal:10}]};
 assert.equal(check(before,after),undefined);
});
test('jogador pode mudar o estado, mas não o requisito inicial das próprias ideias',()=>{
 const approved={id:'idea',name:'A',status:'Aprovada'};
 assert.equal(check({ideas:[approved]},{ideas:[{...approved,developmentRequested:true}]}),undefined);
 assert.equal(check({ideas:[approved]},{ideas:[{...approved,status:'Em desenvolvimento'}]}),'a aprovação ou recusa de uma ideia de habilidade');
 const ready={...approved,initialRequirement:25,developmentRequested:true};
 assert.equal(check({ideas:[ready]},{ideas:[{...ready,status:'Em desenvolvimento',developmentRequested:false}]}),undefined);
 assert.equal(check({ideas:[approved]},{ideas:[{...approved,initialRequirement:25}]}),'o requisito inicial de uma ideia de habilidade');
 assert.equal(check({ideas:[]},{ideas:[{id:'nova',name:'Nova',initialRequirement:25}]}),'o requisito inicial de uma ideia de habilidade');
 assert.equal(check({ideas:[approved]},{ideas:[{...approved,status:'Recusada'}]}),'a aprovação ou recusa de uma ideia de habilidade');
 assert.equal(check({ideas:[{...approved,status:'Pedido para a mestre'}]},{ideas:[{...approved,status:'Aprovada'}]}),'a aprovação ou recusa de uma ideia de habilidade');
});

test('jogador pode editar e remover receptáculos da própria ficha',()=>{
 const item={id:'r1',name:'Afrodite',equipped:true,effects:[{targetType:'attribute',attribute:'Carisma',bonus:3}]};
 const before={receptacleCapacity:{chain:5,box:5},receptacles:[item]};
 assert.equal(check(before,{receptacleCapacity:{chain:7,box:5},receptacles:[{...item,name:'Novo nome',equipped:false}]}),undefined);
 assert.equal(check(before,{receptacleCapacity:{chain:5,box:5},receptacles:[]}),undefined);
});

test('jogador pode salvar sucesso e falha do receptáculo de Quest',()=>{
 const item={id:'r1',name:'Receptáculo de Quest',equipped:true,effects:[{targetType:'questProgress',bonus:3}]};
 const oldQuest={id:'q1',name:'Caça',value:10,current:2,goal:10,successCount:0};
 const nextQuest={...oldQuest,current:5,failureCount:1};
 assert.equal(check({receptacles:[item],quests:[oldQuest]},{receptacles:[],quests:[nextQuest]},{source:'receptacle-consume'}),undefined);
 assert.equal(check({receptacles:[item],quests:[oldQuest]},{receptacles:[],quests:[{...nextQuest,current:6}]},{source:'receptacle-consume'}),'o progresso das quests');
});

test('editar habilidade não bloqueia quando bônus +7 já concluiu a quest 20',()=>{
 const before={quests:[{id:'q1',name:'Artes marciais',value:20,bonus:7,current:2,goal:10}],abilities:[{name:'Urutau',useCurrent:4}]};
 const after={quests:[],skills:[{id:'q1',name:'Artes marciais',value:20,bonus:7}],abilities:[{name:'Urutau',useCurrent:5}]};
 assert.equal(check(before,after),undefined);
});
