'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('src/app.js','utf8'),start=source.indexOf('    // Search bar: typing'),end=source.indexOf("    $('#tb-refresh').onclick",start);
function fixture(search){
 const nodes=new Map(),events={},timers=new Map();let serial=0;
 function node(id){return {id,value:'',hidden:true,innerHTML:'',listeners:{},addEventListener(name,fn){this.listeners[name]=fn;},querySelectorAll(){return [];},focus(){},blur(){}};}
 for(const id of ['tb-q','tb-suggest','tb-search','tb-clear'])nodes.set(id,node(id));
 const app={view:'home',params:{},nav(){throw Error('Unexpected navigation');}};
 vm.runInNewContext('(function(){'+source.slice(start,end)+'}).call(App)',{App:app,$:s=>nodes.get(s.slice(1)),document:{addEventListener:(n,fn)=>events[n]=fn},Kitsu:{quickSearch:search},Trakt:{search:async()=>[]},sfw:x=>x,norm:s=>s.toLowerCase(),esc:s=>String(s??''),icon:()=>'',syncSearchClear(){},setTimeout(fn){const id=++serial;timers.set(id,fn);return id;},clearTimeout:id=>timers.delete(id),console});
 const input=nodes.get('tb-q'),box=nodes.get('tb-suggest');
 return {box,input,type(q){input.value=q;input.listeners.input();},run(){const jobs=[...timers.values()];timers.clear();return Promise.all(jobs.map(fn=>fn()));},clear(){nodes.get('tb-clear').onclick();},dismiss(){events.mousedown({target:{closest:()=>null}});}};
}
const anime={id:'12',title:'One Piece',titles:['One Piece'],genres:[]};
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
test('quick search distinguishes catalog failure from a successful empty result and recovers',async()=>{
 let failed=true;const f=fixture(async()=>{if(failed)throw Error('offline');return [anime];});f.type('one piece');await f.run();
 assert.match(f.box.innerHTML,/couldn.t load/i);assert.doesNotMatch(f.box.innerHTML,/No quick matches/);
 failed=false;f.type('one pi');await f.run();assert.match(f.box.innerHTML,/Top result/);
 const empty=fixture(async()=>[]);empty.type('zzzz');await empty.run();assert.match(empty.box.innerHTML,/No quick matches/);
});
test('quick search exposes rate limiting instead of reporting no matches',async()=>{
 const f=fixture(async()=>{throw Object.assign(Error('limited'),{status:429});});
 f.type('naruto');await f.run();assert.match(f.box.innerHTML,/temporarily busy/i);
});
test('a dismissed pending search cannot reopen the dropdown',async()=>{
 const job=deferred(),f=fixture(()=>job.promise);f.type('one piece');const pending=f.run();f.dismiss();job.resolve([anime]);await pending;assert.equal(f.box.hidden,true);
});
test('clearing then retyping the same query does not revive the old response',async()=>{
 const job=deferred();let calls=0;const f=fixture(()=>++calls===1?job.promise:Promise.resolve([anime]));
 f.type('one piece');const pending=f.run();f.clear();f.type('one piece');job.resolve([{...anime,title:'Stale result'}]);await pending;
 assert.doesNotMatch(f.box.innerHTML,/Stale result/);await f.run();assert.match(f.box.innerHTML,/Top result/);
});
test('new query wins when an older query finishes later',async()=>{
 const job=deferred(),f=fixture(q=>q==='one piece'?job.promise:Promise.resolve([{...anime,title:'Naruto'}]));
 f.type('one piece');const old=f.run();f.type('naruto');await f.run();job.resolve([anime]);await old;assert.match(f.box.innerHTML,/Naruto/);assert.doesNotMatch(f.box.innerHTML,/“one piece”/);
});
