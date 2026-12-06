// Compile the actual pinned-builder result handler with AniDeck's supported hooks.
// Executables only write a generated sentinel on success; no app installation/removal.
const fs=require('node:fs'),path=require('node:path'),{spawn,spawnSync}=require('node:child_process');
const [compilerArg,outArg]=process.argv.slice(2);if(!compilerArg||!outArg)throw Error('Usage: node scripts/check-installer-failure.cjs makensis.exe output');
const root=path.resolve(__dirname,'..'),compiler=path.resolve(compilerArg),out=path.resolve(outArg);fs.mkdirSync(out,{recursive:true});
const temp=fs.mkdtempSync(path.join(out,'probe-'));
const template=fs.readFileSync(path.join(root,'node_modules/app-builder-lib/templates/nsis/include/installUtil.nsh'),'utf8');
const start=template.indexOf('Function handleUninstallResult'),handler=template.slice(start,template.indexOf('FunctionEnd',start)+'FunctionEnd'.length);
if(start<0||!handler.includes('customUnInstallCheckCurrentUser'))throw Error('Pinned builder handler changed');
async function run(exe){return new Promise(resolve=>{const child=spawn(exe,[],{windowsHide:true,stdio:'ignore'}),timer=setTimeout(()=>child.kill(),5000);child.on('exit',code=>{clearTimeout(timer);resolve(code);});});}
(async()=>{
 const results=[];
 for(const scope of ['SHELL_CONTEXT','HKEY_CURRENT_USER'])for(const kind of ['success','exit-failure','launch-failure']){
  const name=scope+'-'+kind,exe=path.join(temp,name+'.exe'),sentinel=path.join(temp,name+'.section');
  const script=`Unicode true
Name "AniDeck failure probe"
OutFile "${exe}"
RequestExecutionLevel user
SilentInstall silent
LangString appCannotBeClosed 1033 "Stock message"
LangString uninstallFailed 1033 "Stock final failure"
!include "${path.join(root,'build/installer.nsh')}"
!insertmacro customHeader
${handler}
Section
  StrCpy $R0 ${kind==='exit-failure'?2:0}
  ClearErrors
  ${kind==='launch-failure'?'SetErrors':''}
  Push "${scope}"
  Call handleUninstallResult
  FileOpen $1 "${sentinel}" w
  FileWrite $1 "reached"
  FileClose $1
  SetErrorLevel 7
SectionEnd
`;
  const file=path.join(temp,name+'.nsi');fs.writeFileSync(file,script);
  const built=spawnSync(compiler,['-WX','-INPUTCHARSET','UTF8','-V2',file],{encoding:'utf8'});if(built.status!==0)throw Error(built.stdout+built.stderr);
  const began=Date.now(),code=await run(exe),ms=Date.now()-began,reached=fs.existsSync(sentinel),expected=kind==='success'?7:2;
  if(code!==expected||reached!==(kind==='success'))throw Error(name+' failed: '+JSON.stringify({code,reached,ms}));
  results.push({scope,kind,code,reached,ms});
 }
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({passed:true,results},null,2));console.log('Installer failure hooks: six actual-handler silent success/exit/launch checks pass.');
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
