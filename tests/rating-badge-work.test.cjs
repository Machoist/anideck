'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('src/app.js','utf8'),start=source.indexOf('  watchRatings() {'),end=source.indexOf('  keepFresh()',start);
function fixture({intersection=true,lookup=async()=>82,count=2}={}){
 const frames=new Map(),calls=[],observed=new Set();let callback,mutation,serial=0,scans=0;
 function node(rate,card=false){return {nodeType:1,isConnected:true,dataset:rate?{rate}: {},hidden:!!rate,textContent:'',children:[],parentElement:null,card,
  matches(selector){return !!this.dataset.rate&&(!selector.includes(':not')||!this.dataset.rated);},
  closest(){let el=this;while(el&&!el.card)el=el.parentElement;return el;},
  querySelectorAll(selector){if(this===body)scans++;const found=[];for(const child of this.children){if(child.matches(selector))found.push(child);found.push(...child.querySelectorAll(selector));}return found;}};}
 const body=node(),cards=[],badges=[];
 const add=(id,parent=body)=>{const card=node(null,true),badge=node(String(id));card.parentElement=parent;badge.parentElement=card;card.children.push(badge);parent.children.push(card);cards.push(card);badges.push(badge);return {card,badge};};
 for(let n=1;n<=count;n++)add(n);
 const ctx={document:{body},MutationObserver:class{constructor(fn){mutation=fn;}observe(){}disconnect(){}},IntersectionObserver:intersection?class{constructor(fn){callback=fn;}observe(n){observed.add(n);}unobserve(n){observed.delete(n);}disconnect(){observed.clear();}}:undefined,requestAnimationFrame:fn=>{frames.set(++serial,fn);return serial;},cancelAnimationFrame:id=>frames.delete(id),Ratings:{get:id=>{calls.push(id);return lookup(id);}},Set,Map,WeakMap,Promise,clearTimeout,setTimeout};
 const controller=vm.runInNewContext('({'+source.slice(start,end)+'})',ctx),handle=controller.watchRatings();
 return {controller,handle,body,cards,badges,calls,observed,add,get scans(){return scans;},mutate:(added=[],removed=[])=>mutation([{addedNodes:added,removedNodes:removed}]),show:owner=>callback([{target:owner,isIntersecting:true}]),frame:async()=>{const next=frames.entries().next().value;if(next){frames.delete(next[0]);next[1]();}await new Promise(setImmediate);}};
}
test('hidden badges observe their cards; only visible cards request ratings during text churn',async()=>{
 const f=fixture();assert.equal(f.calls.length,0);assert(f.observed.has(f.cards[0]));assert(!f.observed.has(f.badges[0]));
 f.show(f.cards[0]);for(let n=0;n<40;n++)f.mutate([{nodeType:3}]);await f.frame();
 assert.deepEqual(f.calls,['1']);assert.equal(f.badges[0].textContent,'★ 82%');assert.equal(f.badges[0].hidden,false);assert.equal(f.badges[1].hidden,true);assert.equal(f.scans,1);
 f.show(f.cards[1]);await f.frame();assert.deepEqual(f.calls,['1','2']);
});
test('added cards are discovered without a body scan and removed cards leave no pending request',async()=>{
 const f=fixture(),next=f.add('3');f.mutate([next.card]);assert(f.observed.has(next.card));assert.equal(f.scans,1);
 f.show(next.card);next.card.isConnected=next.badge.isConnected=false;f.mutate([], [next.card]);await f.frame();assert.deepEqual(f.calls,[]);assert(!f.observed.has(next.card));
});
test('late ratings cannot modify a detached badge or one with a different title identity',async()=>{
 const releases=[],f=fixture({lookup:()=>new Promise(resolve=>releases.push(resolve))});f.show(f.cards[0]);f.show(f.cards[1]);await f.frame();
 f.badges[0].isConnected=false;f.badges[1].dataset.rate='changed';releases.forEach(resolve=>resolve(99));await new Promise(setImmediate);assert(f.badges.every(b=>b.hidden));
});
test('without intersection support preparation is bounded per frame and lookup failure stays optional',async()=>{
 const f=fixture({intersection:false,count:40,lookup:async id=>{if(id==='1')throw Error('offline');return 82;}});await f.frame();assert.equal(f.calls.length,32);await f.frame();assert.equal(f.calls.length,40);assert.equal(f.badges[0].hidden,true);assert.equal(f.badges[39].hidden,false);
});
test('rebinding cancels old observers and retains pending badge delivery without stale painting',async()=>{
 let release;const f=fixture({lookup:()=>new Promise(resolve=>release=resolve)});f.show(f.cards[0]);await f.frame();assert.equal(f.badges[0].dataset.rated,'1');
 f.controller.watchRatings();assert.equal(f.badges[0].dataset.rated,undefined);release(99);await new Promise(setImmediate);assert.equal(f.badges[0].hidden,true);
 f.show(f.cards[0]);await f.frame();release(81);await new Promise(setImmediate);assert.equal(f.badges[0].textContent,'★ 81%');assert.equal(f.badges[0].hidden,false);
});
