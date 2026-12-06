// Decode public metadata-selected stills in an isolated Chromium renderer using the real artwork helper.
// Usage: node scripts/check-public-episode-art.cjs electron.exe metadata-result.json output-directory
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const {spawn}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=spawn(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3]),path.resolve(process.argv[4])],{env,windowsHide:true,stdio:'inherit'});
 const timer=setTimeout(()=>child.kill(),45000);child.on('exit',code=>{clearTimeout(timer);process.exitCode=code===0?0:1;});
}else{
 const {app,BrowserWindow}=require('electron'),root=path.resolve(__dirname,'..'),input=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),out=path.resolve(process.argv[3]);
 fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-public-art-')));
 app.whenReady().then(async()=>{try{
  const cases=input.results.flatMap(r=>r.rows.filter(e=>r.id==='12'?[51,52,54,55].includes(e.number):e.number===1).map(e=>({id:r.id,number:e.number,title:r.title,sources:e.imageSources})));
  if(cases.length!==7||cases.some(c=>!c.sources?.length||c.sources.some(u=>new URL(u).protocol!=='https:')))throw Error('Incomplete public artwork input');
  const win=new BrowserWindow({show:false,width:1100,height:1600,webPreferences:{offscreen:true,backgroundThrottling:false,contextIsolation:true,nodeIntegration:false,sandbox:true}});win.webContents.on('paint',()=>{});
  await win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent('<html><body style="padding:24px"><main class="detail-main"><h2>Public episode artwork verification</h2><div id="samples" class="ep-list" style="display:grid;grid-template-columns:repeat(2,1fr);gap:18px"></div></main></body></html>'));
  await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8'));
  const source=fs.readFileSync(path.join(root,'src/app.js'),'utf8'),js=code=>win.webContents.executeJavaScript(code);
  await js(source.slice(source.indexOf('function setEpisodeThumb('),source.indexOf('function retryEpisodeMetadata('))+';void 0;');
  await js('globalThis.samples='+JSON.stringify(cases)+';void 0;');
  const results=await js('('+async function(){
   return Promise.all(samples.map(async c=>{
    const row=document.createElement('article');row.className='ep';row.innerHTML='<div class="thumb thumb-pending" data-episode-only="1" style="width:100%;aspect-ratio:16/9"><img hidden alt="Episode still"></div><h3></h3>';
    row.querySelector('h3').textContent=c.title+' · Episode '+c.number;row.querySelector('.thumb').dataset.episodeArt=c.id+'|'+c.number;document.querySelector('#samples').appendChild(row);
    const img=row.querySelector('img'),start=performance.now();let firstReady=null;
    img.addEventListener('load',()=>{if(firstReady===null)firstReady=Math.round(performance.now()-start);});
    setEpisodeThumb(row,c.sources);
    const probes=await Promise.all(c.sources.map(url=>new Promise(resolve=>{
     const probe=new Image(),timer=setTimeout(()=>resolve({url,error:'timeout'}),12000);
     probe.onload=()=>{clearTimeout(timer);resolve({url,width:probe.naturalWidth,height:probe.naturalHeight});};probe.onerror=()=>{clearTimeout(timer);resolve({url,error:'decode/load failed'});};probe.src=url;
    })));
    const end=performance.now()+3000;while((!img.complete||!img.naturalWidth)&&performance.now()<end)await new Promise(r=>setTimeout(r,25));
    await new Promise(r=>setTimeout(r,150));
    return {id:c.id,number:c.number,firstReadyMs:firstReady,width:img.naturalWidth,height:img.naturalHeight,target:Math.min(1280,Math.max(400,row.querySelector('.thumb').clientWidth*(window.devicePixelRatio||1))),selected:img.getAttribute('src'),visible:!img.hidden&&img.style.visibility!=='hidden'&&img.classList.contains('ready'),probes};
   }));
  }.toString()+')()');
  const passed=results.every(r=>r.visible&&r.width>0&&r.probes.some(p=>p.url===r.selected&&p.width===r.width)&&r.width>=Math.min(r.target,Math.max(...r.probes.map(p=>p.width||0)))/1.15);
  const report={passed,at:new Date().toISOString(),source:'actual setEpisodeThumb and native Chromium image loads; empty isolated profile',results};
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2));await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  fs.writeFileSync(path.join(out,'public-artwork.png'),(await win.webContents.capturePage()).toPNG());console.log(JSON.stringify(report,null,2));win.destroy();app.exit(passed?0:1);
 }catch(error){console.error(error.stack);app.exit(1);}});
}
