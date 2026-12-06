// Actual source picker in isolated Chromium; generated settings only, no account/network access.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const [binary,appRoot,output]=process.argv.slice(2);if(!output)throw Error('Usage: node scripts/native-shuffle-source.cjs electron app-root output');
const root=path.resolve(appRoot),out=path.resolve(output),dir=fs.mkdtempSync(path.join(path.resolve('..'),'anideck-shuffle-source-'));fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(dir,'probe.cjs'),`
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');app.setPath('userData',path.join(__dirname,'device'));app.setPath('sessionData',path.join(__dirname,'device'));
const root=${JSON.stringify(root)},out=${JSON.stringify(out)},wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{try{
 const win=new BrowserWindow({show:false,width:900,height:650,webPreferences:{offscreen:true,backgroundThrottling:false,contextIsolation:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});
 await win.loadURL('data:text/html,<html><body><main><h1>Home screen</h1><p id="shuffle-cur">Planning list</p></main></body></html>');await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8'));
 const js=s=>win.webContents.executeJavaScript(s),source=fs.readFileSync(path.join(root,'src/app.js'),'utf8'),a=source.indexOf('const SHUFFLE_FROM ='),b=source.indexOf('// A random popular anime',a);
 await js('globalThis.$=s=>document.querySelector(s);globalThis.esc=s=>String(s);globalThis.Jellyfin={connected:()=>false};globalThis.saves=0;globalThis.App={settings:{shuffleFrom:"planning"},shuffleSource(){return this.settings.shuffleFrom;},saveSettings:async()=>{saves++;}};void 0;');
 await js(source.slice(a,b)+';pickShuffleSource();void 0;');await wait(300);
 const choices=await js('[...document.querySelectorAll(".radio-row")].map(x=>x.dataset.v)');if(JSON.stringify(choices)!=='["planning","popular","catalog"]')throw Error('Missing source choice');
 fs.writeFileSync(path.join(out,'wide.png'),(await win.webContents.capturePage()).toPNG());
 await js('document.querySelector("[data-v=catalog]").click();void 0;');await wait(20);
 if(!await js('App.settings.shuffleFrom==="catalog"&&saves===1&&!document.querySelector("#entry-pop")&&document.querySelector("#shuffle-cur").textContent==="Wider catalog"'))throw Error('Choice failed to save');
 await js('pickShuffleSource();void 0;');win.setSize(420,650);await wait(300);
 const state=await js('({selected:document.querySelector("[data-v=catalog]").getAttribute("aria-checked"),right:document.querySelector(".entry-pop").getBoundingClientRect().right,width:innerWidth})');if(state.selected!=='true'||state.right>state.width)throw Error('Selected state or narrow containment failed: '+JSON.stringify(state));
 fs.writeFileSync(path.join(out,'narrow.png'),(await win.webContents.capturePage()).toPNG());
 console.log('Native shuffle source picker passed');win.destroy();app.exit(0);
 }catch(error){console.error(error);app.exit(1);}});
`);
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=spawnSync(path.resolve(binary),[path.join(dir,'probe.cjs')],{env,windowsHide:true,encoding:'utf8',timeout:15000});process.stdout.write(result.stdout||'');if(result.status!==0||!result.stdout?.includes('Native shuffle source picker passed')){process.stderr.write(result.stderr||String(result.error));process.exit(1);}
