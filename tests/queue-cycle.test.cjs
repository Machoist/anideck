const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
async function fixture(){
 let now=0,id=0;const timers=new Map(),pending={},events={};
 const timeout=(fn,ms)=>{const key=++id;timers.set(key,{fn,at:now+ms});return key;};
 const flush=async()=>{for(let i=0;i<30;i++)await Promise.resolve();};
 const advance=async ms=>{const end=now+ms;for(;;){const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;timers.delete(next[0]);now=next[1].at;next[1].fn();await flush();}now=end;await flush();};
 const buttons=[0,1].map(i=>({dataset:{yn:String(i)},classList:{toggle(_name,on){buttons[i].on=on}},setAttribute(){}}));
 const hero={classList:{add(){}},getBoundingClientRect:()=>({width:1000,height:500}),querySelector:()=>null,innerHTML:''},sidebar={};
 const root={dataset:{queue:JSON.stringify([1,2].map(n=>({kind:'remote',kitsu:'al:'+n,alId:String(n),title:'Show '+n})))},isConnected:true,contains:()=>false,querySelector:s=>s==='.yn-queue'?sidebar:s==='.yn-hero'||s==='#yn-hero'?hero:null,querySelectorAll:s=>s==='.yn-item'?buttons:[]};
 const context={App:{settings:{spotlightMs:4800},stale:()=>false},$:s=>s==='#yn'?root:{hidden:true},window:{devicePixelRatio:1},document:{hidden:false,activeElement:null,addEventListener:(n,f)=>events[n]=f,removeEventListener:n=>delete events[n]},AniList:{details:key=>new Promise(r=>pending[key]=r)},AniZip:{get:async()=>null},ArtworkImages:{measure:async()=>null},Trakt:{fanartFor:async()=>[]},kitsuCover:async()=>null,kitsuCoverOk:()=>false,showTint(){},showLogo(){},seasonNumberIn:()=>1,ynHero:it=>it.title,console,IntersectionObserver:class{observe(){}disconnect(){}},setTimeout:timeout,clearTimeout:key=>timers.delete(key),setInterval:timeout,clearInterval:key=>timers.delete(key)};
 vm.runInNewContext(source.slice(source.indexOf('function spotlightDuration('),source.indexOf('function weekRibbon('))+'\nbindYourNext(1)',context);await flush();
 return {context,root,buttons,pending,advance,flush,sidebar};
}
test('queue gives a settled selection its full configured duration instead of using the previous interval phase',async()=>{
 const f=await fixture();await f.advance(800);f.pending['al:1'](null);await f.flush();
 await f.advance(7999);assert.equal(f.buttons[0].on,true);await f.advance(1);assert.equal(f.buttons[1].on,true);
 f.context.App.ynCycleCleanup();await f.advance(20000);assert.equal(f.buttons[1].on,true);
});
test('a stuck artwork lookup cannot freeze automatic queue rotation indefinitely',async()=>{
 const f=await fixture();await f.advance(10499);assert.equal(f.buttons[0].on,true);await f.advance(1);assert.equal(f.buttons[1].on,true);
});
test('hovering pauses queue changes and leaving restarts a full interval',async()=>{
 const f=await fixture();f.pending['al:1'](null);await f.flush();f.root.onmouseenter();await f.advance(5000);assert.equal(f.buttons[0].on,true);
 f.root.onmouseleave();await f.advance(7999);assert.equal(f.buttons[0].on,true);await f.advance(1);assert.equal(f.buttons[1].on,true);
});
