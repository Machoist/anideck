const {test}=require('node:test'),assert=require('node:assert/strict'),Session=require('../src/watch-session'),core=require('../src/watch-sync-core');
const id='11111111-1111-4111-8111-111111111111',media={catalogId:'al:104578',episode:1,audio:'sub',provider:'anikoto'},wait=()=>new Promise(resolve=>setTimeout(resolve,15));
class Video extends EventTarget{constructor(){super();Object.assign(this,{duration:1400,currentTime:0,playbackRate:1,paused:true,readyState:4,seeking:false,plays:0});}pause(){this.paused=true;}async play(){this.paused=false;this.plays++;}}
function fixture(t,{uid='alice',loadMedia=async()=>{},ack=true}={}){
 let now=1000,owner=uid,credentials='fixture-auth',conflict=0,room=core.create({id,host:'alice',guest:'bob',media},now),command=0;const sockets=[],errors=[],video=new Video();
 function broadcast(){for(const ws of sockets)if(ws.readyState===1)ws.emit({type:'state',state:core.snapshot(room,now)});}
 class Socket extends EventTarget{
  constructor(url){super();this.url=url;this.connection='fixture-connection-'+String(sockets.length).padStart(3,'0');this.readyState=0;sockets.push(this);queueMicrotask(()=>{if(this.readyState===3)return;this.readyState=1;room=core.connect(room,owner,this.connection,now);this.dispatchEvent(new Event('open'));broadcast();});}
  emit(data){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(data)}));}
  send(text){const event=JSON.parse(text);queueMicrotask(()=>{if(this.readyState!==1)return;if(event.type==='ping'){this.emit({type:'pong',sentAt:event.sentAt,serverTime:now});return;}try{if(conflict){conflict--;room.sequence++;}room=core.apply(room,uid,this.connection,event,now).room;broadcast();if(ack)this.emit({type:'ack',id:event.id,sequence:room.sequence});}catch(error){this.emit({type:'error',id:event.id,status:error.status,error:error.message,state:core.snapshot(room,now)});}});}
  close(){if(this.readyState===3)return;this.readyState=3;this.dispatchEvent(new Event('close'));}
 }
 const session=new Session({request:async()=>({ticket:'one-use-fixture-ticket'}),identity:()=>owner,credentials:()=>credentials,base:()=> 'https://local.invalid',video,loadMedia,onError:error=>errors.push(error),WebSocketClass:Socket,clock:()=>now,retryDelay:()=>1});t.after(()=>session.leave());
 return {session,video,errors,sockets,get room(){return room;},setOwner:value=>owner=value,advance:ms=>now+=ms,broadcast,
  changeCredentials(){credentials='';},conflictOnce(){conflict=1;},conflictTimes(value){conflict=value;},
  peerReady(){const peer=uid==='alice'?'bob':'alice';room=core.connect(room,peer,'other-connection-0001',now);room=core.apply(room,peer,'other-connection-0001',{id:'other-command-'+String(++command).padStart(6,'0'),type:'ready',duration:1400,mediaGeneration:room.mediaGeneration},now).room;broadcast();}};
}
test('session joins paused, waits for readiness, applies shared play/seek and never resumes on buffering recovery alone',async t=>{
 const f=fixture(t);await f.session.join(id);await wait();assert.equal(f.video.paused,true);assert.equal(f.session.loaded,true);assert.equal(f.room.members.alice.ready,true);
 await assert.rejects(f.session.command('play'),/both viewers/);f.peerReady();await wait();await f.session.command('play');assert.equal(f.video.paused,false);
 await f.session.command('seek',{position:100});assert.equal(f.video.currentTime,100);
 f.video.readyState=2;f.video.dispatchEvent(new Event('waiting'));await wait();assert.equal(f.room.playing,false);assert.equal(f.video.paused,true);
 f.video.readyState=4;f.session.tick();await wait();assert.equal(f.room.members.alice.ready,true);assert.equal(f.room.playing,false);assert.equal(f.video.paused,true);
});
test('guests cannot command host controls and clock correction does not emit controls',async t=>{
 const f=fixture(t,{uid:'bob'});await f.session.join(id);await wait();f.peerReady();await wait();const seq=f.room.sequence;
 await assert.rejects(f.session.command('seek',{position:40}),/host controls/);assert.equal(f.room.sequence,seq);
 f.session.state={...f.session.state,position:30,playing:true,ready:true};f.session.tick();assert.equal(f.video.currentTime,30);assert.equal(f.room.sequence,seq);assert.equal(f.video.paused,false);
});
test('leaving during media lookup invalidates the completion and account changes close a playing session',async t=>{
 let finish;const f=fixture(t,{loadMedia:()=>new Promise(resolve=>finish=resolve)});await f.session.join(id);await wait();f.session.leave();finish();await wait();assert.equal(f.session.loaded,false);assert.equal(f.video.plays,0);
 const g=fixture(t);await g.session.join(id);await wait();g.peerReady();await wait();await g.session.command('play');g.setOwner('carol');g.session.tick();assert.equal(g.session.active,false);assert.equal(g.video.paused,true);assert.equal(g.sockets[0].readyState,3);
});
test('a newer room snapshot cannot acknowledge an unrelated pending command; exact ack is required',async t=>{
 const f=fixture(t,{ack:false});await f.session.join(id);await wait();const pending=[...f.session.pending.keys()][0];assert(pending);f.peerReady();await wait();assert(f.session.pending.has(pending));
 f.sockets[0].emit({type:'ack',id:pending,sequence:f.room.sequence});await wait();assert.equal(f.session.pending.size,0);
 const state=f.session.state;f.sockets[0].emit({type:'state',state:{...state,sequence:state.sequence-1,position:999}});assert.equal(f.session.state,state);
});
test('silent connections pause locally and successful reconnect loads paused with readiness reset',async t=>{
 const f=fixture(t);await f.session.join(id);await wait();f.peerReady();await wait();await f.session.command('play');f.advance(31000);f.session.tick();assert.equal(f.video.paused,true);assert.equal(f.sockets[0].readyState,3);assert.equal(f.session.loaded,false);
 await f.session.connect(f.session.epoch);await wait();assert.equal(f.session.loaded,true);assert.equal(f.video.paused,true);assert.equal(f.room.playing,false);
});
test('a readiness sequence race retries once on the same episode; credential loss closes the session',async t=>{
 const f=fixture(t);await f.session.join(id);await wait();f.peerReady();await wait();f.conflictOnce();await f.session.command('media',{media:{...media,episode:2}});assert.equal(f.room.media.episode,2);await wait();
 f.changeCredentials();f.session.tick();assert.equal(f.session.active,false);assert.equal(f.video.paused,true);
});
test('a server replacement notification ends the older client instead of reconnecting over the new device',async t=>{
 const f=fixture(t);await f.session.join(id);await wait();f.sockets[0].emit({type:'connection-ended',reason:'replaced'});assert.equal(f.session.active,false);assert.equal(f.video.paused,true);assert.match(f.session.notice,/another device/);assert(!f.session.retryTimer);
});

test('failed ticket retries stop after three attempts and explicit retry reloads paused when the network returns',async t=>{
 const f=fixture(t);await f.session.join(id);await wait();f.peerReady();await wait();await f.session.command('play');
 const original=f.session.request;let attempts=0;f.session.request=async()=>{attempts++;throw Error('Generated offline request');};f.sockets[0].close();
 for(let i=0;i<40&&!f.session.retryExhausted;i++)await wait();
 assert.equal(attempts,3);assert(f.session.retryExhausted);assert(f.session.active);assert(f.video.paused);assert.match(f.session.notice,/Retry when/);await wait();assert.equal(attempts,3);
 f.session.request=original;await f.session.retry();await wait();assert.equal(f.session.retryExhausted,false);assert(f.session.loaded);assert(f.video.paused);assert.equal(f.room.playing,false);assert.equal(f.errors.length,0);
});

test('authentication or access rejection during reconnect ends the room without automatic sign-in or retry',async t=>{
 for(const status of [401,403,404,410]){const f=fixture(t);await f.session.join(id);await wait();let attempts=0;f.session.request=async()=>{attempts++;throw Object.assign(Error('Generated access rejection'),{status});};f.sockets[0].close();await wait();await wait();assert.equal(attempts,1);assert.equal(f.session.active,false);assert(f.video.paused);assert(!f.session.retryTimer);assert.equal(f.session.retryExhausted,false);if(status===401)assert.match(f.session.notice,/Sign in again/);}
});

test('opening sockets that immediately fail cannot reset the bounded reconnect budget',async t=>{
 const f=fixture(t,{loadMedia:()=>new Promise(()=>{})}),Original=f.session.WebSocketClass;
 f.session.WebSocketClass=class extends Original{constructor(url){super(url);this.addEventListener('open',()=>queueMicrotask(()=>this.close()));}};
 await f.session.join(id);for(let i=0;i<40&&!f.session.retryExhausted;i++)await wait();assert.equal(f.sockets.length,4);assert.equal(f.session.retries,3);assert(f.session.retryExhausted);assert(f.video.paused);
});

test('a revoked-session socket error pauses and cleans up before any transport close arrives',async t=>{
 const f=fixture(t);await f.session.join(id);await wait();f.peerReady();await wait();await f.session.command('play');f.sockets[0].emit({type:'error',status:401,error:'Signed session revoked'});assert.equal(f.session.active,false);assert(f.video.paused);assert.match(f.session.notice,/Sign in again/);assert(!f.session.retryTimer);
});

test('concurrent readiness conflicts rebase a host episode action with bounded retries and no transient error spam',async t=>{
 const f=fixture(t);await f.session.join(id);await wait();f.peerReady();await wait();f.conflictTimes(3);await f.session.command('media',{media:{...media,episode:2}});await wait();assert.equal(f.room.media.episode,2);assert.equal(f.video.paused,true);assert.equal(f.errors.length,0);
 f.conflictTimes(5);await assert.rejects(f.session.command('seek',{position:123}),error=>error.status===409);assert.notEqual(f.room.position,123);
});

test('an episode change or credential loss during conflict backoff cancels the old host action',async t=>{
 for(const change of ['episode','credentials']){const f=fixture(t);await f.session.join(id);await wait();f.peerReady();await wait();f.conflictTimes(1);const action=f.session.command('seek',{position:123});await wait();if(change==='credentials')f.changeCredentials();else f.session.state={...f.session.state,mediaGeneration:2};await assert.rejects(action,/Reconnect|episode changed/);assert.notEqual(f.room.position,123);}
});
