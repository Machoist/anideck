// Real pagination and mounted title enrichment, generated public metadata, isolated profile.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const {spawnSync}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=spawnSync(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3]),...process.argv.slice(4)],{env,windowsHide:true,encoding:'utf8',timeout:15000});
 process.stdout.write(result.stdout||'');if(result.status!==0){process.stderr.write(result.stderr||String(result.error));process.exit(1);}
}else{
 const {app,BrowserWindow}=require('electron'),root=path.resolve(__dirname,'..'),out=process.argv[2],expectFast=process.argv.includes('--expect-fast'),newestFirst=process.argv.includes('--newest-first');
 app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-first-episode-')));fs.mkdirSync(out,{recursive:true});
 app.whenReady().then(async()=>{try{
  const win=new BrowserWindow({show:false,width:1050,height:700,webPreferences:{offscreen:true,backgroundThrottling:false,contextIsolation:true,sandbox:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});
  const js=code=>win.webContents.executeJavaScript(code),wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const html='<html><body style="padding:28px"><main><h2>Generated episode metadata timing</h2><div class="ep-list">'+(newestFirst?[21,1]:[1,21]).map(n=>'<article class="ep" data-num="'+n+'"><button class="card" data-act="playRemote" data-ep="'+n+'"><div class="thumb thumb-pending" data-episode-only="1" data-episode-art="fixture|'+n+'"><img hidden alt=""></div></button><h3 class="ep-title">Episode '+n+'</h3><p class="ep-meta"></p><p class="ep-overview"></p></article>').join('')+'</div></main></body></html>';
  await win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(html));await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8'));
  const source=fs.readFileSync(path.join(root,'src/app.js'),'utf8');await js(fs.readFileSync(path.join(root,'src/api.js'),'utf8')+';void 0;');
  await js(source.slice(source.indexOf('function setEpisodeThumb('),source.indexOf('async function fillMissingThumbs(')));
  await js('globalThis.newestFirst='+newestFirst+';void 0;');
  await js('('+function(){
   globalThis.calls={};globalThis.App={showAl:{},stale:()=>false};globalThis.SOURCE_NOTE=/\(Source:.*?\)/g;
   globalThis.$=s=>['#title-story','.detail-hero .hero-bg-img.on','.detail-hero .hero-logo'].includes(s)?{dataset:{storyReady:'true'}}:null;
   globalThis.checkRemoteEpisodes=()=>{};
   AniZip.episodeMapping=()=>new Promise(resolve=>setTimeout(()=>resolve({episodes:{}}),900));
   Kitsu.call=async url=>{const offset=Number(new URL(url,'https://fixture.test').searchParams.get('page[offset]'));calls[offset]=(calls[offset]||0)+1;await new Promise(resolve=>setTimeout(resolve,(newestFirst?offset===20:offset===0)?40:750));const n=offset+1;
    const still='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="100%" height="100%" fill="'+(n===1?'#544176':'#365c69')+'"/><text x="24" y="60" fill="white" font-size="30">Generated episode '+n+'</text></svg>');
    return {data:[{attributes:{number:n,canonicalTitle:'Ready story '+n,airdate:n===21?new Date(Date.now()+86400000).toISOString().slice(0,10):'2020-01-01',length:24,thumbnail:{original:still}}}]};};
   globalThis.started=performance.now();globalThis.firstReady=null;
   const observer=new MutationObserver(()=>{if(firstReady===null&&document.querySelector('.ep-title').textContent===(newestFirst?'Ready story 21':'Ready story 1'))firstReady=performance.now()-started;});observer.observe(document.querySelector('.ep-list'),{subtree:true,childList:true,characterData:true});
   Kitsu.episodes('12',21,0).catch(()=>{}); // Same warm range started by initial title markup.
  }.toString()+')();void 0;');
  const start=source.indexOf('  async animeAfter('),end=source.indexOf('  async schedule()',start);
  await js('globalThis.Views={'+source.slice(start,end)+'};globalThis.enrichment=Views.animeAfter({id:"12"},1,{retainedTitle:true});void 0;');
  await wait(180);const early=await js('({titles:[...document.querySelectorAll(".ep-title")].map(e=>e.textContent),calls:{...calls},firstReady})');
  fs.writeFileSync(path.join(out,'early.png'),(await win.webContents.capturePage()).toPNG());
  await js('enrichment');await wait(50);const final=await js('({titles:[...document.querySelectorAll(".ep-title")].map(e=>e.textContent),calls:{...calls},firstReady,numbers:[...document.querySelectorAll("[data-ep]")].map(e=>e.dataset.ep)})');
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({early,final},null,2));console.log(JSON.stringify({early,final}));
  if(final.calls[0]!==1||final.calls[20]!==1||final.numbers.join(',')!==(newestFirst?'21,1':'1,21')||final.titles.join(',')!==(newestFirst?'Ready story 21,Ready story 1':'Ready story 1,Ready story 21'))throw Error('Pagination sharing or final metadata changed');
  if(expectFast&&(early.titles[0]!==(newestFirst?'Ready story 21':'Ready story 1')||early.titles[1]!==(newestFirst?'Episode 1':'Episode 21')||final.firstReady>=400))throw Error('First-page metadata waited for the slow later page');
  win.destroy();app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}});
}
