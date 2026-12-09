const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
test('exact general-audience anime is shown without exposing adult or related filtered results', async () => {
 const app = fs.readFileSync('src/app.js', 'utf8');
 const start = app.indexOf('  async searchAfter(');
 const end = app.indexOf('\n  },', start);
 const elements = {};
 const norm = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g,'');
 const rows = [
   {id:'sequel',title:'Fairy Tail: 100 Years Quest',ageRating:'PG',genres:['Ecchi']},
   {id:'unrelated',title:'Other Fairy Tail',ageRating:'PG',genres:['Ecchi']},
   {id:'adult',title:'Fairy Tail',ageRating:'R18',genres:[]},
   {id:'original',title:'Fairy Tail',year:2009,subtype:'TV',ageRating:'Teens 13 or older',ageRatingCode:'PG',genres:['Ecchi']},
   {id:'owned',title:'Fixture owned',genres:[]},
 ];
 const render = vm.runInNewContext('({' + app.slice(start,end) + '}}).searchAfter', {
   $: id => elements[id] ||= {},
   App: {params:{},settings:{hideNsfw:true},stale:()=>false,libIndex:{find:row=>row.id==='owned'?{Id:'jellyfin'}:null},librarySeason:()=>1},
   Kitsu:{searchWithGenres:async()=>rows}, Trakt:{search:async()=>[]},
   isNsfw: row=>row.ageRating==='R18'||row.genres.includes('Ecchi'), norm, esc:String,
 });
 await render({q:'fairy tail'},1);
 const grid=elements['#s-grid'].innerHTML;
 assert.match(grid, /data-act="anime" data-id="original"/);
 assert.match(grid, /data-act="anime" data-id="sequel"/);
 assert.doesNotMatch(grid, /data-id="(?:adult|unrelated)"|data-act="request"|Streaming sources/);
 assert.equal(elements['#s-animation-exact'], undefined);
 assert.doesNotMatch(app, /s-animation-exact|data-act="animationTitle"/);
});
