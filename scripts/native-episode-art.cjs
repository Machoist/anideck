// Real DOM image loading with generated SVG stills and controlled out-of-order quality probes.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const [binary,appRoot,output]=process.argv.slice(2);if(!output)throw Error('Usage: node scripts/native-episode-art.cjs electron app-root output');
const root=path.resolve(appRoot),out=path.resolve(output),dir=fs.mkdtempSync(path.join(path.resolve('..'),'anideck-episode-art-'));fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(dir,'probe.cjs'),`
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
app.setPath('userData',path.join(__dirname,'device'));app.setPath('sessionData',path.join(__dirname,'device'));
const root=${JSON.stringify(root)},out=${JSON.stringify(out)};
app.whenReady().then(async()=>{try{
 const win=new BrowserWindow({show:false,width:760,height:480,webPreferences:{offscreen:true,backgroundThrottling:false,contextIsolation:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});
 await win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent('<html><body style="padding:28px"><main><h2>Generated episode preview</h2><article class="ep"><div class="thumb" data-episode-only="1" data-episode-art="fixture|51" style="width:444px;aspect-ratio:16/9"><img alt="Generated still"></div></article></main></body></html>'));
 await win.webContents.insertCSS(fs.readFileSync(path.join(root,'src/styles.css'),'utf8'));
 const js=code=>win.webContents.executeJavaScript(code),source=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
 await js(source.slice(source.indexOf('function setEpisodeThumb('),source.indexOf('function retryEpisodeMetadata('))+';void 0;');
 const result=await js('('+async function(){
  const svg=(width,color)=>'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+Math.round(width*9/16)+'"><rect width="100%" height="100%" fill="'+color+'"/><text x="20" y="50" fill="white" font-size="28">Generated episode still '+width+'px</text></svg>');
  globalThis.probes=[];globalThis.Image=class{set src(url){this.url=url;probes.push(this);}};
  const waitFor=async check=>{const end=Date.now()+3000;while(!check()){if(Date.now()>end)throw Error('Image state timed out');await new Promise(r=>setTimeout(r,10));}};
  const row=document.querySelector('.ep'),img=row.querySelector('img'),small=svg(145,'#393250'),sharp=svg(900,'#6550a0'),medium=svg(500,'#454060');
  setEpisodeThumb(row,[small,sharp,medium]);await waitFor(()=>img.classList.contains('ready')&&probes.length===2);
  probes[0].naturalWidth=900;probes[0].onload();probes[1].naturalWidth=500;probes[1].onload();
  await waitFor(()=>img.complete&&img.naturalWidth===900);
  if(img.getAttribute('src')!==sharp||setEpisodeThumb.cache.get('fixture|51')!==sharp)throw Error('Smaller upgrade won or wrong still cached');
  const quality={width:img.naturalWidth,cacheMatches:true};
  globalThis.qualityResult=quality;
  return quality;
 }.toString()+')()');
 await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
 fs.writeFileSync(path.join(out,'sharp-preview.png'),(await win.webContents.capturePage()).toPNG());
 const fallback=await js('('+async function(){
  const row=document.querySelector('.ep'),img=row.querySelector('img');
  // Start a new candidate selection; do not reuse the prior already-sharp current image.
  const base='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="145" height="82"><rect width="100%" height="100%" fill="#393250"/></svg>'),broken='data:image/png;base64,broken';
  const first=probes.length;setEpisodeThumb(row,[base,broken]);
  const waitFor=async check=>{const end=Date.now()+3000;while(!check()){if(Date.now()>end)throw Error('Fallback timed out');await new Promise(r=>setTimeout(r,10));}};
  await waitFor(()=>img.complete&&img.getAttribute('src')===base&&probes.length>first);
  probes.at(-1).naturalWidth=900;probes.at(-1).onload();
  await waitFor(()=>img.getAttribute('src')===base&&img.complete&&img.naturalWidth===145&&img._thumbFailed.has(broken));
  if(setEpisodeThumb.cache.get('fixture|51')!==base||img.style.visibility==='hidden')throw Error('Usable fallback lost');
  return {width:img.naturalWidth,cacheMatches:true,visible:true};
 }.toString()+')()');
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({quality:result,fallback},null,2));
 console.log('Native episode artwork check passed');win.destroy();app.exit(0);
}catch(error){console.error(error);app.exit(1);}});
`);
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
const result=spawnSync(path.resolve(binary),[path.join(dir,'probe.cjs')],{env,windowsHide:true,encoding:'utf8',timeout:20000});process.stdout.write(result.stdout||'');
if(result.status!==0||!result.stdout?.includes('Native episode artwork check passed')){process.stderr.write(result.stderr||String(result.error));process.exit(1);}
