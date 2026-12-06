'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),catalog=require('../src/catalog-identity.cjs');
const request={catalogKitsuId:123,catalogAniListId:456,title:'Generated Ocean Adventure',episodeCount:12,catalogYear:2022,mediaFormat:'TV'};
function response(){return {data:{type:'anime',id:'123',attributes:{canonicalTitle:request.title,episodeCount:12,startDate:'2022-01-01',subtype:'TV'},relationships:{mappings:{data:[{id:'m'}]}}},included:[{type:'mappings',id:'m',attributes:{externalSite:'anilist/anime',externalId:'456'}}]};}
test('catalog proof reads only the exact public ID and checks linked mapping evidence',async()=>{
 catalog.cache.clear();const calls=[],read=async url=>{calls.push(url);return JSON.stringify(response());};
 assert.equal(await catalog.load(read,request),true);
 assert.deepEqual(calls,['https://kitsu.io/api/edge/anime/123?include=mappings']);
 for(const patch of [{title:'Another Adventure'},{episodeCount:24},{catalogYear:2021},{mediaFormat:'ONA'},{catalogAniListId:789}])assert.equal(await catalog.load(read,{...request,...patch}),false,JSON.stringify(patch));
 assert.equal(calls.length,1,'cached data must be reevaluated against each request');
});
test('malformed identity, unlinked mappings and conflicting mappings cannot establish proof',async()=>{
 const mutations=[r=>r.data.id='124',r=>r.data.type='manga',r=>r.included[0].id='unlinked',r=>r.included[0].attributes.externalSite='myanimelist/anime',r=>{r.data.relationships.mappings.data.push({id:'n'});r.included.push({type:'mappings',id:'n',attributes:{externalSite:'anilist/anime',externalId:'789'}});}];
 for(const mutate of mutations){catalog.cache.clear();const row=response();mutate(row);assert.equal(await catalog.load(async()=>JSON.stringify(row),request),false);}
});
test('concurrent proof reads share work and transient/invalid JSON failures allow retry',async()=>{
 catalog.cache.clear();let calls=0;const read=async()=>{calls++;return JSON.stringify(response());};
 assert.deepEqual(await Promise.all([catalog.load(read,request),catalog.load(read,request)]),[true,true]);assert.equal(calls,1);
 for(const failure of [()=>{throw Error('offline');},()=>'{']){catalog.cache.clear();await assert.rejects(catalog.load(async()=>failure(),request));assert.equal(catalog.cache.size,0);assert.equal(await catalog.load(read,request),true);}
});
test('invalid catalog IDs never form requests, and expired public data is refreshed',async()=>{
 catalog.cache.clear();let calls=0;const read=async()=>{calls++;return JSON.stringify(response());};
 for(const id of ['',0,'../123','123?token=x'])assert.equal(await catalog.load(read,{...request,catalogKitsuId:id}),false);
 assert.equal(calls,0);assert.equal(await catalog.load(read,request),true);catalog.cache.get('123').at=0;
 assert.equal(await catalog.load(read,request),true);assert.equal(calls,2);
});
