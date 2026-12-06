// Optional live diagnostic: public catalog reads only, no streams, accounts or tracker writes.
// Usage: node scripts/check-public-episode-catalog.cjs electron.exe output-directory
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const {spawn}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=spawn(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3])],{env,windowsHide:true,stdio:'inherit'});
 const timer=setTimeout(()=>child.kill(),90000);child.on('exit',code=>{clearTimeout(timer);process.exitCode=code===0?0:1;});
}else{
 const {app,net}=require('electron'),root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]);
 fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-public-catalog-')));app.on('window-all-closed',()=>{});
 app.whenReady().then(async()=>{try{
  let reads=0,activeCase=null;const traces=[];const fetch=net.fetch.bind(net);net.fetch=async(url,options)=>{if(/\/ajax\/server|\/api\/sources|\/getSources|\/embed/i.test(String(url)))throw Error('Catalog diagnostic must not request streams');reads++;const response=await fetch(url,options);if(activeCase?.title.includes('Stone Ocean')){const file='stone-read-'+reads+'.txt';const body=await response.clone().text();fs.writeFileSync(path.join(out,file),body.slice(0,3000000));traces.push({title:activeCase.title,url:String(url),status:response.status,file});}return response;};
  const Resolver=require(path.join(root,'src/streamResolver.js')),resolver=new Resolver();
  const cases=[
   {title:'Black Clover Season 2',seasonNumber:2,episodeCount:26,mediaFormat:'TV',audio:'sub'},
   {title:'Black Clover Season 2',seasonNumber:2,episodeCount:26,mediaFormat:'TV',audio:'dub'},
   {title:'Assassination Classroom Second Season',seasonNumber:2,episodeCount:25,mediaFormat:'TV',audio:'sub',titleAliases:['Ansatsu Kyoushitsu 2nd Season']},
   {title:'Attack on Titan Season 3 Part 2',seasonNumber:3,episodeCount:10,mediaFormat:'TV',audio:'sub',catalogKitsuId:'41982',catalogAniListId:'104578',catalogYear:2019},
  ];
  // Discover exact public Stone Ocean catalog rows rather than guessing IDs or batch lengths.
  let discoveryError=null;
  try{
   const response=await net.fetch('https://kitsu.io/api/edge/anime?filter[text]=Stone%20Ocean&page[limit]=10&include=mappings',{signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error('HTTP '+response.status);
   const data=await response.json();
   for(const row of data.data||[]){
    const a=row.attributes||{},names=[a.canonicalTitle,...Object.values(a.titles||{})].filter(Boolean);
    if(!names.some(t=>/^JoJo.*Stone Ocean(?: Part [23])?$/i.test(t))||!Number.isInteger(a.episodeCount))continue;
    const ids=(row.relationships?.mappings?.data||[]).map(x=>x.id),mapping=(data.included||[]).filter(x=>ids.includes(x.id)&&x.attributes?.externalSite==='anilist/anime');
    if(mapping.length!==1)continue;
    cases.push({title:a.canonicalTitle,titleAliases:names.filter(t=>t!==a.canonicalTitle),seasonNumber:1,episodeCount:a.episodeCount,mediaFormat:a.subtype,audio:'sub',catalogKitsuId:row.id,catalogAniListId:String(mapping[0].attributes.externalId),catalogYear:Number(String(a.startDate).slice(0,4)),catalogSynopsis:a.synopsis||''});
   }
  }catch(error){discoveryError=error.message;}
  const results=[];
  for(const request of cases){
   activeCase=request;
   const began=Date.now(),before=reads;
   try{const value=await resolver.runResolution({...request,provider:'anikoto',catalogOnly:true});const episodes=value.episodes||[];
    if(new Set(episodes).size!==episodes.length||episodes.some(n=>!Number.isInteger(n)||n<1||n>request.episodeCount))throw Error('Invalid provider-listed episode range');
    results.push({title:request.title,audio:request.audio,catalogKitsuId:request.catalogKitsuId||null,expectedTotal:request.episodeCount,status:episodes.length?'listed':'not-found',count:episodes.length,first:episodes[0]||null,last:episodes.at(-1)||null,reads:reads-before,ms:Date.now()-began});
   }catch(error){results.push({title:request.title,audio:request.audio,status:'error',error:error.message,reads:reads-before,ms:Date.now()-began});}
  }
  const passed=cases.length>=6&&!discoveryError&&results.every(x=>x.status==='listed');
  const report={passed,requests:cases,traces,at:new Date().toISOString(),source:'actual StreamResolver and isolated Electron net.fetch; public catalog only',discoveryError,results};fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));app.exit(passed?0:1);
 }catch(error){console.error(error.stack);app.exit(1);}});
}
