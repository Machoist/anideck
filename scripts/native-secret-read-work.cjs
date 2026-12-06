// Actual secret:get IPC/preload and native safeStorage, generated fixture credentials only.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
if(!process.versions.electron){
 const {spawnSync}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=spawnSync(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3]),...process.argv.slice(4)],{env,windowsHide:true,encoding:'utf8',timeout:20000});process.stdout.write(r.stdout||'');if(r.status!==0){process.stderr.write(r.stderr||String(r.error));process.exit(1);}
}else{
 const {app,BrowserWindow,ipcMain,safeStorage}=require('electron'),out=process.argv[2],root=path.resolve(__dirname,'..');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-secret-work-')));
 app.whenReady().then(async()=>{try{
  const keys=['kitsuAuth','traktAuth','anilistAuth','jellyfinToken','anideckIdentity','anideckCloud'],expected=Object.fromEntries(keys.map((key,i)=>[key,'generated-local-fixture-'+i])),encrypted=safeStorage.isEncryptionAvailable();
  const file=path.join(out,'generated-secrets.json'),raw=Object.fromEntries(keys.map(key=>[key,encrypted?safeStorage.encryptString(expected[key]).toString('base64'):Buffer.from(expected[key]).toString('base64')]));fs.writeFileSync(file,JSON.stringify(raw));let decrypts=0,reads=0;
  const context={SECRETS_FILE:()=>file,readJson:(name,fallback)=>{reads++;try{return JSON.parse(fs.readFileSync(name,'utf8'));}catch{return fallback;}},safeStorage:{isEncryptionAvailable:()=>encrypted,decryptString:value=>{decrypts++;return safeStorage.decryptString(value);}},Buffer,ipcMain,Object};
  const source=fs.readFileSync(path.join(root,'main.js'),'utf8');vm.runInNewContext(source.slice(source.indexOf('// ---------- encrypted secrets'),source.indexOf('function writeSecret('))+source.match(/^ipcMain\.handle\('secret:get'.*$/m)[0],context);
  const win=new BrowserWindow({show:false,webPreferences:{preload:path.join(root,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false}});await win.loadURL('data:text/html,<html><body>Isolated credential-read verification</body></html>');
  const start=performance.now(),values=await win.webContents.executeJavaScript('Promise.all('+JSON.stringify(keys)+'.map(key=>window.native.getSecret(key)))');const elapsedMs=performance.now()-start;
  if(values.some((value,i)=>value!==expected[keys[i]]))throw Error('Generated credentials did not round-trip');
  const batch={lookups:keys.length,fileReads:reads,decrypts,elapsedMs};const beforeMissing=decrypts,missing=await win.webContents.executeJavaScript('window.native.getSecret("absent-generated-key")');if(missing!==null)throw Error('Missing key must return null');
  const missingDecrypts=decrypts-beforeMissing;
  if(process.argv.includes('--expect-targeted')&&((encrypted&&batch.decrypts!==keys.length)||missingDecrypts!==0))throw Error('Credential reads still decrypt unrelated entries');
  let corruptHandled=null;if(encrypted){raw.brokenGenerated=Buffer.from('generated-invalid-ciphertext').toString('base64');fs.writeFileSync(file,JSON.stringify(raw));corruptHandled=(await win.webContents.executeJavaScript('window.native.getSecret("brokenGenerated")'))===null;if(!corruptHandled)throw Error('Corrupt fixture credential should return null');}
  const validAfterCorrupt=await win.webContents.executeJavaScript('window.native.getSecret("kitsuAuth")');if(validAfterCorrupt!==expected.kitsuAuth)throw Error('Corrupt neighbor affected a valid credential');
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({source:'actual secret:get IPC and preload with native safeStorage; generated isolated file',passed:true,encryptionAvailable:encrypted,roundTrips:values.length,batch,missingDecrypts,corruptHandled,validAfterCorrupt:true,fixtureOnly:true},null,2));console.log(JSON.stringify({encryptionAvailable:encrypted,batch,missingDecrypts,corruptHandled}));win.destroy();app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}});
}
