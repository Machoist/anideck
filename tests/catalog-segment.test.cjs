const {test}=require('node:test'),assert=require('node:assert/strict'),api=require('../src/anikoto'),segments=require('../src/catalog-segment.cjs'),parts=require('../src/catalog-parts.cjs');
const title='Generated Adventure Season 3 Part 2',request={catalogOnly:true,seasonNumber:3,mediaFormat:'TV',catalogYear:2019,episodeCount:10,catalogKitsuId:'20',catalogAniListId:'30'};
function fixture(options={}){
 api.cache.clear();segments.cache.clear();parts.cache.clear();const calls=[],url=api.BASE+'/watch/generated-season-three';
 const row=(id,canonicalTitle,count,year)=>({id,type:'anime',attributes:{canonicalTitle,episodeCount:count,startDate:year+'-01-01',subtype:'TV',titles:{}},relationships:{mappings:{data:[{id:'mapping-'+id}]}}});
 const read=async address=>{
  calls.push(address);const u=new URL(address);
  if(u.pathname==='/filter')return `<div class="inner"><div class="ani poster"><i class="right">TV</i></div><a href="${url}" title="Generated Adventure Season 3">Generated Adventure Season 3</a></div>`;
  if(u.pathname==='/api/edge/anime/20')return JSON.stringify({data:row('20',title,options.currentCount??10,2019),included:[{id:'mapping-20',type:'mappings',attributes:{externalSite:'anilist/anime',externalId:options.al??'30'}}]});
  if(u.pathname==='/api/edge/anime/20/media-relationships')return JSON.stringify({data:(options.edges??['10']).map(id=>({attributes:{role:'prequel'},relationships:{destination:{data:{type:'anime',id}}}}))});
  if(u.pathname==='/api/edge/anime/10')return JSON.stringify({data:row('10',options.previousName||'Generated Adventure Season 3',options.previousCount??12,2018)});
  if(address===url)return `<div class="watch-wrap" data-id="100" data-url="${url}"><div class="info"><h1 class="title">Generated Adventure Season 3</h1><div class="bmeta"><div class="meta"><div>Type: <span>TV</span></div><div>Premiered: <span>${options.providerYear??2018}</span></div><div>Episodes: <span>${options.providerCount??22}</span></div></div></div></div></div>`;
  if(u.pathname==='/ajax/episode/list/100')return JSON.stringify({status:200,result:(options.numbers||[1,12,13,15,22]).map(n=>`<a data-num="${n}" data-id="${100+n}" data-ids="opaque${n}" data-sub="1" data-dub="${n===15?1:0}"></a>`).join('')});
  if(u.pathname==='/ajax/server/list'){assert.equal(u.searchParams.get('servers'),'opaque15');return JSON.stringify({status:200,result:'<div data-type="dub"><li data-ep-id="115" data-link-id="dub15"></li></div>'});}
  if(u.pathname==='/ajax/server')return JSON.stringify({status:200,result:{url:'https://example.org/generated-embed'}});
  throw Error('Unexpected '+address);
 };return {read,calls};
}
test('verified prequel counts map only the later part of a combined listing, preserving gaps and audio',async()=>{
 const f=fixture();assert.deepEqual(await api.metadata(f.read,title,1,'sub',request),{episodes:[1,3,10]});assert.deepEqual(await api.metadata(f.read,title,1,'dub',request),{episodes:[3]});
 assert(!f.calls.some(x=>x.includes('/server')));assert.deepEqual(await api.metadata(f.read,title,3,'dub',{...request,catalogOnly:false}),['https://example.org/generated-embed']);
});
test('combined-part mapping rejects unverified identities, ambiguous/cyclic links and inconsistent totals',async()=>{
 for(const options of [{al:'99'},{currentCount:11},{edges:['10','11']},{edges:['20']},{edges:[]},{previousName:'Another Season 3'},{previousCount:13},{providerCount:23},{providerYear:2017}]){
  const f=fixture(options);assert.deepEqual(await api.metadata(f.read,title,1,'sub',request),{episodes:[]},JSON.stringify(options));assert(!f.calls.some(x=>x.includes('/episode/list/')));
 }
 const f=fixture({numbers:[13,23]});await assert.rejects(api.metadata(f.read,title,1,'sub',request),/boundaries/);
});
test('combined-part catalog proof is required and failed reads remain retryable',async()=>{
 for(const patch of [{catalogKitsuId:null},{catalogAniListId:'bad'},{catalogYear:2020}]){const f=fixture();assert.equal(await segments.load(f.read,{...request,title,...patch}),null);}
 const withoutAniList=fixture();assert.equal((await segments.load(withoutAniList.read,{...request,title,catalogAniListId:null})).offset,12);
 const f=fixture();await assert.rejects(segments.load(async()=>{throw Error('Offline');},{...request,title}),/Offline/);assert.equal(segments.cache.size,0);assert.equal((await segments.load(f.read,{...request,title})).offset,12);
});
