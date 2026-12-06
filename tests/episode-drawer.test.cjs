const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');const source=fs.readFileSync(require('node:path').join(__dirname,'../src/player.js'),'utf8');
function method(name,ctx){const start=source.indexOf('  '+name+'('),end=source.indexOf('\n  },',start);return vm.runInNewContext('({'+source.slice(start,end)+'\n}}).'+name,ctx)}
const classes=()=>({toggle(){},remove(){},add(){}});
test('movie drawer has a Movie heading, hides episode tools and omits E1 badges',()=>{const nodes={};for(const id of ['p-drawer','p-drawer-tools','p-drawer-title','p-drawer-sort','p-drawer-list','p-eps-btn'])nodes[id]={classList:classes(),setAttribute(){},scrollTop:0};const render=method('renderDrawer',{$p:id=>nodes[id],esc:x=>String(x??''),TICKS:10000000,Jellyfin:{img:()=>''}});const ep={Id:'movie',Type:'Movie',Name:'A Silent Voice',IndexNumber:1,RunTimeTicks:78000000000};const player={ctx:{movie:true,episode:ep,series:{Name:'A Silent Voice'},episodes:[ep]},enrichDrawer(){},drawerJump(){}};render.call(player);assert(nodes['p-drawer-title'].innerHTML.includes('Movie'));assert(!nodes['p-drawer-title'].innerHTML.includes('Episodes'));assert.equal(nodes['p-drawer-tools'].hidden,true);assert(!nodes['p-drawer-list'].innerHTML.includes('E1'));assert(nodes['p-drawer-list'].innerHTML.includes('A Silent Voice'));player.ctx={episode:{...ep,Type:'Episode'},series:{Name:'Series'},episodes:[{...ep,Id:'1'},{...ep,Id:'2'}]};render.call(player);assert.equal(nodes['p-drawer-tools'].hidden,false);assert(nodes['p-drawer-title'].innerHTML.includes('Episodes'));});
test('episode search filters number or title, announces empty matches, and restores the list',()=>{let value='02';const rows=[{dataset:{n:'1',title:'The beginning'}},{dataset:{n:'2',title:'A reunion'}}].map(r=>({...r,classList:classes(),scrollIntoView(){}}));const meta={hidden:false},status={};const box={querySelectorAll:s=>s==='.d-ep'?rows:[meta]};const jump=method('drawerJump',{$p:id=>id==='p-drawer-go'?{value}:id==='p-drawer-list'?box:status,App:{settings:{reduceMotion:true}}});jump();assert.equal(rows[0].hidden,true);assert.equal(rows[1].hidden,false);value='reunion';jump();assert.equal(rows[1].hidden,false);value='missing';jump();assert(rows.every(r=>r.hidden));assert(status.textContent.includes('No matching'));value='';jump();assert(rows.every(r=>!r.hidden));assert.equal(meta.hidden,false);assert.equal(status.hidden,true)});

test('provider listings keep upcoming episodes in the drawer and Next while local schedule checks still apply',()=>{
 const nodes={};
 for(const id of ['p-drawer','p-drawer-tools','p-drawer-title','p-drawer-sort','p-drawer-list','p-eps-btn'])nodes[id]={classList:classes(),setAttribute(){},scrollTop:0};
 const render=method('renderDrawer',{$p:id=>nodes[id],esc:String});
 const nextEpisode=method('nextEpisode',{});
 const current={Id:'remote-1',IndexNumber:1},next={Id:'remote-3',IndexNumber:3};
 const ctx={episode:current,episodes:[current,next],remoteOnly:true,al:{next:{episode:2}},zip:{episodes:{3:{airDate:new Date(Date.now()+86400000).toISOString()}}}};
 const player={ctx,enrichDrawer(){},drawerJump(){}};
 render.call(player);
 assert.match(nodes['p-drawer-list'].innerHTML,/data-n="3"/);
 assert.doesNotMatch(nodes['p-drawer-list'].innerHTML,/data-n="2"/);
 assert.equal(nextEpisode.call(player),next);
 ctx.remoteOnly=false;
 render.call(player);
 assert.doesNotMatch(nodes['p-drawer-list'].innerHTML,/data-n="3"/);
 assert.equal(nextEpisode.call(player),null);
 next.LocationType='Virtual';
 ctx.zip=null;
 assert.equal(nextEpisode.call(player),null);
});
