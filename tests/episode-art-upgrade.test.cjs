const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function fixture(){
 const source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8'),probes=[];let src='';
 class Image{set src(value){this.url=value;probes.push(this);}}
 const img={naturalWidth:145,style:{},classList:{add(){},remove(){}},getAttribute:()=>src,set src(value){src=value},get src(){return src}};
 const thumb={clientWidth:444,style:{},dataset:{episodeOnly:'1',episodeArt:'12|51'},classList:{contains:()=>false,add(){},remove(){}},querySelector:()=>img};
 const row={isConnected:true,querySelector:()=>thumb};
 const set=vm.runInNewContext(source.slice(source.indexOf('function setEpisodeThumb('),source.indexOf('function retryEpisodeMetadata('))+';setEpisodeThumb',{Image,window:{devicePixelRatio:1}});
 const finish=(probe,width)=>{probe.naturalWidth=width;probe.onload();};
 return {set,row,img,probes,finish,get src(){return src}};
}
test('failed sharper still restores the usable still without caching the failed URL',()=>{
 const f=fixture();f.set(f.row,['small','sharp']);f.img.onload();f.finish(f.probes[0],900);assert.equal(f.src,'sharp');
 f.img.onerror();assert.equal(f.src,'small');f.img.naturalWidth=145;f.img.onload();assert.equal(f.set.cache.get('12|51'),'small');
 f.set(f.row,['small','sharp']);assert.equal(f.src,'small');assert(![...f.set.cache.values()].includes('sharp'));
});
test('out-of-order quality probes cannot replace a pending larger still with a smaller one',()=>{
 const f=fixture();f.set(f.row,['small','sharp','medium']);f.img.onload();f.finish(f.probes[0],900);assert.equal(f.src,'sharp');
 f.finish(f.probes[1],500);assert.equal(f.src,'sharp');f.img.naturalWidth=900;f.img.onload();assert.equal(f.set.cache.get('12|51'),'sharp');
});
test('a probe from a failed load attempt cannot override the current upgrade attempt',()=>{
 const f=fixture();f.set(f.row,['small','sharp','medium']);f.img.onload();const oldMedium=f.probes[1];f.finish(f.probes[0],900);f.img.onerror();
 f.img.naturalWidth=145;f.img.onload();const freshMedium=f.probes.at(-1);assert.notEqual(freshMedium,oldMedium);f.finish(freshMedium,800);assert.equal(f.src,'medium');
 let writes=0;const image=f.img;Object.defineProperty(image,'src',{get:()=>f.src,set(){writes++;}});
 f.finish(oldMedium,300);assert.equal(writes,0);
});
