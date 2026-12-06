const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function fixture(){const notices=[],saved=[],notifier={list:[],render(){},save:async()=>{saved.push(1)},start(){}},ctx={Date,Set,Notification:function(title,options){notices.push({title,options})},Views:{settings:async()=>'<div class="set-card"><h3>About</h3></div>',settingsAfter(){}},Notifier:notifier,FriendExtras:{load:async()=>{},prefs:{desktop:true}},Cloud:{ident:()=> 'owner'},App:{},$:()=>null,window:{native:{get:async()=>undefined,set:async()=>{}},focus(){}}};const api=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/notification-preferences.js'),'utf8')+'\nNotificationPrefs',ctx);return {api,ctx,notices,notifier,saved};}
test('notification categories independently gate actual bell and desktop delivery without touching conversation state',async()=>{const f=fixture();await f.api.load();f.api.prefs.types.invite=false;f.api.social('invite','Invitation','Body','friendsThread','1','friend');assert.equal(f.notifier.list.length,0);assert.equal(f.notices.length,0);f.api.social('message','Message','Body','friendsThread','2','friend');assert.equal(f.notifier.list.length,1);assert.equal(f.notices.length,1);f.api.prefs.desktop=false;f.api.social('message-request','Request','Body','messageRequests','3');assert.equal(f.notifier.list.length,2);assert.equal(f.notices.length,1);});
test('settings expose only supported categories and migrate the existing desktop preference',async()=>{const f=fixture();const html=await f.ctx.Views.settings();assert(html.includes('<h3>Notifications</h3>'));assert(html.includes('data-notification="message-request"'));assert(!html.includes('data-notification="episode"'));assert(html.includes('data-notification="request"'));assert.equal(f.api.allows('episode'),false);assert(!html.includes('data-notification="likes"'));assert.equal(f.api.prefs.desktop,true);});
test('the same social event cannot create duplicate bell entries or desktop alerts',async()=>{const f=fixture();await f.api.load();for(let i=0;i<3;i++)f.api.social('message','Message','Body','friendsThread','same','friend');assert.equal(f.notifier.list.length,1);assert.equal(f.notices.length,1);});

test('Jellyfin episode alerts stay out of the bell and fulfilled requests still notify', async () => {
 const app=fs.readFileSync('src/app.js','utf8');
 const begin=app.indexOf('const Notifier =');
 const end=app.indexOf('\n};',begin)+3;
 const storage={notifications:[{key:'legacy',type:'episode'},{key:'verified',type:'episode',verifiedAirDate:true},{key:'friend',type:'friend'}]};
 const marked=[];
 const notifier=vm.runInNewContext(app.slice(begin,end)+';Notifier',{
  App:{view:'library',requestHit:row=>row.kitsuId==='arrived'?{Id:'library-item'}:null},
  Requests:{list:async()=>[{kitsuId:'arrived',title:'Fixture'},{kitsuId:'waiting'}],markAdded:id=>marked.push(id)},
  NotificationPrefs:{allows:()=>true,prefs:{desktop:false}},
  window:{native:{get:async key=>storage[key],set:async (key,value)=>{storage[key]=value;}}},
  clearInterval(){},setInterval(){},
 });
 notifier.render=()=>{};
 const check=notifier.check.bind(notifier);
 notifier.check=()=>{};
 await notifier.start();
 assert.deepEqual(Array.from(notifier.list,n=>n.key),['friend']);
 await check();
 await check();
 assert.deepEqual(Array.from(notifier.list,n=>n.key),['req:arrived','friend']);
 assert.deepEqual(marked,['arrived']);
});
