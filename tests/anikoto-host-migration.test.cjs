const {test}=require('node:test'),assert=require('node:assert/strict'),api=require('../src/anikoto');
const current='https://anikototv.bz',legacy='https://anikototv.to';

test('approved Anikoto host migration keeps absolute search links and canonical title identity',()=>{
 const rows=api.titles(`<a href="${current}/watch/fixture/ep-1" data-jp="Fixture 2nd Season">Fixture Season 2</a><a href="${legacy}/watch/fixture/ep-2">Fixture Season 2</a>`);
 assert.equal(rows.length,1);assert.equal(new URL(rows[0].url).origin,current);
 assert.equal(api.titleIdentity(legacy+'/watch/fixture/ep-2'),current+'/watch/fixture');
 assert.equal(api.pageId(`<div class="watch-wrap" data-id="22" data-url="${current}/watch/fixture"></div>`,legacy+'/watch/fixture/ep-1'),'22');
 for(const url of ['http://anikototv.bz/watch/fixture','https://anikototv.bz.evil.test/watch/fixture','https://evil.test/watch/fixture','https://user:pass@anikototv.bz/watch/fixture',current+'/filter',current+':444/watch/fixture'])assert.throws(()=>api.titleIdentity(url),/Unexpected Anikoto/);
});

test('episode catalog reads use the current host and preserve actual sub/dub availability after migration',async()=>{
 api.cache.clear();const calls=[],read=async url=>{
  calls.push(url);const u=new URL(url);assert.equal(u.origin,current);
  if(u.pathname==='/filter')return `<a href="${current}/watch/fixture/ep-1">Fixture Season 2</a>`;
  if(u.pathname==='/watch/fixture/ep-1')return `<div class="watch-wrap" data-id="22" data-url="${legacy}/watch/fixture"></div>`;
  if(u.pathname==='/ajax/episode/list/22')return JSON.stringify({status:200,result:'<a data-id="101" data-num="1" data-ids="subdub" data-sub="1" data-dub="1"></a><a data-id="102" data-num="2" data-ids="sub" data-sub="1" data-dub="0"></a>'});
  throw Error('Unexpected public catalog read');
 };
 const request={catalogOnly:true,seasonNumber:2,mediaFormat:'TV'};
 assert.deepEqual(await api.metadata(read,'Fixture Season 2',1,'sub',request),{episodes:[1,2]});
 assert.deepEqual(await api.metadata(read,'Fixture Season 2',1,'dub',request),{episodes:[1]});assert.equal(calls.length,3);
});
