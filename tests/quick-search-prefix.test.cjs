'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(){return vm.runInNewContext(fs.readFileSync('src/api.js','utf8')+';({Kitsu,AniList})',{window:{native:{get:async()=>({}),set:async()=>{}}},URLSearchParams,Map,Set,Date,console,setTimeout,clearTimeout});}
const anime=(id,title,titles=[title])=>({id:String(id),title,titles});
test('missing displayed prefixes use one bounded candidate read and rank exact identities first',async()=>{
 const {Kitsu}=fixture(),calls=[];Kitsu.searchWithGenres=async(q,limit,options)=>{calls.push({q,limit,sort:options?.sort});return options?.sort?[anime(1555,'Naruto: Shippuden'),anime(11,'Naruto'),anime(8026,'Barakamon')]:[anime(41240,'Bloom Into You',['Yagate Kimi ni Naru']),anime(743,'Shadow Star Narutaru',['Narutaru'])];};
 const rows=await Kitsu.quickSearch('naru',8);assert.equal(rows[0].id,'1555');assert.equal(rows[1].id,'11');assert(!rows.some(row=>row.id==='8026'));assert.deepEqual(calls,[{q:'naru',limit:8,sort:undefined},{q:'naru',limit:20,sort:'popularityRank'}]);
});
test('useful prefixes need no supplementary request and exact title outranks its sequel',async()=>{
 const {Kitsu}=fixture();let reads=0;Kitsu.searchWithGenres=async()=>{reads++;return [anime(1555,'Naruto: Shippuden'),anime(11,'Naruto')];};
 const rows=await Kitsu.quickSearch('naruto',8);assert.equal(rows[0].id,'11');assert.equal(reads,1);
});
test('candidate failure preserves the verified primary results; cooldown never repeats a provider request',async()=>{
 const {Kitsu}=fixture();let reads=0;Kitsu.searchWithGenres=async(q,limit,options)=>{reads++;if(options)throw Error('offline');return [anime(1,'Other result')];};assert.equal((await Kitsu.quickSearch('naru'))[0].id,'1');assert.equal(reads,2);
 reads=0;Kitsu.searchWithGenres=async()=>{reads++;throw Object.assign(Error('busy'),{status:429});};Kitsu.search=async()=>{throw Error('Duplicate lookup');};await assert.rejects(()=>Kitsu.quickSearch('naru'),error=>error.status===429);assert.equal(reads,1);
});
test('short or non-Latin prefixes do not trigger broad candidate work, and IDs are deduplicated',async()=>{
 const {Kitsu}=fixture();let reads=0;Kitsu.searchWithGenres=async(q,limit,options)=>{reads++;return options?[anime(1,'Naruto'),anime(1,'Naruto')]:[anime(2,'Other result')];};
 await Kitsu.quickSearch('na');await Kitsu.quickSearch('ナルト');assert.equal(reads,2);assert.equal((await Kitsu.quickSearch('naru')).filter(row=>row.id==='1').length,1);
});
test('supplementary candidates pass the existing exact anime eligibility gate',async()=>{
 const {Kitsu,AniList}=fixture();
 const row=(id,title,subtype='TV',mapped=true)=>({id:String(id),attributes:{canonicalTitle:title,titles:{en:title},subtype},relationships:{mappings:{data:mapped?[{type:'mappings',id:'m'+id}]:[]}}});
 Kitsu.call=async route=>{
  const supplemental=new URLSearchParams(route.split('?')[1]).get('sort')==='popularityRank';
  return {data:supplemental?[row(11,'Naruto'),row(99,'Naruto live action','TV',false),row(100,'Naruto music','music')]:[row(1,'Other result')],included:[{id:'m1',type:'mappings',attributes:{externalSite:'anilist/anime',externalId:'1'}},{id:'m11',type:'mappings',attributes:{externalSite:'anilist/anime',externalId:'20'}}]};
 };
 AniList.gql=async()=>({byId:{media:[{id:1,type:'ANIME',format:'TV'},{id:20,type:'ANIME',format:'TV'}]}});
 const rows=await Kitsu.quickSearch('naru');assert.equal(rows[0].id,'11');assert(!rows.some(row=>['99','100'].includes(row.id)));
});
