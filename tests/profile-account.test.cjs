const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function fixture(){const mutations=[],local={token:'old-key',coll:[{title:'kept'}],userId:'old',recover:async token=>{mutations.push('recover');local.token=token;local.userId='new';},persist:async()=>{}},cloud={identity:'anideck:old',ident(){return this.identity},base:()=> 'https://fixture.invalid',useLocalIdentity:async()=>{cloud.identity='anideck:'+local.userId;},me:{handle:'old'}};const ctx={App:{act(){},profileCache:{}},Cloud:cloud,LocalTracker:local,Friends:{stop(){mutations.push('stop')},snapshot:{}},window:{native:{setSecret:async()=>mutations.push('saved')}},httpUncached:async()=>({session:'verified-session',me:{handle:'new'}})};const api=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/profile-account.js'),'utf8')+'\nAniAccount',ctx);return {api,ctx,cloud,local,mutations};}
test('key sign-in verifies an existing profile before changing credentials and preserves local entries',async()=>{const f=fixture();await f.api.verifyAndSignIn('adk_'+'1'.repeat(64));assert.equal(f.cloud.me.handle,'new');assert.equal(f.cloud.session,'verified-session');assert.deepEqual(f.local.coll,[{title:'kept'}]);assert.deepEqual(f.mutations,['recover','stop','saved']);});
test('invalid, unknown and failed key checks leave the current profile untouched',async()=>{for(const mode of ['bad','unknown','offline','switched']){const f=fixture();if(mode==='unknown')f.ctx.httpUncached=async()=>({session:'token',me:null});if(mode==='offline')f.ctx.httpUncached=async()=>{throw Error('offline')};if(mode==='switched')f.ctx.httpUncached=async()=>{f.cloud.identity='anideck:other';return {session:'token',me:{handle:'other'}}};await assert.rejects(f.api.verifyAndSignIn(mode==='bad'?'wrong':'adk_'+'2'.repeat(64)));assert.equal(f.local.token,'old-key');assert.equal(f.mutations.length,0);assert.equal(f.cloud.me.handle,'old');}});
test('Account always explains both import destinations even when disconnected or local list is empty',()=>{const source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8'),a=source.indexOf('function trackerRows()'),b=source.indexOf('function accountRows()',a);const service={loggedIn:()=>false},ctx={Tracker:{loggedIn:()=>true,svc:{},name:'AniDeck'},LocalTracker:{coll:[]},AniList:service,Kitsu:service,icon:()=>'',esc:x=>x};const html=vm.runInNewContext(source.slice(a,b)+'trackerRows()',ctx);assert(html.includes('Review local list for AniList'));assert(html.includes('Review local list for Kitsu'));assert(html.includes('Your local list is empty'));assert(html.includes('disabled'));ctx.LocalTracker.coll=[{title:'Already imported'}];service.loggedIn=()=>true;const reviewed=vm.runInNewContext(source.slice(a,b)+'trackerRows()',ctx);assert(reviewed.includes('1 title saved on this device'));assert(reviewed.includes('Review new titles or newer local episode progress'));assert.equal(ctx.LocalTracker.coll.length,1);});

test('Account access shows only current identity and recovery, leaving customization on Profile',()=>{const source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8'),a=source.indexOf('function accountProfileCard()'),b=source.indexOf('function accountRows()',a),cloud={who:'owner',ident:()=> 'owner',me:{handle:'viewer',name:'Viewer',bio:'Loves anime',favorites:[{id:'al:1'}]}},ctx={Cloud:cloud,icon:()=>'',esc:x=>String(x)};const render=vm.runInNewContext(source.slice(a,b)+'accountProfileCard',ctx);let html=render();assert(html.includes('@viewer'));assert(html.includes('localRecovery'));for(const text of ['Loves anime','aniEdit','aniFavorites','Your favorite'])assert(!html.includes(text));cloud.who='old-account';html=render();assert(!html.includes('@viewer'));assert(html.includes('Your account, across devices'));});

test('closing key sign-in during verification leaves the current profile and credentials unchanged',async()=>{
 const f=fixture();let finish,active=true;f.ctx.httpUncached=()=>new Promise(resolve=>finish=resolve);
 const pending=f.api.verifyAndSignIn('adk_'+'3'.repeat(64),{active:()=>active});active=false;finish({session:'verified',me:{handle:'new'}});
 await assert.rejects(pending,/cancelled/);assert.equal(f.local.token,'old-key');assert.equal(f.cloud.me.handle,'old');assert.equal(f.mutations.length,0);
});

test('overlapping recovery requests cannot race to replace credentials; another attempt works afterward',async()=>{
 const f=fixture();let finish;f.ctx.httpUncached=()=>new Promise(resolve=>finish=resolve);
 const first=f.api.verifyAndSignIn('adk_'+'3'.repeat(64));await assert.rejects(f.api.verifyAndSignIn('adk_'+'4'.repeat(64)),/already in progress/);
 finish({session:'verified',me:{handle:'new'}});await first;assert.equal(f.local.token,'adk_'+'3'.repeat(64));
 f.ctx.httpUncached=async()=>({session:'next',me:{handle:'next'}});await f.api.verifyAndSignIn('adk_'+'4'.repeat(64));assert.equal(f.cloud.me.handle,'next');
});

test('successful key sign-in clears old account cards, conversations and publish cooldown',async()=>{
 const f=fixture();Object.assign(f.ctx.App,{myCard:{name:'old'},myCardWho:'old'});Object.assign(f.ctx.Friends,{rows:[1],messages:[1],me:{handle:'old'},meWho:'old',cursor:'old'});f.cloud.publishedAt=Date.now();
 await f.api.verifyAndSignIn('adk_'+'5'.repeat(64));assert.equal(f.ctx.App.myCard,null);assert.equal(f.ctx.App.myCardWho,null);assert.equal(f.ctx.Friends.rows.length,0);assert.equal(f.ctx.Friends.messages.length,0);assert.equal(f.ctx.Friends.me,null);assert.equal(f.cloud.publishedAt,0);
});
function providerFixture(){const f=fixture();f.ctx.AniList={loggedIn:()=>true,userId:42,token:'provider-fixture'};f.ctx.Kitsu={loggedIn:()=>false};f.ctx.window.native.set=async(key,value)=>f.mutations.push([key,value]);return f;}

test('verified key and provider switches revoke the old watch session before replacing identity or credentials',async()=>{
 for(const provider of [false,true]){const f=providerFixture();let verified=false;f.ctx.httpUncached=async()=>{verified=true;return {session:'new-session',me:{handle:'new'}};};f.ctx.WatchTogether={async revokeDevice(){assert(verified);assert.equal(f.local.token,'old-key');assert.equal(f.cloud.identity,'anideck:old');f.mutations.push('watch-revoked');}};
  if(provider)await f.api.verifyProviderAndSignIn('anilist');else await f.api.verifyAndSignIn('adk_'+'7'.repeat(64));assert.equal(f.mutations[0],'watch-revoked');assert.equal(f.cloud.session,'new-session');
 }
});

test('unconfirmed watch revocation leaves the old profile and recovery key intact and allows retry',async()=>{
 for(const provider of [false,true]){const f=providerFixture();f.ctx.WatchTogether={async revokeDevice(){throw Error('Could not confirm server sign-out.');}};const run=()=>provider?f.api.verifyProviderAndSignIn('anilist'):f.api.verifyAndSignIn('adk_'+'8'.repeat(64));await assert.rejects(run(),/confirm server sign-out/);assert.equal(f.local.token,'old-key');assert.equal(f.cloud.identity,'anideck:old');assert.equal(f.cloud.me.handle,'old');assert.equal(f.mutations.length,0);assert.equal(f.api.signingIn,false);f.ctx.WatchTogether.revokeDevice=async()=>{};await run();assert.equal(f.cloud.me.handle,'new');}
});

test('cancelled or stale switches after watch revocation cannot overwrite identity or credentials',async()=>{
 for(const mode of ['cancelled','identity','provider-token']){const f=providerFixture();let active=true;f.ctx.WatchTogether={async revokeDevice(){if(mode==='cancelled')active=false;if(mode==='identity')f.cloud.identity='anideck:other';if(mode==='provider-token')f.ctx.AniList.token='changed';}};await assert.rejects(f.api.verifyProviderAndSignIn('anilist',{active:()=>active}),/cancelled|changed/);assert.equal(f.local.token,'old-key');assert.equal(f.cloud.me.handle,'old');assert.equal(f.mutations.length,0);}
});

test('same-identity recovery and failed new-key verification do not revoke a working watch session',async()=>{
 const f=providerFixture();let revoked=0;f.ctx.WatchTogether={async revokeDevice(){revoked++;}};
 f.cloud.identity='anilist:42';await f.api.verifyProviderAndSignIn('anilist');assert.equal(revoked,0);
 const key='adk_'+'9'.repeat(64);f.cloud.identity='anideck:old';f.local.token=key;await f.api.verifyAndSignIn(key);assert.equal(revoked,0);
 f.ctx.httpUncached=async()=>({session:'generated',me:null});await assert.rejects(f.api.verifyAndSignIn('adk_'+'a'.repeat(64)));assert.equal(revoked,0);
});
test('explicit provider recovery restores the existing profile without changing device credentials or entries',async()=>{
 const f=providerFixture();f.ctx.httpUncached=async(url,options)=>{assert(url.endsWith('/v1/session'));assert.deepEqual(JSON.parse(JSON.stringify(options.json)),{provider:'anilist',token:'provider-fixture'});return {session:'verified-provider-session',me:{handle:'existing'}};};
 await f.api.verifyProviderAndSignIn('anilist');assert.equal(f.cloud.identity,'anilist:42');assert.equal(f.cloud.me.handle,'existing');assert.equal(f.cloud.session,'verified-provider-session');assert.equal(f.local.token,'old-key');assert.deepEqual(f.local.coll,[{title:'kept'}]);assert(!f.mutations.includes('recover'));assert.deepEqual(f.mutations[0],['anideckSocialOwner','anilist:42']);
});
test('unknown, cancelled, failed and stale provider recovery leave selected identity untouched',async()=>{
 for(const mode of ['unknown','cancelled','offline','switched','tokenChanged','providerChanged']){const f=providerFixture();f.ctx.httpUncached=async()=>{if(mode==='offline')throw Error('offline');if(mode==='switched')f.cloud.identity='anideck:other';if(mode==='tokenChanged')f.ctx.AniList.token='changed';if(mode==='providerChanged')f.ctx.AniList.userId=99;return {session:'verified',me:mode==='unknown'?null:{handle:'existing'}};};let calls=0;await assert.rejects(f.api.verifyProviderAndSignIn('anilist',{active:()=>mode!=='cancelled'||++calls===1}));assert.equal(f.local.token,'old-key');assert.equal(f.cloud.me.handle,'old');assert.equal(f.mutations.length,0);}
});
test('provider recovery requires a connected supported account and serializes with key recovery',async()=>{
 const f=providerFixture();await assert.rejects(f.api.verifyProviderAndSignIn('other'));await assert.rejects(f.api.verifyProviderAndSignIn('kitsu'));let finish;f.ctx.httpUncached=()=>new Promise(r=>finish=r);const pending=f.api.verifyProviderAndSignIn('anilist');await assert.rejects(f.api.verifyAndSignIn('adk_'+'1'.repeat(64)),/already in progress/);finish({session:'verified',me:{handle:'existing'}});await pending;assert.equal(f.api.signingIn,false);
});
