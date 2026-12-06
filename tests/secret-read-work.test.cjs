'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('main.js','utf8'),start=source.indexOf('// ---------- encrypted secrets'),end=source.indexOf('function writeSecret(',start);
function fixture({encrypted=true,raw}={}){
 let disk=raw||{one:Buffer.from('generated-one').toString('base64'),two:Buffer.from('generated-two').toString('base64')},reads=0;const decrypted=[];
 const read=vm.runInNewContext(source.slice(start,end)+';readSecret',{readJson:()=>{reads++;return disk;},SECRETS_FILE:()=>'/generated-only',safeStorage:{isEncryptionAvailable:()=>encrypted,decryptString:value=>{const text=value.toString();decrypted.push(text);if(text==='corrupt')throw Error('unreadable');return text;}},Buffer,Object});
 return {read,decrypted,replace:value=>disk=value,get reads(){return reads;}};
}
test('a credential read decrypts only its own entry; missing/invalid keys decrypt nothing',()=>{
 const f=fixture();assert.equal(f.read('one'),'generated-one');assert.deepEqual(f.decrypted,['generated-one']);
 for(const key of ['missing','toString','__proto__',null,{},1])assert.equal(f.read(key),null);
 assert.equal(f.decrypted.length,1);assert.equal(f.read('two'),'generated-two');assert.equal(f.decrypted.length,2);
});
test('unreadable or malformed data cannot hide another valid credential',()=>{
 const f=fixture({raw:{bad:Buffer.from('corrupt').toString('base64'),one:Buffer.from('generated-one').toString('base64')}});assert.equal(f.read('one'),'generated-one');assert.equal(f.read('bad'),null);
 assert.deepEqual(f.decrypted,['generated-one','corrupt']);for(const raw of [null,[],42,{one:null},{one:{}}]){f.replace(raw);assert.equal(f.read('one'),null);}
});
test('existing unencrypted fallback and JSON credential strings retain their format',()=>{
 const token=JSON.stringify({token:'generated-only',userId:42}),f=fixture({encrypted:false,raw:{provider:Buffer.from(token).toString('base64'),empty:''}});
 assert.equal(f.read('provider'),token);assert.equal(f.read('empty'),'');assert.deepEqual(f.decrypted,[]);
});
test('each read sees the current store after credential changes without a plaintext cache',()=>{
 const f=fixture();assert.equal(f.read('one'),'generated-one');f.replace({one:Buffer.from('replacement-generated').toString('base64')});assert.equal(f.read('one'),'replacement-generated');f.replace({});assert.equal(f.read('one'),null);assert.equal(f.reads,3);
});
test('website opening retains provider preference without decrypting unused credentials',async()=>{
 const begin=source.indexOf("ipcMain.handle('website:open'"),finish=source.indexOf('function applicationMenuTemplate(',begin);
 for(const provider of ['anilist','kitsu','none']){let handler;const reads=[],opened=[];
  vm.runInNewContext(source.slice(begin,finish),{ipcMain:{handle:(_name,fn)=>handler=fn},readSecret:key=>{reads.push(key);return key===provider+'Auth'?'generated-only':null;},shell:{openExternal:url=>opened.push(url)},console});
  assert.equal(await handler({},42),true);assert.deepEqual(opened,[provider==='anilist'?'https://anilist.co/anime/42':'https://kitsu.io/anime/42']);assert.deepEqual(reads,provider==='anilist'?['anilistAuth']:['anilistAuth','kitsuAuth']);
 }
});
