const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');const app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8'),source=app.slice(app.indexOf('// Dock: rises from'));
function fixture(){const doc={},win={},timers=new Map(),classes=new Set(),menus={nav:{hidden:false},'tb-suggest':{hidden:false},'notif-panel':{hidden:false}},bar={classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)},contains:el=>el===bar,getBoundingClientRect:()=>({left:200,right:1000}),offsetHeight:60};let next=0;const ctx={queueMicrotask,setTimeout:fn=>{timers.set(++next,fn);return next;},clearTimeout:id=>timers.delete(id),window:{innerHeight:800,addEventListener:(name,fn)=>win[name]=fn},document:{activeElement:null,querySelector:()=>bar,getElementById:id=>id==='shell'?{hidden:false}:id==='player'?{hidden:true}:id==='modal'?{hidden:true}:menus[id]||null,addEventListener:(name,fn)=>doc[name]=fn}};vm.runInNewContext(source,ctx);const move=(y,target={})=>doc.pointermove({clientY:y,clientX:600,pointerType:'mouse',target});const dwell=()=>{const callbacks=[...timers.values()];timers.clear();callbacks.forEach(fn=>fn());};return {doc,win,classes,menus,bar,move,dwell,timers,document:ctx.document};}
test('dock closes when leaving through the bottom edge and can reopen on re-entry',()=>{const f=fixture();f.move(799);f.dwell();assert(f.classes.has('auto-reveal'));f.doc.pointerleave({clientY:801});assert(!f.classes.has('auto-reveal'));assert(Object.values(f.menus).every(menu=>menu.hidden));f.move(799);f.dwell();assert(f.classes.has('auto-reveal'));});
test('leaving the window cancels a pending dock reveal before it can open',()=>{const f=fixture();f.move(799);assert.equal(f.timers.size,1);f.doc.pointerout({relatedTarget:null});f.dwell();assert(!f.classes.has('auto-reveal'));});
test('dock hides outside the activation zone while pointer movement between its controls remains safe',()=>{const f=fixture();f.move(799);f.dwell();f.doc.pointerout({relatedTarget:f.bar});assert(f.classes.has('auto-reveal'));f.move(700,f.bar);assert(f.classes.has('auto-reveal'));f.move(735);assert(!f.classes.has('auto-reveal'));});

test('programmatic and mouse focus cannot reopen a dismissed dock',()=>{const f=fixture();f.move(799);f.dwell();f.move(300);f.doc.focusin({target:f.bar});assert(!f.classes.has('auto-reveal'));});
test('bottom corners outside the dock do not activate it',()=>{const f=fixture();f.doc.pointermove({clientX:30,clientY:799,pointerType:'mouse',target:{}});f.dwell();assert(!f.classes.has('auto-reveal'));});
test('scroll outside the dock and resize dismiss it without another mouse movement',()=>{const f=fixture();f.move(799);f.dwell();f.doc.wheel({target:{}});assert(!f.classes.has('auto-reveal'));f.move(799);f.dwell();f.win.resize();assert(!f.classes.has('auto-reveal'));});
test('keyboard focus opens the dock deliberately while player and modal exclusions still apply',()=>{const f=fixture();f.doc.keydown({key:'Tab'});f.doc.focusin({target:f.bar});assert(f.classes.has('auto-reveal'));f.doc.keydown({key:'Escape'});assert(!f.classes.has('auto-reveal'));});

test('active search survives pointer movement, window-edge exit and scrolling until explicit dismissal',()=>{
 const f=fixture();f.doc.keydown({key:'f',metaKey:true});f.document.activeElement={id:'tb-q',blur(){f.document.activeElement=null;}};
 f.move(300);assert(f.classes.has('auto-reveal'));
 f.doc.pointerleave({});assert(f.classes.has('auto-reveal'));
 f.doc.wheel({target:{}});assert(f.classes.has('auto-reveal'));
 f.doc.pointerdown({clientY:300,clientX:600,target:{}});assert(!f.classes.has('auto-reveal'));
 f.doc.keydown({key:'f',metaKey:true});f.document.activeElement={id:'tb-q'};
 f.doc.keydown({key:'Escape'});assert(!f.classes.has('auto-reveal'));
});
