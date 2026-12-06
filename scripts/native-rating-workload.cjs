// Actual App.watchRatings under continuing updates; generated scores and 600-card native DOM.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const {spawnSync}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=spawnSync(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3]),...process.argv.slice(4)],{env,windowsHide:true,encoding:'utf8',timeout:15000});process.stdout.write(r.stdout||'');if(r.status!==0){process.stderr.write(r.stderr||String(r.error));process.exit(1);}
}else{
 const {app,BrowserWindow}=require('electron'),out=process.argv[2],root=path.resolve(__dirname,'..');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-rating-load-')));
 app.whenReady().then(async()=>{try{
  const win=new BrowserWindow({show:false,width:1100,height:760,webPreferences:{offscreen:true,backgroundThrottling:false,sandbox:true,contextIsolation:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});const js=s=>win.webContents.executeJavaScript(s);
  await win.loadURL('data:text/html,<html><body><main class="main" id="main" style="height:760px"><div class="page"><span id="status"></span><div id="cards" class="grid"></div></div></main></body></html>');await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8'));
  await js('('+function(){const cards=document.querySelector('#cards');for(let n=1;n<=600;n++){const c=document.createElement('article');c.className='card';c.innerHTML='<div class="poster" style="background:linear-gradient(135deg,#343047,#191723)"></div><b>Generated title '+n+'</b>';cards.appendChild(c);}globalThis.reads=[];globalThis.Ratings={get:async id=>{reads.push({id,ms:Math.round(performance.now()-started)});return 82;}};globalThis.started=performance.now();}.toString()+')();void 0;');
  const source=fs.readFileSync(path.join(root,'src/app.js'),'utf8'),start=source.indexOf('  watchRatings() {'),end=source.indexOf('  keepFresh()',start);await js('globalThis.ratingController={'+source.slice(start,end)+'};ratingController.watchRatings();void 0;');
  const result=await js('('+async function(){
   const cards=document.querySelectorAll('.card'),add=(index,id)=>{const badge=document.createElement('span');badge.className='badge right rating';badge.hidden=true;badge.dataset.rate=id;cards[index].querySelector('.poster').appendChild(badge);return badge;};started=performance.now();const visible=add(0,'visible'),offscreen=add(599,'offscreen');
   for(let n=0;n<20;n++){document.querySelector('#status').textContent='Update '+n;await new Promise(r=>setTimeout(r,30));}
   const during={visible:!visible.hidden,offscreen:!offscreen.hidden,reads:[...reads]};await new Promise(r=>setTimeout(r,250));const quiet={visible:!visible.hidden,offscreen:!offscreen.hidden,reads:[...reads]};
   cards[599].scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,250));return {during,quiet,afterScroll:{offscreen:!offscreen.hidden,reads:[...reads]},firstVisibleMs:reads.find(r=>r.id==='visible')?.ms};
  }.toString()+')()');
  if(process.argv.includes('--expect-visible')&&(!result.during.visible||result.during.offscreen||result.quiet.offscreen||!result.afterScroll.offscreen))throw Error('Visibility-aware rating preparation failed: '+JSON.stringify(result));
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));win.destroy();app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}});
}
