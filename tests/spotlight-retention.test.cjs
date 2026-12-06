'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {SpotlightSelections}=require('../src/title-artwork-store.js');
const source=fs.readFileSync(require.resolve('../src/spotlight-art.js'),'utf8'),now=1800000000000,image={u:'https://artworks.thetvdb.com/banners/generated.jpg',w:1920,h:1080};
const controller=store=>vm.runInNewContext(source+';SpotlightArt',{SpotlightSelections:store,Date});
test('public Spotlight selection survives a fresh controller/store without rediscovery',async()=>{
 let disk;const io={read:async()=>structuredClone(disk),write:async rows=>{disk=structuredClone(rows);return true;}};
 const first=new SpotlightSelections(io,()=>now);await first.load();controller(first).remember('42','',image);await first.flush();
 const next=new SpotlightSelections(io,()=>now+1000);await next.load();const art=controller(next);assert.equal(art.get('42','').image.u,image.u);
 art.forget('42','');await next.flush();const final=new SpotlightSelections(io,()=>now+2000);await final.load();assert.equal(controller(final).get('42',''),null);
});
test('retained selections exclude private/library, token, invalid-ID and expired inputs',async()=>{
 const store=new SpotlightSelections({read:async()=>[],write:async()=>true},()=>now),art=controller(store);
 art.remember('42','private-library',image);assert.equal(store.rows.size,0);
 for(const u of ['http://artworks.thetvdb.com/a.jpg','https://127.0.0.1/a.jpg','https://artworks.thetvdb.com/a.jpg?token=secret','https://private.example/a.jpg'])store.remember('42',{...image,u});
 store.remember('private-library',image);assert.equal(store.rows.size,0);
 for(let n=1;n<=40;n++)store.remember(String(n),image);assert.equal(store.rows.size,32);assert.equal(store.get('1'),null);
 const rows=[{id:'42',image,at:now-86400000},{id:'43',image,at:now+1}];const restarted=new SpotlightSelections({read:async()=>rows,write:async()=>true},()=>now);assert.equal(await restarted.load(),0);await store.flush();
});
test('late hydration cannot resurrect cleared or invalidated selections',async()=>{
 let finish;const store=new SpotlightSelections({read:()=>new Promise(r=>finish=r),write:async()=>true},()=>now),loading=store.load();
 store.forget('42');store.remember('43',{...image,u:'https://image.tmdb.org/t/p/original/new.jpg'});
 finish([{id:'42',image,at:now},{id:'43',image,at:now-1}]);await loading;
 assert.equal(store.get('42'),null);assert.match(store.get('43').u,/new.jpg/);await store.clear();assert.equal(store.get('43'),null);
 let release;const other=new SpotlightSelections({read:()=>new Promise(r=>release=r),write:async()=>true},()=>now),pending=other.load();await other.clear();release([{id:'42',image,at:now}]);await pending;assert.equal(other.get('42'),null);
});
test('unavailable storage remains optional and retained dimensions cannot be malformed',async()=>{
 const store=new SpotlightSelections({read:async()=>{throw Error('blocked');},write:async()=>{throw Error('quota');}},()=>now);assert.equal(await store.load(),0);
 for(const patch of [{w:0},{w:16001},{h:NaN},{w:1.5}])store.remember('42',{...image,...patch});assert.equal(store.rows.size,0);
 store.remember('al:42',image);assert.equal(store.get('al:42').u,image.u);assert.equal(await store.flush(),false);
});
test('expiry is checked during reuse and full hydration cannot displace newer session choices',async()=>{
 let clock=now,finish;const store=new SpotlightSelections({read:()=>new Promise(r=>finish=r),write:async()=>true},()=>clock),loading=store.load();
 store.remember('99',image);finish(Array.from({length:32},(_,i)=>({id:String(i+1),at:now-1,image})));await loading;
 assert.equal(store.rows.size,32);assert.equal(store.get('99').u,image.u);clock+=86400000;assert.equal(store.get('99'),null);await store.flush();
});
