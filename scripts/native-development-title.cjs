// Real window-title events with the actual main-process source hook; disposable profile.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3])],{env,windowsHide:true,encoding:'utf8',timeout:15000});process.stdout.write(r.stdout||'');if(r.status!==0){process.stderr.write(r.stderr||String(r.error));process.exit(1);}
}else{
 const {app,BrowserWindow}=require('electron'),out=process.argv[2];app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-window-title-')));app.on('window-all-closed',()=>{});
 app.whenReady().then(async()=>{try{
  const source=fs.readFileSync(path.join(__dirname,'../main.js'),'utf8'),start=source.indexOf('  // Source and installed windows can coexist;'),hook=source.slice(start,source.indexOf("  win.on('closed'",start));if(start<0||!hook.includes('page-title-updated'))throw Error('Window title hook missing');
  const rows=[];
  for(const [name,isPackaged,smokeTest]of [['development',false,false],['packaged',true,false],['smoke',false,true]]){
   const win=new BrowserWindow({show:false,webPreferences:{offscreen:true,sandbox:true,contextIsolation:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});
   new Function('app','smokeTest','win',hook)({isPackaged},smokeTest,win);
   await win.loadURL('data:text/html,<title>Home</title>');await new Promise(r=>setTimeout(r,30));const initial=win.getTitle();
   await win.webContents.executeJavaScript('document.title="One Piece";void 0;');await new Promise(r=>setTimeout(r,30));const navigated=win.getTitle(),prefix=name==='development'?'[Development] ':'';
   if(initial!==prefix+'Home'||navigated!==prefix+'One Piece')throw Error('Incorrect title identity: '+JSON.stringify({name,initial,navigated}));rows.push({name,initial,navigated});win.destroy();
  }
  fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(rows,null,2));console.log(JSON.stringify(rows));app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}});
}
