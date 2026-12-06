/* An authenticated room connection, independent of tracker and stream provider. */
'use strict';
class WatchRoomSession{
 constructor({request,identity,credentials=()=>null,base,video,loadMedia,onState=()=>{},onError=()=>{},WebSocketClass=globalThis.WebSocket,clock=()=>Date.now(),retryDelay=attempt=>Math.min(4000,500*2**attempt),core=typeof WatchSyncCore!=='undefined'?WatchSyncCore:require('./watch-sync-core.js')}){
  Object.assign(this,{request,identity,credentials,base,video,loadMedia,onState,onError,WebSocketClass,clock,retryDelay,core});
  this.epoch=0;this.active=false;this.offset=0;this.samples=[];this.pending=new Map();this.listeners=[];this.chain=Promise.resolve();
 }
 get host(){return this.state?.host===this.owner;}
 current(epoch=this.epoch){return this.active&&epoch===this.epoch&&this.owner===this.identity()&&this.authStamp===this.credentials();}
 async join(id){
  this.leave();if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Enter a valid private watch room ID.');
  this.active=true;this.id=id;this.owner=this.identity();this.authStamp=this.credentials();this.state=null;this.mediaKey=null;this.retries=0;this.networkLost=false;this.retryExhausted=false;this.loaded=false;this.notice='Connecting to your room…';
  const epoch=this.epoch;
  try{await this.connect(epoch);}catch(error){if(this.current(epoch)){this.leave();throw error;}}
  if(!this.current(epoch)){this.leave();return;}
  this.timer=setInterval(()=>this.tick(),250);this.pingTimer=setInterval(()=>this.ping(),10000);
  const listen=(name,fn)=>{this.video.addEventListener(name,fn);this.listeners.push([name,fn]);};
  listen('waiting',()=>{if(this.loaded&&this.current()&&this.state?.playing)this.buffer();});
  listen('canplay',()=>{if(this.loaded&&this.current()&&!this.self()?.ready)this.ready();});
  listen('error',()=>{if(this.loaded&&this.current()){this.buffer();this.notice='This episode could not load. Try another server.';this.paint();}});
  listen('ended',()=>{if(this.current()&&this.host)this.command('pause').catch(error=>this.onError(error));});
 }
 async connect(epoch){
  clearTimeout(this.retryTimer);this.retryTimer=null;
  const result=await this.request('/v1/watch-rooms/'+this.id+'/ticket',{method:'POST',json:{}});if(!this.current(epoch))return;
  const endpoint=new URL(this.base()+'/v1/watch-rooms/'+this.id+'/socket');if(!['https:','http:'].includes(endpoint.protocol))throw Error('Invalid room service.');
  endpoint.protocol=endpoint.protocol==='https:'?'wss:':'ws:';endpoint.searchParams.set('ticket',result.ticket);
  const socket=new this.WebSocketClass(endpoint.href);this.socket=socket;this.lastMessage=this.clock();let opened=false;
  await new Promise((resolve,reject)=>{
   const deadline=setTimeout(()=>{reject(Error('The watch room did not respond.'));socket.close();},10000);
   socket.addEventListener('open',()=>{opened=true;clearTimeout(deadline);if(!this.current(epoch)||this.socket!==socket){socket.close();resolve();return;}this.ping();resolve();});
   socket.addEventListener('error',()=>{clearTimeout(deadline);reject(Error('Could not connect to the watch room.'));socket.close();});
   socket.addEventListener('message',event=>{if(!this.current(epoch)||this.socket!==socket)return;let message;try{message=JSON.parse(event.data);}catch{return;}this.lastMessage=this.clock();
    if(message.type==='state')this.accept(message.state);
    else if(message.type==='connection-ended'){this.notice=message.reason==='replaced'?'This room was opened on another device.':'This watch session was signed out.';this.leave(true);this.paint();}
    else if(message.type==='pong'){
     try{const rtt=this.clock()-message.sentAt,offset=this.core.clockOffset({sentAt:message.sentAt,receivedAt:this.clock(),serverTime:message.serverTime});this.samples.push({rtt,offset});this.samples=this.samples.slice(-8);this.offset=this.samples.reduce((a,b)=>a.rtt<b.rtt?a:b).offset;}catch{}
    }else if(message.type==='ack'){this.settle(message.id);}
    else if(message.type==='error'){
     if(message.state)this.accept(message.state);const error=Object.assign(Error(message.error||'Could not update the watch room.'),{status:message.status});this.settle(message.id,error);if([401,403,404,410].includes(error.status)){this.connectionLost(epoch,error);return;}if(error.status===409)return;this.notice=error.message;this.onError(error);this.paint();
    }
   });
   socket.addEventListener('close',()=>{clearTimeout(deadline);if(!opened){reject(Error('The room connection closed before joining.'));return;}if(!this.current(epoch)||this.socket!==socket)return;this.connectionLost(epoch);
   });
  });
 }
 connectionLost(epoch,error){
  if(!this.current(epoch))return;
  this.video.pause();this.loaded=false;this.mediaKey=null;this.networkLost=true;this.rejectPending();
  if([401,403,404,410].includes(error?.status)){
   this.notice=error.status===401?'Your watch session expired or was signed out. Sign in again to rejoin.':error.message;
   this.leave(true);this.paint();return;
  }
  if(this.retryTimer||this.retryExhausted)return;
  if(this.retries>=3){this.retryExhausted=true;this.notice='Couldn’t reconnect. Both players stay paused. Retry when your connection returns.';this.paint();return;}
  this.retries++;this.notice=`Connection lost. Both players are paused. Reconnecting (${this.retries}/3)…`;this.paint();
  this.retryTimer=setTimeout(()=>{this.retryTimer=null;if(this.current(epoch))this.connect(epoch).catch(failure=>this.connectionLost(epoch,failure));},this.retryDelay(this.retries));
 }
 async retry(){
  if(!this.current()||!this.retryExhausted)return;
  this.retries=0;this.retryExhausted=false;this.notice='Reconnecting to your room…';this.paint();
  const epoch=this.epoch;try{await this.connect(epoch);}catch(error){this.connectionLost(epoch,error);}
 }
 self(){return this.state?.members.find(member=>member.uid===this.owner);}
 paint(){this.onState(this.state,this.notice);}
 accept(state){
  if(!state||state.id!==this.id||!Number.isInteger(state.sequence)||!Array.isArray(state.members)||state.members.length!==2||!state.media||!Number.isInteger(state.mediaGeneration)||!['position','anchorAt','rate'].every(key=>Number.isFinite(state[key]))||state.sequence<(this.state?.sequence??-1))return;
  this.state=state;this.networkLost=false;this.retryExhausted=false;if(state.ready)this.retries=0;if(state.closed){this.notice='This watch room has ended.';this.leave(true);this.paint();return;}
  if(!state.members.some(peer=>peer.uid===this.owner)){this.leave();return;}
  const key=state.mediaGeneration+':'+JSON.stringify(state.media);
  if(key!==this.mediaKey){
   this.mediaKey=key;this.loaded=false;this.video.pause();const epoch=this.epoch,current=()=>this.current(epoch)&&this.mediaKey===key;
   this.notice='Loading the shared episode…';
   Promise.resolve().then(()=>this.loadMedia(state.media,current)).then(()=>{if(!current())return;this.loaded=true;this.video.pause();this.align();this.ready();}).catch(error=>{if(current()){this.notice=error.message;this.onError(error);this.paint();}});
  }else if(this.loaded)this.align();
  this.notice=state.mismatch?'These episode versions have different lengths. Choose a matching source.':!state.members.every(x=>x.connected)?'Waiting for your friend to connect…':state.members.some(x=>x.buffering)?'Buffering. Both players are paused.':!state.ready?'Getting both players ready…':state.playing?'Watching together':this.host?'Both ready. Press Play to start together.':'Ready. Waiting for the host to press Play.';
  this.paint();
 }
 align(){
  if(!this.loaded||!this.current()||!this.state)return;
  if(this.bufferPending){this.video.pause();return;}
  const video=this.video,fix=this.core.correction(this.state,{position:video.currentTime,now:this.clock(),offset:this.offset,rate:video.playbackRate,loading:video.readyState<3,seeking:video.seeking});
  if(!this.state.playing)video.pause();
  if(fix.type==='seek')video.currentTime=fix.position;
  else if(fix.type==='rate')video.playbackRate=fix.rate;
  if(this.state.playing&&video.paused&&video.readyState>=3&&!this.playPending){this.playPending=true;Promise.resolve(video.play()).catch(()=>{this.notice='Press Join playback to enable video and sound.';this.buffer();this.paint();}).finally(()=>this.playPending=false);}
 }
 tick(){if(!this.current()){this.leave();return;}if(!this.socket||this.socket.readyState!==1){this.video.pause();return;}if(this.clock()-this.lastMessage>30000){this.video.pause();this.socket.close();return;}if(this.loaded&&!this.self()?.ready&&!this.bufferPending)this.ready();this.align();}
 ping(){if(this.current()&&this.socket?.readyState===1)this.socket.send(JSON.stringify({type:'ping',sentAt:this.clock()}));}
 command(type,extra={}){
  const epoch=this.epoch,generation=this.state?.mediaGeneration;
  const execute=()=>{
   if(!this.current(epoch)||!this.state||this.socket?.readyState!==1)throw Error('Reconnect to the watch room first.');
   if(generation!==this.state.mediaGeneration)throw Error('The shared episode changed before this action.');
   if(!['ready','buffering'].includes(type)&&!this.host)throw Error('The host controls shared playback.');
   const id=crypto.randomUUID(),event={...extra,id,type,sequence:this.state.sequence,mediaGeneration:this.state.mediaGeneration};
   return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{this.pending.delete(id);reject(Error('The room did not confirm this action.'));},8000);this.pending.set(id,{resolve,reject,timer});this.socket.send(JSON.stringify(event));});
  };
  const task=this.chain.catch(()=>{}).then(async()=>{
   for(let attempt=0;;attempt++)try{return await execute();}catch(error){
    if(error.status!==409||attempt>=3||!this.current(epoch)||generation!==this.state?.mediaGeneration)throw error;
    // Both readiness acknowledgements may race a host action across a real network.
    // Rebase only on this episode, with bounded backoff; never replay onto a newer one.
    await new Promise(resolve=>setTimeout(resolve,50*(attempt+1)));
   }
  });this.chain=task;return task;
 }
 settle(id,error){const pending=this.pending.get(id);if(!pending)return;clearTimeout(pending.timer);this.pending.delete(id);error?pending.reject(error):pending.resolve();}
 rejectPending(){for(const id of this.pending.keys())this.settle(id,Error('Watch connection closed.'));}
 ready(){
  if(this.readyPending||!this.loaded||!this.current()||this.video.readyState<3||!Number.isFinite(this.video.duration)||this.video.duration<=0)return;
  const generation=this.state?.mediaGeneration;this.readyPending=true;this.command('ready',{duration:this.video.duration}).catch(error=>{if(this.current()&&this.state?.mediaGeneration===generation)this.onError(error);}).finally(()=>this.readyPending=false);
 }
 buffer(){if(this.bufferPending||!this.current())return;const generation=this.state?.mediaGeneration;this.video.pause();this.bufferPending=true;this.command('buffering',{buffering:true}).catch(error=>{if(this.current()&&this.state?.mediaGeneration===generation)this.onError(error);}).finally(()=>this.bufferPending=false);}
 leave(keepState=false){
  const wasActive=this.active;
  if(wasActive&&!keepState&&this.socket?.readyState===1)try{this.socket.send(JSON.stringify({type:'leave',id:crypto.randomUUID(),mediaGeneration:this.state?.mediaGeneration}));}catch{}
  this.active=false;this.epoch++;clearInterval(this.timer);clearInterval(this.pingTimer);clearTimeout(this.retryTimer);this.retryTimer=null;this.retryExhausted=false;this.socket?.close();this.socket=null;this.rejectPending();
  for(const [name,fn] of this.listeners)this.video.removeEventListener(name,fn);this.listeners=[];
  if(this.id)this.video.pause();this.loaded=false;this.mediaKey=null;this.chain=Promise.resolve();if(!keepState)this.state=null;
  if(wasActive)this.paint();
 }
}
if(typeof module!=='undefined'&&module.exports)module.exports=WatchRoomSession;
