const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/player.js'),'utf8');
function method(name,globals){const begin=source.indexOf('  '+name+'(')>=0?source.indexOf('  '+name+'('):source.indexOf('  async '+name+'('),end=source.indexOf('\n  },',begin);return vm.runInNewContext('({'+source.slice(begin,end)+'\n}}).'+name,globals);}
function fixture(){
 const episodes=[1,3,1180].map(n=>({Id:'remote-fixture-'+n,IndexNumber:n,Name:'Episode '+n})),episode={...episodes.at(-1)};
 const ctx={remoteOnly:true,match:{id:'fixture'},episode,episodes};
 const globals={Tracker:{entry:async()=>null},AniList:{details:async()=>({id:21,next:{episode:1182}})},AniZip:{get:async()=>null,episodeMapping:async()=>({episodes:{1180:{title:'Verified episode name',overview:'Verified summary',image:'https://fixture.test/still.jpg'},1181:{airDate:'2020-01-01'}}})},Date};
 const player={ctx,loadSeq:1,server:'anikoto',serverName:()=> 'Anikoto',el:{hidden:false},drawerOpen:()=>false,updateTitle(){},enrichDrawer:method('enrichDrawer',globals)};
 return {player,ctx,episodes,episode,globals};
}
test('optional episode metadata enriches only provider-listed episodes without rebuilding the list or replacing the playing episode',async()=>{
 const {player,ctx,episodes,episode}=fixture();player.enrichDrawer();await ctx.zipP;
 assert.equal(ctx.episodes,episodes);assert.deepEqual(ctx.episodes.map(e=>e.IndexNumber),[1,3,1180]);assert.equal(ctx.episode,episode);
 assert.equal(episode.Name,'Verified episode name');assert.equal(episodes.at(-1).Name,'Verified episode name');assert.equal(episode.Overview,'Verified summary');
});
test('a stream resolving during richer catalog metadata still attaches and starts the selected episode',async()=>{
 const {player,ctx,episode}=fixture();let finish,attached=0,started=0;const pending=new Promise(resolve=>finish=resolve);
 Object.assign(player,{resolveRemote:()=>pending,prepareRemoteSubtitles(){},buildMenus(){},video:{querySelectorAll:()=>[]},localRemoteSource:async s=>s.streamUrl,attachSource:async()=>attached++,afterStart:()=>started++});
 player.startRemote=method('startRemote',{$p:()=>({})});
 const loading=player.startRemote(episode,null,0);player.enrichDrawer();await ctx.zipP;finish({streamUrl:'https://fixture.invalid/stream.m3u8',isHLS:true});await loading;
 assert.equal(attached,1);assert.equal(started,1);assert.equal(ctx.episode,episode);
});

test('drawer artwork resolves by exact catalog identity even when AniList details fail',async()=>{
 const {player,ctx,globals}=fixture();
 ctx.match.catalogKitsuId='44012';
 ctx.match.catalogAniListId=128893;
 globals.AniList.details=async()=>{throw Error('Catalog details unavailable');};
 const mapping=globals.AniZip.episodeMapping;
 let ids;
 globals.AniZip.episodeMapping=(...args)=>{ids=args;return mapping();};
 player.enrichDrawer();await ctx.zipP;
 assert.deepEqual(ids,['44012',128893]);
 assert.equal(ctx.zip.episodes[1180].image,'https://fixture.test/still.jpg');
});
