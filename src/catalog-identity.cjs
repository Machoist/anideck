// Independent public catalog proof for a bounded provider-name/format discrepancy.
'use strict';
const {titleKey,formatKey}=require('./provider-title-match');
const cache=new Map(),BASE='https://kitsu.io/api/edge',numeric=v=>/^[1-9][0-9]{0,9}$/.test(String(v||''));
async function load(read,request){
 const id=String(request.catalogKitsuId||'');if(!numeric(id))return false;
 let entry=cache.get(id);
 if(!entry||Date.now()-entry.at>=300000){
  entry={at:Date.now(),promise:null};
  entry.promise=Promise.resolve().then(()=>read(BASE+'/anime/'+id+'?include=mappings')).then(JSON.parse).catch(error=>{if(cache.get(id)===entry)cache.delete(id);throw error;});
  if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(id,entry);
 }
 const response=await entry.promise,row=response?.data,a=row?.attributes||{};
 if(row?.type!=='anime'||String(row.id)!==id){cache.delete(id);return false;}
 const names=[a.canonicalTitle,...Object.values(a.titles||{})].filter(Boolean),requested=[request.title,...(request.titleAliases||[])].filter(Boolean);
 if(!names.some(n=>requested.some(t=>titleKey(n)===titleKey(t)))||Number(a.episodeCount)!==request.episodeCount||Number(String(a.startDate||'').slice(0,4))!==Number(request.catalogYear)||!formatKey(a.subtype)||formatKey(a.subtype)!==formatKey(request.mediaFormat))return false;
 if(request.catalogAniListId){
  if(!numeric(request.catalogAniListId))return false;
  const refs=new Set((row.relationships?.mappings?.data||[]).map(x=>String(x.id)));
  const ids=[...new Set((response.included||[]).filter(x=>x.type==='mappings'&&refs.has(String(x.id))&&x.attributes?.externalSite==='anilist/anime').map(x=>String(x.attributes.externalId)))];
  if(ids.length!==1||ids[0]!==String(request.catalogAniListId))return false;
 }
 return true;
}
module.exports={load,cache};
