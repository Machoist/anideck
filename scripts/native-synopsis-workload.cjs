// Bounded synopsis-observer work during delayed page updates and native wheel input.
// Generated 600-card DOM, actual controller/styles; no account or network reads.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const {spawnSync}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=spawnSync(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3]),...process.argv.slice(4)],{env,windowsHide:true,encoding:'utf8',timeout:20000});process.stdout.write(r.stdout||'');if(r.status!==0){process.stderr.write(r.stderr||String(r.error));process.exit(1);}
}else{
 const {app,BrowserWindow}=require('electron'),out=process.argv[2],root=path.resolve(__dirname,'..');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-synopsis-load-')));
 app.whenReady().then(async()=>{try{
  const win=new BrowserWindow({show:false,width:1100,height:760,webPreferences:{offscreen:true,backgroundThrottling:false,sandbox:true,nodeIntegration:false,contextIsolation:true}});win.webContents.on('paint',()=>{});
  await win.loadURL('data:text/html,<html><body><main id="main" class="main" style="height:760px"><div class="page"><span id="status"></span><div id="cards" class="grid"></div></div></main></body></html>');const js=s=>win.webContents.executeJavaScript(s);
  await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8'));
  await js('('+function(){
   const root=document.querySelector('#main'),cards=document.querySelector('#cards');
   for(let n=1;n<=600;n++){const c=document.createElement('button');c.className='card';c.dataset.act='anime';c.dataset.id=String(n);c.innerHTML='<div class="poster"></div><b>Generated title '+n+'</b>';cards.appendChild(c);}
   globalThis.stats={rootScans:0,cardsVisited:0,scanMs:0,reads:0,longTasks:[],gaps:[]};
   const query=root.querySelectorAll.bind(root);root.querySelectorAll=s=>{const start=performance.now(),value=query(s);if(s==='.card[data-act="anime"]'){stats.rootScans++;stats.cardsVisited+=value.length;stats.scanMs+=performance.now()-start;}return value;};
   globalThis.App={renderId:1,stale:id=>id!==App.renderId};globalThis.AniList={canPrefetch:()=>true};globalThis.esc=x=>String(x);
   new PerformanceObserver(list=>stats.longTasks.push(...list.getEntries().map(x=>x.duration))).observe({entryTypes:['longtask']});
  }.toString()+')();void 0;');
  await js(fs.readFileSync(path.join(root,'src/synopsis.js'),'utf8')+';void 0;');
  // Suppress auto-bind until the metadata fixture is installed, then use the actual bind path.
  await js('Object.defineProperty(document,"readyState",{configurable:true,value:"loading"});void 0;');
  await js(fs.readFileSync(path.join(root,'src/card-synopsis.js'),'utf8')+';CardSynopsis.metadata=async()=>{stats.reads++;return {text:"Generated public story"};};CardSynopsis.bind();void 0;');
  await new Promise(r=>setTimeout(r,200));
  const before=await js('({...stats})');
  await win.webContents.debugger.attach('1.3');
  const updates=js('('+async function(){for(let n=0;n<40;n++){const start=performance.now();await new Promise(requestAnimationFrame);stats.gaps.push(performance.now()-start);document.querySelector('#status').textContent='Update '+n;}await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {...stats,scrollTop:document.querySelector('#main').scrollTop};}.toString()+')()');
  for(let n=0;n<8;n++){await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseWheel',x:1050,y:350,deltaX:0,deltaY:120});await new Promise(r=>setTimeout(r,25));}
  const after=await updates;after.scrollTop=await js('document.querySelector("#main").scrollTop');
  const report={source:'actual synopsis controller, generated 600-card native DOM, debugger wheel input',before,after,updateRootScans:after.rootScans-before.rootScans,updateCardsVisited:after.cardsVisited-before.cardsVisited};
  if(before.reads!==6||after.reads!==6||after.scrollTop<=0)throw Error('Fixture did not exercise bounded prefetch and native scrolling: '+JSON.stringify(report));
  if(process.argv.includes('--expect-bounded')&&report.updateRootScans!==0)throw Error('Exhausted preparation still rescans the page');
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({before,updateRootScans:report.updateRootScans,updateCardsVisited:report.updateCardsVisited,scrollTop:after.scrollTop}));win.destroy();app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}});
}
