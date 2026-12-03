const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {mergeCharacter}=require('../merge-character');

async function saveScenario({conflict=false}={}){
 const source=fs.readFileSync(path.join(__dirname,'../online-main.js'),'utf8');
 const start=source.indexOf("handle('db:save-character'");
 const end=source.indexOf("handle('db:delete-character'",start);
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'rpg-save-test-'));
 const base={id:'hero',name:'Hero',notes:'Original',profile:{xp:1},history:[],_remoteVersion:1};
 const local={...structuredClone(base),notes:'Nota do jogador'};
 const latest={...structuredClone(base),profile:{xp:2},_remoteVersion:2};
 let handler,saves=0,reads=0,saved;
 const client={user:{id:'player',name:'Jogador',role:'player'},campaign:{id:'campaign'},
  async character(){reads++;return latest},
  async save(character){saves++;if(conflict&&saves===1)throw Object.assign(new Error('Conflito'),{status:409});saved=structuredClone(character);return {id:'hero',name:'Hero',version:conflict?3:2,data:character}},
  characterFromRow(row){return {...row.data,_remoteVersion:row.version}}
 };
 const session={client,snapshot:{characters:[base],settings:{},npcs:[]},versions:new Map([['hero:1',structuredClone(base)]])};
 const context={handle:(_name,fn)=>{handler=fn},session:()=>session,structuredClone,fs,path,DATA_ROOT:folder,require,
  uploadPaths:async()=>{},changesBetween:()=>[],mergeCharacter};
 vm.createContext(context);
 try{vm.runInContext(source.slice(start,end),context);const result=await handler({},local,null);return {result,saves,reads,saved}}
 finally{fs.rmSync(folder,{recursive:true,force:true})}
}

test('salvamento normal envia a ficha sem leitura prévia',async()=>{
 const result=await saveScenario();
 assert.equal(result.reads,0);
 assert.equal(result.saves,1);
 assert.equal(result.saved.notes,'Nota do jogador');
});

test('conflito consulta a ficha atual e preserva as duas edições',async()=>{
 const result=await saveScenario({conflict:true});
 assert.equal(result.reads,1);
 assert.equal(result.saves,2);
 assert.equal(result.saved.notes,'Nota do jogador');
 assert.equal(result.saved.profile.xp,2);
});

test('rolagem confirma a ficha atualizada sem recarregar a campanha',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../online-main.js'),'utf8');
 const start=source.indexOf("handle('db:register-roll'");
 const end=source.indexOf("handle('db:dismiss-point-grants'",start);
 const previous={id:'hero',name:'Hero',rollHistory:[],_remoteVersion:1};
 const other={id:'other',name:'Outro',_remoteVersion:3};
 const updated={...previous,rollHistory:[{id:'roll-1',result:'failure'}],_remoteVersion:2};
 let handler,loads=0,rolls=0;
 const session={snapshot:{characters:[previous,other],settings:{theme:'dark'}},versions:new Map(),client:{
  async registerRoll(){rolls++;return {character:{data:updated,version:2},advanced:[],failures:['hero'],duplicate:false}},
  characterFromRow(row){return row.data}
 }};
 const context={handle:(_name,fn)=>{handler=fn},session:()=>session,load:()=>{loads++;throw new Error('Carregamento completo desnecessário')},structuredClone};
 vm.createContext(context);
 vm.runInContext(source.slice(start,end),context);
 const result=await handler({},'hero',{id:'roll-1'});
 assert.equal(rolls,1);
 assert.equal(loads,0);
 assert.equal(result.db.characters.find(item=>item.id==='hero').rollHistory.length,1);
 assert.equal(result.db.characters.find(item=>item.id==='other')._remoteVersion,3);
 assert.equal(session.versions.get('hero:2').rollHistory.length,1);
});

test('entrada reaproveita a primeira leitura da campanha',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../online-main.js'),'utf8');
 const start=source.indexOf("handle('auth:login'");
 const end=source.indexOf("handle('auth:logout'",start);
 const initial={characters:[{id:'hero',name:'Hero',_remoteVersion:1}],settings:{},users:[],sessionUser:{id:'player',role:'player'}};
 let handler,loads=0;
 class OnlineClientMock{
  constructor(){this.user={id:'player',role:'player',appearance:{}};this.campaign={id:'campaign'}}
  async login(){return structuredClone(initial)}
  async load(){loads++;throw new Error('Leitura duplicada')}
 }
 const sessions=new Map();
 const context={handle:(_name,fn)=>{handler=fn},sessions,stop:()=>{},OnlineClient:OnlineClientMock,net:{fetch:()=>{}},fs,path,DATA_ROOT:os.tmpdir(),connect:()=>{},importLocalSheetDefaults:async()=>{},importLocalAttributeHelp:async()=>{},load:async(_s,data)=>data,setInterval:()=>({unref(){}}),structuredClone,console};
 vm.createContext(context);
 vm.runInContext(source.slice(start,end),context);
 const data=await handler({sender:{id:1,once(){}}},{username:'player',password:'test'});
 assert.equal(loads,0);
 assert.equal(data.characters[0].id,'hero');
 assert.equal(sessions.size,1);
});
