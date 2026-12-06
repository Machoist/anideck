const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),matching=require('../src/provider-title-match'),anikoto=require('../src/anikoto'),hianime=require('../src/hianime');
const source=fs.readFileSync(path.join(__dirname,'../src/api.js'),'utf8'),a=source.indexOf('function seasonNumberIn('),b=source.indexOf('// Removes "Season 2"',a),seasonNumberIn=vm.runInNewContext(source.slice(a,b)+';seasonNumberIn');
test('written season ordinals agree across renderer and provider matching without discarding the season',()=>{
 const words=['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth'];
 for(const [i,word] of words.entries()){
  const n=i+1,title='Generated Classroom '+word+' Season',row={title,jp:'Generated Kyoushitsu '+n+'th Season',url:anikoto.BASE+'/watch/generated',format:'TV'};
  assert.equal(seasonNumberIn(title),n);assert.equal(matching.titleKey(title),matching.titleKey('Generated Classroom Season '+n));
  assert.equal(anikoto.chooseTitle([row],title,seasonNumberIn(title),[row.jp],'TV',25).seasonal,true);
  assert.equal(hianime.chooseTitle([{...row,id:'123',url:hianime.BASE+'/watch/generated-123'}],title,n,[row.jp],'TV',25).seasonal,true);
  assert.equal(anikoto.chooseTitle([{...row,title:'Generated Classroom Season '+(n+1),jp:''}],title,n,[],'TV',25),null);
 }
 for(const title of ['Second Chance','The First Story','Third Part','A Second Seasoning'])assert.equal(seasonNumberIn(title),null);
});
test('exact English written season plus numeric Japanese alias returns only real listed episodes',async()=>{
 anikoto.cache.clear();const title='Generated Classroom Second Season',url=anikoto.BASE+'/watch/generated-second',calls=[];
 const read=async address=>{calls.push(address);if(address.includes('/filter'))return `<div class="inner"><div class="ani poster"><i class="right">TV</i></div><a href="${url}" title="${title}" data-jp="Generated Kyoushitsu 2nd Season">${title}</a></div>`;if(address===url)return `<div class="watch-wrap" data-id="500" data-url="${url}"></div>`;if(address.endsWith('/episode/list/500'))return JSON.stringify({status:200,result:'<a data-num="1" data-id="501" data-ids="opaque" data-sub="1"></a><a data-num="3" data-id="503" data-ids="opaque3" data-sub="1"></a>'});throw Error('Unexpected read');};
 assert.deepEqual(await anikoto.metadata(read,title,1,'sub',{catalogOnly:true,seasonNumber:seasonNumberIn(title),mediaFormat:'TV',episodeCount:25,titleAliases:['Generated Kyoushitsu 2nd Season']}),{episodes:[1,3]});assert.equal(calls.length,3);
});
