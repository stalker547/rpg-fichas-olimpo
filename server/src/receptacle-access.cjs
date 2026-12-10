function playerMaySaveReceptacles(before,after,catalog,{consume=false}={}){
 const previous=Array.isArray(before)?before:[],current=Array.isArray(after)?after:[];
 const same=(left,right)=>JSON.stringify(left)===JSON.stringify(right);
 const chaos=item=>['Bug','Glitch','Receptáculo de Bug','Receptáculo de Glitch'].includes(item?.name);
 const fixedFields=item=>{const copy={...item};delete copy.equipped;delete copy.slot;return copy};
 if(current.length<previous.length){
  if(current.length!==previous.length-1)return false;
  const matchingIndexes=new Set(),removed=[];
  for(const item of previous){const index=current.findIndex((candidate,i)=>!matchingIndexes.has(i)&&same(fixedFields(item),fixedFields(candidate)));if(index<0)removed.push(item);else matchingIndexes.add(index)}
  if(removed.length!==1||matchingIndexes.size!==current.length)return false;
  const item=removed[0],effects=item.effects?.length?item.effects:[{targetType:item.targetType,bonus:item.bonus}];
  if(!consume||chaos(item))return true;
  return Boolean(consume&&item.equipped&&(['Quest','Receptáculo de Quest'].includes(item.name)||effects.some(effect=>['god','skillPoints','questProgress','godChoice','maternalPassive'].includes(effect.targetType)&&Number(effect.bonus)>0)));
 }
 if(previous.some((item,index)=>!same(fixedFields(item),fixedFields(current[index]||{}))))return false;
 const models=[...(catalog?.builtinGroups||[]).flatMap(group=>group.items||[]),...(catalog?.items||[])];
 for(const item of current.slice(previous.length)){
  if(item.equipped&&!chaos(item)||item.containerType==='custom')return false;
  const matched=models.some(model=>{
   const name=String(model.name||'');
   return [name,`Receptáculo de ${name}`].includes(item.name)&&same(item.effects,model.effects);
  });
  const specials={Perícia:{skillPoints:[2,4,7]},Bug:{flavor:[0]},'Deuses?':{godChoice:[1,5,7,10]},'Deuses!':{flavor:[0]},Quest:{questProgress:[2,3,5,7,8,10]},'Amizade!':{flavor:[0]},Visão:{skill:[1,3,7]},Olfato:{skill:[1]},Audição:{skill:[7,10]},'Pet!':{flavor:[0]},'Pets!':{flavor:[0]},'Bônus!':{flavor:[0]},Ativa:{flavor:[0]},Passiva:{maternalPassive:[1]},Glitch:{flavor:[0]}};
  const name=String(item.name||'').replace(/^Receptáculo de /,''),effect=item.effects?.[0],special= item.effects?.length===1&&specials[name]?.[effect?.targetType]?.includes(Number(effect?.bonus));
  if(!matched&&!special)return false;
 }
 return true;
}
module.exports={playerMaySaveReceptacles};
