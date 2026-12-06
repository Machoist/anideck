'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('src/app.js','utf8'),start=source.indexOf('  async animeAfter('),end=source.indexOf('  async schedule()',start);
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
function fixture(){
 const full=deferred(),zip=deferred(),first=deferred(),reads=[],rows=[1,21].map(number=>{const nodes={'.ep-title':{textContent:''},'.ep-meta':{textContent:''},'.ep-overview':{textContent:'',classList:{remove(){}}}};return {dataset:{num:String(number)},isConnected:true,querySelector:s=>nodes[s],nodes,remove(){this.isConnected=false;}};});
 const offsets=[],App={showAl:{},stale:()=>false},Kitsu={episodes:(_id,count,from)=>{reads.push(count);offsets.push(from);return rows.length>1&&count<=20?first.promise:full.promise;}},context={App,Kitsu,AniZip:{episodeMapping:()=>zip.promise},document:{querySelectorAll:()=>rows},$:s=>['#title-story','.detail-hero .hero-bg-img.on','.detail-hero .hero-logo'].includes(s)?{dataset:{storyReady:'true'}}:null,checkRemoteEpisodes(){},setEpisodeThumb(){},retryEpisodeMetadata(){},SOURCE_NOTE:/\(Source:.*?\)/g,Date,console};
 const Views=vm.runInNewContext('({'+source.slice(start,end)+'})',context);
 return {App,full,first,zip,rows,reads,offsets,run:()=>Views.animeAfter({id:'12'},1,{retainedTitle:true})};
}
test('first-page metadata appears while later pages and optional artwork are still pending',async()=>{
 const f=fixture(),job=f.run();f.first.resolve([{number:1,title:'First story',thumb:'first-still'}]);await new Promise(setImmediate);
 assert.equal(f.rows[0].nodes['.ep-title'].textContent,'First story');assert.equal(f.rows[1].nodes['.ep-title'].textContent,'');
 f.full.resolve([{number:1,title:'First story'},{number:21,title:'Later story'}]);f.zip.resolve(null);await job;assert.equal(f.rows[1].nodes['.ep-title'].textContent,'Later story');
});
test('late first-page completion cannot replace the complete range or repaint a departed title',async()=>{
 const f=fixture(),job=f.run();f.full.resolve([{number:1,title:'Complete first'},{number:21,title:'Complete later'}]);await new Promise(setImmediate);f.first.resolve([{number:1,title:'Old first'}]);f.zip.resolve(null);await job;
 assert.equal(f.rows[0].nodes['.ep-title'].textContent,'Complete first');assert.equal(f.rows[1].nodes['.ep-title'].textContent,'Complete later');
 const gone=fixture(),pending=gone.run();gone.App.stale=()=>true;gone.first.resolve([{number:1,title:'Departed title'}]);gone.full.resolve([]);gone.zip.resolve(null);await pending;assert.equal(gone.rows[0].nodes['.ep-title'].textContent,'');
});
test('one-page lists do not request a second metadata preview',async()=>{
 const f=fixture();f.rows.pop();const job=f.run();f.full.resolve([{number:1,title:'Only story'}]);f.zip.resolve(null);await job;assert.deepEqual(f.reads,[1]);
});
test('newest-first lists prepare the page containing their first displayed episode',async()=>{
 const f=fixture();f.rows.reverse();const job=f.run();f.first.resolve([{number:21,title:'Newest story'}]);await new Promise(setImmediate);
 assert.deepEqual(f.offsets,[0,20]);assert.equal(f.rows[0].nodes['.ep-title'].textContent,'Newest story');
 f.full.resolve([{number:1,title:'Oldest story'},{number:21,title:'Newest story'}]);f.zip.resolve(null);await job;assert.equal(f.rows[1].nodes['.ep-title'].textContent,'Oldest story');
});

test('episode details keep source-listed rows mounted even with future air dates',async()=>{
 const f=fixture(),job=f.run(),future=new Date(Date.now()+86400000).toISOString();
 f.first.resolve([{number:1,title:'Listed early',airdate:future}]);
 f.full.resolve([{number:1,title:'Listed early',airdate:future},{number:21,title:'Also listed'}]);
 f.zip.resolve({episodes:{21:{airDate:future}}});
 await job;
 assert(f.rows.every(row=>row.isConnected));
 assert.equal(f.rows[0].nodes['.ep-title'].textContent,'Listed early');
});
