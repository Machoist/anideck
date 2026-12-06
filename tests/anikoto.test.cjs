const {test}=require('node:test'),assert=require('node:assert/strict'),api=require('../src/anikoto');
const title='Fixture Season 2',page=api.BASE+'/watch/fixture/ep-1';
function fixture(){api.cache.clear();const calls=[];const read=async url=>{calls.push(url);const u=new URL(url);if(u.pathname==='/filter')return '<a href="'+page+'" data-jp="Fixture 2nd Season">Fixture 2nd Season</a>';if(u.pathname.startsWith('/watch/'))return '<div class="watch-wrap" data-id="22" data-url="'+api.BASE+'/watch/fixture"></div>';if(u.pathname==='/ajax/episode/list/22')return JSON.stringify({status:200,result:'<a data-id="101" data-num="1" data-ids="opaque & ids" data-sub="1" data-dub="1"></a><a data-id="103" data-num="3" data-ids="opaque3" data-sub="1" data-dub="0"></a>'});if(u.pathname==='/ajax/server/list'){assert.equal(u.searchParams.get('servers'),'opaque & ids');return JSON.stringify({status:200,result:'<div data-type="sub"><li data-ep-id="101" data-link-id="sub opaque">Sub</li><li data-ep-id="other" data-link-id="wrong">Wrong episode</li></div><div data-type="dub"><li data-ep-id="101" data-link-id="dub opaque">Dub</li></div>'});}if(u.pathname==='/ajax/server')return JSON.stringify({status:200,result:{url:'https://embed.test/'+u.searchParams.get('get').split(' ')[0]}});throw Error('Unexpected URL '+url);};return {read,calls};}

test('Anikoto title matching handles ordinal seasons, duplicates and roman sequels without borrowing another title',()=>{const hits=api.titles('<a href="'+page+'">Fixture 2nd Season</a><a href="'+page+'">Fixture 2nd Season</a><a href="https://wrong.test/watch/fixture">Fixture 2nd Season</a>');assert.equal(api.chooseTitle(hits,title,2).url,page);assert.equal(api.chooseTitle(hits,'Fixture Season 3',3),null);assert.equal(api.chooseTitle(hits,'Fixture Movie',1),null);assert.throws(()=>api.chooseTitle([...hits,{url:api.BASE+'/watch/another',title}],title,2),/ambiguous/);assert.equal(api.chooseTitle([{url:page,title:'Fixture III'}],'Fixture III',3).seasonal,true);});
test('Anikoto rejects a title page whose canonical identity changed',()=>{assert.throws(()=>api.pageId('<div class="watch-wrap" data-id="22" data-url="'+api.BASE+'/watch/other"></div>',page),/different title/);assert.throws(()=>api.pageId('<div></div>',page),/unavailable/);});
test('title, episode and promoted links for one canonical show are one match',()=>{const links=[page,api.BASE+'/watch/fixture',api.BASE+'/watch/fixture/ep-24/?ref=featured#episode'].map(url=>({url,title}));assert(api.chooseTitle(links,title,2));assert.equal(new Set(links.map(x=>api.titleIdentity(x.url))).size,1);assert.equal(api.pageId('<div class="watch-wrap" data-id="22" data-url="'+page+'"></div>',api.BASE+'/watch/fixture'), '22');assert.throws(()=>api.chooseTitle([...links,{url:api.BASE+'/watch/fixture-different-id',title}],title,2),/ambiguous/);});
test('canonical duplicate grouping also applies to exact alternate names',()=>{const links=[page,api.BASE+'/watch/fixture'].map(url=>({url,title:'Provider name',jp:'Canonical alias'}));assert(api.chooseTitle(links,'Display title',1,['Canonical alias']));assert.equal(api.chooseTitle(links,'Different title',1),null);assert.throws(()=>api.titleIdentity('https://other.test/watch/fixture'),/Unexpected/);});
test('shared English labels retain alternate season identity when cover/title anchors are combined',()=>{
 const html=[1,2,3].map(n=>`<div class="inner"><div class="ani poster"><a href="/watch/bakuman-${n}/ep-1"><img alt="Bakuman."><div class="right">TV</div></a></div><a href="/watch/bakuman-${n}/ep-1" data-jp="Bakuman.${n===1?'':n===2?' 2nd Season':' 3rd Season'}">Bakuman.</a></div>`).join(''),rows=api.titles(html);
 assert.equal(rows.length,3);assert(rows.every(x=>x.title==='Bakuman.'&&x.format==='TV'));
 for(const [title,season] of [['Bakuman.',1],['Bakuman. 2nd Season',2],['Bakuman. 3',3]])assert(api.chooseTitle(rows,title,season,['Bakuman.'],'TV',25).url.includes('bakuman-'+season+'/'));
 assert.equal(api.chooseTitle(rows.slice(1),'Bakuman.',1,[],'TV',25),null);assert.throws(()=>api.chooseTitle([...rows,{...rows[0],url:api.BASE+'/watch/another-first'}],'Bakuman.',1,[],'TV',25),/ambiguous/);
});
test('semantic title suffixes distinguish Quintuplets seasons and specials without a title-specific rule',()=>{const versions=[['The Quintessential Quintuplets','5-toubun no Hanayome'],['The Quintessential Quintuplets~','5-toubun no Hanayome∽'],['The Quintessential Quintuplets*','5-toubun no Hanayome*'],['The Quintessential Quintuplets 2','5-toubun no Hanayome ∬']].map(([title,jp],i)=>({title,jp,url:api.BASE+'/watch/fixture-'+i+'/ep-1'}));for(const row of versions){assert.equal(api.chooseTitle(versions,row.title,1).url,row.url);assert.equal(api.chooseTitle(versions,row.jp,1).url,row.url);}assert.equal(api.chooseTitle(versions.slice(1),versions[0].title,1),null);});
test('exclamation and symbol sequel suffixes remain distinct while ordinal and cosmetic punctuation still normalize',()=>{for(const base of ['K-On','Working','Fixture']){const items=['!','!!','!!!','*','~','+'].map((suffix,i)=>({title:base+suffix,url:api.BASE+'/watch/version-'+i}));for(const item of items)assert.equal(api.chooseTitle(items,item.title,1).url,item.url);}assert.equal(api.titleKey('Fixture 2nd Season (TV)'),api.titleKey('Fixture: Season 2'));assert.equal(api.titleKey('Fixture！'),api.titleKey('Fixture!'));});
test('question marks colons apostrophes and Unicode sequel symbols do not collapse into the base series',()=>{for(const suffix of ['?','??',':',"'","''",'♭','◎','☆']){const items=[{url:api.BASE+'/watch/base',title:'Fixture'},{url:api.BASE+'/watch/sequel',title:'Fixture'+suffix}];assert.equal(api.chooseTitle(items,'Fixture',1).url,items[0].url);assert.equal(api.chooseTitle(items,'Fixture'+suffix,1).url,items[1].url);}});
test('public catalog lists actual episode gaps and requested audio without loading server/player URLs',async()=>{const f=fixture();assert.deepEqual(await api.metadata(f.read,title,1,'sub',{seasonNumber:2,catalogOnly:true}),{episodes:[1,3]});assert.deepEqual(await api.metadata(f.read,title,1,'dub',{seasonNumber:2,catalogOnly:true}),{episodes:[1]});assert.equal(f.calls.length,3);assert(f.calls.every(url=>!url.includes('/ajax/server')));});
test('playback passes opaque server identifiers unchanged and binds the exact episode and audio',async()=>{const f=fixture();assert.deepEqual(await api.metadata(f.read,title,1,'dub',{seasonNumber:2}),['https://embed.test/dub']);assert.equal(new URL(f.calls.at(-1)).searchParams.get('get'),'dub opaque');await assert.rejects(()=>api.metadata(f.read,title,3,'dub',{seasonNumber:2}),/episode and audio/);await assert.rejects(()=>api.metadata(f.read,title,2,'sub',{seasonNumber:2}),/episode and audio/);});
test('catalog and playback share verified listings but do not cache media/server responses',async()=>{const f=fixture();await api.metadata(f.read,title,1,'sub',{seasonNumber:2,catalogOnly:true});await api.metadata(f.read,title,1,'sub',{seasonNumber:2});await api.metadata(f.read,title,1,'sub',{seasonNumber:2});assert.equal(f.calls.filter(url=>url.includes('/episode/list/')).length,1);assert.equal(f.calls.filter(url=>new URL(url).pathname==='/ajax/server').length,2);});
test('missing titles, service failures and unavailable audio never manufacture episode 1',async()=>{api.cache.clear();assert.deepEqual(await api.metadata(async()=>'<p>No results</p>','Missing',1,'sub',{catalogOnly:true}),{episodes:[]});const f=fixture();await assert.rejects(()=>api.metadata(async url=>url.includes('/episode/list/')?'not JSON':f.read(url),title,1,'sub',{seasonNumber:2,catalogOnly:true}),/invalid response/);await assert.rejects(()=>api.metadata(f.read,title,1,'invalid',{}),/Unsupported/);});
test('continuous series need an explicit absolute episode mapping for later seasons',async()=>{api.cache.clear();const read=async url=>url.includes('/filter')?'<a href="'+page+'">Fixture</a>':url.includes('/watch/')?'<div class="watch-wrap" data-id="22" data-url="'+api.BASE+'/watch/fixture"></div>':JSON.stringify({status:200,result:'<a data-id="101" data-num="101" data-ids="ids" data-sub="1"></a>'});await assert.rejects(()=>api.metadata(read,'Fixture',1,'sub',{seasonNumber:2,catalogOnly:true}),/exact season/);await assert.rejects(()=>api.metadata(read,'Fixture',1,'sub',{seasonNumber:2}),/absolute/);});
test('aborted public requests propagate and unsafe embed URLs are rejected',async()=>{const f=fixture(),aborted=new Error('cancelled');aborted.name='AbortError';await assert.rejects(()=>api.metadata(async()=>{throw aborted},title,1,'sub',{}),e=>e===aborted);await assert.rejects(()=>api.metadata(async url=>new URL(url).pathname==='/ajax/server'?JSON.stringify({status:200,result:{url:'javascript:alert(1)'}}):f.read(url),title,1,'sub',{seasonNumber:2}),/no usable server/);});
test('catalog alternate names match an exact Japanese title when the provider uses different English wording',async()=>{const f=fixture(),display='Orb: On the Movements of the Earth',aliases=['Chi.: Chikyuu no Undou ni Tsuite'];const read=url=>url.includes('/filter')?'<a href="'+page+'" data-jp="Chi.: Chikyuu no Undou ni Tsuite">About the Movement of the Earth</a>':f.read(url);assert.deepEqual(await api.metadata(read,display,1,'sub',{titleAliases:aliases,catalogOnly:true}),{episodes:[1,3]});assert.deepEqual(await api.metadata(read,display,1,'dub',{titleAliases:aliases}),['https://embed.test/dub']);assert.deepEqual(await api.metadata(read,'Unrelated',1,'sub',{catalogOnly:true}),{episodes:[]});});
test('alternate matches stay unambiguous and cannot turn an explicit sequel into its first season',()=>{const items=[{url:page,title:'Alternate',jp:'Alias'},{url:api.BASE+'/watch/other',title:'Other alias'}];assert.throws(()=>api.chooseTitle(items,'Unknown',1,['Alias','Other alias']),/ambiguous/);assert.equal(api.chooseTitle([{url:page,title:'Fixture'}],'Fixture Season 2',2,['Fixture']),null);});
test('a bounded alternate query can find a provider that does not index the display title',async()=>{const f=fixture(),queries=[];const read=url=>{if(url.includes('/filter')){const q=new URL(url).searchParams.get('keyword');queries.push(q);return q==='Alias'?'<a href="'+page+'">Alias</a>':'No results';}return f.read(url);};assert.deepEqual(await api.metadata(read,'Display',1,'sub',{titleAliases:['Alias'],catalogOnly:true}),{episodes:[1,3]});assert.deepEqual(queries,['Display','Alias']);});


test('exact format distinguishes same-name TV and movie entries without guessing unresolved versions',()=>{
 const html=['TV','MOVIE'].map((format,i)=>`<div class="inner"><div class="ani poster"><a href="/watch/version-${i}/ep-1"><img alt="Fixture"><div class="right">${format}</div></a></div><div class="info"><a href="/watch/version-${i}/ep-1" data-jp="Alternate">Fixture</a></div></div>`).join('');
 const rows=api.titles(html);assert.deepEqual(rows.map(x=>x.format),['TV','MOVIE']);
 assert(api.chooseTitle(rows,'Fixture',1,[],'TV').url.includes('version-0'));
 assert(api.chooseTitle(rows,'Other',1,['Alternate'],'movie').url.includes('version-1'));
 assert.throws(()=>api.chooseTitle(rows,'Fixture',1),/ambiguous/);
 assert.throws(()=>api.chooseTitle([...rows,{title:'Fixture',url:api.BASE+'/watch/unknown'}],'Fixture',1,[],'TV'),/ambiguous/);
 assert.throws(()=>api.chooseTitle([...rows,{title:'Fixture',format:'TV',url:api.BASE+'/watch/another-tv'}],'Fixture',1,[],'TV'),/ambiguous/);
});

test('same-title formats retain separate catalog caches and playback listings',async()=>{
 api.cache.clear();const read=async url=>{const u=new URL(url);if(u.pathname==='/filter')return ['TV','MOVIE'].map((format,i)=>`<div class="inner"><div class="ani poster"><a href="/watch/version-${i}"><img alt="Fixture"><div class="right">${format}</div></a></div></div>`).join('');if(u.pathname.startsWith('/watch/'))return `<div class="watch-wrap" data-id="${u.pathname.endsWith('0')?20:21}" data-url="${url}"></div>`;if(u.pathname.startsWith('/ajax/episode/list'))return JSON.stringify({status:200,result:`<a data-id="100" data-num="${u.pathname.endsWith('20')?10:1}" data-ids="ids" data-sub="1"></a>`});throw Error('Unexpected read');};
 assert.deepEqual((await api.metadata(read,'Fixture',1,'sub',{catalogOnly:true,mediaFormat:'TV'})).episodes,[10]);
 assert.deepEqual((await api.metadata(read,'Fixture',1,'sub',{catalogOnly:true,mediaFormat:'MOVIE'})).episodes,[1]);
});

test('complete provider aliases cover series/final-series, ordinal parts, and movie decoration without losing identity',()=>{
 const rows=[{url:page,title:'Example Final Series',format:'TV'},{url:api.BASE+'/watch/part2',title:'Example: To the Top 2nd Season',format:'TV'},{url:api.BASE+'/watch/movie',jp:'Example!! Movie: Gomi Suteba no Kessen',title:'Alternate movie name',format:'MOVIE'}];
 assert.equal(api.chooseTitle(rows,'Example Final Season',1,[],'TV').url,page);
 assert.equal(api.chooseTitle(rows,'Example: To the Top Part 2',1,['Example: To the Top 2'],'TV').url,rows[1].url);
 assert.equal(api.chooseTitle(rows,'English movie title',1,['Example!!: Gomi Suteba no Kessen'],'MOVIE').url,rows[2].url);
 assert.equal(api.chooseTitle(rows,'Example Final Season',1,[],'MOVIE'),null);
 assert.equal(api.chooseTitle(rows,'Example: To the Top Part 3',1,[],'TV'),null);
 assert.throws(()=>api.chooseTitle([...rows,{url:api.BASE+'/watch/also-final',title:'Example Final Series',format:'TV'}],'Example Final Season',1,[],'TV'),/ambiguous/);
});
test('an exact Series 2 title is seasonal and never needs a second appended season suffix',async()=>{const f=fixture(),read=url=>url.includes('/filter')?'<a href="'+page+'">Example Series 2</a>':f.read(url);assert.deepEqual(await api.metadata(read,'Example Series 2',1,'sub',{seasonNumber:2,catalogOnly:true}),{episodes:[1,3]});});
test('explicit combined parts require known first-part bounds and preserve actual episode/audio availability',async()=>{
 const f=fixture(),read=url=>url.includes('/filter')?'<a href="'+page+'">Example!!: To the Top (Part 1+2)</a>':f.read(url),request={mediaFormat:'TV',seasonNumber:1,episodeCount:1};
 assert.deepEqual(await api.metadata(read,'Example!!: To the Top',1,'sub',{...request,catalogOnly:true}),{episodes:[1]});
 assert.deepEqual(await api.metadata(read,'Example!!: To the Top',1,'sub',request),['https://embed.test/sub']);
 assert.deepEqual(await api.metadata(read,'Example!!: To the Top Part 2',1,'sub',{...request,catalogOnly:true}),{episodes:[]});
 assert.deepEqual(await api.metadata(read,'Example!!: To the Top',1,'sub',{mediaFormat:'TV',catalogOnly:true}),{episodes:[]});
 await assert.rejects(()=>api.metadata(read,'Example!!: To the Top',1,'sub',{...request,episodeCount:2,catalogOnly:true}),/incomplete first-part/);
});

test('an unmatched sequel alias cannot label a base-series match as independently numbered',()=>{const hit=api.chooseTitle([{url:page,title:'Example'}],'Example',2,['Example Season 2'],'TV');assert.equal(hit.seasonal,false);});

test('part numbers alone are not interchangeable with season numbers',()=>{assert.equal(api.chooseTitle([{url:page,title:'Example Season 2',format:'TV'}],'Example Part 2',1,[],'TV'),null);});

test('full catalog aliases cannot turn a fourth-series-season name into a later cour request',async()=>{
 const f=fixture(),title='Haikyuu!!: To the Top',read=url=>url.includes('/filter')?'<a href="'+page+'">Haikyuu!!: To the Top (Part 1+2)</a>':f.read(url);
 const aliases=['Haikyuu!! (Shin Series)','ハイキュー!! (新シリーズ)','Haikyuu!! (2020)','Haikyuu!! Fourth Season','Haikyuu!! 4th Season','Haikyuu 4','Haikyuu!! TO THE TOP','HAIKYU!! TO THE TOP'];
 assert.deepEqual(await api.metadata(read,title,1,'sub',{seasonNumber:1,mediaFormat:'TV',episodeCount:1,titleAliases:aliases,catalogOnly:true}),{episodes:[1]});
 assert.deepEqual(await api.metadata(read,title+' Part 2',1,'sub',{seasonNumber:1,mediaFormat:'TV',episodeCount:1,titleAliases:aliases,catalogOnly:true}),{episodes:[]});
});

function identityFixture({year=2014,count=24,format='TV',alternate='The long independent catalog alias',duplicate=false,story='Different provider description'}={}){
 api.cache.clear();const url=api.BASE+'/watch/arc',url2=api.BASE+'/watch/arc-other',calls=[];
 return {calls,read:async value=>{calls.push(value);if(value.includes('/filter'))return [url,...duplicate?[url2]:[]].map(u=>`<div class="inner"><div class="ani poster"><i class="right">TV</i></div><a href="${u}" title="Generated Adventure Part 8: Desert Journey">Generated Adventure Part 8: Desert Journey</a></div>`).join('');if(value===url||value===url2)return `<div class="watch-wrap" data-id="${value===url?'91':'92'}" data-url="${value}"><div class="info"><h1 class="title">Generated Adventure Part 8: Desert Journey</h1><div class="names">${alternate}</div><div class="synopsis"><div class="content">${story}</div></div><div class="bmeta"><div class="meta"><div>Type: <span>${format}</span></div><div>Premiered: <span>Spring ${year}</span></div><div>Episodes: <span>${count}</span></div></div></div></div></div>`;if(value.includes('/ajax/episode/list/'))return JSON.stringify({status:200,result:'<a data-num="1" data-id="101" data-ids="a" data-sub="1"></a><a data-num="3" data-id="103" data-ids="c" data-sub="1"></a>'});throw Error('Unexpected '+value);}};
}
const identityRequest={catalogOnly:true,seasonNumber:1,mediaFormat:'TV',episodeCount:24,catalogYear:2014,titleAliases:['The long independent catalog alias']};
test('provider franchise numbering differences require independent page identity and keep actual gaps',async()=>{const f=identityFixture();assert.deepEqual(await api.metadata(f.read,'Generated Adventure: Desert Journey',1,'sub',identityRequest),{episodes:[1,3]});assert.equal(f.calls.filter(v=>v.includes('/watch/')).length,1);assert(!f.calls.some(v=>v.includes('/ajax/server')));});
test('identity verification rejects wrong year, count, format, unrelated alias and unavailable evidence',async()=>{
 for(const options of [{year:2015},{count:48},{format:'MOVIE'},{alternate:'An unrelated and sufficiently long alternate name'}]){const f=identityFixture(options);assert.deepEqual(await api.metadata(f.read,'Generated Adventure: Desert Journey',1,'sub',identityRequest),{episodes:[]});assert(!f.calls.some(v=>v.includes('/ajax/episode/list/')));}
 const f=identityFixture();assert.deepEqual(await api.metadata(f.read,'Generated Adventure: Desert Journey',1,'sub',{...identityRequest,catalogYear:null}),{episodes:[]});
});
test('substantial exact synopsis evidence can verify catalog identity when alternate names differ',async()=>{const story='A generated synopsis with enough independent detail to distinguish this arc from other seasons. '.repeat(3),f=identityFixture({alternate:'Another provider name',story});assert.deepEqual(await api.metadata(f.read,'Generated Adventure: Desert Journey',1,'sub',{...identityRequest,catalogSynopsis:story}),{episodes:[1,3]});});
test('metadata evidence never collapses later cours or chooses between duplicate verified versions',async()=>{
 const f=identityFixture({duplicate:true});await assert.rejects(api.metadata(f.read,'Generated Adventure: Desert Journey',1,'sub',identityRequest),/ambiguous verified/);
 api.cache.clear();const later=identityFixture();assert.deepEqual(await api.metadata(later.read,'Generated Adventure: Desert Journey Part 2',1,'sub',identityRequest),{episodes:[]});
});

test('unknown premiere dates use the actual aired year, while explicit premiere years stay authoritative',()=>{const page=aired=>`<div class="watch-wrap"><div class="info"><h1 class="title">Generated</h1><div class="bmeta"><div class="meta"><div>Premiered: <span>?</span></div><div>Aired: <span>${aired}</span></div></div></div></div></div>`;assert.equal(api.identityMetadata(page('Dec 1, 2021')).year,2021);assert.equal(api.identityMetadata(page('?')).year,undefined);assert.equal(api.identityMetadata(page('Dec 1, 2022').replace('Premiered: <span>?','Premiered: <span>2021')).year,2021);});
test('substantial synopsis evidence tolerates small transliteration differences but rejects another story',()=>{const {sameSynopsis}=require('../src/provider-title-match'),story='In a distant country, Jolyne Kuujou searches for a missing ally while protecting her companions from an approaching enemy. '.repeat(4);assert.equal(sameSynopsis(story,story.replaceAll('Kuujou','Cujoh')),true);assert.equal(sameSynopsis(story,'In a distant country, the heroes attend a school tournament and investigate a mysterious teacher. '.repeat(4)),false);assert.equal(sameSynopsis('Second part of Generated Adventure.','Second part of Generated Adventure.'),false);});

test('The Anime season decoration requires complete identity and matching year, count and format',async()=>{
 const display='Generated Adventure! The Anime Season 2',url=api.BASE+'/watch/generated-season-two',request={catalogOnly:true,seasonNumber:2,catalogYear:2022,episodeCount:12,mediaFormat:'ONA'};
 const read=async address=>address.includes('/filter')?`<div class="inner"><div class="ani poster"><i class="right">ONA</i></div><a href="${url}" title="Generated Adventure! 2nd Season">Generated Adventure! 2nd Season</a></div>`:address===url?`<div class="watch-wrap" data-id="900" data-url="${url}"><div class="info"><h1 class="title">Generated Adventure! Season 2</h1><div class="bmeta"><div class="meta"><div>Type: <span>ONA</span></div><div>Premiered: <span>2022</span></div><div>Episodes: <span>12</span></div></div></div></div></div>`:JSON.stringify({status:200,result:'<a data-num="1" data-id="901" data-ids="opaque" data-sub="1"></a>'});
 api.cache.clear();assert.deepEqual(await api.metadata(read,display,1,'sub',request),{episodes:[1]});
 for(const patch of [{catalogYear:2021},{episodeCount:24},{mediaFormat:'TV'},{catalogYear:null}]){api.cache.clear();assert.deepEqual(await api.metadata(read,display,1,'sub',{...request,...patch}),{episodes:[]});}
 api.cache.clear();assert.deepEqual(await api.metadata(read,display.replace('Season 2','Season 3'),1,'sub',request),{episodes:[]});
 assert.equal(api.chooseTitle([{url,title:'Generated Adventure! Season 2',format:'ONA'}],display,2,[],'ONA',12),null);
});


test('an alias with a conflicting premiere year cannot supply catalog episodes or playback',async()=>{
 api.cache.clear();
 const calls=[],title='A New Generated Adventure',alias='Generated Adventure',url=api.BASE+'/watch/generated-adventure';
 const read=async value=>{
  calls.push(value);
  if(value.includes('/filter?'))return `<a href="${url}">${alias}</a>`;
  if(value===url)return `<div class="watch-wrap" data-id="77" data-url="${url}"><div class="info"><h1 class="title">${alias}</h1><div class="bmeta"><div class="meta"><div>Premiered: <span>1999</span></div></div></div></div></div>`;
  if(value.endsWith('/episode/list/77'))return JSON.stringify({status:200,result:'<a data-id="101" data-num="1" data-ids="fixture" data-sub="1"></a>'});
  throw Error('Unexpected request: '+value);
 };
 const request={titleAliases:[alias],catalogYear:2027,episodeCount:7,mediaFormat:'TV'};
 assert.deepEqual(await api.metadata(read,title,1,'sub',{...request,catalogOnly:true}),{episodes:[]});
 await assert.rejects(()=>api.metadata(read,title,1,'sub',request),/does not list/);
 assert.equal(calls.filter(value=>value===url).length,2);
 assert(!calls.some(value=>value.includes('/ajax/')));
 assert.deepEqual(await api.metadata(read,title,1,'sub',{...request,catalogYear:1999,catalogOnly:true}),{episodes:[1]});
});
