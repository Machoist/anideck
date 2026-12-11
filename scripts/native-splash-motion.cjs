// Actual loading markup/styles in an isolated window; no boot services/accounts.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const {spawn}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=spawn(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3])],{env,windowsHide:true,stdio:'inherit'});
 const timer=setTimeout(()=>child.kill(),25000);child.on('exit',code=>{clearTimeout(timer);process.exitCode=code===0?0:1;});
}else{
 const {app,BrowserWindow}=require('electron'),root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]);
 fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-splash-motion-')));
 app.whenReady().then(async()=>{let win;try{
  const html=fs.readFileSync(path.join(root,'src/index.html'),'utf8');
  const markup=html.slice(html.indexOf('<div id="splash"'),html.indexOf('<!-- Sign-in'));
  if(!markup.includes('splash-wordmark')||markup.includes('<script'))throw Error('Loading markup boundary changed');
  win=new BrowserWindow({show:false,width:1200,height:760,webPreferences:{offscreen:true,sandbox:true,contextIsolation:true,nodeIntegration:false}});
  await win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent('<body>'+markup+'</body>'));
  for(const file of ['styles.css','brand.css','splash.css'])await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src',file),'utf8'));
  const source=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
  const loading=source.slice(source.indexOf('// Loading follows readiness;'),source.indexOf('// Errors and',source.indexOf('// Loading follows readiness;')));
  await win.webContents.executeJavaScript('window.$=s=>document.querySelector(s);window.App={settings:{reduceMotion:false}};window.native={onWindowShown:cb=>window.signalShown=cb};'+loading+';void 0;');
  await new Promise(r=>setTimeout(r,200));
  const held=await win.webContents.executeJavaScript('document.querySelector("#splash").getAnimations({subtree:true}).filter(a=>a.animationName).map(a=>({name:a.animationName,state:a.playState,time:a.currentTime}))');
  if(!held.length||held.some(a=>a.state!=="paused"||Math.abs(a.time)>1))throw Error('Entrance advanced before visibility: '+JSON.stringify(held));
  await win.webContents.executeJavaScript('window.signalShown()');
  await new Promise(r=>setTimeout(r,200));
  const beforeRepeat=await win.webContents.executeJavaScript('document.querySelector(".brand-letters").getAnimations()[0].currentTime');
  await win.webContents.executeJavaScript('window.signalShown()');
  const afterRepeat=await win.webContents.executeJavaScript('document.querySelector(".brand-letters").getAnimations()[0].currentTime');
  if(afterRepeat<beforeRepeat)throw Error('Repeated visibility restarted the entrance');
  await win.webContents.executeJavaScript('document.querySelector(".splash-msg").classList.add("show")');
  const results=[];
  for(const width of [1200,640]){
   win.setSize(width,760);
   await win.webContents.executeJavaScript('replaySplash()');
   await new Promise(r=>setTimeout(r,200));
   const state=await win.webContents.executeJavaScript('(()=>{const animations=document.getAnimations();const filters=animations.filter(a=>a.effect.getKeyframes().some(k=>"filter" in k)).map(a=>a.animationName);const r=document.querySelector(".splash-signature").getBoundingClientRect();return {filters,animations:animations.map(a=>a.animationName),left:r.left,right:r.right,viewport:innerWidth}})()');
   if(state.filters.length||state.left<0||state.right>state.viewport||!state.animations.includes('deckCardGather')||!state.animations.includes('deckMarkBreathe'))throw Error('Loading motion/containment failed: '+JSON.stringify(state));
   await new Promise(r=>setTimeout(r,950));
   fs.writeFileSync(path.join(out,width+'.png'),(await win.webContents.capturePage()).toPNG());results.push({width,...state});
  }
  await win.webContents.executeJavaScript('replaySplash();');
  await new Promise(r=>setTimeout(r,2900));
  const looping=await win.webContents.executeJavaScript('(()=>{const card=document.querySelector(".splash-deal i");const animation=card.getAnimations()[0];return {time:animation?.currentTime,iteration:animation?.effect.getComputedTiming().currentIteration,opacity:Number(getComputedStyle(card).opacity)};})()');
  if(!(looping.iteration>=1&&looping.opacity>0))throw Error('Loading card did not restart while startup was pending: '+JSON.stringify(looping));
  await win.webContents.executeJavaScript('hideSplash();');
  const fading=await win.webContents.executeJavaScript('!document.querySelector("#splash").hidden&&document.querySelector("#splash").classList.contains("out")');
  if(!fading)throw Error('Loading screen skipped its exit fade');
  await new Promise(r=>setTimeout(r,330));
  if(!await win.webContents.executeJavaScript('document.querySelector("#splash").hidden'))throw Error('Loading screen remained after fade');
  await win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent('<body class="reduce-motion">'+markup+'</body>'));
  for(const file of ['styles.css','brand.css','splash.css'])await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src',file),'utf8'));
  await new Promise(r=>setTimeout(r,100));
  const reduced=await win.webContents.executeJavaScript('({animations:document.getAnimations().filter(a=>a.playState==="running").map(a=>a.animationName),outline:getComputedStyle(document.querySelector(".brand-d")).strokeDashoffset})');
  if(reduced.animations.length||reduced.outline!=='0px')throw Error('Reduced loading motion failed: '+JSON.stringify(reduced));
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({passed:true,held,beforeRepeat,afterRepeat,results,looping,fading,reduced},null,2));console.log('Loading motion: no animated filters, card/mark motion retained, wide/narrow containment and reduced motion pass.');app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}finally{if(win&&!win.isDestroyed())win.destroy();}});
}
