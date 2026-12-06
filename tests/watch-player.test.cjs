const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const playerSource=fs.readFileSync(path.join(__dirname,'../src/player.js'),'utf8'),uiSource=fs.readFileSync(path.join(__dirname,'../src/watch-together.js'),'utf8');

test('room tickets use the existing signed session directly instead of the helper that silently renews authorization',async()=>{
 let options,called=0;const Cloud={ensure:async()=>{},ident:()=> 'alice',session:'generated-session',call:async()=>{called++;return {ticket:'generated'};}};
 class Session{constructor(value){options=value;}async join(){}leave(){}}
 const Watch=vm.runInNewContext(uiSource+';WatchTogether',{Cloud,Player:{bind(){}},WatchRoomSession:Session,document:{getElementById:()=>null}});Watch.paint=()=>{};await Watch.join('11111111-1111-4111-8111-111111111111');await options.request('/generated',{method:'POST'});assert.equal(called,1);
});

test('plan actions require the new capability and an accepted nondeleted invitation, with separate host and guest labels',()=>{
 const Watch=vm.runInNewContext(uiSource+';WatchTogether',{esc:s=>String(s),icon:()=>''}),message={id:'generated-plan-id',mine:true,payload:{type:'invite'},invite:{state:'accepted'}};
 assert.equal(Watch.planAction(message),'');Watch.plansAvailable=true;
 assert.match(Watch.planAction(message),/Start watch room/);assert.match(Watch.planAction({...message,mine:false}),/Join watch room/);
 for(const state of ['pending','proposed','declined'])assert.equal(Watch.planAction({...message,invite:{state}}),'');
 assert.equal(Watch.planAction({...message,deleted:true}),'');assert.equal(Watch.planAction({...message,payload:{type:'anime'}}),'');
});

test('plan capability stays hidden on old or disabled deployments and on an account change during lookup',async()=>{
 let owner='alice',features=['watch-together'];const Watch=vm.runInNewContext(uiSource+';WatchTogether',{Cloud:{ident:()=>owner},Friends:{capability:async()=>features}});
 await Watch.capability();assert.equal(Watch.available,true);assert.equal(Watch.plansAvailable,false);
 features=['watch-plan-rooms'];await Watch.capability();assert.equal(Watch.plansAvailable,false);
 features=['watch-together','watch-plan-rooms'];await Watch.capability();assert.equal(Watch.plansAvailable,true);
 let finish;Watch.plansAvailable=false;const Other=vm.runInNewContext(uiSource+';WatchTogether',{Cloud:{ident:()=>owner},Friends:{capability:()=>new Promise(resolve=>finish=resolve)}}),lookup=Other.capability();owner='bob';finish(features);await lookup;assert.equal(Other.plansAvailable,false);
});
test('all ordinary player transport controls route to the room and autonomous skip/next is disabled',async()=>{
 const calls=[],room={active:true,session:{state:{playing:false}},command:(...args)=>{calls.push(args);return true;},interceptLoad:()=>true},Player=vm.runInNewContext(playerSource+';Player',{WatchTogether:room,document:{getElementById:()=>null},App:{settings:{autoNext:true,autoSkip:true}}});
 Player.video={paused:true,currentTime:10,play(){throw Error('Local play escaped');},pause(){throw Error('Local pause escaped');}};
 Player.toggle();Player.seekTo(30);Player.setSpeed(1.5);assert.deepEqual(calls.map(x=>x[0]),['play','seek','rate']);
 Player.tracked=true;Player.nextEpisode=()=>{throw Error('Autonomous next escaped');};Player.ended();assert.equal(Player.autoSkipSegment({type:'intro',end:90}),false);await Player.load({Id:'next'});
});
test('ordinary playback retains direct controls when no watch room is active',()=>{
 const Player=vm.runInNewContext(playerSource+';Player',{WatchTogether:{active:false,command:()=>false},document:{getElementById:()=>null}});let played=0;Player.video={paused:true,currentTime:0,play:()=>{played++;return Promise.resolve();}};Player.dur=()=>100;Player.osd=()=>{};Player.toggle();Player.seekTo(12);Player.setSpeed(1.25);assert.equal(played,1);assert.equal(Player.video.currentTime,12);assert.equal(Player.video.playbackRate,1.25);
});
test('episode drawer transitions become host media commands while server reloads reset readiness',()=>{
 const Player={ctx:{episode:{Id:'first'}}},Watch=vm.runInNewContext(uiSource+';WatchTogether',{Player}),calls=[];
 Watch.session={active:true,state:{media:{catalogId:'al:1',audio:'sub',provider:'anikoto'}},command:(...args)=>{calls.push(args);return Promise.resolve();},buffer:()=>calls.push(['buffer'])};
 assert.equal(Watch.interceptLoad({Id:'second',IndexNumber:2}),true);assert.equal(calls[0][0],'media');assert.equal(calls[0][1].media.episode,2);
 assert.equal(Watch.interceptLoad({Id:'first',IndexNumber:1}),false);assert.equal(Watch.session.loaded,false);assert.equal(calls[1][0],'buffer');
 Watch.loadingMedia=true;assert.equal(Watch.interceptLoad({Id:'third',IndexNumber:3}),false);assert.equal(calls.length,2);
});
test('private/Jellyfin and casting selections never become Watch Together media',()=>{
 const Player={ctx:{remoteOnly:false,match:{id:'private'},episode:{IndexNumber:1}},el:{hidden:false},server:'jellyfin'},Watch=vm.runInNewContext(uiSource+';WatchTogether',{Player});assert.equal(Watch.selection(),null);
 Object.assign(Player,{server:'anikoto',ctx:{remoteOnly:true,match:{id:'al:1'},episode:{IndexNumber:2},audio:'dub'},casting:{}});assert.equal(Watch.selection(),null);Player.casting=null;
 assert.equal(Watch.selection().catalogId,'al:1');assert.equal(Watch.selection().audio,'dub');
});
