const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
function fixture(){
 let now=0,id=0;const timers=new Map(),delays=[];
 const App={renderId:1,view:'home',stale:rid=>rid!==App.renderId};
 const reads=vm.runInNewContext(source.slice(source.indexOf('const HomeReads='),source.indexOf('/* ================================ VIEWS'))+';HomeReads',{
  App,queueScope:()=> 'generated',Date:{now:()=>now},
  setTimeout(fn,ms){delays.push(ms);timers.set(++id,{fn,at:now+ms});return id;},clearTimeout:n=>timers.delete(n)
 });
 reads.budgetMs=600;
 return {reads,App,delays,async tick(ms){now+=ms;for(const [n,t] of timers)if(t.at<=now){timers.delete(n);t.fn();}for(let n=0;n<8;n++)await Promise.resolve();}};
}
test('sequential Home reads share one initial render budget instead of restarting it',async()=>{
 const f=fixture(),b=f.reads.begin(1);let finish;
 const first=f.reads.read(b,'watching',()=>new Promise(r=>finish=r));await f.tick(600);assert.equal((await first).length,0);
 const second=f.reads.read(b,'queue-art',()=>new Promise(()=>{}),null);await f.tick(0);
 assert.equal(f.delays.at(-1),0);assert.equal(await second,null);
 assert(b.pending.has('watching'));assert(b.pending.has('queue-art'));
 finish(['late']);await f.tick(0);assert.equal(b.values.get('watching')[0],'late');assert(b.dirty);
});
test('a later dependency receives only the unused budget and ready values still win',async()=>{
 const f=fixture(),b=f.reads.begin(1);await f.tick(450);
 const p=f.reads.read(b,'verification',()=>new Promise(()=>{}));await f.tick(150);
 assert.equal(f.delays[0],150);assert.equal((await p).length,0);
 assert.equal(await f.reads.read(b,'ready',async()=> 'available'),'available');
 assert(!b.deferred.has('ready'));
});
test('a retained Home batch gets a fresh render budget without repeating completed reads',async()=>{
 const f=fixture(),b=f.reads.begin(1);assert.equal(await f.reads.read(b,'ready',async()=> 'kept'),'kept');await f.tick(900);
 b.nextRid=2;f.App.renderId=2;assert.equal(f.reads.begin(2),b);
 assert.equal(await f.reads.read(b,'ready',()=>{throw Error('Repeated completed read');}),'kept');
 const p=f.reads.read(b,'new dependency',()=>new Promise(()=>{}));await f.tick(600);
 assert.equal(f.delays.at(-1),600);assert.equal((await p).length,0);
});
