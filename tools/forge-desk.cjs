#!/usr/bin/env node
// An explicitly launched, offline browser session for the existing operator.
// No server, TCP listener, URL handler, installed extension or permanent browser profile.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),child=require('node:child_process');
const crypto=require('node:crypto'),{parseArgs}=require('node:util');
const {load,input}=require('./selves.cjs'),local=require('./forge-local.cjs');
const S=require('./journeys/chakra-source.js'),R=require('./journeys/chakra-run.js'),F=require('./journeys/chakra-field.js');
const {insist}=S;
const owner=require('./forge-compare.cjs'),reader=require('./forge-private.cjs'),Q=require('./forge-consult.cjs');
const root=path.resolve(__dirname,'../Hapa-Constellations'),pageUrl='https://forge.invalid/';
const quota=8*1024*1024,maxCalls=8,maxJobs=8,lifetime=45*60*1000;
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const privateDir=dir=>{
  if(!fs.existsSync(dir))fs.mkdirSync(dir,{mode:0o700});
  local.privateStat(dir,true);return dir
};
function space(dir){
  local.privateStat(dir,true);
  const entries=fs.readdirSync(dir);
  insist(entries.length<512,'Move earlier Forge files out of the desk folder.');
  return quota-entries.reduce((sum,id)=>sum+local.privateStat(path.join(dir,id)).size,0)
}
function config(profile){
  profile=path.resolve(profile);
  local.privateStat(profile);
  const cfg=input(profile,8192);
  insist(Object.keys(cfg).sort().join(',')==='harness,python,working'&&
    Object.values(cfg).every(x=>typeof x==='string'&&path.isAbsolute(x)),'Use an operator profile.');
  local.privateStat(cfg.working,true);
  fs.accessSync(cfg.python,fs.constants.X_OK);
  insist(fs.statSync(cfg.harness).isDirectory(),'Harness directory required.');
  return {profile,pin:hash(S.json(cfg)),stop:path.join(cfg.working,'STOP'),dir:path.join(cfg.working,'desk')}
}
function validate(c,message){
  insist(message&&typeof message==='object'&&Object.keys(message).sort().join(',')==='kind,mode,spec'&&
    S.bytes(JSON.stringify(message))<=128*1024,'Only a bounded Forge request is accepted.');
  const {kind,mode,spec}=message;
  const ask=kind==='ask';
  insist(ask?mode==='answer':kind==='trials'&&['open','tools','names','nodes','paired','council'].includes(mode),
    'Unsupported local reader.');
  const normal=ask?F.normalize(c,spec):R.check(c,spec).spec;
  insist(S.json(normal)===S.json(spec),'Use an exact, current Forge request.');
  const calls=(ask?1:normal.questions.length)*normal.teams.reduce((s,t)=>s+t.members.length,0);
  insist(calls<=maxCalls&&normal.teams.every(t=>t.budget<=65536),'Use a smaller group of tasks or the separate batch runner.');
  return {normal,ask,calls,flags:mode==='open'?[]:['--'+mode]}
}
// Only the checked operator can supply executable arguments. One foreground
// worker, no shell or descendants. Only aggregate counts reach the browser.
function execute(signal,progress){
  return (bin,args,options)=>new Promise((resolve,reject)=>{
    if(signal.aborted)return reject(Error('Stopped.'));
    const worker=child.spawn(bin,args,{...options,timeout:0,stdio:['ignore','pipe','ignore']});
    let buffer='',count=0,hard=null,failed=false;
    const stop=()=>{
      if(hard)return;
      failed=true;
      worker.kill('SIGTERM');
      hard=setTimeout(()=>worker.kill('SIGKILL'),2500)
    };
    signal.addEventListener('abort',stop,{once:true});
    const expiry=setTimeout(stop,options.timeout);
    worker.once('error',()=>{failed=true});
    worker.stdout.setEncoding('utf8');
    worker.stdout.on('data',s=>{
      if((count+=s.length)>16384)return stop();
      buffer+=s;
      const lines=buffer.split('\n');buffer=lines.pop();
      for(const line of lines){
        try{
          const r=JSON.parse(line),update={};
          for(const key of ['queued','reused','new','pending'])if(Number.isSafeInteger(r[key])&&r[key]>=0&&r[key]<=maxCalls)update[key]=r[key];
          if(Object.keys(update).length)progress(update)
        }catch{} // Never forward library diagnostics or text.
      }
    });
    worker.once('close',(status,killed)=>{
      clearTimeout(hard);clearTimeout(expiry);
      signal.removeEventListener('abort',stop);
      resolve({status,signal:killed,error:failed})
    })
  })
}
function operator(c,cfg,progress,run=local.run,memory=null,room=null){
  const dir=privateDir(cfg.dir);
  let current=null,used=0,closed=false;
  const state=()=>({active:!!current,left:maxJobs-used,closed});
  function stop(){
    current?.controller.abort();return current?.done
  }
  async function submit(message){
    if(closed||current||used>=maxJobs)return {error:'busy',...state()};
    const controller=new AbortController(),token={controller};
    current=token;
    token.done=(async()=>{
      try{
        if(message?.kind==='consult'){
          if(!room||!memory||config(cfg.profile).pin!==cfg.pin||fs.existsSync(cfg.stop))return {error:'paused'};
          used++;
          const result=await room.run(message.spec,message.mode,controller.signal);
          if(controller.signal.aborted||fs.existsSync(cfg.stop)){room.clear();return {error:'stopped'}}
          return {reading:result}
        }
        if(message?.kind==='recall'){
          if(!memory||config(cfg.profile).pin!==cfg.pin||fs.existsSync(cfg.stop))return {error:'paused'};
          used++;
          const result=await owner.compare(c,memory,message,controller.signal);
          if(controller.signal.aborted||fs.existsSync(cfg.stop))return {error:'stopped'};
          return result
        }
        const {normal,ask,calls,flags}=validate(c,message);
        if(space(dir)<700*1024)return {error:'space'};
        if(config(cfg.profile).pin!==cfg.pin||fs.existsSync(cfg.stop))return {error:'paused'};
        const stem=(ask?'question-':'trial-')+crypto.randomUUID(),src=path.join(dir,stem+'.json'),dst=path.join(dir,stem+'.result.json');
        used++;
        const stats={calls,reused:0,queued:0,new:0};
        const send=update=>{Object.assign(stats,update);progress({...stats})};
        const trial=await R.keyOf(normal);
        if(controller.signal.aborted)return {error:'stopped'};
        local.exclusive(src,JSON.stringify(normal)+'\n');
        const receipt=await run([src,'--profile',cfg.profile,...flags,'--seconds','360','--run','--output',dst],{
          plan(info){
            insist(info.trial===trial&&info.maximumCalls<=calls&&!controller.signal.aborted,'Use the reviewed plan.');
            send({calls:info.maximumCalls})
          },
          invoke:execute(controller.signal,send)
        });
        if(controller.signal.aborted)return {error:'stopped'};
        const data=input(dst,(ask?260:512)*1024);
        insist(receipt.status==='checked'&&data.digest===receipt.digest&&data.trial===trial,'Result changed.');
        return {data,stats,trial,stem}
      }catch{return {error:controller.signal.aborted?'stopped':'invalid'}}
    })();
    const result=await token.done;
    current=null;
    return {...result,...state()}
  }
  async function close(){closed=true;room?.clear();await stop()}
  return {submit,state,stop,close}
}

// Runs in the disposable browser and captures the binding secret before
// document scripts execute. No ambient handler for messages from other sites.
function activate({origin,secret,expires,study,attribution,canCompare,canConsult}){
  if(window!==window.top||location.href.split('#')[0]!==origin)return;
  const send=window._forgeControl;
  let notify=()=>{};
  const restricted=()=>location.href.startsWith(origin+'#forge');
  const announce=message=>{
    let slot=document.querySelector('.fg-toast');
    if(slot)slot.textContent=message
  };
  Object.defineProperty(window,'forgeOperator',{value:Object.freeze({
    expires,study,attribution,canCompare,canConsult,progress:data=>notify(data),announce,
    discard:()=>send(secret,'discard'),
    async start(event,kind,spec,mode,progress){
      if(!restricted()||window.event!==event||!event?.isTrusted||event.type!=='click'||
        !event.target.closest('dialog[open] [data-private-run]'))return {error:'gesture'};
      const control=event.target.closest('dialog[open] [data-private-run]');
      if(kind==='consult'){
        if(!canConsult||control.dataset.consult!==mode)return {error:'gesture'};
        if(['reveal','save','scores'].includes(mode))return send(secret,mode,spec)
      }else if(control.hasAttribute('data-consult'))return {error:'gesture'};
      notify=progress;
      try{return await send(secret,'run',{kind,spec,mode})}finally{notify=()=>{}}
    },
    stop:()=>send(secret,'stop')
  })});
  window.open=()=>null;
  window.addEventListener('click',event=>{
    const link=event.target.closest?.('a[href]');if(!link)return;
    if(link.hasAttribute('download')&&link.protocol==='blob:')return;
    if(link.href.startsWith(origin+'#forge')&&!link.target)return;
    event.preventDefault();event.stopImmediatePropagation();
    announce('The private session stays in Avatar Forge. Open the full map separately.')
  },true);
  window.addEventListener('hashchange',()=>{
    if(canConsult)void send(secret,'discard').catch(()=>{});
    if(!restricted())location.replace('#forge/ask')
  });
  window.addEventListener('pagehide',()=>void send(secret,'stop').catch(()=>{}))
}
async function open({profile,studyFile,attributionFile,memoryProfile,memoryPython,consult=false,headless=true,browserBin=process.env.CHROME_BIN}){
  process.umask(0o077);
  const cfg=config(profile),c=await load();
  const memory=await owner.config(c,memoryProfile,memoryPython);
  insist(!consult||memory,'Private questions require the operator memory profile.');
  const room=consult?reader.view(c,await Q.session(c,cfg.profile,memory)):null;
  const attribution=attributionFile?await require('./forge-attribution.cjs').check(attributionFile,c):null;
  const study=studyFile?await require('./forge-history.cjs').check(studyFile,c):null;
  insist(!fs.existsSync(cfg.stop),'The operator has paused the runner.');
  insist(browserBin&&path.isAbsolute(browserBin),'Set CHROME_BIN to a trusted local Chromium executable.');
  fs.accessSync(browserBin,fs.constants.X_OK);
  const index=fs.readFileSync(path.join(root,'index.html'));
  const secret=crypto.randomBytes(32).toString('hex');
  const {chromium}=require('playwright-core');
  const browser=await chromium.launch({executablePath:browserBin,headless,chromiumSandbox:true,
    env:{PATH:'/usr/bin:/bin',HOME:os.homedir(),LANG:'en_US.UTF-8',TMPDIR:os.tmpdir()},
    args:['--hapa-forge-session','--disable-background-networking','--disable-sync','--no-first-run',
      '--disable-component-update','--renderer-process-limit=3','--disk-cache-size=2097152','--media-cache-size=2097152'],
    handleSIGINT:false,handleSIGTERM:false,handleSIGHUP:false,timeout:25000});
  let ops,page,expiry,done,closing;
  const finish=new Promise(resolve=>{done=resolve});
  const close=()=>closing??=(async()=>{
    clearTimeout(expiry);
    try{await ops?.close();await browser.close()}finally{
      for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.off(s,close);
      done()
    }
  })();
  for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.once(s,close);
  browser.once('disconnected',close);
  try{
    const context=await browser.newContext({offline:true,serviceWorkers:'block',acceptDownloads:true,
      viewport:headless?{width:1344,height:886}:null,reducedMotion:headless?'reduce':'no-preference'});
    page=await context.newPage();
    context.on('page',p=>{if(p!==page)void p.close().catch(()=>{})});
    page.once('close',close);page.once('crash',close);
    const loadErrors=[];
    page.on('pageerror',err=>{if(loadErrors.length<3)loadErrors.push(err.name)});
    const show=msg=>page.evaluate(text=>window.forgeOperator?.announce(text),msg).catch(()=>{});
    ops=operator(c,cfg,data=>void page.evaluate(s=>window.forgeOperator?.progress(s),data).catch(()=>{}),local.run,memory,room);
    await context.route('**/*',route=>{
      const req=route.request();
      if(room&&req.url().startsWith(reader.origin)&&req.resourceType()==='document'&&
        req.frame().parentFrame()===page.mainFrame()&&page.url().split('?')[0]===pageUrl+'#forge/ask'){
        const body=room.take(req.url());
        if(body)return route.fulfill({status:200,contentType:'text/html; charset=utf-8',headers:reader.headers,body});
        return route.abort('blockedbyclient')
      }
      if(req.url()===pageUrl&&req.resourceType()==='document'&&req.frame()===page.mainFrame()){
        return route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:index,headers:{
          'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline' 'self'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"+(room?"; frame-src https://reading.invalid":"")
        }})
      }
      // A linked, signed data block contains the same résumé used by the
      // file viewer. Only the exact names present in the trusted index apply.
      const block=/^https:\/\/forge\.invalid\/Blocks\/([a-f0-9]{64})\.css$/.exec(req.url());
      if(block&&req.resourceType()==='stylesheet'&&index.includes('"block":"'+block[1]+'"')){
        const file=path.join(root,'Blocks',block[1]+'.css'),s=fs.lstatSync(file);
        if(s.isFile()&&s.size<=12*1024*1024){
          const body=fs.readFileSync(file);
          const integrity='sha256-'+crypto.createHash('sha256').update(body).digest('base64');
          if(index.includes(integrity))return route.fulfill({contentType:'text/css',body})
        }
      }
      return route.abort('blockedbyclient')
    });
    const measurements=room?require('./forge-scores.cjs').book(cfg,space):null;
    await page.exposeBinding('_forgeControl',async(src,nonce,op,message)=>{
      if(src.page!==page||src.frame!==page.mainFrame()||nonce!==secret)return {error:'private'};
      if(op==='stop'){await ops.stop();return {ok:true}}
      if(op==='discard'&&room){room.clear();return {ok:true}}
      if(!['run','reveal','save','scores'].includes(op)||Date.now()>=expires)return {error:'private'};
      const hash=page.url().slice(pageUrl.length).split('?')[0];
      if(op!=='run'){
        if(!room||hash!=='#forge/ask')return {error:'private'};
        try{
          if(op==='reveal')return room.reveal(message.id,message.marks);
          if(ops.state().active||fs.existsSync(cfg.stop)||config(cfg.profile).pin!==cfg.pin)return {error:'paused'};
          return op==='save'?room.save(message,measurements):measurements.read()
        }catch{return {error:op==='reveal'?'expired':'measurements'}}
      }
      if(message?.kind==='consult'){
        if(!room||hash!=='#forge/ask'||!['read','answer','source'].includes(message.mode))return {error:'private'}
      }else if(message?.kind==='recall'){
        if(!memory||!(hash==='#forge'||hash==='#forge/team'||hash==='#forge/'+message.spec?.who))return {error:'private'}
      }else if(hash!=='#forge/'+message?.kind)return {error:'private'};
      return ops.submit(message)
    });
    let saved=0;
    page.on('download',async file=>{
      try{
        insist(++saved<=24&&file.url().startsWith('blob:'+pageUrl),'This session only exports local files.');
        const name=file.suggestedFilename(),src=await file.path();
        insist(src&&/^[\w. -]{1,110}\.(json|txt|md)$/.test(name),'Save a Forge export.');
        const size=fs.lstatSync(src).size;
        insist(size<=512*1024&&space(cfg.dir)>=size+700*1024,'Use a smaller export.');
        const label=crypto.randomUUID().slice(0,8)+'-'+name;
        local.exclusive(path.join(cfg.dir,label),fs.readFileSync(src));
        await show('Saved in the private desk folder · '+label)
      }catch{await show('Export unavailable. Check the private desk folder and its 8 MiB limit.')}
    });
    const expires=Date.now()+lifetime;
    expiry=setTimeout(close,lifetime);
    await page.addInitScript(activate,{origin:pageUrl,secret,expires,study,attribution,canCompare:!!memory,canConsult:!!room});
    await page.goto(pageUrl+'#forge/ask',{waitUntil:'domcontentloaded',timeout:24000});
    await page.locator('#qa-task').waitFor({timeout:9000}).catch(()=>{throw Error('Desk did not load. Check the signed data blocks. '+loadErrors.join(', '))});
    insist(await page.evaluate(()=>Boolean(window.forgeOperator&&window.hapaForge)),'The Forge panel did not load.');
    return {page,close,finish,state:ops.state}
  }catch(e){await close();throw e}
}
async function main(argv){
  const {values:v}=parseArgs({args:argv,options:{profile:{type:'string'},study:{type:'string'},attribution:{type:'string'},'memory-profile':{type:'string'},'memory-python':{type:'string'},'private-questions':{type:'boolean'},check:{type:'boolean'}}});
  insist(v.profile,'Specify --profile PROFILE [--study REPORT] [--memory-profile FILE --memory-python BIN] [--check].');
  const memoryArgs={consult:!!v['private-questions'],attributionFile:v.attribution,memoryProfile:v['memory-profile'],memoryPython:v['memory-python']};
  if(v.check){
    const cfg=config(v.profile);
    insist(!fs.existsSync(cfg.stop),'The operator has paused the runner.');
    fs.accessSync(process.env.CHROME_BIN,fs.constants.X_OK);
    require.resolve('playwright-core');
    if(v.study)await require('./forge-history.cjs').check(v.study);
    if(v.attribution)await require('./forge-attribution.cjs').check(v.attribution);
    const memory=await owner.config(await load(),memoryArgs.memoryProfile,memoryArgs.memoryPython);
    if(memoryArgs.consult){
      insist(memory,'Provide a memory profile.');
      await Q.session(await load(),v.profile,memory)
    }
    console.log(JSON.stringify({configured:true,privateQuestions:memoryArgs.consult,revision:(await load()).revision,maxJobs,maxCalls,study:!!v.study,attribution:!!v.attribution,memory:!!memory,started:false}));return
  }
  const session=await open({profile:v.profile,headless:false,studyFile:v.study,...memoryArgs});
  await session.finish
}
module.exports={config,operator,validate,open,execute};
if(require.main===module)main(process.argv.slice(2)).catch(err=>{console.error(err.message);process.exitCode=1});
