const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');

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
