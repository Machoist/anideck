const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync('src/api.js','utf8');
const source=src.slice(src.indexOf('const AnimationCatalog ='),src.indexOf('const Trakt ='));
test('animation search preserves exact TVmaze identities and validates external links',async()=>{
 const show={id:37196,name:'Invincible',type:'Animation',premiered:'2021-03-25',officialSite:'https://www.amazon.com/dp/B08WJP55PR',webChannel:{name:'Prime Video'},externals:{imdb:'tt6741278'}};
 const paths=[];
 const catalog=vm.runInNewContext(source+';AnimationCatalog',{URL,qs:obj=>'?'+new URLSearchParams(obj),http:async(url,options)=>{
  paths.push(url);assert.equal(options.allowChallenge,false);
  if(url.includes('/search/')){assert.equal(new URL(url).searchParams.get('q'),'Invincible & more');return [{show},{show:{...show,id:8,type:'Scripted'}},{show:{...show,id:9,officialSite:'https://user:pass@film.test'}}];}
  return url.endsWith('/episodes?specials=1')?[{id:1,name:'Episode one',season:1,number:1},{id:2,name:'Atom Eve',season:1,type:'significant_special'}]:show;
 }});
 const results=await catalog.search('Invincible & more');
 assert.deepEqual(Array.from(results,x=>x.id),[37196,9]);
 assert.equal(results[0].official,show.officialSite);
 assert.equal(results[1].official,'');
 const detail=await catalog.details(37196);
 assert.deepEqual(Array.from(detail.episodes,x=>[x.name,x.season]),[["Episode one",1],["Atom Eve",0]]);
 await assert.rejects(()=>catalog.details('../unrelated'),/Invalid animation title/);
 assert.equal(paths.length,3);
});


test('animation prefixes outrank related results and keep same-name identities distinct',async()=>{
 const catalog=vm.runInNewContext(source+';AnimationCatalog');
 catalog.search=async()=>[{id:9,name:'Leo da Vinci'},{id:37196,name:'Invincible'},{id:42,name:'INVINCIBLE'}];
 assert.deepEqual(Array.from(await catalog.prefixSearch(' invincible '),show=>show.id),[37196,42,9]);
});

test('an empty short-prefix read rechecks a completed television title in TVmaze',async()=>{
 const calls=[];
 const catalog=vm.runInNewContext(source+';AnimationCatalog',{URL,qs:obj=>'?'+new URLSearchParams(obj),http:async url=>{
  calls.push(url);
  return ['invin',['Invincible (comics)','Invincible (TV series)','Invincible season 4']];
 }});
 const lookups=[];
 catalog.search=async title=>{lookups.push(title);return title==='Invincible'?[{id:37196,name:'Invincible'},{id:9,name:'Leo da Vinci'}]:[];};
 assert.deepEqual(Array.from(await catalog.prefixSearch('invin'),show=>show.id),[37196]);
 assert.deepEqual(lookups,['invin','Invincible']);
 assert.equal(new URL(calls[0]).searchParams.get('search'),'invin');
});

test('same-year TV anime takes precedence over a duplicate animation entry', () => {
 const catalog=vm.runInNewContext(source+';AnimationCatalog',{norm:value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'')});
 const shows=[{id:1,name:'Fairy Tail',year:2009},{id:2,name:'Fairy Tail',year:2014},{id:3,name:'Fairy Tail: 100 Years Quest',year:2024},{id:4,name:'Invincible',year:2021},{id:5,name:'Fairy Tail'}];
 const anime=[{title:'Fairy Tail (2009)',titles:['FAIRY TAIL'],subtype:'TV',year:2009},{title:'Invincible',subtype:'movie',year:2021}];
 assert.deepEqual(Array.from(catalog.withoutAnimeDuplicates(shows,anime),show=>show.id),[2,3,4,5]);
 assert.deepEqual(Array.from(catalog.withoutAnimeDuplicates(shows,[]),show=>show.id),[1,2,3,4,5]);
});

test('exact general-audience anime is shown without exposing adult or related filtered results', async () => {
 const app = fs.readFileSync('src/app.js', 'utf8');
 const start = app.indexOf('  async searchAfter(');
 const end = app.indexOf('\n  },', start);
 const elements = {};
 const norm = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g,'');
 const catalog = vm.runInNewContext(source+';AnimationCatalog',{norm});
 catalog.prefixSearch = async () => [{id:1,name:'Fairy Tail',year:2009},{id:2,name:'Fixture external',official:'https://example.org'}];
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
   AnimationCatalog:catalog, Kitsu:{searchWithGenres:async()=>rows}, Trakt:{search:async()=>[]},
   isNsfw: row=>row.ageRating==='R18'||row.genres.includes('Ecchi'), norm, esc:String,
 });
 await render({q:'fairy tail'},1);
 const grid=elements['#s-grid'].innerHTML, guides=elements['#s-animation-exact'].innerHTML;
 assert.match(grid, /data-act="anime" data-id="original"/);
 assert.match(grid, /data-act="anime" data-id="sequel"/);
 assert.doesNotMatch(grid, /data-id="(?:adult|unrelated)"|data-act="request"|Streaming sources/);
 assert.match(guides, /Related animation/);
 assert.match(guides, /Official site link/);
 assert.doesNotMatch(guides, /Fairy Tail/);
});
