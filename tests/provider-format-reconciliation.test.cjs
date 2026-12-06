const {test}=require('node:test'),assert=require('node:assert/strict'),api=require('../src/anikoto'),matching=require('../src/provider-title-match'),catalog=require('../src/catalog-identity.cjs');
const title='Generated Adventure: Ocean Arc Part 2',provider='Generated Adventure Part 6: Ocean Arc Part 2',request={catalogOnly:true,seasonNumber:1,mediaFormat:'TV',episodeCount:12,catalogYear:2022,catalogKitsuId:'123',catalogAniListId:'456',titleAliases:['Generated Bouken: Ocean Arc Part 2']};
function fixture({format='ONA',year=2022,count=12,name=provider,duplicate=false}={}){
 api.cache.clear();catalog.cache.clear();const calls=[],url=api.BASE+'/watch/generated-ocean-two';
 const row=(href)=>`<div class="inner"><div class="ani poster"><i class="right">${format}</i></div><a href="${href}" title="${name}">${name}</a></div>`;
 const read=async address=>{calls.push(address);if(address.includes('/api/edge/anime/123'))return JSON.stringify({data:{type:'anime',id:'123',attributes:{canonicalTitle:title,episodeCount:12,startDate:'2022-01-01',subtype:'TV'},relationships:{mappings:{data:[{id:'m'}]}}},included:[{id:'m',type:'mappings',attributes:{externalSite:'anilist/anime',externalId:'456'}}]});if(address.includes('/filter?'))return row(url)+(duplicate?row(url+'-duplicate'):'');if(address.startsWith(url))return `<div class="watch-wrap" data-id="400" data-url="${address}"><div class="info"><h1 class="title">${name}</h1><div class="bmeta"><div class="meta"><div>Type: <span>${format}</span></div><div>Premiered: <span>${year}</span></div><div>Episodes: <span>${count}</span></div></div></div></div></div>`;if(address.endsWith('/episode/list/400'))return JSON.stringify({status:200,result:[1,3,12].map(n=>`<a data-num="${n}" data-id="${400+n}" data-ids="opaque" data-sub="1" data-dub="${n===3?1:0}"></a>`).join('')});throw Error('Unexpected catalog read');};return {read,calls};
}
test('serialized-format and numbered-arc differences require verified page identity and preserve real gaps/audio',async()=>{
 const f=fixture();assert.deepEqual(await api.metadata(f.read,title,1,'sub',request),{episodes:[1,3,12]});assert.deepEqual(await api.metadata(f.read,title,1,'dub',request),{episodes:[3]});assert(!f.calls.some(x=>x.includes('/server')));
 assert.equal(matching.chooseTitle([{title:provider,url:api.BASE+'/watch/generated',format:'ONA'}],title,1,[],'TV',12),null,'direct matching must remain strict');
});
test('reconciliation rejects wrong arc/part, year, count, nonserialized formats and missing proof',async()=>{
 for(const options of [{name:'Generated Adventure Part 6: Another Arc Part 2'},{name:'Generated Adventure Part 6: Ocean Arc Part 3'},{year:2021},{count:24},{format:'MOVIE'},{format:'OVA'}]){const f=fixture(options);assert.deepEqual(await api.metadata(f.read,title,1,'sub',request),{episodes:[]},JSON.stringify(options));assert(!f.calls.some(x=>x.includes('/episode/list/')));}
 const f=fixture();assert.deepEqual(await api.metadata(f.read,title,1,'sub',{...request,catalogYear:null}),{episodes:[]});assert(!f.calls.some(x=>x.includes('/episode/list/')));
});
test('multiple independently matching pages remain ambiguous rather than taking the first result',async()=>{const f=fixture({duplicate:true});await assert.rejects(api.metadata(f.read,title,1,'sub',request),/ambiguous/);assert(!f.calls.some(x=>x.includes('/episode/list/')));});

test('an exact primary title with only a TV/ONA classification difference still requires full metadata proof',()=>{
 const row={title,url:api.BASE+'/watch/exact',format:'ONA'},actual={titles:[title],format:'ONA',year:2022,episodes:12};
 assert.equal(matching.identityCandidates([row],title,[],'TV').length,1);
 assert.equal(matching.verifiedIdentity(actual,{...request,title,titleAliases:[]}),false);
 assert.equal(matching.verifiedIdentity(actual,{...request,title,titleAliases:[]},true),true);
 assert.equal(matching.verifiedIdentity({...actual,titles:['A Different Adventure']},{...request,title,titleAliases:[]}),false);
 assert.equal(matching.verifiedIdentity({...actual,year:2020},{...request,title,titleAliases:[]}),false);
});
