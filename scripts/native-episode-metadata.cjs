// Exercise actual metadata pagination and mounted-list retry in Chromium with generated catalog records.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const [binary,appRoot,output]=process.argv.slice(2);if(!output)throw Error('Usage: node scripts/native-episode-metadata.cjs electron app-root output');
const root=path.resolve(appRoot),out=path.resolve(output),dir=fs.mkdtempSync(path.join(path.resolve('..'),'anideck-episode-metadata-'));fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(dir,'probe.cjs'),`
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
app.setPath('userData',path.join(__dirname,'device'));app.setPath('sessionData',path.join(__dirname,'device'));
const root=${JSON.stringify(root)},out=${JSON.stringify(out)},wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{try{
 const win=new BrowserWindow({show:false,width:1050,height:650,webPreferences:{offscreen:true,backgroundThrottling:false,contextIsolation:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});
 await win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent('<html><body style="padding:28px"><main><h2>Generated title episodes</h2><div class="ep-list">'+[1,21].map(n=>'<article class="ep" data-num="'+n+'"><button class="card" data-act="playRemote" data-ep="'+n+'"><div class="thumb thumb-pending" data-episode-only="1" data-episode-art="fixture|'+n+'"><img hidden alt="Generated episode still"></div></button><h3 class="ep-title">Episode '+n+'</h3><p class="ep-meta"></p><p class="ep-overview"></p></article>').join('')+'</div></main></body></html>'));
 await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8'));
 const js=code=>win.webContents.executeJavaScript(code),source=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
 await js(fs.readFileSync(path.join(root,'src/api.js'),'utf8')+';void 0;');
 await js(source.slice(source.indexOf('function setEpisodeThumb('),source.indexOf('async function fillMissingThumbs('))+';void 0;');
 await js('('+function(){
  globalThis.calls={};globalThis.recover=false;globalThis.App={showAl:{},stale:()=>false};
  globalThis.$=selector=>selector==='#title-story'?{dataset:{storyReady:'true'}}:selector==='.detail-hero .hero-bg-img.on'||selector==='.detail-hero .hero-logo'?{}:null;
  globalThis.checkRemoteEpisodes=()=>{};
  AniZip.episodeMapping=async()=>({episodes:{}});
  Kitsu.call=async url=>{const offset=Number(new URL(url,'https://fixture.test').searchParams.get('page[offset]'));calls[offset]=(calls[offset]||0)+1;if(offset===20&&!recover)throw Error('Generated outage');const n=offset+1;
   const still='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="100%" height="100%" fill="'+(n===1?'#544176':'#365c69')+'"/><text x="24" y="60" fill="white" font-size="30">Generated episode '+n+'</text></svg>');
   return {data:[{attributes:{number:n,canonicalTitle:'Recovered story '+n,airdate:'2020-01-01',length:24,thumbnail:{original:still}}}]};};
  globalThis.originalRows=[...document.querySelectorAll('.ep')];
 }.toString()+')();void 0;');
 const a=source.indexOf('  async animeAfter('),b=source.indexOf('  async schedule()',a);
 await js('globalThis.Views={'+source.slice(a,b)+'};Views.animeAfter({id:"12"},1,{retainedTitle:true})');
 const early=await js('({titles:[...document.querySelectorAll(".ep-title")].map(x=>x.textContent),calls:{...calls}})');
 if(early.titles[0]!=='Recovered story 1'||early.titles[1]!=='Episode 21')throw Error('Successful metadata page was discarded');
 await js('recover=true;void 0;');await wait(1500);
 const result=await js('({titles:[...document.querySelectorAll(".ep-title")].map(x=>x.textContent),calls,rowsRetained:originalRows.every((row,i)=>document.querySelectorAll(".ep")[i]===row),episodeNumbers:[...document.querySelectorAll("[data-act=playRemote]")].map(x=>x.dataset.ep)})');
 if(result.titles[1]!=='Recovered story 21'||result.calls[0]!==1||result.calls[20]!==2||!result.rowsRetained||result.episodeNumbers.join(',')!=='1,21')throw Error('Mounted retry failed: '+JSON.stringify(result));
 await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
 fs.writeFileSync(path.join(out,'recovered.png'),(await win.webContents.capturePage()).toPNG());fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({early,result},null,2));
 console.log('Native episode metadata check passed');win.destroy();app.exit(0);
}catch(error){console.error(error);app.exit(1);}});
`);
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
const result=spawnSync(path.resolve(binary),[path.join(dir,'probe.cjs')],{env,windowsHide:true,encoding:'utf8',timeout:20000});process.stdout.write(result.stdout||'');
if(result.status!==0||!result.stdout?.includes('Native episode metadata check passed')){process.stderr.write(result.stderr||String(result.error));process.exit(1);}
