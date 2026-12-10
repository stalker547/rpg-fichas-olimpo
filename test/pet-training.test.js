const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const start=source.indexOf('const petElements='),end=source.indexOf('\nfunction galleryMedia()',start);
const sandbox={esc:value=>String(value??''),n:value=>Number(value)||0,section:()=>'',abilityTypeLabel:type=>({passive:'Passiva',active:'Ativa',ultimate:'Ultimate'})[type],abilityTypeOptions:()=>'<option>Ativa</option>',draft:{attributes:{Força:1},companions:[]},expandedCompanions:new Set(),expandedPetTrainings:new Set(),expandedPetAbilities:new Set(),empty:()=>''};
vm.createContext(sandbox);
vm.runInContext(source.slice(start,end),sandbox);

test('elementos disponíveis incluem os onze elementos do acampamento',()=>{
 assert.equal(vm.runInContext('petElements.length',sandbox),11);
 for(const element of ['Fogo','Água','Gelo','Terra','Raio','Planta','Vento','Luz','Trevas','Psíquico','Veneno'])assert.ok(vm.runInContext('petElements',sandbox).includes(element));
});

test('evolução conta somente treinamentos concluídos',()=>{
 const pet={name:'Pet',element:'Fogo',trainings:[{status:'Aprendida',abilityName:'Chama'},{status:'Em treinamento',abilityName:'Fumaça'},{status:'Aprendida',abilityName:'Brasa'}],forms:[],images:[]};
 sandbox.draft.companions=[pet];
 sandbox.expandedCompanions.add(0);
 assert.match(vm.runInContext('renderCompanions()',sandbox),/Mostrar treinamentos/);
 assert.doesNotMatch(vm.runInContext('renderCompanions()',sandbox),/data-pet-training=/);
 sandbox.expandedPetTrainings.add(0);
 assert.match(vm.runInContext('renderCompanions()',sandbox),/Ocultar treinamentos/);
 assert.match(vm.runInContext('renderCompanions()',sandbox),/data-pet-training=/);
 assert.equal(vm.runInContext('completedPetTrainings(draft.companions[0])',sandbox),2);
 assert.equal(vm.runInContext('petTrainingStatus(draft.companions[0].trainings[0])',sandbox),'Finalizado');
 assert.equal(vm.runInContext('petTrainingStatus(draft.companions[0].trainings[1])',sandbox),'Em treino');
 assert.match(vm.runInContext('renderCompanions()',sandbox),/2\/3 para evoluir/);
 assert.doesNotMatch(vm.runInContext('renderCompanions()',sandbox),/A combinar|Em treinamento|Aprendida/);
 pet.trainings.push({status:'Aprendida',abilityName:'Explosão'});
 assert.match(vm.runInContext('renderCompanions()',sandbox),/Evolução liberada!/);
 assert.match(vm.runInContext('renderCompanions()',sandbox),/Habilidades do pet/);
 assert.match(vm.runInContext('renderCompanions()',sandbox),/Explosão/);
 assert.doesNotMatch(vm.runInContext('renderCompanions()',sandbox),/Atributo relacionado/);
});
