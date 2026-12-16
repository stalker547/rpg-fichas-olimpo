const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('../src/rpg-rules');

test('habilidade guardada em joia não aplica o antigo bônus numérico', () => {
 const item = {containerType:'custom', customItemKind:'jewel', customContentType:'ability', equipped:true,
  ability:{name:'Luz da Lua',description:'Ilumina a área.'},
  effects:[{attribute:'Força',targetType:'attribute',bonus:5},{attribute:'Audição',targetType:'skill',bonus:3}]};
 const character = {receptacles:[item]};
 assert.equal(rules.attributeBonus(character,'Força'),0);
 assert.equal(rules.skillBonus(character,'Audição'),0);
 item.customContentType='bonus';
 assert.equal(rules.attributeBonus(character,'Força'),5);
 assert.equal(rules.skillBonus(character,'Audição'),3);
});
