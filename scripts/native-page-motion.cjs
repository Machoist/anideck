/* Actual App.nav, title panel commits, SmoothWheel and CSS; generated catalog only. */
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const [binary,appRoot,output]=process.argv.slice(2);if(!output)throw Error('Usage: node scripts/native-page-motion.cjs electron.exe app-root output');
const root=path.resolve(appRoot),out=path.resolve(output),dir=fs.mkdtempSync(path.join(path.resolve('..'),'anideck-page-motion-'));fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(dir,'probe.cjs'),`
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');app.setPath('userData',path.join(__dirname,'device'));app.setPath('sessionData',path.join(__dirname,'device'));const root=${JSON.stringify(root)},out=${JSON.stringify(out)},wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{try{
const win=new BrowserWindow({show:false,width:1200,height:850,webPreferences:{offscreen:true,backgroundThrottling:false,contextIsolation:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});win.webContents.setFrameRate(60);
await win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent('<!doctype html><html><body><button id="tb-back"></button><main id="main" style="height:780px;overflow:auto"></main></body></html>'));
await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8')+fs.readFileSync(path.join(root,'src/brand.css'),'utf8'));
win.webContents.debugger.attach('1.3');const media=value=>win.webContents.debugger.sendCommand('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value}]});await media('no-preference');
const js=code=>win.webContents.executeJavaScript(code);await js(fs.readFileSync(path.join(root,'src/title-panels.js'),'utf8')+';void 0;');
await js('('+function(){
 globalThis.$=s=>document.querySelector(s);globalThis.showTint=()=>{};globalThis.setWindowTitle=()=>{};globalThis.updateRailArrows=()=>{};globalThis.esc=String;globalThis.skeleton=()=>'<div class="skel sk-banner"></div>';
 globalThis.App={view:null,params:{},history:[],selected:new Set(),renderId:0,settings:{},closeEpMenu(){},markNav(){},clearSelection(){},mountPageShortcuts(){},stale(id){return id!==this.renderId;}};
 globalThis.Views={};globalThis.after=[];globalThis.html=(params)=>'<div class="detail-hero" style="height:360px;background:#252033"><div class="hero-text"><h1><img class="hero-logo ready" alt="AniDeck title fixture" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22100%22%3E%3Ctext x=%220%22 y=%2270%22 fill=%22white%22 font-size=%2240%22%3EANI DECK%3C/text%3E%3C/svg%3E"></h1></div></div><div class="detail-body"><aside><div id="title-story" data-story-ready="true"><p>Preserved title introduction.</p></div></aside><section class="detail-main"><nav class="title-sections">'+['episodes','discussion','friends'].map(tab=>'<button class="title-section '+((params.tab||'episodes')===tab?'active':'')+'" aria-current="'+((params.tab||'episodes')===tab?'page':'false')+'" data-tab="'+tab+'">'+tab+'</button>').join('')+'</nav><div class="fixture-panel" style="height:700px;padding:24px"><h2>'+ (params.tab||'episodes')+'</h2><p>Generated panel for title '+params.id+'</p><button>Panel action</button></div></section></div>';
 Views.anime=async params=>html(params);Views.animeAfter=(params,rid,options)=>after.push({params,rid,options});
}.toString()+')();void 0;');
const source=fs.readFileSync(path.join(root,'src/app.js'),'utf8'),start=source.indexOf('  nav(view, params = {}'),end=source.indexOf('  // Re-draws the current page',start),method=source.slice(start,end).trim().replace(/,$/,'');await js('App.nav=({'+method+'}).nav;void 0;');await js(fs.readFileSync(path.join(root,'src/smooth-wheel.js'),'utf8')+';void 0;');
const initial=await js('('+async function(){const wait=ms=>new Promise(r=>setTimeout(r,ms));await App.nav('anime',{id:'al:1'});await wait(45);const hero=document.querySelector('.detail-hero'),style=getComputedStyle(hero),result={opacity:Number(style.opacity),animation:style.animationName,duration:style.animationDuration,heroChildAnimation:getComputedStyle(hero.querySelector('h1')).animationName};await wait(260);result.settled=Number(getComputedStyle(hero).opacity);return result;}.toString()+')()');
if(!(initial.opacity>.65&&initial.opacity<1&&initial.settled===1&&initial.heroChildAnimation==='none'))throw Error('Page entrance failed: '+JSON.stringify(initial));
const tabs=await js('('+async function(){
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),expect=(ok,message)=>{if(!ok)throw Error(message);},root=$('#main'),hero=root.querySelector('.detail-hero'),logo=hero.querySelector('img'),sidebar=root.querySelector('aside'),nav=root.querySelector('.title-sections'),button=nav.querySelector('[data-tab="discussion"]');button.focus({preventScroll:true});
 await App.nav('anime',{id:'al:1',tab:'discussion'},false,true);await wait(40);const panel=root.querySelector('.fixture-panel'),opacity=Number(getComputedStyle(panel).opacity);expect(opacity>.7&&opacity<1,'Tab intermediate frame missing');expect(root.querySelector('.detail-hero')===hero&&hero.querySelector('img')===logo,'Hero/logo replaced');expect(root.querySelector('aside')===sidebar&&root.querySelector('.title-sections')===nav&&document.activeElement===button,'Sidebar/tab focus replaced');expect(after.at(-1).options.retainedTitle,'After hook missed retention');
 await wait(220);root.scrollTop=120;await wait(40);const scroll=root.scrollTop;await App.nav('anime',{id:'al:1',tab:'friends'},false,true);expect(root.scrollTop===scroll,'Tab changed scroll');
 let finish;Views.anime=params=>params.tab==='discussion'?new Promise(resolve=>finish=()=>resolve(html(params))):Promise.resolve(html(params));const stale=App.nav('anime',{id:'al:1',tab:'discussion'},false,true);await Promise.resolve();await App.nav('anime',{id:'al:1',tab:'episodes'},false,true);finish();await stale;expect(root.querySelector('.fixture-panel h2').textContent==='episodes','Stale tab overwrote the latest');expect(root.querySelector('.detail-hero')===hero,'Rapid tabs replaced hero');
 await App.nav('anime',{id:'al:2',tab:'episodes'},false,true);expect(root.querySelector('.detail-hero')!==hero,'Another title incorrectly retained old content'); root.classList.remove('manual-scroll');root.querySelector('.fixture-panel').classList.add('title-panel-enter');const wheel=new WheelEvent('wheel',{deltaY:100,bubbles:true,cancelable:true});root.dispatchEvent(wheel);expect(!wheel.defaultPrevented&&getComputedStyle(root.querySelector('.fixture-panel')).animationName==='none','Input did not cancel local motion');
return {heroAndLogoRetained:true,sidebarAndFocusedNavRetained:true,tabOpacity:opacity,scrollPreserved:scroll,staleTabSuppressed:true,inputUnblocked:true,otherTitleReplaced:true};
}.toString()+')()');
await wait(250);fs.writeFileSync(path.join(out,'title.png'),(await win.webContents.capturePage()).toPNG());
await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/filler.css'),'utf8'));
await js(fs.readFileSync(path.join(root,'src/filler.js'),'utf8')+';void 0;');
const refreshStart=source.indexOf('  refresh() {'),refreshEnd=source.indexOf('  back()',refreshStart);
await js('App.refresh=({'+source.slice(refreshStart,refreshEnd).trim().replace(/,$/,'')+'}).refresh;void 0;');
const refreshFrames=await js('('+async function(){
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),original=html,previousAfter=Views.animeAfter;
 globalThis.html=params=>{const template=document.createElement('template');template.innerHTML=original(params);template.content.querySelector('.fixture-panel').outerHTML='<button class="ep-sort">Oldest first</button><div class="ep-list"><article class="ep" data-num="1"><div class="thumb"></div><h3>Generated episode</h3></article></div>';return template.innerHTML;};
 Views.anime=async params=>html(params);FillerEpisodes.read=async()=>new Map();App.settings.episodeFiller={'al:2':{indicators:false,hide:false}};
 Views.animeAfter=async(params,rid,options)=>{previousAfter(params,rid,options);await FillerEpisodes.mount({id:params.id},rid);};
 const root=document.querySelector('#main');root.classList.remove('manual-scroll');root.scrollTop=0;
 const frames=[];
 for(let cycle=0;cycle<3;cycle++){
  await App.refresh();const panel=root.querySelector('.detail-main'),nav=panel.querySelector('.title-sections');
  TitlePanels.commit({root,panel,nav},html(App.params),{animate:false});await Views.animeAfter(App.params,App.renderId,{retainedTitle:true});
  for(const delay of [0,35,70,110]){
   if(delay)await wait(delay);const controls=root.querySelector('.filler-tools');let opacity=1;const animations=[];
   for(let el=controls;el&&el!==root.parentElement;el=el.parentElement){const style=getComputedStyle(el);opacity*=Number(style.opacity);if(style.animationName!=='none')animations.push(style.animationName);}
   const contentAnimations=[...panel.children].filter(el=>el!==nav).map(el=>getComputedStyle(el).animationName).filter(name=>name!=='none');
   const state={cycle,delay,controls:root.querySelectorAll('.filler-tools').length,buttons:root.querySelectorAll('[data-filler]').length,opacity,animations,contentAnimations};
   if(state.controls!==1||state.buttons!==2||opacity!==1||animations.length||contentAnimations.length)throw Error('Refresh replayed episode-area motion: '+JSON.stringify(state));frames.push(state);
  }
 }
 return frames;
}.toString()+')()');
fs.writeFileSync(path.join(out,'refresh-filler.png'),(await win.webContents.capturePage()).toPNG());
const reduced=async body=>js('('+async function(body){document.body.classList.toggle('reduce-motion',body);await App.nav('anime',{id:'al:3'});return getComputedStyle(document.querySelector('.detail-hero')).animationName;}.toString()+')('+body+')');
if(await reduced(true)!=='none')throw Error('App reduced motion animated');await js('document.body.classList.remove("reduce-motion");void 0;');await media('reduce');if(await reduced(false)!=='none')throw Error('OS reduced motion animated');
await media('no-preference');await js('document.body.style.background="#101015";document.querySelector("#main").className="";document.querySelector("#main").innerHTML='+JSON.stringify('<div style="padding:40px"><h2>Loading shelf fixture</h2><div class="sk-rail" style="width:min(520px,100%);margin-top:20px">'+Array.from({length:7},()=>'<div class="sk-card"><div class="skel sk-poster"></div><div class="skel sk-line"></div></div>').join('')+'</div></div>')+';void 0;');await wait(80);
const clipping=await js('(()=>{const rail=document.querySelector(".sk-rail"),poster=rail.querySelector(".sk-poster"),s=getComputedStyle(rail),p=getComputedStyle(poster),r=rail.getBoundingClientRect();return {overflow:s.overflow,contain:s.contain,posterOverflow:p.overflow,posterIsolation:p.isolation,animation:p.animationName,right:r.right,left:r.left,top:r.top,bottom:r.bottom}})()');if(clipping.overflow!=='hidden'||!clipping.contain.includes('paint')||clipping.posterOverflow!=='hidden')throw Error('Shimmer containment failed');
const a=await win.webContents.capturePage();await wait(180);const b=await win.webContents.capturePage(),pa=a.toBitmap(),pb=b.toBitmap(),width=a.getSize().width;for(const x of [Math.floor(clipping.left)-3,Math.ceil(clipping.right)+3])for(let y=Math.ceil(clipping.top);y<Math.floor(clipping.bottom);y++){const n=(y*width+x)*4;if(!pa.subarray(n,n+4).equals(pb.subarray(n,n+4)))throw Error('Animated paint escaped shelf gutter');}fs.writeFileSync(path.join(out,'shimmer.png'),b.toPNG());
win.setContentSize(480,800);await wait(100);const narrow=await js('(()=>{const root=document.querySelector("#main"),r=document.querySelector(".sk-rail").getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&root.scrollWidth<=root.clientWidth})()');if(!narrow)throw Error('Narrow shelf overflow');fs.writeFileSync(path.join(out,'shimmer-narrow.png'),(await win.webContents.capturePage()).toPNG());
await media('reduce');const shimmerReduced=await js('getComputedStyle(document.querySelector(".sk-poster")).animationName');if(shimmerReduced!=='none')throw Error('Reduced-motion shimmer still animated');
fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({initial,tabs,refreshFrames,clipping,shimmerGuttersStable:true,narrowShelfContained:narrow,appAndOSReducedMotion:true},null,2));console.log('Native page motion check passed');win.destroy();app.exit(0);
}catch(error){console.error(error);app.exit(1);}});
`);
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=spawnSync(path.resolve(binary),[path.join(dir,'probe.cjs')],{env,windowsHide:true,encoding:'utf8',timeout:25000});process.stdout.write(result.stdout||'');if(result.status!==0||!result.stdout?.includes('Native page motion check passed')){process.stderr.write(result.stderr||String(result.error));process.exit(1);}
