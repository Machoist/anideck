// Real My List renderer with generated entries; no tracker credentials or network access.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const [binary,appRoot,output]=process.argv.slice(2);if(!output)throw Error('Usage: node scripts/native-mylist-batches.cjs electron app-root output');
const root=path.resolve(appRoot),out=path.resolve(output),dir=fs.mkdtempSync(path.join(path.resolve('..'),'anideck-mylist-batches-'));fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(dir,'probe.cjs'),`
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');app.setPath('userData',path.join(__dirname,'device'));app.setPath('sessionData',path.join(__dirname,'device'));
const root=${JSON.stringify(root)},out=${JSON.stringify(out)},wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{try{
 const win=new BrowserWindow({show:false,width:2540,height:1000,webPreferences:{offscreen:true,backgroundThrottling:false,contextIsolation:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});
 await win.loadURL('data:text/html,<html><body><main id="main"></main></body></html>');await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8'));
 const js=s=>win.webContents.executeJavaScript(s),source=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
 await js('('+function(){
  globalThis.$=s=>document.querySelector(s);globalThis.esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');globalThis.icon=()=>'';globalThis.norm=s=>String(s||'').toLowerCase();globalThis.STATUS_LABELS={current:'Watching',planned:'Planning'};globalThis.listTrack=()=>'';globalThis.listStats=()=>'';globalThis.posterSkeleton=()=>'';globalThis.listAiring=async()=>()=>null;globalThis.untilText=()=>'';globalThis.notices=[];globalThis.toast=s=>notices.push(s);
  globalThis.App={settings:{myListView:'grid'},params:{},renderId:1,stale:n=>n!==App.renderId};
  const poster='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="270"><rect width="180" height="270" fill="#6550a0"/><text x="25" y="140" fill="white" font-size="26">AniDeck</text></svg>');
  globalThis.entries=Array.from({length:135},(_,i)=>({id:String(i+1),status:'planned',progress:0,anime:{id:String(i+1),title:'Generated title '+(i+1),titles:['Generated title '+(i+1)],poster,episodes:12,subtype:'TV',year:'2024',genres:[]}}));globalThis.reads=[];globalThis.fail=false;
  globalThis.Tracker={name:'Fixture',loggedIn:()=>true,list:async(tab,offset,limit)=>{if(limit!==500){reads.push({offset,limit});if(fail)throw Error('Fixture offline');}return {entries:entries.slice(offset,offset+(limit===500?limit:Math.min(20,limit))),total:entries.length};}};
 }.toString()+')();void 0;');
 const helper=source.indexOf('function myListBatchTarget('),score=source.indexOf('function myListScoreButton('),a=helper<0?score:helper,b=source.indexOf('\\n',score);await js(source.slice(a,b)+';void 0;');
 const begin=source.indexOf('  async mylist('),end=source.indexOf('  async browse(',begin);await js('globalThis.Views=({'+source.slice(begin,end)+'});void 0;');
 await js('(async()=>{document.querySelector("#main").innerHTML=await Views.mylist({tab:"planned"});await Views.mylistAfter({tab:"planned"},1)})()');await wait(150);
 const snapshot=()=>js('(()=>{document.querySelectorAll("img").forEach(i=>{i.style.transition="none";i.classList.add("ready")});const box=document.querySelector("#ml-items"),cards=[...box.querySelectorAll(".ml-card")],columns=getComputedStyle(box).gridTemplateColumns.split(" ").filter(Boolean).length;return {count:cards.length,columns,remaining:document.querySelector("#ml-load")?.textContent||"",ids:cards.map(c=>c.dataset.aid)}})()');
 const initial=await snapshot();if(initial.count<40||initial.count%initial.columns)throw Error('Initial row incomplete '+JSON.stringify(initial));
 await wait(100);fs.writeFileSync(path.join(out,'wide.png'),(await win.webContents.capturePage()).toPNG());
 await js('document.querySelector("#ml-load").onclick()');const next=await snapshot();if(next.count<=initial.count||next.count%next.columns)throw Error('Next batch incomplete');
 await js('fail=true;void 0;');await js('document.querySelector("#ml-load").onclick()');if((await snapshot()).count!==next.count)throw Error('Failure discarded loaded cards');await js('fail=false;void 0;');
 win.setSize(1230,1000);await wait(250);const resized=await snapshot();if(resized.columns===initial.columns||resized.count%resized.columns||(next.count%resized.columns&&resized.count<=next.count))throw Error('Resize left row incomplete '+JSON.stringify(resized));
 await wait(100);fs.writeFileSync(path.join(out,'narrow.png'),(await win.webContents.capturePage()).toPNG());
 while(await js('!!document.querySelector("#ml-load")'))await js('document.querySelector("#ml-load").onclick()');
 const final=await snapshot();if(final.count!==135||new Set(final.ids).size!==135)throw Error('Missing or duplicate titles');
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({initial,next,resized,finalCount:final.count,reads:await js('reads')},null,2));console.log('Native My List batches passed');win.destroy();app.exit(0);
 }catch(error){console.error(error);app.exit(1);}});
`);
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=spawnSync(path.resolve(binary),[path.join(dir,'probe.cjs')],{env,windowsHide:true,encoding:'utf8',timeout:20000});process.stdout.write(result.stdout||'');if(result.status!==0||!result.stdout?.includes('Native My List batches passed')){process.stderr.write(result.stderr||String(result.error));process.exit(1);}
