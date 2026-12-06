// Optional read-only public-source filler coverage, using actual catalog/guide/classification code.
// Usage: node scripts/check-public-filler.cjs output-directory
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'');if(!process.argv[2])throw Error('Supply output directory');fs.mkdirSync(out,{recursive:true});
const store=new Map(),calls=[];
async function read(url,options={}){
 const u=new URL(url);if(u.protocol!=='https:'||!['kitsu.app','api.ani.zip','api.tenrai.org','api.jikan.moe','www.animefillerlist.com'].includes(u.hostname))throw Error('Unexpected metadata host');
 const response=await fetch(url,{signal:AbortSignal.timeout(options.timeout||8000)});calls.push({url,status:response.status});if(!response.ok)throw Object.assign(Error('HTTP '+response.status),{status:response.status});return u.hostname==='www.animefillerlist.com'?response.text():response.json();
}
const context=vm.createContext({window:{native:{get:async key=>store.get(key),set:async(key,value)=>store.set(key,value)}},console,URL,URLSearchParams,Date,Map,Set,setTimeout,clearTimeout,read});
vm.runInContext(fs.readFileSync(path.join(root,'src/api.js'),'utf8')+';http=read;',context);
for(const file of ['filler-guide.js','filler.js'])vm.runInContext(fs.readFileSync(path.join(root,'src',file),'utf8'),context);
const {Kitsu,AniZip,FillerEpisodes}=vm.runInContext('({Kitsu,AniZip,FillerEpisodes})',context);
(async()=>{
 const results=[];
 for(const alId of ['20','269','1735']){try{
  const zip=await AniZip.get(alId);if(!zip?.kitsu||String(zip.malId)!==alId)throw Error('Sample exact-ID mapping unavailable');
  const row=(await Kitsu.call('/edge/anime/'+zip.kitsu)).data,anime=Kitsu.toAnime(row),identity={kitsuId:String(zip.kitsu),alId,malId:String(zip.malId),total:anime.episodes,kitsuTotal:anime.episodes,status:anime.status,title:anime.title,aliases:anime.titles};
  const numbers=Array.from({length:100},(_,n)=>n+1),annotations=await FillerEpisodes.read(identity,numbers);
  results.push({identity,guideReady:!!annotations.guideReady,rows:[...annotations.values()],filler:[...annotations.values()].filter(r=>r.classification==='filler').map(r=>r.number)});
 }catch(error){results.push({alId,error:error.message});}}
 const passed=results.length===3&&results.every(r=>!r.error&&r.guideReady&&r.filler.length>0);
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({passed,at:new Date().toISOString(),source:'actual FillerEpisodes.read / FillerGuide.resolve, exact public catalog mappings; no accounts or playback',results,calls},null,2));
 console.log(JSON.stringify(results.map(({rows,...r})=>r),null,2));if(!passed)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
