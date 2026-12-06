// Two real Electron processes, one disposable IndexedDB profile; actual store/controller/slide markup.
// Usage: node scripts/native-spotlight-retention.cjs electron.exe public-art-result.json output-directory
'use strict';
const fs=require('node:fs'),path=require('node:path');
if(!process.versions.electron){
 const {spawnSync}=require('node:child_process'),[binary,input,output]=process.argv.slice(2),out=path.resolve(output),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'fixture.html'),'<html><body style="padding:24px"><main><section class="hero-carousel" id="carousel"></section></main></body></html>');
 for(const mode of ['cold','restart','cleared']){const result=spawnSync(path.resolve(binary),[__filename,mode,path.resolve(input),out],{env,windowsHide:true,encoding:'utf8',timeout:20000});process.stdout.write(result.stdout||'');if(result.status!==0){process.stderr.write(result.stderr||String(result.error));process.exit(1);}}
}else{
 const {app,BrowserWindow}=require('electron'),mode=process.argv[2],input=JSON.parse(fs.readFileSync(process.argv[3],'utf8')),out=process.argv[4],root=path.resolve(__dirname,'..');
 app.setPath('userData',path.join(out,'device'));
 app.whenReady().then(async()=>{try{
  const win=new BrowserWindow({show:false,width:1100,height:650,webPreferences:{offscreen:true,backgroundThrottling:false,sandbox:true,contextIsolation:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});
  await win.loadFile(path.join(out,'fixture.html'));const js=code=>win.webContents.executeJavaScript(code),source=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
  await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8'));
  await js(fs.readFileSync(path.join(root,'src/title-artwork-store.js'),'utf8')+fs.readFileSync(path.join(root,'src/spotlight-art.js'),'utf8')+';void 0;');
  await js('globalThis.App={};globalThis.AniList={detailsCache:{}};globalThis.Requests={enabled:()=>false};globalThis.esc=s=>String(s??"").replaceAll("&","&amp;").replaceAll("\\\"","&quot;").replaceAll("<","&lt;");globalThis.titleArtworkId=()=>null;globalThis.logoHeading=()=>"<h1>Retained public artwork</h1>";void 0;');
  await js(source.slice(source.indexOf('function heroSlide('),source.indexOf('async function mySchedule('))+';void 0;');
  const actual=input.results.find(r=>r.id==='41982');if(!actual?.selected||actual.width<1000)throw Error('Need verified public still input');
  await js('globalThis.sample='+JSON.stringify({u:actual.selected,w:actual.width,h:actual.height})+';SpotlightSelections.load()');
  if(mode==='cleared'){
   if(await js('!!SpotlightArt.get("42","")'))throw Error('Clear did not survive process restart');
   const result=JSON.parse(fs.readFileSync(path.join(out,'result.json'),'utf8'));result.clearSurvivesRestart=true;fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2));
  }else if(mode==='cold'){
   if(await js('!!SpotlightArt.get("42","")'))throw Error('Profile must start empty');
   await js('SpotlightArt.remember("42","",sample);SpotlightArt.remember("43","private-library",sample);SpotlightSelections.flush()');
   fs.writeFileSync(path.join(out,'cold.json'),JSON.stringify({persisted:true,privateExcluded:!(await js('!!SpotlightSelections.get("43")'))}));
  }else{
   const result=await js('('+function(){const record=SpotlightArt.get('42','');document.querySelector('#carousel').innerHTML=heroSlide({kind:'anime',a:{id:'42',title:'Retained public artwork',titles:[],synopsis:'Isolated restart verification',poster:''},srcs:[]},0);const img=document.querySelector('.slide-img');return {retained:!!record,initialSrc:img.getAttribute('src'),privateExcluded:!SpotlightArt.get('43','private-library')};}.toString()+')()');
   if(!result.retained||result.initialSrc!==actual.selected||!result.privateExcluded)throw Error('Restart did not seed initial markup');
   await js('new Promise((resolve,reject)=>{const i=document.querySelector(".slide-img"),t=setTimeout(()=>reject(Error("Public image load timed out")),8000);const done=()=>{clearTimeout(t);resolve();};if(i.complete&&i.naturalWidth)done();else{i.onload=done;i.onerror=()=>reject(Error("Image failed"));}})');
   await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');fs.writeFileSync(path.join(out,'restart.png'),(await win.webContents.capturePage()).toPNG());
   await js('SpotlightArt.forget("42","");SpotlightSelections.flush()');result.evicted=!(await js('!!SpotlightArt.get("42","")'));
   await js('SpotlightArt.remember("42","",sample);SpotlightSelections.clear()');await js('SpotlightArt.clear();void 0;');result.cleared=!(await js('!!SpotlightArt.get("42","")'));
   if(!result.evicted||!result.cleared)throw Error('Cache invalidation failed');fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({passed:true,...result},null,2));
  }
  console.log('Spotlight retention '+mode+' passed');win.destroy();app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}});
}
