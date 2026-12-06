/* Desktop Watch Together UI and player lifecycle. Older cloud deployments stay hidden. */
'use strict';
const WatchTogether={
 session:null,available:false,loadingMedia:false,
 get active(){return !!this.session?.active;},
 error(error){toast(error.message||'Could not connect to your watch room.','bad');},
 async capability(){const owner=Cloud.ident(),features=await Friends.capability().catch(()=>[]);this.available=owner===Cloud.ident()&&features.includes('watch-together');this.plansAvailable=this.available&&features.includes('watch-plan-rooms');return this.available;},
 planAction(message){
  if(!this.plansAvailable||message.deleted||message.payload?.type!=='invite'||message.invite?.state!=='accepted')return '';
  return `<button class="btn ghost sm wt-plan-action" data-act="wtPlan" data-id="${esc(message.id)}">${icon('video')}${message.mine?'Start watch room':'Join watch room'}</button>`;
 },
 async openPlan(id){
  if(!await this.capability()||!this.plansAvailable)return toast('Watch rooms for plans are not enabled on this service yet.');
  if(this.active)return this.panel();
  const owner=Cloud.ident(),handle=Friends.handle,message=Friends.messages?.find(m=>m.id===id);
  if(!message||message.deleted||message.invite?.state!=='accepted'||message.payload?.type!=='invite')return toast('Open an accepted watch plan first.');
  const anime=message.payload.anime,selection=this.selection(),initial=selection?.catalogId===String(anime.id)?selection:{episode:1,audio:'sub',provider:'anikoto'};
  App.modal(`<section class="wt-lobby" id="wt-plan"><header><div><span class="ad-eyebrow">YOUR PLAN · TOGETHER</span><h2>${message.mine?'Start your watch room':'Join your friend’s room'}</h2></div><button class="icon-btn" data-act="wtClose" aria-label="Close">${icon('close')}</button></header><div class="wt-room-stage"><span class="wt-stage-icon">${icon('video')}</span><div><b>${esc(anime.title)}</b><p>${message.mine?'You host. Choose an episode, then invite your friend to join from this plan.':'Your friend hosts. You’ll load their chosen episode paused.'}</p></div></div>${message.mine?`<div class="wt-plan-fields"><label>Episode<input id="wt-plan-episode" type="number" min="1" max="3000" step="1" value="${initial.episode}"></label><label>Server<select id="wt-plan-provider">${['anikoto','hianime','aniwatch'].map(provider=>`<option value="${provider}" ${initial.provider===provider?'selected':''}>${({anikoto:'Anikoto',hianime:'HiAnime',aniwatch:'AniWatch'})[provider]}</option>`).join('')}</select></label><label>Audio<select id="wt-plan-audio"><option value="sub" ${initial.audio==='sub'?'selected':''}>Subtitled</option><option value="dub" ${initial.audio==='dub'?'selected':''}>Dubbed</option></select></label></div>`:''}<p class="wt-plan-consent">${message.mine?'Both players stay paused until you’re ready. Starting again reopens the same active room.':'Joining is your choice. Opening a message never starts playback.'}</p><button class="btn primary wt-plan-enter" id="wt-plan-enter">${icon('video')}${message.mine?'Start room':'Join room'}</button><p class="wt-error" id="wt-plan-error" role="status" hidden></p></section>`,'wt-modal');
  const panel=document.getElementById('wt-plan'),button=panel.querySelector('#wt-plan-enter');
  button.onclick=async()=>{
   if(button.disabled)return;button.disabled=true;
   try{
    if(this.active)throw Error('A watch room is already open.');
    if(owner!==Cloud.ident()||handle!==Friends.handle||!panel.isConnected)throw Error('Your conversation changed. Open the plan again.');
    const media=message.mine?{episode:Number(panel.querySelector('#wt-plan-episode').value),provider:panel.querySelector('#wt-plan-provider').value,audio:panel.querySelector('#wt-plan-audio').value}:undefined;
    if(media&&(!Number.isInteger(media.episode)||media.episode<1||media.episode>3000))throw Error('Choose a whole episode number from 1 to 3,000.');
    const result=await Friends.request('/v1/watch-rooms/plan/'+encodeURIComponent(id),{method:'POST',json:media?{media}:{}});
    if(owner!==Cloud.ident()||handle!==Friends.handle||!panel.isConnected)return;
    if(this.active)throw Error('A watch room is already open. Leave it before joining this plan.');
    await this.join(result.room.id);if(panel.isConnected){App.closeModal();this.panel();}
   }catch(error){if(panel.isConnected){const line=panel.querySelector('#wt-plan-error');line.textContent=error.message;line.hidden=false;}}
   finally{if(button.isConnected)button.disabled=false;}
  };
 },
 selection(){const ctx=Player.ctx;if(!ctx?.remoteOnly||Player.el?.hidden||Player.casting||!['anikoto','hianime','aniwatch'].includes(Player.server))return null;return {catalogId:String(ctx.match?.id||''),episode:Number(ctx.episode.IndexNumber),audio:ctx.audio||'sub',provider:Player.server};},
 async open(handle=''){
  if(document.fullscreenElement)await document.exitFullscreen();
  if(!await this.capability())return toast('Watch Together is not enabled on this service yet.');
  const owner=Cloud.ident();let friends=[];
  try{friends=(await Cloud.friends()).friends||[];}catch(error){return this.error(error);}
  if(owner!==Cloud.ident())return;
  const selection=this.selection();
  App.modal(`<section class="wt-lobby" id="wt-lobby"><header><div><span class="ad-eyebrow">YOUR PEOPLE · IN SYNC</span><h2>Watch together</h2><p>A private room for you and a friend.</p></div><button class="icon-btn" data-act="wtClose" aria-label="Close">${icon('close')}</button></header><div class="wt-room-stage"><span class="wt-stage-icon">${icon('video')}</span><div><b>${this.active?'Your room is open':selection?esc(Player.ctx.series.Name):'Choose an episode to host'}</b><p>${this.active?'Open the room panel to check readiness and shared playback.':selection?`Episode ${selection.episode} · ${selection.audio==='dub'?'Dubbed':'Subtitled'} · Host controls playback`:'Start an anime episode, then open Watch together from the player.'}</p></div></div>${this.active?'<button class="btn primary" data-act="wtPanel">Open room panel</button>':`<section class="wt-create"><label for="wt-friend">Watch with</label><select id="wt-friend" ${!selection||!friends.length?'disabled':''}><option value="">Choose an AniDeck friend</option>${friends.map(friend=>`<option value="${esc(friend.handle)}" ${friend.handle===handle?'selected':''}>${esc(friend.name||friend.handle)} · @${esc(friend.handle)}</option>`).join('')}</select><button class="btn primary" id="wt-create" ${!selection||!friends.length?'disabled':''}>${icon('plus')}Create private room</button><small>You both load paused. Start when everyone is ready.</small></section><section class="wt-join"><label for="wt-room-id">Have a room ID?</label><div><input id="wt-room-id" placeholder="Paste the private room ID" autocomplete="off" spellcheck="false"><button class="btn ghost" id="wt-join">Join room</button></div><small>Only the invited friend can join. An ID alone never grants access.</small></section>`}<p class="wt-error" id="wt-error" role="status" hidden></p></section>`,'wt-modal');
  const panel=document.getElementById('wt-lobby'),run=fn=>async event=>{const button=event.currentTarget;if(button.disabled)return;button.disabled=true;try{if(owner!==Cloud.ident())throw Error('Your account changed. Open Watch together again.');await fn();}catch(error){if(panel.isConnected){const line=panel.querySelector('#wt-error');line.textContent=error.message;line.hidden=false;}}finally{if(button.isConnected)button.disabled=false;}};
  panel.querySelector('#wt-create')?.addEventListener('click',run(async()=>{const to=panel.querySelector('#wt-friend').value;if(!to)throw Error('Choose a friend first.');if(JSON.stringify(this.selection())!==JSON.stringify(selection))throw Error('The playing episode changed. Open Watch together again.');const result=await Friends.request('/v1/watch-rooms',{method:'POST',json:{to,media:selection}});if(owner!==Cloud.ident())return;await this.join(result.room.id);App.closeModal();this.panel();}));
  panel.querySelector('#wt-join')?.addEventListener('click',run(async()=>{await this.join(panel.querySelector('#wt-room-id').value.trim());App.closeModal();this.panel();}));
 },
 async join(id){
  if(this.joining)throw Error('A watch room is already connecting.');this.joining=true;
  try{
  Player.bind();if(Player.casting||typeof Cast!=='undefined'&&(Cast.active||Cast.ready))throw Error('End TV casting before joining a desktop watch room.');
  this.leave();
  await Cloud.ensure?.();
  const session=new WatchRoomSession({request:(path,options)=>Cloud.call(path,options),identity:()=>Cloud.ident(),credentials:()=>String(Cloud.session||'')+':'+String(Cloud.service?.()?.token||''),base:()=>Cloud.base(),video:Player.video,
   loadMedia:(media,current)=>this.load(media,current),onState:()=>this.paint(),onError:error=>{this.paint();if(![409].includes(error.status))this.error(error);}});
  this.session=session;await session.join(id);this.paint();
  }finally{this.joining=false;}
 },
 async load(media,current){
  if(!current())return;
  const existing=this.selection();
  if(existing&&existing.catalogId===media.catalogId&&existing.episode===media.episode&&existing.audio===media.audio){Player.video.pause();return;}
  this.loadingMedia=true;
  try{
   const a=String(media.catalogId).startsWith('al:')?await AniList.details(media.catalogId):await Kitsu.animeFull(media.catalogId);if(!current())return;
   if(!a?.title)throw Error('Could not verify the room’s anime.');
   const identity={catalogYear:a.year||null,catalogSynopsis:a.synopsis||'',catalogKitsuId:String(media.catalogId).startsWith('al:')?null:String(media.catalogId),catalogAniListId:String(media.catalogId).startsWith('al:')?String(media.catalogId).slice(3):null};
   const format=a.format||a.subtype||null,total=Number(a.episodes)||null,movie=String(format).toLowerCase()==='movie';
   const listing=await RemoteEpisodes.load({provider:media.provider,title:a.title,...identity,mediaFormat:format,titleAliases:a.titles||[a.title],seasonNumber:seasonNumberIn(a.title)||1,episodeCount:total,audio:media.audio});if(!current())return;
   if(listing.status!=='ready'||!listing.episodes.includes(media.episode))throw Error('This episode could not be verified on the shared server. Try again or choose another server.');
   const episode=n=>({Id:`remote-${media.catalogId}-${n}`,Name:movie?a.title:`Episode ${n}`,Type:movie?'Movie':'Episode',IndexNumber:n,ParentIndexNumber:seasonNumberIn(a.title)||1,SeriesName:a.title});
   await Player.open({episode:episode(media.episode),episodes:listing.episodes.filter(n=>!total||n<=total).map(episode),series:{Id:'kitsu-'+media.catalogId,Name:a.title},season:{IndexNumber:seasonNumberIn(a.title)||1},match:{id:media.catalogId,title:a.title,titleAliases:a.titles||[a.title],...identity,mediaFormat:format,episodes:total},provider:media.provider,audio:media.audio,remoteOnly:true,movie,watchTogether:true,watchCurrent:current});
   if(current()&&(!Player.ctx?.watchTogether||Player.el.hidden))throw Error('The shared player did not open.');
  }finally{if(current())this.loadingMedia=false;}
 },
 command(type,extra={}){if(!this.active)return false;this.session.command(type,extra).catch(error=>this.error(error));return true;},
 interceptLoad(episode){
  if(!this.active||this.loadingMedia)return false;
  const current=Player.ctx?.episode;if(current&&episode.Id!==current.Id){this.command('media',{media:{...this.session.state.media,episode:Number(episode.IndexNumber)}});return true;}
  this.session.loaded=false;this.session.buffer();return false;
 },
 started(){if(this.active&&!this.loadingMedia){this.session.loaded=true;this.session.ready();}this.paint();},
 leave(){const loading=this.loadingMedia;this.session?.leave();this.session=null;this.loadingMedia=false;if(loading&&Player.el&&!Player.el.hidden){Player.serverSeq++;Player.teardown();}document.getElementById('wt-player-status')?.remove();this.paint();},
 async revokeDevice(){
  const session=Cloud.session,owner=Cloud.ident();if(!session)return null;
  if(!this.active&&!this.available){
   let features;try{features=Friends.health?.base===Cloud.base()?Friends.health.features:await Friends.capability();}catch{throw Error('Could not check server sign-out support. Try again when connected.');}
   if(!features.includes('watch-session-revocation'))return null;
  }
  // Do not use withSession: refreshing a revoked session would undo sign-out intent.
  try{await Cloud.call('/v1/watch-rooms/session/revoke',{method:'POST',json:{}});}catch(error){if(error.status!==401)throw Error('Could not confirm server sign-out. Try again when connected. '+error.message);}
  this.leave();return {session,owner};
 },
 async panel(){
  if(document.fullscreenElement)await document.exitFullscreen();
  if(!this.session?.state)return this.open();
  App.modal(`<section class="wt-lobby" id="wt-room-panel"><header><div><span class="ad-eyebrow">PRIVATE WATCH ROOM</span><h2>Same episode. Same moment.</h2></div><button class="icon-btn" data-act="wtClose" aria-label="Close">${icon('close')}</button></header><div id="wt-room-details"></div><div class="wt-room-actions"><button class="btn ghost" data-act="wtCopy">${icon('copy')}Copy room ID</button><button class="btn ghost danger" data-act="wtLeave">Leave room</button></div></section>`,'wt-modal');this.paint();
 },
 paint(){
  const session=this.session,state=session?.state,live=!!session?.active,confirmed=live&&!session.networkLost;
  const bar=document.getElementById('p-watch-btn');if(bar){bar.hidden=!this.available&&!live;bar.textContent=live?'Watch room':'Watch together';}
  let status=document.getElementById('wt-player-status');if(live&&!Player.el?.hidden){if(!status){status=document.createElement('button');status.id='wt-player-status';status.className='wt-player-status';status.dataset.act='wtPanel';Player.el.append(status);}status.textContent=session.notice||'Connecting…';}else status?.remove();
  const details=document.getElementById('wt-room-details');if(details&&state)details.innerHTML=`<div class="wt-room-stage"><span class="wt-stage-icon">${icon('video')}</span><div><b>Episode ${state.media.episode} · ${state.media.audio==='dub'?'Dubbed':'Subtitled'}</b><p role="status">${esc(session.notice||'Connecting…')}</p></div></div><div class="wt-members">${state.members.map(peer=>`<div><span class="wt-member-dot ${confirmed&&peer.ready?'ready':''}"></span><b>${peer.uid===session.owner?'You':'Your friend'}<small>${peer.uid===state.host?'Host':'Guest'}</small></b><span>${!confirmed?(peer.uid===session.owner?'Disconnected':'Status unavailable'):!peer.connected?'Not connected':peer.buffering?'Buffering':peer.ready?'Ready':'Loading'}</span></div>`).join('')}</div>${live&&session.retryExhausted?'<button class="btn primary wt-retry" data-act="wtRetry">Retry connection</button>':''}<button class="btn primary wt-start" data-act="wtStart" ${!live||session.networkLost||!state.ready?'disabled':''}>${session.host?(state.playing?'Pause together':'Play together'):'Join playback'}</button>`;
  Player.el?.classList.toggle('watch-guest',live&&!session.host);
  for(const id of ['p-cast','p-speed-btn','p-nextbtn','p-prevbtn','p-play','p-skipfwd','p-skip']){const button=document.getElementById(id),unavailable=id==='p-nextbtn'?!Player.ctx||!Player.nextEpisode():id==='p-prevbtn'?!Player.ctx||!Player.prevEpisode():false;if(button)button.disabled=unavailable||live&&(id==='p-cast'||!session.host);}
 },
 async mount(){const hadPlans=this.plansAvailable;if(!await this.capability()){this.paint();return;}if(!document.getElementById('p-watch-btn')){const button=document.createElement('button');button.id='p-watch-btn';button.className='wt-player-button';button.dataset.act='wtOpen';button.textContent='Watch together';document.querySelector('.p-top')?.insertBefore(button,document.getElementById('p-eps-btn'));}
  if(!hadPlans&&this.plansAvailable&&document.getElementById('af-messages'))Friends.paintMessages?.();
  const toolbar=document.querySelector('.social-toolbar');if(toolbar&&!toolbar.querySelector('[data-act="wtOpen"]'))toolbar.insertAdjacentHTML('beforeend','<button class="btn ghost sm" data-act="wtOpen">'+icon('video')+'Watch together</button>');this.paint();}
};

if(typeof App!=='undefined'&&typeof Player!=='undefined'){
 const act=App.act;App.act=function(name,data,element){
  if(name==='wtOpen')return WatchTogether.open(data?.handle);
  if(name==='wtPlan')return WatchTogether.openPlan(data?.id);
  if(name==='wtPanel')return WatchTogether.panel();
  if(name==='wtRetry')return WatchTogether.session?.retry();
  if(name==='wtClose')return App.closeModal();
  if(name==='wtLeave'){WatchTogether.leave();App.closeModal();return;}
  if(name==='wtCopy')return navigator.clipboard.writeText(WatchTogether.session.id).then(()=>toast('Private room ID copied')).catch(error=>WatchTogether.error(error));
  if(name==='wtStart'){
   const s=WatchTogether.session;if(!s?.active)return;
   if(s.host)return WatchTogether.command(s.state.playing?'pause':'play');
   return Player.video.play().then(()=>{if(!s.state.playing)Player.video.pause();if(!s.self()?.ready)s.ready();}).catch(error=>WatchTogether.error(error));
  }
  return act.call(this,name,data,element);
 };
 const after=Friends.after;Friends.after=async function(...args){const value=await after.apply(this,args);await WatchTogether.mount();return value;};
 if(typeof Cast!=='undefined'){const open=Cast.open;Cast.open=function(...args){if(WatchTogether.active)return toast('Leave the desktop watch room before casting.');return open.apply(this,args);};}
 for(const provider of [typeof AniList!=='undefined'?AniList:null,typeof Kitsu!=='undefined'?Kitsu:null,typeof LocalTracker!=='undefined'?LocalTracker:null])if(typeof provider?.logout==='function'){
  const logout=provider.logout;provider.logout=async function(...args){
   const revoked=Cloud.service?.()===this?await WatchTogether.revokeDevice():null;
   const result=await logout.apply(this,args);
   if(revoked&&Cloud.ident()===revoked.owner&&Cloud.session===revoked.session){Cloud.session=null;Cloud.who='';await window.native.setSecret('anideckCloud',null);}
   return result;
  };
 }
 window.addEventListener('beforeunload',()=>WatchTogether.leave());
}
