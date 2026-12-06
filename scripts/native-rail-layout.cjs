// Actual shelf markup/arrow code and CSS; native layout counters, no network or accounts.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const {spawnSync}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=spawnSync(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3]),...process.argv.slice(4)],{env,windowsHide:true,encoding:'utf8',timeout:15000});process.stdout.write(r.stdout||'');if(r.status!==0){process.stderr.write(r.stderr||String(r.error));process.exit(1);}
}else{
 const {app,BrowserWindow}=require('electron'),out=process.argv[2],root=path.resolve(__dirname,'..');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-rail-layout-')));
 app.whenReady().then(async()=>{try{
  const win=new BrowserWindow({show:false,width:1100,height:760,webPreferences:{offscreen:true,backgroundThrottling:false,sandbox:true,nodeIntegration:false,contextIsolation:true}});win.webContents.on('paint',()=>{});const js=s=>win.webContents.executeJavaScript(s);
  await win.loadURL('data:text/html,<html><body><main class="main" style="height:760px"><div class="page" id="shelves"></div></main></body></html>');await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8'));
  const source=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
  await js('globalThis.esc=x=>String(x);globalThis.icon=()=>"";'+source.slice(source.indexOf('function rail(title,'),source.indexOf('// Home-only treatment:'))+';'+source.slice(source.indexOf('function updateRailArrows('),source.indexOf('/* ================================ NOTIFICATIONS'))+';void 0;');
  await js('document.querySelector("#shelves").innerHTML=Array.from({length:20},(_,i)=>rail("Generated shelf "+i,Array.from({length:20},(_,n)=>"<article class=card><div class=poster></div><b>Title "+n+"</b></article>"))).join("");void 0;');
  await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');await win.webContents.debugger.attach('1.3');await win.webContents.debugger.sendCommand('Performance.enable');
  const metrics=async()=>Object.fromEntries((await win.webContents.debugger.sendCommand('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
  const before=await metrics();await js('updateRailArrows(document.querySelector("#shelves"));void 0;');await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');const after=await metrics();
  const initial={layouts:after.LayoutCount-before.LayoutCount,styleRecalculations:after.RecalcStyleCount-before.RecalcStyleCount,layoutSeconds:after.LayoutDuration-before.LayoutDuration};
  await js('globalThis.widthReads=0;document.querySelectorAll(".rail").forEach(r=>{const get=Object.getOwnPropertyDescriptor(Element.prototype,"scrollWidth").get;Object.defineProperty(r,"scrollWidth",{get(){widthReads++;return get.call(this);}});});void 0;');
  await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseWheel',x:600,y:200,deltaX:360,deltaY:0});await new Promise(r=>setTimeout(r,150));
  const scroll=await js('({reads:widthReads,offset:document.querySelector(".rail").scrollLeft,left:document.querySelector(".rail-arrow.left").hidden,right:document.querySelector(".rail-arrow.right").hidden})');
  if(scroll.offset<=0||scroll.left||scroll.right)throw Error('Shelf scrolling/controls did not update: '+JSON.stringify(scroll));
  if(process.argv.includes('--expect-batched')&&(initial.layouts>2||scroll.reads!==1))throw Error('Layout or shelf scoping regression: '+JSON.stringify({initial,scroll}));
  await js('document.querySelector(".rail-arrow.right").click();void 0;');await new Promise(r=>setTimeout(r,500));
  const clicked=await js('document.querySelector(".rail").scrollLeft');if(clicked<=scroll.offset)throw Error('Arrow click stopped working');
  await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');fs.writeFileSync(path.join(out,'wide.png'),(await win.webContents.capturePage()).toPNG());
  await js('document.querySelector(".rail").scrollLeft=99999;void 0;');await new Promise(r=>setTimeout(r,100));
  const end=await js('({left:document.querySelector(".rail-arrow.left").hidden,right:document.querySelector(".rail-arrow.right").hidden})');if(end.left||!end.right)throw Error('End arrows incorrect');
  win.setSize(640,760);await new Promise(r=>setTimeout(r,100));await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');fs.writeFileSync(path.join(out,'narrow.png'),(await win.webContents.capturePage()).toPNG());
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({source:'actual rail markup/arrow event handlers/styles, 20 shelves, native debugger horizontal wheel',initial,scroll,clicked,end,narrowWidth:640},null,2));console.log(JSON.stringify({initial,scroll,clicked,end}));win.destroy();app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}});
}
