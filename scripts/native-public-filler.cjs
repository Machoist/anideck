// Actual filler UI with classifications produced by check-public-filler.cjs.
// Episode rows are a DOM fixture, not a streaming-availability assertion.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const {spawnSync}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=spawnSync(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3]),path.resolve(process.argv[4])],{env,windowsHide:true,encoding:'utf8',timeout:20000});process.stdout.write(r.stdout||'');if(r.status!==0){process.stderr.write(r.stderr||String(r.error));process.exit(1);}
}else{
 const {app,BrowserWindow}=require('electron'),input=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),out=process.argv[3],root=path.resolve(__dirname,'..');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-public-filler-')));
 app.whenReady().then(async()=>{try{
  if(!input.passed)throw Error('Public classifications did not pass');
  const win=new BrowserWindow({show:false,width:1100,height:780,webPreferences:{offscreen:true,backgroundThrottling:false,sandbox:true,contextIsolation:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});
  await win.loadURL('data:text/html,<html><body style="padding:28px"><main><section class="detail-main"></section></main></body></html>');const js=s=>win.webContents.executeJavaScript(s);
  await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8')+fs.readFileSync(path.join(root,'src/filler.css'),'utf8'));
  await js('globalThis.App={settings:{episodeFiller:{}},stale:()=>false,saveSettings:async()=>{}};void 0;');await js(fs.readFileSync(path.join(root,'src/filler.js'),'utf8')+';void 0;');
  const results=[];
  for(const sample of input.results){
   await js('globalThis.sample='+JSON.stringify(sample)+';void 0;');
   const result=await js('('+async function(){
    const filler=sample.filler[0],chosen=sample.rows.filter(r=>Math.abs(r.number-filler)<=1),panel=document.querySelector('.detail-main');
    if(chosen.length<3||!chosen.some(r=>r.classification!=='filler'))throw Error('Need both filler and non-filler rows');
    panel.innerHTML='<h1></h1><button class="link-btn ep-sort">Oldest first</button><div class="ep-list"></div>';panel.querySelector('h1').textContent=sample.identity.title;
    for(const info of chosen){const row=document.createElement('article');row.className='ep';row.dataset.num=String(info.number);row.innerHTML='<button class="card"><div class="thumb" style="height:130px;background:linear-gradient(135deg,#343047,#191723)"></div></button><div class="ep-num">Episode '+info.number+'</div>';panel.querySelector('.ep-list').appendChild(row);}
    const originals=[...panel.querySelectorAll('.ep')],snapshot=()=>originals.map(r=>({number:Number(r.dataset.num),hidden:r.hidden,label:r.querySelector('.episode-classification')?.textContent||''}));
    FillerEpisodes.read=async()=>{const rows=new Map(chosen.map(r=>[r.number,r]));rows.guideReady=true;return rows;};
    await FillerEpisodes.mount({id:sample.identity.kitsuId,al:{id:sample.identity.alId,malId:sample.identity.malId}},1);
    const before=snapshot();if(before.some((r,i)=>r.hidden||(r.label==='Filler')!==(chosen[i].classification==='filler')))throw Error('Incorrect initial badge');
    await panel.querySelector('[data-filler=hide]').onclick();const hidden=snapshot();if(hidden.some((r,i)=>r.hidden!==(chosen[i].classification==='filler')))throw Error('Wrong rows hidden');
    await panel.querySelector('[data-filler=hide]').onclick();const restored=snapshot();if(restored.some(r=>r.hidden)||originals.some((r,i)=>panel.querySelectorAll('.ep')[i]!==r))throw Error('Rows were replaced or not restored');
    return {title:sample.identity.title,before,hidden,restored,originalRowsRetained:true};
   }.toString()+')()');results.push(result);
   await js('new Promise(r=>setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(r)),500))');fs.writeFileSync(path.join(out,sample.identity.alId+'.png'),(await win.webContents.capturePage()).toPNG());
  }
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({passed:true,source:'actual mount/styles with live-verified public classifications; generated DOM rows and isolated settings',results},null,2));console.log('Public filler native UI passed for '+results.length+' titles');win.destroy();app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}});
}
