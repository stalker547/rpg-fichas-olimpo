const test=require('node:test');
const assert=require('node:assert/strict');
const {playerMaySaveReceptacles}=require('../server/src/receptacle-access.cjs');

const model={name:'Destreza',effects:[{attribute:'Destreza',targetType:'attribute',bonus:5}]};
const catalog={builtinGroups:[{id:'rarity-5',items:[model]}],items:[]};

test('jogador pode acrescentar um modelo salvo no catálogo',()=>{
 const item={id:'item-1',name:'Receptáculo de Destreza',slot:1,effects:model.effects,equipped:false};
 assert.equal(playerMaySaveReceptacles([], [item],catalog),true);
});

test('jogador pode apagar o próprio receptáculo, mas não editar efeito nem criar modelo manual',()=>{
 const item={id:'item-1',name:'Receptáculo de Destreza',slot:1,effects:model.effects,equipped:false};
 assert.equal(playerMaySaveReceptacles([item],[{...item,effects:[{...model.effects[0],bonus:50}]}],catalog),false);
 assert.equal(playerMaySaveReceptacles([item],[],catalog),true);
 assert.equal(playerMaySaveReceptacles([], [{...item,name:'Inventado'}],catalog),false);
});

test('jogador pode equipar, desequipar e trocar a posição do receptáculo',()=>{
 const item={id:'item-1',name:'Receptáculo de Destreza',slot:1,effects:model.effects,equipped:false};
 assert.equal(playerMaySaveReceptacles([item],[{...item,equipped:true,slot:3}],catalog),true);
 assert.equal(playerMaySaveReceptacles([{...item,equipped:true,slot:3}],[item],catalog),true);
});

test('jogador pode consumir um receptáculo equipado de afinidade',()=>{
 const item={id:'god-1',name:'Dionísio',equipped:true,effects:[{attribute:'Dionísio',targetType:'god',bonus:10}]};
 const other={id:'other-1',name:'Outro',equipped:false,effects:model.effects};
 assert.equal(playerMaySaveReceptacles([item,other],[other],catalog,{consume:true}),true);
 assert.equal(playerMaySaveReceptacles([item,other],[other],catalog),true);
});

test('jogador não pode consumir item guardado nem apagar dois itens',()=>{
 const item={id:'god-1',name:'Dionísio',equipped:false,effects:[{attribute:'Dionísio',targetType:'god',bonus:10}]};
 const other={id:'other-1',name:'Outro',equipped:true,effects:model.effects};
 assert.equal(playerMaySaveReceptacles([item],[],catalog,{consume:true}),false);
 assert.equal(playerMaySaveReceptacles([{...item,equipped:true},other],[],catalog,{consume:true}),false);
});
test('jogador pode adicionar e consumir o receptáculo comum de Quest',()=>{
 const item={id:'quest-1',name:'Receptáculo de Quest',equipped:false,effects:[{attribute:'Quest',targetType:'questProgress',bonus:2}]};
 assert.equal(playerMaySaveReceptacles([],[item],catalog),true);
 assert.equal(playerMaySaveReceptacles([{...item,equipped:true}],[],catalog,{consume:true}),true);
 assert.equal(playerMaySaveReceptacles([item],[],catalog,{consume:true}),false);
});
test('jogador pode adicionar os modelos especiais e consumir afinidade à escolha',()=>{
 const commonGod={id:'god-choice',name:'Receptáculo de Deuses?',equipped:false,effects:[{attribute:'Divindade',targetType:'godChoice',bonus:1}]};
 const uncommonQuest={id:'quest-5',name:'Receptáculo de Quest',equipped:false,effects:[{attribute:'Quest',targetType:'questProgress',bonus:5}]};
 const gift={id:'gift',name:'Receptáculo de Pet!',equipped:false,effects:[{attribute:'Pet!',targetType:'flavor',bonus:0}]};
 for(const item of [commonGod,uncommonQuest,gift])assert.equal(playerMaySaveReceptacles([],[item],catalog),true);
 assert.equal(playerMaySaveReceptacles([{...commonGod,equipped:true}],[],catalog,{consume:true}),true);
 assert.equal(playerMaySaveReceptacles([],[{...commonGod,effects:[{attribute:'Divindade',targetType:'godChoice',bonus:70}]}],catalog),false);
});
test('Bug e Glitch entram equipados e podem ser excluídos ou consumidos sem bônus',()=>{
 for(const name of ['Bug','Glitch']){
  const item={id:name,name:`Receptáculo de ${name}`,equipped:true,effects:[{attribute:name,targetType:'flavor',bonus:0}]};
  assert.equal(playerMaySaveReceptacles([],[item],catalog),true);
  assert.equal(playerMaySaveReceptacles([item],[],catalog),true);
  assert.equal(playerMaySaveReceptacles([item],[],catalog,{consume:true}),true);
 }
});
test('Passiva incomum pode ser adicionada e consumida somente equipada',()=>{
 const item={id:'maternal-passive',name:'Receptáculo de Passiva',equipped:false,effects:[{attribute:'Passiva da mãe',targetType:'maternalPassive',bonus:1}]};
 assert.equal(playerMaySaveReceptacles([],[item],catalog),true);
 assert.equal(playerMaySaveReceptacles([item],[],catalog,{consume:true}),false);
 assert.equal(playerMaySaveReceptacles([{...item,equipped:true}],[],catalog,{consume:true}),true);
 assert.equal(playerMaySaveReceptacles([],[{...item,effects:[{...item.effects[0],bonus:10}]}],catalog),false);
});
