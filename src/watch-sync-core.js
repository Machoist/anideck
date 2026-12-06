/* Deterministic Watch Together state. Only an authenticated room service may call
   connect/disconnect; client commands must be checked against current membership. */
'use strict';
const WatchSyncCore=(()=>{
 const MAX_DURATION=43200,EVENTS=32;
 const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
 const finite=(value,min,max)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
 const clone=value=>JSON.parse(JSON.stringify(value));
 function media(value){
  if(!value||!/^([1-9][0-9]{0,8}|al:[1-9][0-9]{0,8})$/.test(String(value.catalogId||''))||!Number.isInteger(value.episode)||value.episode<1||value.episode>3000||!['sub','dub'].includes(value.audio)||!['anikoto','hianime','aniwatch'].includes(value.provider))fail(400,'Choose an exact supported anime episode and audio version.');
  return {catalogId:String(value.catalogId),episode:value.episode,audio:value.audio,provider:value.provider};
 }
 function position(room,now){return Math.max(0,Math.min(room.duration||MAX_DURATION,room.position+(room.playing?Math.max(0,now-room.anchorAt)/1000*room.rate:0)));}
 function member(room,uid,now){if(!room||room.closed||now>=room.expiresAt)fail(410,'This watch room has ended.');if(!Object.hasOwn(room.members,uid))fail(403,'You are not a member of this room.');return room.members[uid];}
 function freeze(room,now){room.position=position(room,now);room.anchorAt=now;room.playing=false;}
 function create({id,host,guest,media:selection},now){
  if(typeof id!=='string'||!id||!host||!guest||host===guest||[host,guest].some(x=>typeof x!=='string'||['__proto__','constructor','prototype'].includes(x)))fail(400,'A watch room needs two distinct members.');
  return {id,host,media:media(selection),mediaGeneration:1,sequence:0,position:0,anchorAt:now,rate:1,duration:0,playing:false,closed:false,expiresAt:now+6*3600000,members:Object.fromEntries([host,guest].map(uid=>[uid,{connected:false,connection:null,ready:false,buffering:false,duration:0,events:[]}]))};
 }
 function connect(room,uid,connection,now){
  const next=clone(room),peer=member(next,uid,now);if(typeof connection!=='string'||!/^[a-zA-Z0-9_-]{16,80}$/.test(connection))fail(400,'Invalid room connection.');
  if(peer.connection===connection&&peer.connected)return next;
  freeze(next,now);Object.assign(peer,{connected:true,connection,ready:false,buffering:false,duration:0,events:[]});next.sequence++;return next;
 }
 function disconnect(room,uid,connection,now){
  const next=clone(room),peer=member(next,uid,now);if(peer.connection!==connection||!peer.connected)return next;
  freeze(next,now);Object.assign(peer,{connected:false,ready:false,buffering:false});next.sequence++;return next;
 }
 function ready(room){const peers=Object.values(room.members);return peers.every(x=>x.connected&&x.ready&&!x.buffering&&x.duration>0)&&Math.abs(peers[0].duration-peers[1].duration)<=3;}
 function apply(room,uid,connection,event,now){
  const peer=member(room,uid,now);if(!peer.connected||peer.connection!==connection)fail(409,'This connection has been replaced.');
  if(!event||typeof event!=='object'||typeof event.id!=='string'||!/^[a-zA-Z0-9_-]{16,80}$/.test(event.id)||!['ready','buffering','play','pause','seek','rate','media','close'].includes(event.type))fail(400,'Invalid watch command.');
  const encoded=JSON.stringify(event);if(encoded.length>1500)fail(413,'Watch command is too large.');
  const duplicate=peer.events.find(x=>x.id===event.id);if(duplicate){if(duplicate.value!==encoded)fail(409,'This command ID was already used.');return {room:clone(room),applied:false};}
  if(event.mediaGeneration!==room.mediaGeneration)fail(409,'This command belongs to an older episode.');
  if(!['ready','buffering'].includes(event.type)){
   if(uid!==room.host)fail(403,'Only the host controls shared playback.');
   if(event.sequence!==room.sequence)fail(409,'Room state changed. Resynchronize before sending controls.');
  }
  const next=clone(room),person=next.members[uid];
  if(event.type==='ready'){
   if(!finite(event.duration,1,MAX_DURATION))fail(400,'Invalid episode duration.');
   person.duration=event.duration;person.ready=true;person.buffering=false;
   if(uid===room.host)next.duration=event.duration;
   freeze(next,now);
  }else if(event.type==='buffering'){
   if(typeof event.buffering!=='boolean')fail(400,'Invalid buffering state.');
   person.buffering=event.buffering;person.ready=false;freeze(next,now);
  }else if(event.type==='play'){
   if(!ready(next))fail(409,'Wait until both viewers are ready on matching episode versions.');
   next.position=position(next,now);next.anchorAt=now;next.playing=true;
  }else if(event.type==='pause'){freeze(next,now);
  }else if(event.type==='seek'){
   if(!finite(event.position,0,next.duration||MAX_DURATION))fail(400,'Invalid playback position.');
   next.position=event.position;next.anchorAt=now;
  }else if(event.type==='rate'){
   if(!finite(event.rate,.5,2))fail(400,'Invalid playback rate.');
   next.position=position(next,now);next.anchorAt=now;next.rate=event.rate;
  }else if(event.type==='media'){
   next.media=media(event.media);next.mediaGeneration++;next.position=0;next.duration=0;next.playing=false;next.rate=1;next.anchorAt=now;
   for(const p of Object.values(next.members))Object.assign(p,{ready:false,buffering:false,duration:0});
  }else if(event.type==='close'){freeze(next,now);next.closed=true;}
  next.sequence++;person.events.push({id:event.id,value:encoded});if(person.events.length>EVENTS)person.events.shift();
  return {room:next,applied:true};
 }
 function snapshot(room,now){
  const peers=Object.entries(room.members).map(([uid,p])=>({uid,connected:p.connected,ready:p.ready,buffering:p.buffering,duration:p.duration}));
  const mismatch=peers.every(x=>x.duration>0)&&Math.abs(peers[0].duration-peers[1].duration)>3;
  return {id:room.id,host:room.host,media:{...room.media},mediaGeneration:room.mediaGeneration,sequence:room.sequence,position:position(room,now),anchorAt:now,serverTime:now,rate:room.rate,duration:room.duration,playing:room.playing,closed:room.closed||now>=room.expiresAt,expiresAt:room.expiresAt,mismatch,ready:ready(room),members:peers};
 }
 function clockOffset({sentAt,receivedAt,serverTime}){if(![sentAt,receivedAt,serverTime].every(Number.isFinite)||receivedAt<sentAt||receivedAt-sentAt>10000)fail(400,'Invalid clock sample.');return serverTime-(sentAt+receivedAt)/2;}
 function correction(state,{position:local,now,offset=0,rate=1,loading=false,seeking=false}){
  if(!state||state.closed||loading||seeking)return {type:'none'};
  const target=Math.max(0,Math.min(state.duration||MAX_DURATION,state.position+(state.playing?Math.max(0,now+offset-state.anchorAt)/1000*state.rate:0))),drift=target-local;
  if(!Number.isFinite(drift))return {type:'none'};
  if(!state.playing)return Math.abs(drift)>.15?{type:'seek',position:target,paused:true}:{type:'pause',rate:state.rate};
  if(Math.abs(drift)>1.5)return {type:'seek',position:target,paused:false};
  if(Math.abs(drift)>.25)return {type:'rate',rate:Math.max(.5,Math.min(2,state.rate+(drift>0?.04:-.04)))};
  return Math.abs(rate-state.rate)>.001?{type:'rate',rate:state.rate}:{type:'none'};
 }
 return {create,connect,disconnect,apply,snapshot,position,clockOffset,correction};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WatchSyncCore;
