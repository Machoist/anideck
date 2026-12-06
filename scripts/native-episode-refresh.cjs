// Refresh actual loaded Chromium images using App.nav and background panel commits; generated art only.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const [binary,appRoot,output]=process.argv.slice(2);if(!output)throw Error('Usage: node scripts/native-episode-refresh.cjs electron app-root output');
const root=path.resolve(appRoot),out=path.resolve(output),dir=fs.mkdtempSync(path.join(path.resolve('..'),'anideck-episode-refresh-'));fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(dir,'probe.cjs'),`
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
app.setPath('userData',path.join(__dirname,'device'));app.setPath('sessionData',path.join(__dirname,'device'));
const root=${JSON.stringify(root)},out=${JSON.stringify(out)},wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{try{
 const win=new BrowserWindow({show:false,width:900,height:650,webPreferences:{offscreen:true,backgroundThrottling:false,contextIsolation:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});
 await win.loadURL('data:text/html,<html><body><button id="tb-back"></button><main id="main" style="padding:20px;height:580px;overflow:auto"></main></body></html>');
 await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8')+'.detail-hero{height:60px!important;min-height:0!important}.detail-main{width:100%}.ep-list{display:block}.ep{max-width:480px}');
 const js=code=>win.webContents.executeJavaScript(code),source=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
 await js(fs.readFileSync(path.join(root,'src/title-panels.js'),'utf8')+';void 0;');
 await js(source.slice(source.indexOf('function setEpisodeThumb('),source.indexOf('function retryEpisodeMetadata('))+';void 0;');
 await js('('+function(){
  globalThis.$=selector=>document.querySelector(selector);globalThis.showTint=()=>{};globalThis.setWindowTitle=()=>{};globalThis.updateRailArrows=()=>{};globalThis.esc=String;globalThis.skeleton=()=>'';
  globalThis.App={view:null,params:{},history:[],selected:new Set(),renderId:0,settings:{},closeEpMenu(){},markNav(){},clearSelection(){},mountPageShortcuts(){},stale(id){return id!==this.renderId;}};
  globalThis.episodeNumber=1;globalThis.watched=false;
  globalThis.still='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="100%" height="100%" fill="#6550a0"/><text x="20" y="65" fill="white" font-size="34">Generated episode preview</text></svg>');
  globalThis.html=params=>'<div class="detail-hero"><h2>Generated title '+params.id+'</h2></div><section class="detail-main"><nav class="title-sections"><button data-tab="episodes" class="active">Episodes</button></nav><div class="ep-list"><article class="ep" data-num="'+episodeNumber+'"><button class="card" data-act="playRemote" data-ep="'+episodeNumber+'"><div class="thumb" data-episode-only="1" data-episode-art="'+params.id+'|'+episodeNumber+'"><img decoding="async" alt="Generated preview" src="'+still+'">'+(watched?'<span class="ep-badge">Watched</span>':'')+'</div></button><p>Episode '+episodeNumber+'</p></article></div></section>';
  const withArt=html;globalThis.html=params=>withArt(params).replace('</div></section>','<article class="ep no-preview"><div class="thumb thumb-unavailable"><span>Preview unavailable</span></div><p>Episode without preview</p></article></div></section>');
  globalThis.Views={anime:async params=>html(params),animeAfter:(_params,rid)=>setTimeout(()=>{if(App.stale(rid))return;for(const row of document.querySelectorAll('.ep:not(.no-preview)'))setEpisodeThumb(row,[still]);},120)};
 }.toString()+')();void 0;');
 const a=source.indexOf('  nav(view, params = {}'),b=source.indexOf('  // Re-draws the current page',a),c=source.indexOf('  refresh() {'),d=source.indexOf('  back()',c);
 await js('App.nav=({'+source.slice(a,b).trim().replace(/,$/,'')+'}).nav;App.refresh=({'+source.slice(c,d).trim().replace(/,$/,'')+'}).refresh;App.nav("anime",{id:"al:1"})');await wait(350);
 const sample=await js('(()=>{const r=document.querySelector(".thumb img").getBoundingClientRect();return {x:Math.floor(r.left+r.width/2),y:Math.floor(r.top+r.height/2)}})()');
 const firstPaint=await win.webContents.capturePage(),firstBitmap=firstPaint.toBitmap(),sampleOffset=(sample.y*firstPaint.getSize().width+sample.x)*4,reference=[...firstBitmap.subarray(sampleOffset,sampleOffset+4)],pixels=[];
 const painted=(_event,_dirty,image)=>{const bitmap=image.toBitmap(),offset=(sample.y*image.getSize().width+sample.x)*4;pixels.push([...bitmap.subarray(offset,offset+4)]);};win.webContents.on('paint',painted);
 const result=await js('('+async function(){
  const root=document.querySelector('#main'),frames=[],original=root.querySelector('.thumb img');
  if(!original.complete||!original.naturalWidth||!original.classList.contains('ready'))throw Error('Initial still did not load');
  for(let cycle=0;cycle<3;cycle++){
   watched=!watched;await App.refresh();
   const panel=root.querySelector('.detail-main'),nav=panel.querySelector('.title-sections');TitlePanels.commit({root,panel,nav},html(App.params),{animate:false});Views.animeAfter(App.params,App.renderId);
   for(const delay of [0,35,120]){if(delay)await new Promise(resolve=>setTimeout(resolve,delay));const img=root.querySelector('.thumb img'),state={cycle,delay,sameImage:img===original,width:img.naturalWidth,opacity:getComputedStyle(img).opacity,watched:!!root.querySelector('.ep-badge')};
    const empty=root.querySelector('.no-preview');state.emptyOpacity=getComputedStyle(empty).opacity;state.emptyAnimations=empty.getAnimations().filter(x=>x.playState==='running').map(x=>x.animationName);
    if(!state.sameImage||state.width!==640||state.opacity!=='1'||state.watched!==watched||state.emptyOpacity!=='1'||state.emptyAnimations.length)throw Error('Episode preview flashed or stale state retained: '+JSON.stringify(state));frames.push(state);
   }
  }
  globalThis.retainedEpisodeImage=original;return {frames};
 }.toString()+')()');
 await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');win.webContents.removeListener('paint',painted);
 if(!pixels.length||pixels.some(pixel=>pixel.some((value,i)=>Math.abs(value-reference[i])>2)))throw Error('Episode pixels changed during refresh: '+JSON.stringify({reference,pixels}));
 fs.writeFileSync(path.join(out,'refreshed.png'),(await win.webContents.capturePage()).toPNG());
 const separated=await js('('+async function(){const root=document.querySelector('#main');episodeNumber=2;await App.refresh();if(root.querySelector('.thumb img')===retainedEpisodeImage)throw Error('Different episode borrowed old image');await new Promise(resolve=>setTimeout(resolve,160));const second=root.querySelector('.thumb img');await App.nav('anime',{id:'al:2'},false,true);if(root.querySelector('.thumb img')===second)throw Error('Different title borrowed old image');return {differentEpisodeSeparated:true,differentTitleSeparated:true};}.toString()+')()');
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({...result,...separated,paintedFrames:pixels.length,reference,pixelsStable:true},null,2));console.log('Native episode refresh check passed');win.destroy();app.exit(0);
}catch(error){console.error(error);app.exit(1);}});
`);
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
const result=spawnSync(path.resolve(binary),[path.join(dir,'probe.cjs')],{env,windowsHide:true,encoding:'utf8',timeout:20000});process.stdout.write(result.stdout||'');
if(result.status!==0||!result.stdout?.includes('Native episode refresh check passed')){process.stderr.write(result.stderr||String(result.error));process.exit(1);}
