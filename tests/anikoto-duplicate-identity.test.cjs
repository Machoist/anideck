const {test}=require('node:test'),assert=require('node:assert/strict'),api=require('../src/anikoto');
const title='Generated Adventure: Mountain Training Arc',request={catalogOnly:true,mediaFormat:'TV',catalogYear:2024,episodeCount:8};
function fixture(versions=[{}, {count:'?'}]){
 api.cache.clear();const calls=[];
 const read=async url=>{
  calls.push(url);const u=new URL(url);
  if(u.pathname==='/filter')return versions.map((_,i)=>`<div class="inner"><div class="ani poster"><span class="right">TV</span></div><a href="/watch/version-${i}" title="${title}">${title}</a></div>`).join('');
  if(u.pathname.startsWith('/watch/')){const i=Number(u.pathname.split('-').at(-1)),v=versions[i];if(v.error)throw Error('Page unavailable');return `<div class="watch-wrap" data-id="${100+i}" data-url="${url}"><div class="info"><h1 class="title">${v.title||title}</h1><div class="bmeta"><div class="meta"><div>Type: <span>${v.format||'TV'}</span></div><div>Premiered: <span>${v.year||2024}</span></div><div>Episodes: <span>${v.count??8}</span></div></div></div></div></div>`;}
  if(u.pathname==='/ajax/episode/list/100')return JSON.stringify({status:200,result:'<a data-id="301" data-num="1" data-ids="opaque" data-sub="1" data-dub="1"></a><a data-id="303" data-num="3" data-ids="opaque3" data-sub="1"></a>'});
  throw Error('Unexpected URL '+url);
 };return {read,calls};
}
test('duplicate exact names resolve through one verified season, retaining actual episode/audio gaps',async()=>{
 const f=fixture();assert.deepEqual(await api.metadata(f.read,title,1,'sub',request),{episodes:[1,3]});
 assert.deepEqual(await api.metadata(f.read,title,1,'dub',request),{episodes:[1]});
 assert.equal(f.calls.filter(u=>u.includes('/watch/')).length,2);assert.equal(f.calls.filter(u=>u.includes('/episode/list/')).length,1);
 assert(!f.calls.some(u=>u.includes('/server')));
});
test('duplicate versions are never selected by order, popularity or missing verification',async()=>{
 for(const versions of [[{},{}],[{year:2023},{count:'?'}],[{format:'MOVIE'},{count:'?'}],[{title:'Different Adventure'},{count:'?'}]]){
  const f=fixture(versions);await assert.rejects(api.metadata(f.read,title,1,'sub',request),/ambiguous/);assert(!f.calls.some(u=>u.includes('/episode/list/')));
 }
 for(const patch of [{catalogYear:null},{episodeCount:null},{mediaFormat:null}]){const f=fixture();await assert.rejects(api.metadata(f.read,title,1,'sub',{...request,...patch}),/ambiguous/);assert(!f.calls.some(u=>u.includes('/watch/')));}
});
test('duplicate verification is bounded and propagates unavailable candidate pages',async()=>{
 const many=fixture(Array.from({length:5},()=>({})));await assert.rejects(api.metadata(many.read,title,1,'sub',request),/ambiguous/);assert(!many.calls.some(u=>u.includes('/watch/')));
 const f=fixture([{}, {error:true}]);await assert.rejects(api.metadata(f.read,title,1,'sub',request),/unavailable/);assert(!f.calls.some(u=>u.includes('/episode/list/')));
});
