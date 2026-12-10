const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8'),api=fs.readFileSync(path.join(__dirname,'../src/api.js'),'utf8');
function method(name,context){const start=name==='show'?app.indexOf('  async show({ id, season, range }'):app.indexOf(`  async ${name}(`)>=0?app.indexOf(`  async ${name}(`):app.indexOf(`  ${name}(`);assert(start>=0,name);const end=app.indexOf('\n  },',start);return vm.runInNewContext('({'+app.slice(start,end)+'\n}}).'+name,context);}
function jellyfin(context){return vm.runInNewContext(api.slice(api.indexOf('const Jellyfin = {'),api.indexOf('/* ================================ KITSU'))+'\nJellyfin',context);}
test('startup restores either tracker without requiring Jellyfin; a fresh install opens onboarding',async()=>{
 for(const tracked of [true,false]){
  let entered=0,onboarded=0,jellyCalls=0;
  const svc={init:async()=>{}};
  const ctx={window:{native:{config:async()=>({}),version:async()=> 'test',get:async()=>({})}},DEFAULT_SETTINGS:{gamepad:false},applyAppearance(){},TV:{init(){}},Prefetch:{bind(){}},HoverPreview:{bind(){}},Kitsu:svc,Trakt:svc,AniList:svc,Jellyfin:{init:async()=>false,call:async()=>jellyCalls++},Tracker:{loggedIn:()=>tracked},preconnectImageHosts(){},LocalTracker:{init:async()=>false},Art:{load:async()=>{}},hideSplash(){}};
  const instance={bindUpdates(){},bindShell(){},enter(){entered++},showLogin(){onboarded++}};
  await method('boot',ctx).call(instance);assert.equal(entered,tracked?1:0);assert.equal(onboarded,tracked?0:1);assert.equal(jellyCalls,0);
 }
});
test('AniList authentication enters the app directly from onboarding',async()=>{
 let entered=false,chosen;
 const instance={useTracker:async name=>chosen=name,updateWho(){},enter:async()=>entered=true,refresh(){throw new Error('Cannot refresh an unopened app')}};
 await method('anilistLogin',{AniList:{login:async()=>{},userName:'Viewer'},$:()=>({hidden:false}),toast(){}}).call(instance);
 assert.equal(chosen,'anilist');assert.equal(entered,true);
});
test('refreshing without Jellyfin clears stale libraries without any network lookup',async()=>{
 let classified=false,built=false;
 const instance={libraries:[{Id:'old'}],classify(){classified=true},buildNav(){built=true}};
 await method('refreshLibrary',{Jellyfin:{connected:()=>false,libraries(){throw new Error('Must not query Jellyfin')}}}).call(instance);
 assert.equal(instance.libraries.length,0);assert.equal(classified,true);assert.equal(built,true);
});
test('Jellyfin authentication is allowed before a session while disconnected library calls fail locally',async()=>{
 const calls=[],stored={};
 const context={Map,navigator:{platform:'Win32'},APP_VERSION:'test',http:async(url,options)=>{calls.push(url);return url.endsWith('/System/Info/Public')?{Id:'server'}:{AccessToken:'token',User:{Id:'user',Name:'Viewer'}}},window:{native:{get:async()=>null,set:async(k,v)=>stored[k]=v,setSecret:async(k,v)=>stored[k]=v}}};
 const jf=jellyfin(context);await assert.rejects(jf.call('/Items'),/Connect a Jellyfin/);assert.equal(calls.length,0);
 await jf.login('http://jellyfin','Viewer','password');assert.equal(jf.connected(),true);assert.equal(stored.jellyfinToken,'token');assert(calls.includes('http://jellyfin/Users/AuthenticateByName'));
 await jf.logout();assert.equal(jf.connected(),false);assert.equal(jf.server,'');assert.equal(jf.userName,'');
});
test('My library is the only Jellyfin destination and appears after connecting',()=>{
 let connected=false;
 const nav={};
 const build=method('buildNav',{Tracker:{loggedIn:()=>false},$:()=>nav,icon:()=>'',Jellyfin:{connected:()=>connected}});
 for(const state of [false,true]){
  connected=state;build.call({markNav(){}});
  assert.equal(nav.innerHTML.includes('data-view="library"'),state);
  assert.doesNotMatch(nav.innerHTML,/data-view="requests"/);
 }
 assert.match(nav.innerHTML,/My library/);
 assert.doesNotMatch(api,/const Requests =|requestWebhook/);
});
test('Account labels distinguish the optional Jellyfin library and its local server address',async()=>{
 let connected=false;
 let refreshes=0;
 const ctx={App:{settings:{},libraries:[],items:{},update:{},libraryMode:()=> 'auto',async refreshLibrary(){refreshes++; this.libraries=[{Id:'1',Name:'Fixture library'}];this.libraryLoadedAt=1;}},window:{native:{config:async()=>({}),get:async()=>'',version:async()=> 'test'}},Tracker:{name:'AniList'},Jellyfin:{connected:()=>connected,userName:'Viewer',server:'http://jellyfin'},Requests:{enabled:()=>connected},ACCENTS:{},KEY_ACTIONS:[],CHANGELOG:[{v:'test'}],GITHUB_URL:'https://example.com',icon:()=>'',esc:x=>String(x??''),trackerRows:()=>'',accountProfileCard:()=>'',shuffleLabel:()=>'',updateText:()=>''};
 vm.runInNewContext(app.slice(app.indexOf('function spotlightDuration('),app.indexOf('function queueArtworkScore(')),ctx);
 const render=method('settings',ctx);let html=await render();assert(html.includes('Jellyfin library'));assert(html.includes('data-act="jellyLogin"'));assert(!html.includes('id="lan"'));assert(!html.includes('<h3>Requests</h3>'));
 connected=true;await ctx.App.refreshLibrary();html=await render();assert(html.includes('Jellyfin home network address'));assert(html.includes('This only affects Jellyfin library playback'));assert(html.includes('data-act="jellyLogout"'));assert(!html.includes('<h3>Requests</h3>'));assert.equal(refreshes,1);assert.match(html,/Fixture library/);assert.doesNotMatch(html,/Only anime gets Kitsu tracking|No libraries found/);
});
test('Kitsu sign-in also finishes onboarding without asking for Jellyfin',async()=>{
 const elements=Object.fromEntries(['k-user','k-pass','k-go','k-err','k-cancel','k-new','kitsu-form','login'].map(id=>[id,{value:'value',hidden:false,focus(){}}]));
 let entered=false,chosen;
 const ctx={$:selector=>elements[selector.slice(1)],Kitsu:{login:async()=>{},userName:'Viewer'},toast(){}};
 const instance={modal(){},closeModal(){},updateWho(){},useTracker:async name=>chosen=name,enter:async()=>entered=true,refresh(){throw new Error('App is not open yet')}};
 method('kitsuLogin',ctx).call(instance);await elements['kitsu-form'].onsubmit({preventDefault(){}});assert.equal(chosen,'kitsu');assert.equal(entered,true);
});
test('catalog playback updates its tracker without sending any Jellyfin watched request',async()=>{
 const player=fs.readFileSync(path.join(__dirname,'../src/player.js'),'utf8'),start=player.indexOf('  async markWatched() {'),end=player.indexOf('\n  },',start);
 let progress;const label={classList:{add(){},remove(){}}};
 const context={Jellyfin:{connected:()=>false,markPlayed(){throw new Error('No Jellyfin request permitted')}},window:{native:{get:async()=>({}),set(){}}},App:{settings:{autoTrack:true},isAnime(){throw new Error('Catalog titles need no Jellyfin classification')}},Tracker:{loggedIn:()=>true,name:'AniList',setProgress:async(id,num,total)=>{progress={id,num,total};return {unchanged:true,progress:num}}},$p:()=>label,relativeEpisodeNumber:ep=>ep.IndexNumber,toast(){}};
 const mark=vm.runInNewContext('({'+player.slice(start,end)+'\n}}).markWatched',context);
 await mark.call({ctx:{remoteOnly:true,episode:{Id:'remote-1-2',IndexNumber:2},match:{id:'1',episodes:12,title:'Example'},season:{IndexNumber:1}},sendToTrakt(){throw new Error('Catalog title must stay with anime tracker')}});
 assert.deepEqual(progress,{id:'1',num:2,total:12});assert(label.innerHTML.includes('AniList'));
});

test('disconnected library after-render does not bind missing controls',()=>{
 const start=app.indexOf('  libraryAfter() {'),end=app.indexOf('\n  },',start);
 const after=vm.runInNewContext('({'+app.slice(start,end)+'\n}}).libraryAfter',{Jellyfin:{connected:()=>false},$:()=>null});assert.doesNotThrow(()=>after());
});

test('Jellyfin connection fields start empty and use the shared input styling', () => {
  const element = { focus() {} };
  let html;
  const connect = method('jellyfinLogin', { Jellyfin: { remoteServer: 'https://saved.example.org' }, $: () => element });
  connect.call({ config: { jellyfinUrl: 'https://private.example.org' }, modal: value => { html = value; } });
  assert.match(html, /<form[^>]+autocomplete="off"/);
  assert.match(html, /<input id="j-server" type="text" inputmode="url"/);
  assert.match(html, /<input id="j-user" type="text"/);
  assert.match(html, /<input id="j-pass" type="password"/);
  assert.doesNotMatch(html, /(?:value|placeholder)="[^"]*"|(?:saved|private)\.example\.org/);
});


test('library detail uses Jellyfin metadata and watched status without contacting public services',async()=>{
 const title={Name:'Private Title',Id:'series',Overview:'Local description',Genres:['Anime']};
 const episode={Id:'episode',Name:'Local episode',IndexNumber:1,UserData:{Played:true}};
 const untouched=new Proxy({},{get(){assert.fail('Library detail accessed a public service');}});
 const ctx={
  Jellyfin:{connected:()=>true,item:async()=>title,seasons:async()=>[{Id:'season',IndexNumber:1}],episodes:async()=>[episode]},
  App:{stale:()=>false,settings:{},isAnime:()=>true},AniList:untouched,Kitsu:untouched,Tracker:untouched,Trakt:untouched,Matcher:untouched,
  entryTitle:({item})=>item.Name,metaLine:()=>'',progressCard:({num})=>String(num),
  getServerLabel:()=>'Jellyfin',titleAudioPicker:()=>'',epSortLink:()=>'',esc:String,icon:()=>'',
 };
 const show=await method('show',ctx)({id:'series'},1);
 const movie=await method('movie',ctx)({id:'series'});
 assert.match(show,/Local episode/);
 for(const html of [show,movie]){
  assert.match(html,/Private Title/);
  assert.match(html,/Playback and progress stay in Jellyfin/);
  assert.doesNotMatch(html,/data-act="(?:epDiscuss|fixMatch|traktSync|setKStatus)"/);
 }
});

test('Jellyfin watched progress stays in Jellyfin',async()=>{
 const player=fs.readFileSync(path.join(__dirname,'../src/player.js'),'utf8');
 const start=player.indexOf('  async markWatched() {'),end=player.indexOf('\n  },',start);
 const writes=[];
 const mark=vm.runInNewContext('({'+player.slice(start,end)+'\n}}).markWatched',{
  Jellyfin:{connected:()=>true,markPlayed:async id=>writes.push(id)},
  Tracker:new Proxy({},{get(){assert.fail('Library playback accessed a tracker');}}),
  window:{native:{get(){assert.fail('Library playback read the public activity log');}}},
 });
 const episode={Id:'episode'};
 await mark.call({ctx:{episode,remoteOnly:false}});
 assert.equal(episode.UserData.Played,true);
 assert.deepEqual(writes,['episode']);
});

