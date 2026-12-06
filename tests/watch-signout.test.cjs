const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../src/watch-together.js'),'utf8');
function fixture({failure=false,connected=true}={}){
 const calls=[],provider={token:'generated-provider-key',async logout(){calls.push('provider-logout');this.token='';}},Cloud={session:'generated-signed-session',who:'alice',ident:()=> 'alice',base:()=> 'https://test.invalid',service:()=>connected?provider:null,async call(route,options){calls.push({route,options,session:this.session});if(failure)throw Error('Generated offline failure');return {ok:true};}};
 const window={addEventListener(){},native:{async setSecret(key,value){calls.push({key,value});}}},document={getElementById:()=>null},Player={},Friends={after:async()=>{},health:{base:Cloud.base(),features:['watch-session-revocation']}},App={act(){}};
 const Watch=vm.runInNewContext(source+';WatchTogether',{App,Player,Cloud,Friends,window,document,AniList:provider});
 return {Watch,provider,Cloud,Friends,calls};
}
test('connected provider sign-out confirms server revocation before clearing local credentials',async()=>{
 const f=fixture();await f.provider.logout();assert.equal(f.calls[0].route,'/v1/watch-rooms/session/revoke');assert.equal(f.calls[0].session,'generated-signed-session');assert.equal(f.calls[1],'provider-logout');assert.equal(f.provider.token,'');assert.equal(f.Cloud.session,null);assert.equal(f.calls[2].key,'anideckCloud');assert.equal(f.calls[2].value,null);
});
test('an offline revocation never reports successful sign-out or silently drops credentials needed to retry',async()=>{
 const f=fixture({failure:true});await assert.rejects(f.provider.logout(),/Could not confirm server sign-out/);assert.equal(f.provider.token,'generated-provider-key');assert.equal(f.Cloud.session,'generated-signed-session');assert.equal(f.calls.length,1);
});
test('disconnecting a tracker that does not own the AniDeck profile does not revoke the profile’s watch session',async()=>{
 const f=fixture({connected:false});await f.provider.logout();assert.deepEqual(f.calls,['provider-logout']);assert.equal(f.Cloud.session,'generated-signed-session');
});
test('sign-out discovers server support after restart and preserves compatibility with older services',async()=>{
 const f=fixture();f.Friends.health=null;f.Friends.capability=async()=>['watch-session-revocation'];await f.provider.logout();assert.equal(f.calls[0].route,'/v1/watch-rooms/session/revoke');
 const older=fixture();older.Friends.health.features=[];await older.provider.logout();assert.deepEqual(older.calls,['provider-logout']);
});
