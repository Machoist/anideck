// Generated episode markup with actual application CSS; no accounts or public providers.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(!process.versions.electron){
 const {spawn}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=spawn(path.resolve(process.argv[2]),[__filename,path.resolve(process.argv[3]),...(process.argv[4]?[path.resolve(process.argv[4])]:[])],{env,windowsHide:true,stdio:'inherit'});
 const timer=setTimeout(()=>child.kill(),25000);child.on('exit',code=>{clearTimeout(timer);process.exitCode=code===0?0:1;});
}else{
 const {app,BrowserWindow}=require('electron'),root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'anideck-episode-center-')));app.commandLine.appendSwitch('force-device-scale-factor','1');app.on('window-all-closed',()=>{});
 app.whenReady().then(async()=>{let win;try{
  win=new BrowserWindow({show:false,width:1200,height:760,webPreferences:{offscreen:true,sandbox:true,contextIsolation:true,nodeIntegration:false}});win.webContents.on('paint',()=>{});
  const still='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="100%" height="100%" fill="#39373c"/></svg>');
  await win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent('<body><main class="detail-main"><div class="ep-list"><div class="ep next"><button class="card"><div class="thumb" data-episode-only="1"><img class="ready" src="'+still+'" alt="Generated still"><span class="ep-preview-state"><b>02</b><small>Preview unavailable</small></span><div class="play">▶</div><span class="ep-badge">✓</span></div></button><div class="ep-info">Generated episode</div></div></div></main></body>'));
  const sheets=[...fs.readFileSync(path.join(root,'src/index.html'),'utf8').matchAll(/<link[^>]+href="([^"]+\.css)"/g)].map(match=>fs.readFileSync(match[1]==='styles.css'&&process.argv[3]?process.argv[3]:path.join(root,'src',match[1]),'utf8')).join('\n');
  await win.webContents.insertCSS(sheets+'body{min-width:0;padding:36px;--accent:#b39aff;--accent-rgb:179,154,255}.detail-main{max-width:560px}.ep .thumb{background:#15151b}.ep .thumb .play{opacity:1!important}.detail-main .ep{animation:none!important}');
  const results=[];
  for(const width of [1200,640]){
   win.setSize(width,760);await new Promise(r=>setTimeout(r,200));
   const rect=await win.webContents.executeJavaScript('(()=>{const r=document.querySelector(".thumb").getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()');
   const picture=await win.webContents.capturePage(),size=picture.getSize(),pixels=picture.toBitmap();fs.writeFileSync(path.join(out,width+'.png'),picture.toPNG());let left=Infinity,top=Infinity,right=-1,bottom=-1;
   for(let y=Math.ceil(rect.y);y<Math.min(size.height,rect.y+rect.height);y++)for(let x=Math.ceil(rect.x);x<Math.min(size.width,rect.x+rect.width);x++){const i=(y*size.width+x)*4;if(Math.abs(pixels[i]-255)<2&&Math.abs(pixels[i+1]-154)<2&&Math.abs(pixels[i+2]-179)<2){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}}
   if(right<0)throw Error('Play circle not painted');const result={width,thumb:rect,dx:(left+right+1)/2-(rect.x+rect.width/2),dy:(top+bottom+1)/2-(rect.y+rect.height/2)};results.push(result);
  }
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results));if(results.some(r=>Math.abs(r.dx)>1||Math.abs(r.dy)>1))throw Error('Play circle is not centered');app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}finally{if(win&&!win.isDestroyed())win.destroy();}});
}
