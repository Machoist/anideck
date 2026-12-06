// Optional public metadata coverage probe. No accounts, streaming or tracker writes.
// Usage: node scripts/check-public-metadata.cjs output-directory
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const out=path.resolve(process.argv[2]||'');if(!process.argv[2])throw Error('Supply an output directory');fs.mkdirSync(out,{recursive:true});
const calls=[],store=new Map();
async function publicRead(url,options={}){
 const u=new URL(url);if(u.protocol!=='https:'||!['kitsu.io','kitsu.app','api.ani.zip','api.tenrai.org','api.jikan.moe'].includes(u.hostname))throw Error('Unexpected public metadata host');
 const start=Date.now(),response=await fetch(url,{signal:AbortSignal.timeout(options.timeout||8000)});calls.push({url,status:response.status,ms:Date.now()-start});
 if(!response.ok){const error=Error('HTTP '+response.status);error.status=response.status;throw error;}return response.json();
}
const root=path.resolve(__dirname,'..'),context=vm.createContext({window:{native:{get:async key=>store.get(key),set:async(key,value)=>store.set(key,value)}},console,URL,URLSearchParams,Map,Set,Date,setTimeout,clearTimeout,publicRead});
vm.runInContext(fs.readFileSync(path.join(root,'src/api.js'),'utf8')+';http=publicRead;',context);
vm.runInContext(fs.readFileSync(path.join(root,'src/synopsis-supplements.js'),'utf8')+fs.readFileSync(path.join(root,'src/synopsis.js'),'utf8'),context);
const {Kitsu,AniZip,TitleSynopsis}=vm.runInContext('({Kitsu,AniZip,TitleSynopsis})',context);
(async()=>{
 const results=[];
 for(const {id,from=0,count=20} of [{id:'12',from:50,count:20},{id:'44294'},{id:'46010'},{id:'41982'}]){
  const start=Date.now();try{
   const row=(await publicRead('https://kitsu.io/api/edge/anime/'+id)).data,anime=Kitsu.toAnime(row);
   const episodes=await Kitsu.episodes(id,count,from),mapping=await AniZip.episodeMapping(id,null);
   const story=await TitleSynopsis.resolve(id,anime.synopsis,'',null);
   const rows=episodes.map(e=>{const alt=mapping?.episodes?.[e.number];return {number:e.number,title:!!(alt?.title||e.title),synopsis:!!(alt?.overview||e.synopsis),image:!!(alt?.image||e.thumb),imageSources:[...new Set([alt?.image,e.thumb].filter(Boolean))],airdate:!!(alt?.airDate||e.airdate)};});
   results.push({id,title:anime.title,from,ms:Date.now()-start,fullSynopsis:!TitleSynopsis.isStub(story.text),synopsisSource:story.source||'catalog',mappingAvailable:!!mapping,partial:!!episodes.partial,metadataRows:rows.length,rows});
  }catch(error){results.push({id,error:error.message,ms:Date.now()-start});}
 }
 const passed=results.length===4&&results.every(r=>!r.error&&r.fullSynopsis&&!r.partial&&r.rows.length>0&&r.rows.every(e=>e.title&&e.synopsis&&e.image&&e.airdate));
 const report={passed,at:new Date().toISOString(),source:'actual Kitsu/AniZip/TitleSynopsis functions with public HTTP reads; image URLs only, not downloaded/decoded assets',results,calls};
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify(results.map(({rows,...r})=>({...r,missing:rows?.filter(e=>!e.image||!e.title||!e.synopsis||!e.airdate)})),null,2));
 if(!passed)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
