// Map a later catalog part into a provider's combined listing using explicit prequel edges.
'use strict';
const {titleKey,formatKey}=require('./provider-title-match'),BASE='https://kitsu.io/api/edge',cache=new Map();
const numeric=x=>/^[1-9][0-9]{0,8}$/.test(String(x||''));
const labels=row=>[row.attributes?.canonicalTitle,...Object.values(row.attributes?.titles||{}),...(row.attributes?.abbreviatedTitles||[])].filter(x=>typeof x==='string'&&x.trim());
function part(title){const m=String(title||'').match(/^(.*?)\s+part\s+(\d+)$/i);return m?{base:titleKey(m[1]),number:Number(m[2])}:null;}
async function collect(read,request){
 const wanted=part(request.title),id=String(request.catalogKitsuId||''),al=String(request.catalogAniListId||''),count=Number(request.episodeCount),year=Number(request.catalogYear),format=formatKey(request.mediaFormat);
 if(!wanted||wanted.number<2||wanted.number>4||!numeric(id)||(al&&!numeric(al))||!Number.isInteger(count)||count<1||count>3000||!Number.isInteger(year)||year<1900||year>2200||!['TV','ONA'].includes(format))return null;
 const json=async url=>JSON.parse(await read(url)),rowAt=async value=>{const response=await json(BASE+'/anime/'+value+'?include=mappings'),row=response.data;if(row?.type!=='anime'||String(row.id)!==value)return null;return {row,response};};
 let data=await rowAt(id);if(!data)return null;
 const refs=new Set((data.row.relationships?.mappings?.data||[]).map(x=>String(x.id))),mapped=(data.response.included||[]).filter(x=>x.type==='mappings'&&refs.has(String(x.id))&&x.attributes?.externalSite==='anilist/anime').map(x=>String(x.attributes.externalId));
 if((al&&(mapped.length!==1||mapped[0]!==al))||!labels(data.row).some(x=>titleKey(x)===titleKey(request.title)))return null;
 const valid=row=>{const a=row.attributes||{},n=Number(a.episodeCount),y=Number(String(a.startDate||'').slice(0,4));return formatKey(a.subtype)===format&&Number.isInteger(n)&&n>0&&n<=3000&&y>=1900&&y<=2200;};
 if(!valid(data.row)||Number(data.row.attributes.episodeCount)!==count||Number(String(data.row.attributes.startDate).slice(0,4))!==year)return null;
 let current=data.row,offset=0;const visited=new Set([id]);
 for(let n=wanted.number-1;n>=1;n--){
  const response=await json(BASE+'/anime/'+current.id+'/media-relationships?include=destination&page[limit]=20'),edges=(response.data||[]).filter(x=>x.attributes?.role==='prequel'&&x.relationships?.destination?.data?.type==='anime'),ids=[...new Set(edges.map(x=>String(x.relationships.destination.data.id)))];
  if(ids.length!==1||!numeric(ids[0])||visited.has(ids[0]))return null;visited.add(ids[0]);
  data=await rowAt(ids[0]);if(!data||!valid(data.row))return null;
  const previous=data.row,y=Number(String(previous.attributes.startDate).slice(0,4)),currentYear=Number(String(current.attributes.startDate).slice(0,4));
  if(y>currentYear||currentYear-y>2||!labels(previous).some(x=>{const p=part(x);return p?p.base===wanted.base&&p.number===n:n===1&&titleKey(x)===wanted.base;}))return null;
  offset+=Number(previous.attributes.episodeCount);if(offset+count>3000)return null;current=previous;
 }
 const baseTitles=labels(current).map(x=>x.replace(/\s+part\s+1$/i,''));
 return {offset,count,total:offset+count,year:Number(String(current.attributes.startDate).slice(0,4)),format,baseTitles};
}
async function load(read,request){
 const key=JSON.stringify([request.title,request.catalogKitsuId,request.catalogAniListId,request.catalogYear,request.episodeCount,request.mediaFormat]),old=cache.get(key);if(old&&Date.now()-old.at<300000)return old.promise;
 const entry={at:Date.now(),promise:null};entry.promise=collect(read,request).then(value=>{if(!value)cache.delete(key);return value;},error=>{cache.delete(key);throw error;});if(cache.size>=80)cache.delete(cache.keys().next().value);cache.set(key,entry);return entry.promise;
}
module.exports={load,part,cache};
