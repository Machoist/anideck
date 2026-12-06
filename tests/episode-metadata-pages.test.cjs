const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function fixture(){return vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/api.js'),'utf8')+';Kitsu',{window:{},URLSearchParams,console,Map,Set});}
function row(number){return {attributes:{number,canonicalTitle:'Episode '+number,thumbnail:{original:'still-'+number}}};}
test('one failed metadata page preserves other pages and only the failed page is fetched on retry',async()=>{
 const kitsu=fixture(),calls=new Map();let recover=false;
 kitsu.call=async url=>{const offset=Number(new URL(url,'https://fixture.test').searchParams.get('page[offset]'));calls.set(offset,(calls.get(offset)||0)+1);if(offset===20&&!recover)throw Error('Temporary outage');return {data:[row(offset+1)]};};
 const first=await kitsu.episodes('12',40,0);assert.deepEqual(Array.from(first,x=>x.number),[1]);assert.equal(first.partial,true);assert.equal(kitsu.epCache.size,0);
 recover=true;const second=await kitsu.episodes('12',40,0);assert.deepEqual(Array.from(second,x=>x.number),[1,21]);assert(!second.partial);assert.equal(calls.get(0),1);assert.equal(calls.get(20),2);
 await kitsu.episodes('12',40,0);assert.equal(calls.get(20),2);
});
test('metadata-page failures never become a cached empty success',async()=>{
 const kitsu=fixture();let ready=false,calls=0;kitsu.call=async()=>{calls++;if(!ready)throw Error('Offline');return {data:[row(51)]};};
 await assert.rejects(kitsu.episodes('12',20,50),/Offline/);assert.equal(kitsu.epCache.size,0);
 ready=true;assert.equal((await kitsu.episodes('12',20,50))[0].thumb,'still-51');assert.equal(calls,2);
});
test('malformed page data is retried while successful pages remain available',async()=>{
 const kitsu=fixture();let ready=false;kitsu.call=async url=>{const offset=Number(new URL(url,'https://fixture.test').searchParams.get('page[offset]'));return offset===20&&!ready?{error:'upstream failure'}:{data:[row(offset+1)]};};
 const partial=await kitsu.episodes('12',40,0);assert.equal(partial.partial,true);assert.deepEqual(Array.from(partial,x=>x.number),[1]);
 ready=true;assert.deepEqual(Array.from(await kitsu.episodes('12',40,0),x=>x.number),[1,21]);
});
test('malformed records cannot poison the successful-page cache',async()=>{
 const kitsu=fixture();let ready=false,calls=0;kitsu.call=async()=>{calls++;return {data:ready?[row(1)]:[null]};};
 await assert.rejects(kitsu.episodes('12',20,0),/metadata unavailable/);assert.equal(kitsu.episodePageCache.size,0);
 ready=true;assert.equal((await kitsu.episodes('12',20,0))[0].number,1);assert.equal(calls,2);
});
test('concurrent overlapping ranges share successful in-flight pages and preserve title identity',async()=>{
 const kitsu=fixture(),calls=[];let release;const gate=new Promise(resolve=>release=resolve);
 kitsu.call=async url=>{calls.push(url);await gate;return {data:[row(1)]};};
 const first=kitsu.episodes('12',40,0),second=kitsu.episodes('12',20,0),other=kitsu.episodes('13',20,0);await new Promise(setImmediate);release();await Promise.all([first,second,other]);
 assert.equal(calls.filter(url=>url.startsWith('/edge/anime/12/')).length,2);assert.equal(calls.filter(url=>url.startsWith('/edge/anime/13/')).length,1);
});
test('the mounted episode list keeps successful details and fills a failed page on its single retry',async()=>{
 const kitsu=fixture(),app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');let recover=false,retry,scheduled=0;
 kitsu.call=async url=>{const offset=Number(new URL(url,'https://fixture.test').searchParams.get('page[offset]'));if(offset===20&&!recover)throw Error('Busy');const value=row(offset+1);value.attributes.canonicalTitle='Recovered story '+(offset+1);return {data:[value]};};
 const rows=[1,21].map(number=>{const title={textContent:'Episode '+number},meta={textContent:''};return {dataset:{num:String(number)},isConnected:true,title,querySelector:selector=>selector==='.ep-title'?title:meta};});
 const ctx={Kitsu:kitsu,AniZip:{episodeMapping:async()=>({episodes:{}})},App:{showAl:{},stale:()=>false},document:{querySelectorAll:()=>rows},$:selector=>selector==='#title-story'?{dataset:{storyReady:'true'}}:selector==='.detail-hero .hero-bg-img.on'||selector==='.detail-hero .hero-logo'?{}:null,checkRemoteEpisodes(){},setEpisodeThumb(){},retryEpisodeMetadata:(_rows,_rid,callback)=>{scheduled++;retry=callback;},Map};
 const start=app.indexOf('  async animeAfter('),end=app.indexOf('  async schedule()',start),after=vm.runInNewContext('({'+app.slice(start,end)+'}).animeAfter',ctx);
 await after({id:'12'},1,{retainedTitle:true});assert.equal(rows[0].title.textContent,'Recovered story 1');assert.equal(rows[1].title.textContent,'Episode 21');assert.equal(rows.length,2);assert.equal(scheduled,1);
 recover=true;await retry();assert.equal(rows[0].title.textContent,'Recovered story 1');assert.equal(rows[1].title.textContent,'Recovered story 21');assert.equal(rows.length,2);assert.equal(scheduled,1);
});
