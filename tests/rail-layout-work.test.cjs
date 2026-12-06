'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('src/app.js','utf8'),start=source.indexOf('function updateRailArrows('),end=source.indexOf('/* ================================ NOTIFICATIONS',start);
function fixture(){
 const events=[],listeners={},wraps=[];
 const page={matches:()=>false,querySelectorAll:()=>wraps};
 function add(offset=0,width=1200,client=400){const index=wraps.length;
  const button=(side,initial=true)=>{let hidden=initial;return {get hidden(){return hidden;},set hidden(value){events.push('write:'+index+':'+side);hidden=value;}};};
  const left=button('left'),right=button('right'),rail={classList:{contains:s=>s==='rail'},get scrollWidth(){events.push('read:'+index);return width;},clientWidth:client,scrollLeft:offset};
  const wrap={matches:s=>s==='.rail-wrap',querySelectorAll:()=>[],parentElement:page,querySelector:s=>s==='.rail'?rail:s.endsWith('.left')?left:right};rail.parentElement=wrap;wraps.push(wrap);return {rail,wrap,left,right};
 }
 const helper=vm.runInNewContext(source.slice(start,end)+';updateRailArrows',{document:{addEventListener:(name,fn)=>listeners[name]=fn,querySelectorAll:()=>wraps},window:{addEventListener(){}},Map,Set});
 return {add,events,listeners,update:()=>helper(page),updateOne:wrap=>helper(wrap)};
}
test('all shelf geometry is read before visibility writes, and unchanged controls are not rewritten',()=>{
 const f=fixture(),a=f.add(0),b=f.add(400);f.update();const firstWrite=f.events.findIndex(x=>x.startsWith('write:'));assert(firstWrite>=2);assert(f.events.slice(firstWrite).every(x=>x.startsWith('write:')));assert.equal(a.left.hidden,true);assert.equal(a.right.hidden,false);assert.equal(b.left.hidden,false);assert.equal(b.right.hidden,false);
 f.events.length=0;f.update();assert.deepEqual(f.events,['read:0','read:1']);
});
test('scroll updates only the owning shelf and root shelf calls include that shelf itself',()=>{
 const f=fixture(),rows=Array.from({length:20},()=>f.add(100));f.listeners.scroll({target:rows[7].rail});assert.deepEqual(f.events.filter(e=>e.startsWith('read:')),['read:7']);assert.equal(rows[7].left.hidden,false);assert.equal(rows[0].left.hidden,true);
 f.events.length=0;f.updateOne(rows[3].wrap);assert.deepEqual(f.events.filter(e=>e.startsWith('read:')),['read:3']);
});
test('short shelves hide both arrows and end-of-shelf tolerance is preserved',()=>{
 const f=fixture(),short=f.add(0,300,400),end=f.add(798,1200,400);f.update();assert.equal(short.left.hidden,true);assert.equal(short.right.hidden,true);assert.equal(end.left.hidden,false);assert.equal(end.right.hidden,true);
});
