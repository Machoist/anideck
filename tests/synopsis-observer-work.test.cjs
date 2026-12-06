'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(){
 let mutation,intersect,scans=0,reads=0,observed=[];
 const card=n=>({nodeType:1,isConnected:true,dataset:{id:String(n)},querySelector:()=>({}),closest(){return this;},querySelectorAll:()=>[]});
 const cards=[card(1),card(2)],main={querySelectorAll:()=>{scans++;return cards;},contains:()=>true};
 const context={document:{readyState:'loading',addEventListener(){},getElementById:()=>main},App:{renderId:1},AniList:{canPrefetch:()=>true},TitleSynopsis:{isStub:()=>true},IntersectionObserver:class{constructor(fn){intersect=fn;}observe(c){observed.push(c);}unobserve(){}disconnect(){}},MutationObserver:class{constructor(fn){mutation=fn;}observe(){}},requestAnimationFrame:fn=>fn(),Map,Set,WeakSet,Date};
 const helper=vm.runInNewContext(fs.readFileSync('src/card-synopsis.js','utf8')+';CardSynopsis',context);helper.metadata=async()=>{reads++;};helper.warmVisible();
 return {context,cards,card,mutation:(...args)=>mutation(...args),intersect:values=>intersect(values.map(target=>({target,isIntersecting:true}))),get scans(){return scans;},get reads(){return reads;},get observed(){return observed;}};
}
test('text updates do not rescan all cards and added poster subtrees are discovered incrementally',()=>{
 const f=fixture();assert.equal(f.scans,1);f.mutation([{addedNodes:[{nodeType:3}]}]);assert.equal(f.scans,1);
 const added=f.card(3);f.mutation([{addedNodes:[added]}]);assert(f.observed.includes(added));assert.equal(f.scans,1);
 const late=f.card(4),poster={nodeType:1,isConnected:true,closest:()=>late,querySelectorAll:()=>[]};f.mutation([{addedNodes:[poster]}]);assert(f.observed.includes(late));assert.equal(f.scans,1);
});
test('exhausted prefetch stops page scans but navigation gets one fresh scan and budget',async()=>{
 const f=fixture();while(f.cards.length<8)f.cards.push(f.card(f.cards.length+1));
 f.intersect(f.cards);await new Promise(setImmediate);assert.equal(f.reads,6);
 for(let n=0;n<20;n++)f.mutation([{addedNodes:[f.card(n+20)]}]);assert.equal(f.scans,1);
 f.context.App.renderId=2;f.mutation();assert.equal(f.scans,2);f.intersect(f.cards);await new Promise(setImmediate);assert.equal(f.reads,12);
});
