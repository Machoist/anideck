const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../main.js'),'utf8'),code=source.slice(source.indexOf('// ---------- release notifications'),source.indexOf('// ---------- Streaming'));
function fixture({packaged=true,testBuild=false,platform='win32',assets=[],reportedVersion='1.1.0'}={}){const handlers={},timers=[],opened=[],updates=[],installs=[];let reads=0;
 const autoUpdater={once(){},setFeedURL:feed=>installs.push(feed.url),checkForUpdates:async()=>({isUpdateAvailable:true,updateInfo:{version:reportedVersion}}),downloadUpdate:async()=>installs.push('download'),quitAndInstall:()=>installs.push('restart')};
 const ctx={process:{platform},app:{isPackaged:packaged,getVersion:()=> '1.0.0'},smokeTest:false,CONFIG_FILE:'fixture',readJson:()=>({}),require:p=>p==='./package.json'?{testBuild}:p==='electron-updater'?{autoUpdater}:require('../src/release-check.cjs'),net:{fetch:async()=>{reads++;return {ok:true,status:200,json:async()=>({tag_name:'v1.1.0',assets:assets.map(name=>({name}))})};}},shell:{openExternal:async url=>opened.push(url)},BrowserWindow:{getAllWindows:()=>[{webContents:{send:(_event,value)=>updates.push(value)}}]},ipcMain:{handle:(key,fn)=>handlers[key]=fn},setTimeout:fn=>{timers.push(fn);return {unref(){}};},setInterval:fn=>{timers.push(fn);return {unref(){}};}};
 vm.runInNewContext(code+';setupUpdater();',ctx);return {handlers,timers,opened,updates,installs,autoUpdater,get reads(){return reads;}};
}
test('installed release schedules discovery and the open action only opens the verified GitHub page',async()=>{const f=fixture();assert.equal(f.timers.length,2);assert.equal(await f.handlers['update:open'](),false);await f.timers[0]();assert.equal(f.reads,1);const state=f.handlers['update:state']();assert.equal(state.state,'available');assert.equal(state.autoCheck,true);assert.equal(await f.handlers['update:open'](),true);assert.deepEqual(f.opened,['https://github.com/Machoist/anideck/releases/tag/v1.1.0']);});
test('test previews can discover releases, while test and development builds use manual installation',async()=>{for(const mode of [{testBuild:'preview-fixture'},{packaged:false}]){const f=fixture({...mode,assets:['latest.yml']});assert.equal(f.timers.length,mode.testBuild?2:0);assert.equal(f.reads,0);assert.equal(f.handlers['update:state']().autoCheck,!!mode.testBuild);const state=await f.handlers['update:check']();assert.equal(state.state,'available');assert.equal(state.canInstall,false);assert.equal(f.reads,1);assert.equal(f.opened.length,0);await f.handlers['update:install']();assert.equal(f.opened.length,1);}});

test('a click installs the verified release on Windows and macOS without auto-downloading',async()=>{
 for(const [platform,metadata] of [['win32','latest.yml'],['darwin','latest-mac.yml']]){
  const f=fixture({platform,assets:[metadata]});
  await f.timers[0]();
  assert.equal(f.handlers['update:state']().canInstall,true);
  assert.deepEqual(f.installs,[]);
  await Promise.all([f.handlers['update:install'](),f.handlers['update:install']()]);
  assert.deepEqual(f.installs,['https://github.com/Machoist/anideck/releases/download/v1.1.0/','download','restart']);
  assert.equal(f.autoUpdater.autoDownload,false);
  assert.equal(f.autoUpdater.autoInstallOnAppQuit,false);
 }
});
test('a mismatched updater version never downloads or restarts',async()=>{
 const f=fixture({assets:['latest.yml'],reportedVersion:'1.2.0'});
 await f.timers[0]();
 await assert.rejects(f.handlers['update:install'](),/does not match/);
 assert.equal(f.installs.length,1);
 assert.equal(f.updates.at(-1).state,'available');
});
