// Actual Home read controller and Views.home with generated delayed sources.
// No accounts/network; disposable Electron profile. Optional --expect-bounded.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const {spawnSync}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=spawnSync(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3]),...process.argv.slice(4)],{env,windowsHide:true,encoding:'utf8',timeout:15000});
 process.stdout.write(r.stdout||'');if(r.status!==0){process.stderr.write(r.stderr||String(r.error));process.exit(1);}
}else{
 const {app,BrowserWindow}=require('electron'),out=process.argv[2],root=path.resolve(__dirname,'..');
 app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-home-budget-')));fs.mkdirSync(out,{recursive:true});
 app.whenReady().then(async()=>{try{
  const win=new BrowserWindow({show:false,width:1100,height:760,webPreferences:{offscreen:true,backgroundThrottling:false,sandbox:true,contextIsolation:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});
  await win.loadURL('data:text/html,<main id="main"></main>');const js=s=>win.webContents.executeJavaScript(s);
  const source=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
  await js('('+function(){
   globalThis.calls={watching:0,airing:0,art:0,verify:0,trending:0};globalThis.frames=[];
   globalThis.App={renderId:1,view:'home',stale:id=>id!==App.renderId,libraries:[],settings:{}};
   globalThis.queueScope=()=> 'generated';globalThis.ANIME_ONLY=false;
   globalThis.homeOrder=()=>['yournext','trending'].map(id=>({id,on:true}));
   const delay=value=>new Promise(resolve=>setTimeout(()=>resolve(value),900));
   globalThis.queueWatching=()=>{calls.watching++;return delay([{anime:{id:'1',title:'Generated show'},progress:2}]);};
   globalThis.listAiring=()=>{calls.airing++;return delay([]);};
   globalThis.verifyQueueAiring=async rows=>{calls.verify++;return rows;};
   globalThis.QueueArt={load:()=>{calls.art++;return delay(null);},get:()=>''};
   globalThis.Kitsu={trending:async()=>{calls.trending++;return [{id:'2',title:'Generated discovery'}];},popularAiring:async()=>[],currentSeason:()=>({label:'Generated'})};
   globalThis.AniList={detailsCache:{}};globalThis.sfw=x=>x;globalThis.uniqueShows=x=>x;
   globalThis.buildQueue=(_r,_u,rows)=>rows.map(w=>({id:w.anime.id,title:w.anime.title}));
   globalThis.yourNextHero=(items,failed)=>'<section id="queue">'+(items.length?items.map(x=>x.title).join(','):(failed?'Queue is loading':'Empty'))+'</section>';
   globalThis.animeCard=a=>'<article>'+a.title+'</article>';globalThis.rail=(title,items)=>'<section><h2>'+title+'</h2>'+items.join('')+'</section>';
   globalThis.homeShelf=x=>x;globalThis.esc=String;
   globalThis.HomeRefresh={record(){},async refresh(b){b.nextRid=b.rid;document.querySelector('#main').innerHTML=await Views.home({},b.rid);}};
   new PerformanceObserver(list=>{globalThis.longTasks.push(...list.getEntries().map(e=>e.duration));}).observe({entryTypes:['longtask']});globalThis.longTasks=[];
  }.toString()+')();');
  await js(source.slice(source.indexOf('const HomeReads='),source.indexOf('/* ================================ VIEWS'))+';void 0;');
  await js('globalThis.Views=({'+source.slice(source.indexOf('  async home('),source.indexOf('  async homeAfter('))+'});void 0;');
  const report=await js('('+async function(){
   let running=true,last=performance.now();function frame(now){frames.push(now-last);last=now;if(running)requestAnimationFrame(frame);}requestAnimationFrame(frame);
   const started=performance.now(),html=await Views.home({},1);document.querySelector('#main').innerHTML=html;HomeReads.markPaint(1,html);
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const initialMs=performance.now()-started,initialText=document.querySelector('#main').textContent;
   await new Promise(r=>setTimeout(r,2100));running=false;
   return {initialMs,initialText,finalText:document.querySelector('#main').textContent,calls,longTasks,frameCount:frames.length,maxFrameMs:Math.max(...frames),pending:HomeReads.active.pending.size};
  }.toString()+')()');
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
  if(!report.initialText.includes('Generated discovery')||!report.finalText.includes('Generated show')||report.calls.watching!==1||report.calls.art!==1||report.pending)throw Error('Home hydration or coalescing failed');
  if(process.argv.includes('--expect-bounded')&&report.initialMs>800)throw Error('Initial Home exceeded the single-budget acceptance window');
  win.destroy();app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}});
}
