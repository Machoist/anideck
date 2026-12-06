// Actual search shortcuts and dock CSS, isolated generated scrollable page.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const {spawn}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=spawn(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3])],{env,windowsHide:true,stdio:'inherit'});
 const timer=setTimeout(()=>child.kill(),25000);child.on('exit',code=>{clearTimeout(timer);process.exitCode=code===0?0:1;});
}else{
 const {app,BrowserWindow}=require('electron'),root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]);
 fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-search-focus-')));
 app.whenReady().then(async()=>{let win;try{
  const source=fs.readFileSync(path.join(root,'src/app.js'),'utf8').replace(/\r\n/g,'\n');
  const begin=source.indexOf("document.addEventListener('keydown', (e) => {\n      if ((e.ctrlKey");
  if(begin<0)throw Error('Search keyboard handler not found');
  const handler=source.slice(begin,source.indexOf('\n    });',begin)+8);
  const helper=source.slice(source.indexOf('function focusDockSearch()'));
  win=new BrowserWindow({show:false,width:1200,height:760,webPreferences:{offscreen:true,sandbox:true,contextIsolation:true,nodeIntegration:false}});
  await win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent('<body><div id="shell"><main id="main"><div style="height:5000px">Generated long page</div></main><div class="topbar"><label>Search <input id="tb-q" value="One Piece"></label></div></div><div id="player" hidden></div><div id="modal" hidden></div></body>'));
  await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8')+'body{margin:0}#shell{display:block;height:100vh}#main{height:100vh;overflow:auto}.topbar{position:fixed}');
  await win.webContents.executeJavaScript('window.$=s=>document.querySelector(s);window.actionForKey=e=>e.key==="/"?"search":null;'+helper+'\n'+handler);
  const results=[];
  for(const key of ['Meta','Control','slash']){
   await win.webContents.executeJavaScript('document.activeElement.blur();document.querySelector(".topbar").classList.remove("auto-reveal");document.querySelector("#main").scrollTop=1700;window.scrollTo(0,0)');
   await new Promise(r=>setTimeout(r,450));
   const before=await win.webContents.executeJavaScript('({page:scrollY,main:document.querySelector("#main").scrollTop})');
   await win.webContents.executeJavaScript('document.body.dispatchEvent(new KeyboardEvent("keydown",{key:'+JSON.stringify(key==='slash'?'/':'f')+',metaKey:'+(key==='Meta')+',ctrlKey:'+(key==='Control')+',bubbles:true,cancelable:true}))');
   for(const delay of [0,100,450]){
    if(delay)await new Promise(r=>setTimeout(r,delay));
    await win.webContents.sendInputEvent({type:'mouseMove',x:300,y:200});
    const after=await win.webContents.executeJavaScript('({page:scrollY,main:document.querySelector("#main").scrollTop,focused:document.activeElement.id,revealed:document.querySelector(".topbar").classList.contains("auto-reveal"),start:document.querySelector("#tb-q").selectionStart,end:document.querySelector("#tb-q").selectionEnd})');
    if(after.page!==before.page||after.main!==before.main||after.focused!=='tb-q'||!after.revealed||after.start!==0||after.end!==9)throw Error(key+' search focus or scroll changed: '+JSON.stringify({before,after}));
    results.push({key,delay,...after});
   }
  }
  await win.webContents.executeJavaScript('document.body.dispatchEvent(new PointerEvent("pointerdown",{clientX:300,clientY:200,bubbles:true}))');
  if(await win.webContents.executeJavaScript('document.querySelector(".topbar").classList.contains("auto-reveal")'))throw Error('Outside click did not dismiss search');
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({passed:true,results},null,2));
  fs.writeFileSync(path.join(out,'search.png'),(await win.webContents.capturePage()).toPNG());
  console.log('Search focus: Cmd+F, Ctrl+F and / preserve scroll and search focus through reveal and native mouse movement; outside click dismisses.');app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}finally{if(win&&!win.isDestroyed())win.destroy();}});
}
