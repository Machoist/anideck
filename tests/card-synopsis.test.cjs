const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function fixture(){let ani=0,kitsu=0;const ctx={setTimeout,clearTimeout,window:{addEventListener(){}},document:{readyState:'loading',addEventListener(){}},AniList:{details:async()=>{ani++;return {synopsis:'A <b>story</b> &amp; a journey. (Source: Example)',format:'TV',year:'2026',episodes:12}}},Kitsu:{animeFull:async()=>{kitsu++;return {synopsis:'Another story',subtype:'TV'}}}};const api=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/synopsis.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'../src/card-synopsis.js'),'utf8')+'\nCardSynopsis',ctx);return {api,ctx,get counts(){return [ani,kitsu]}};}
test('poster synopsis reads public metadata only, shares in-flight reads and caches them',async()=>{const f=fixture();const [a,b]=await Promise.all([f.api.metadata('al:1'),f.api.metadata('al:1')]);assert.equal(a.text,'A story & a journey.');assert.equal(a.meta,'TV · 2026 · 12 eps');assert.equal(b.text,a.text);await f.api.metadata('al:1');assert.deepEqual(f.counts,[1,0]);assert.equal((await f.api.metadata('123')).text,'Another story');assert.deepEqual(f.counts,[1,1]);});
test('a catalog failure produces a safe empty synopsis result without opening a title',async()=>{const f=fixture();f.ctx.AniList.details=async()=>{throw Error('offline')};assert.equal(await f.api.metadata('al:2'),null);assert.equal(f.api.text('<p>Text<br>more</p> &quot;quoted&quot;'),'Text more "quoted"');});

function posterFixture(){const f=fixture();let story;const poster={querySelector:()=>story,appendChild:node=>story=node};const card={isConnected:true,dataset:{id:'al:1'},querySelector:selector=>selector==='.poster'?poster:story,classList:{add(){}}};f.ctx.App={renderId:1,stale:id=>id!==1};f.ctx.esc=x=>x;f.ctx.document.createElement=()=>({innerHTML:'',setAttribute(){}});return {...f,card,get story(){return story}};}
test('a first hover displays its loading state immediately and fills the story when metadata arrives without re-entry',async()=>{const f=posterFixture();let finish,calls=0;f.ctx.AniList.details=()=>{calls++;return new Promise(resolve=>finish=resolve)};f.api.activeCard=f.card;const first=f.api.show(f.card);assert(f.story.innerHTML.includes('Loading story'));finish({synopsis:'Ready during the first hover',format:'TV'});await first;assert(f.story.innerHTML.includes('Ready during the first hover'));assert.equal(calls,1);});
test('synopsis already provided by a card is painted synchronously on the first focus',async()=>{const f=posterFixture();f.card.dataset.synopsis='Already available';f.ctx.AniList.details=async()=>{throw Error('Should not fetch')};const events={};f.ctx.document.getElementById=()=>null;f.ctx.document.addEventListener=(type,fn)=>events[type]=fn;f.api.bind();events.pointerover({pointerType:'mouse',target:{closest:()=>f.card}});assert(f.story.innerHTML.includes('Already available'));});
test('visible-poster preparation is capped at six reads per page',async()=>{const f=fixture();let intersect,mutation,calls=0;const cards=Array.from({length:10},(_,i)=>({dataset:{id:'al:'+(i+1)},isConnected:true,querySelector:()=>({})}));f.ctx.App={renderId:1};f.ctx.document.getElementById=()=>({querySelectorAll:()=>cards});f.ctx.IntersectionObserver=class{constructor(fn){intersect=fn}observe(){}unobserve(){}disconnect(){}};f.ctx.MutationObserver=class{constructor(fn){mutation=fn}observe(){}};f.ctx.requestAnimationFrame=fn=>fn();f.api.metadata=async()=>{calls++;return {text:'Prepared'}};f.api.warmVisible();intersect(cards.map(target=>({target,isIntersecting:true})));await new Promise(setImmediate);assert.equal(calls,6);intersect(cards.map(target=>({target,isIntersecting:true})));await new Promise(setImmediate);assert.equal(calls,6);f.ctx.App.renderId=2;mutation();intersect(cards.map(target=>({target,isIntersecting:true})));await new Promise(setImmediate);assert.equal(calls,12);});

test('a failed AniList read still resolves only the exactly mapped Kitsu title',async()=>{
 const f=fixture();f.ctx.AniList.details=async()=>{throw Error('429');};f.ctx.AniList.kitsuIdFor=async(id,mal)=>{assert.equal(id,42);assert.equal(mal,'72');return '123';};f.ctx.Kitsu.animeFull=async id=>{assert.equal(id,'123');return {synopsis:'The mapped season has its own story.',subtype:'ONA'};};
 const result=await f.api.metadata('al:42',{mal:'72'});assert.equal(result.text,'The mapped season has its own story.');assert.equal(result.meta,'ONA');
});
test('Kitsu category-detail failure can use the basic record without losing the synopsis',async()=>{
 const f=fixture();f.ctx.Kitsu.animeFull=async()=>{throw Error('categories unavailable');};f.ctx.Kitsu.anime=async id=>{assert.equal(id,'123');return {synopsis:'A story in the basic record.',subtype:'TV'};};assert.equal((await f.api.metadata('123')).text,'A story in the basic record.');
});
test('empty or relationship-only metadata expires quickly rather than staying cached for thirty minutes',async()=>{
 for(const text of ['', 'Second season of Example.']){const f=fixture();f.ctx.AniList.details=async()=>({id:42,synopsis:text});await f.api.metadata('al:42');f.api.cache.get('al:42').at=Date.now()-3000;f.ctx.AniList.details=async()=>({id:42,synopsis:'A freshly available plot.'});assert.equal((await f.api.metadata('al:42')).text,'A freshly available plot.');}
});
test('same-season fallback can recover a story even when both primary catalog records fail',async()=>{
 const f=fixture();f.ctx.AniList.details=async()=>{throw Error('offline');};f.ctx.AniZip={get:async id=>{assert.equal(id,'42');return {malId:72};}};f.ctx.http=async url=>{assert.equal(url,'https://api.tenrai.org/v1/anime/72');return {data:{mal_id:72,synopsis:'An exact-ID fallback story.'}};};f.ctx.setTimeout=setTimeout;f.ctx.clearTimeout=clearTimeout;
 assert.equal((await f.api.metadata('al:42')).text,'An exact-ID fallback story.');
});

test('a stalled primary catalog cannot block an exact mapped synopsis', {timeout:1000}, async()=>{
 const f=fixture();f.api.readDeadline=10;let releasePrimary;f.ctx.AniList.details=()=>new Promise(resolve=>releasePrimary=resolve);
 f.ctx.AniList.kitsuIdFor=async(id,mal)=>{assert.equal(id,42);assert.equal(mal,'72');return '123';};
 f.ctx.Kitsu.animeFull=async id=>{assert.equal(id,'123');return {synopsis:'The exact season story arrives from the alternate catalog.'};};
 const result=await f.api.metadata('al:42',{mal:'72'});assert.match(result.text,/exact season story/);assert.equal(f.api.pending.size,0);
 releasePrimary({synopsis:'A delayed response after the fallback is visible.'});await new Promise(setImmediate);
 assert.equal((await f.api.metadata('al:42')).text,result.text);
});

test('stalled full Kitsu details can fall back to the same basic Kitsu record', {timeout:1000}, async()=>{
 const f=fixture();f.api.readDeadline=10;f.ctx.Kitsu.animeFull=()=>new Promise(()=>{});
 f.ctx.Kitsu.anime=async id=>{assert.equal(id,'123');return {synopsis:'Basic record story.',subtype:'TV'};};
 assert.equal((await f.api.metadata('123')).text,'Basic record story.');assert.equal(f.api.pending.size,0);
});

test('stalled mapping and synopsis providers settle the hover with a retry action', {timeout:1000}, async()=>{
 const f=posterFixture();f.api.readDeadline=10;f.api.fallbackDeadline=10;
 f.ctx.AniList.details=()=>new Promise(()=>{});f.ctx.AniList.kitsuIdFor=()=>new Promise(()=>{});f.ctx.AniZip={get:()=>new Promise(()=>{})};
 f.api.activeCard=f.card;await f.api.show(f.card);
 assert(f.story.innerHTML.includes('Try again'));assert(!f.story.innerHTML.includes('Loading story'));assert.equal(f.api.pending.size,0);
});
