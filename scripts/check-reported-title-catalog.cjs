// Actual resolver, public episode-list reads only; no player, credentials or account writes.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const {spawn}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=spawn(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3]),path.resolve(process.argv[4])],{env,windowsHide:true,stdio:'inherit'});
 const timer=setTimeout(()=>child.kill(),90000);child.on('exit',code=>{clearTimeout(timer);process.exitCode=code===0?0:1;});
}else{
 const {app,net}=require('electron'),root=path.resolve(__dirname,'..'),out=process.argv[2],cases=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
 if(!Array.isArray(cases)||cases.length>12||cases.some(row=>!['anikoto','hianime','aniwatch'].includes(row.provider)))throw Error('Supply at most twelve known-provider public catalog cases');
 fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-reported-catalog-')));app.on('window-all-closed',()=>{});
 app.whenReady().then(async()=>{try{
  const fetch=net.fetch.bind(net),traces=[],results=[];let active;
  net.fetch=async(url,options)=>{if(/\/ajax\/server|\/api\/sources|\/getSources|\/embed|\/episode\/servers/i.test(String(url)))throw Error('Catalog check must not request playback');
   const at=Date.now();try{const response=await fetch(url,options),body=await response.clone().text(),file='read-'+(traces.length+1)+'.txt';fs.writeFileSync(path.join(out,file),body.slice(0,3000000));traces.push({case:active,url:String(url),status:response.status,ms:Date.now()-at,file});return response;}catch(error){traces.push({case:active,url:String(url),ms:Date.now()-at,error:error.message});throw error;}
  };
  const Resolver=require(path.join(root,'src/streamResolver.js')),resolver=new Resolver();
  for(const request of cases){active=results.length;const at=Date.now();try{const value=await resolver.runResolution({...request,catalogOnly:true});results.push({provider:request.provider,title:request.title,audio:request.audio,ms:Date.now()-at,episodes:value.episodes});}catch(error){results.push({provider:request.provider,title:request.title,audio:request.audio,ms:Date.now()-at,error:error.message});}console.log(JSON.stringify(results.at(-1)));}
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({cases,results,traces},null,2));app.exit(results.every(row=>row.episodes?.length)?0:1);
 }catch(error){console.error(error.stack);app.exit(1);}});
}
