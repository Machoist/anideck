// Public photographic covers, actual poster/shelf markup, styles, animation and wheel code.
// Isolated profile; network restricted to the public image URLs supplied by the metadata probe.
// This measures a representative shelf fixture, not the full authenticated Home or physical input.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const {spawnSync}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=spawnSync(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3]),path.resolve(process.argv[4])],{env,windowsHide:true,encoding:'utf8',timeout:35000});
 process.stdout.write(r.stdout||'');if(r.status!==0){process.stderr.write(r.stderr||String(r.error));process.exit(1);}
}else{
 const {app,BrowserWindow,session}=require('electron'),input=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),out=process.argv[3],root=path.resolve(__dirname,'..');
 const rows=[...new Map(input.results.flatMap(r=>r.rows||[]).map(r=>[r.id,r])).values()].slice(0,24);
 if(rows.length<8||rows.some(r=>new URL(r.poster).protocol!=='https:'||new URL(r.poster).hostname!=='media.kitsu.app'))throw Error('Need verified public Kitsu poster rows');
 const allowed=new Set(rows.map(r=>r.poster));app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-public-scroll-')));fs.mkdirSync(out,{recursive:true});
 app.whenReady().then(async()=>{try{
  const blocked=[];session.defaultSession.webRequest.onBeforeRequest((details,cb)=>{const deny=/^https?:/.test(details.url)&&!allowed.has(details.url);if(deny)blocked.push(details.url);cb({cancel:deny});});
  const win=new BrowserWindow({show:false,width:1400,height:900,webPreferences:{offscreen:true,backgroundThrottling:false,sandbox:true,contextIsolation:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});const js=s=>win.webContents.executeJavaScript(s),wait=ms=>new Promise(r=>setTimeout(r,ms));
  await win.loadURL('data:text/html,<html><body><main id="main" class="main" style="height:900px"><div class="page" id="shelves"></div></main></body></html>');
  const html=fs.readFileSync(path.join(root,'src/index.html'),'utf8');for(const match of html.matchAll(/<link[^>]+href="([^"?#]+\.css)"/g)){const file=path.join(root,'src',match[1]);if(fs.existsSync(file))await win.webContents.insertCSS(fs.readFileSync(file,'utf8'));}
  const source=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
  await js('('+function(){globalThis.App={renderId:1,settings:{},stale:()=>false};globalThis.esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');globalThis.icon=()=>'';}.toString()+')();globalThis.rows='+JSON.stringify(rows)+';void 0;');
  for(const [start,end]of [['function animeCard(', 'const STATUS_LABELS'],['function rail(title,','// Home-only treatment:'],['const CARD_SEL =','// Credits that synopses carry'],['function updateRailArrows(','/* ================================ NOTIFICATIONS']])await js(source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)))+';void 0;');
  await js(fs.readFileSync(path.join(root,'src/smooth-wheel.js'),'utf8')+';void 0;');
  await js('document.addEventListener("load",e=>{if(e.target.tagName==="IMG")e.target.classList.add("ready");},true);globalThis.measure={gaps:[],longTasks:[],loads:[],errors:[]};new PerformanceObserver(list=>measure.longTasks.push(...list.getEntries().map(e=>({at:e.startTime,ms:e.duration})))).observe({entryTypes:["longtask"]});document.addEventListener("load",e=>{if(e.target.tagName==="IMG")measure.loads.push({at:performance.now(),w:e.target.naturalWidth});},true);document.addEventListener("error",e=>{if(e.target.tagName==="IMG")measure.errors.push(e.target.src);},true);void 0;');
  await win.webContents.debugger.attach('1.3');await win.webContents.debugger.sendCommand('Performance.enable');
  const metrics=async()=>Object.fromEntries((await win.webContents.debugger.sendCommand('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
  const reports=[];
  for(const stage of ['cold','warm']){
   await js('document.querySelector("#main").scrollTop=0;measure={gaps:[],longTasks:[],loads:[],errors:[]};void 0;');const before=await metrics();
   const mounted=await js('('+function(){const start=performance.now();document.querySelector('#shelves').innerHTML=Array.from({length:12},(_,i)=>rail('Public artwork shelf '+(i+1),rows.map(a=>animeCard(a)))).join('');animateCards(document.querySelectorAll(CARD_SEL));updateRailArrows(document);let last=performance.now();globalThis.sampling=true;function frame(now){measure.gaps.push(now-last);last=now;if(sampling)requestAnimationFrame(frame);}requestAnimationFrame(frame);return {ms:performance.now()-start,cards:document.querySelectorAll('.card').length};}.toString()+')()');
   for(let n=0;n<18;n++){await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseWheel',x:1300,y:700,deltaX:0,deltaY:90});await wait(60);}
   // Include image arrivals after the first scroll; never wait indefinitely on a public host.
   await wait(stage==='cold'?1800:350);const after=await metrics();
   const result=await js('sampling=false;({...measure,scroll:document.querySelector("#main").scrollTop,ready:document.querySelectorAll("img.ready").length,total:document.querySelectorAll("img").length})');
   const sorted=result.gaps.slice(2).sort((a,b)=>a-b);reports.push({stage,mounted,...result,frameP95:sorted[Math.floor(sorted.length*.95)],maxFrame:Math.max(...sorted),layoutMs:(after.LayoutDuration-before.LayoutDuration)*1000,scriptMs:(after.ScriptDuration-before.ScriptDuration)*1000});
   fs.writeFileSync(path.join(out,stage+'.png'),(await win.webContents.capturePage()).toPNG());
  }
  const report={kind:'actual shelf/card/animation/wheel code with public photographic posters; debugger wheel, offscreen Chromium, not physical input',reports,blocked};fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(reports.map(({stage,mounted,scroll,ready,total,frameP95,maxFrame,layoutMs,scriptMs,longTasks,errors})=>({stage,mounted,scroll,ready,total,frameP95,maxFrame,layoutMs,scriptMs,longTasks,errors}))));
  if(blocked.length||reports.some(r=>r.scroll<=0||r.ready<8))throw Error('Public scroll fixture did not exercise input/loaded art');win.destroy();app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}});
}
