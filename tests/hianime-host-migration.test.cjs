'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),api=require('../src/hianime');
const current='https://hianime.fm',legacy='https://hianime.at';
test('HiAnime accepts only its current and prior exact origins and canonicalizes title links',()=>{
 const rows=api.titles(`<a href="${current}/watch/fixture-411" title="Fixture"></a><a href="${legacy}/watch/fixture-411" title="Fixture"></a>`);
 assert.equal(rows.length,2);assert(rows.every(row=>row.url===current+'/watch/fixture-411'));assert.equal(api.chooseTitle(rows,'Fixture',1).id,'411');
 for(const origin of ['https://hianime.fm.evil.test','https://unrelated.test','http://hianime.fm','https://user:pass@hianime.fm',current+':444'])assert.equal(api.titles(`<a href="${origin}/watch/fixture-411" title="Fixture"></a>`).length,0);
});
test('public catalog reads use the current host and retain the selected season and episode numbers',async()=>{
 const calls=[],read=async address=>{calls.push(address);const u=new URL(address);assert.equal(u.origin,current);if(u.pathname==='/browse')return `<a href="${current}/watch/fixture-season-2-411" title="Fixture Season 2"></a>`;assert.equal(u.pathname,'/api/theme/episode/list/411');return JSON.stringify({status:true,html:'<a class="ep-item" data-id="901" data-number="1"></a><a class="ep-item" data-id="903" data-number="3"></a>'});};
 assert.deepEqual(await api.metadata(read,'Fixture Season 2',1,'sub',{seasonNumber:2,episodeCount:3,mediaFormat:'TV',catalogOnly:true}),{episodes:[1,3]});assert.equal(calls.length,2);
});


test('duplicate titles require one independently verified year, format and episode count',async()=>{
 const calls=[];
 let alternateFormat='ONA',missingYear=false;
 const read=async address=>{
  const {pathname}=new URL(address);
  calls.push(pathname);
  if(pathname==='/browse')return '<a href="/watch/generated-411" title="Generated"></a><a href="/watch/generated-412" title="Generated"></a>';
  if(pathname==='/generated-411'||pathname==='/generated-412'){
   const alternate=pathname.endsWith('412');
   const year=alternate&&missingYear?'?':'Feb 1, 2027 to ?';
   return `<div class="anis-content"><div class="anisc-detail"><h2 class="film-name">Generated</h2><div class="film-stats"><div class="tick-eps">7</div><span class="item">${alternate?alternateFormat:'TV'}</span></div></div><div class="anisc-info"><div class="item"><span class="item-head">Aired:</span><span class="name">${year}</span></div></div></div>`;
  }
  assert.equal(pathname,'/api/theme/episode/list/411');
  return JSON.stringify({status:true,html:''});
 };
 const request={catalogOnly:true,catalogYear:2027,episodeCount:7,mediaFormat:'TV'};
 assert.deepEqual(await api.metadata(read,'Generated',1,'sub',request),{episodes:[]});
 assert.deepEqual(calls,['/browse','/generated-411','/generated-412','/api/theme/episode/list/411']);
 for(const incomplete of [false,true]){
  calls.length=0;
  alternateFormat='TV';missingYear=incomplete;
  await assert.rejects(()=>api.metadata(read,'Generated',1,'sub',request),/ambiguous title/);
  assert(!calls.some(value=>value.includes('/episode/list/')));
 }
});
