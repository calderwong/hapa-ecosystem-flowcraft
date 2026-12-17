// A separate, opt-in count-only call to the reviewed owner adapter. No
// receipt can select a command, actor, path, destination or extra capability.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const {input}=require('./selves.cjs'),{privateStat}=require('./forge-local.cjs');
const S=require('./journeys/chakra-source.js'),C=require('./journeys/chakra-context.js'),W=require('./journeys/chakra-workshop.js');
const {insist}=S;
const paths=['owner','db','bindings','config','reader','plan'];
const isHex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const names=(row,keys)=>row&&typeof row==='object'&&!Array.isArray(row)&&
  S.json(Object.keys(row).sort())===S.json(keys.slice().sort());
async function config(c,profile,python){
  if(!profile&&!python)return null;
  insist(profile&&python&&path.isAbsolute(profile)&&path.isAbsolute(python),'Set both trusted memory reader paths.');
  privateStat(profile);fs.accessSync(python,fs.constants.X_OK);
  const v=input(profile,64000);
  insist(names(v,[...paths,'node','planSHA256','watermarks'])&&paths.every(k=>path.isAbsolute(v[k]))&&
    names(v.watermarks,c.selves.map(x=>x.id))&&Object.values(v.watermarks).every(isHex),'Invalid memory profile.');
  privateStat(v.plan);
  const plan=JSON.stringify(S.ownerPlan(c),null,2)+'\n';
  insist(v.planSHA256===await S.sha(plan)&&S.json(input(v.plan,262144))===S.json(S.ownerPlan(c)),'Different registration plan.');
  return {profile,python,pin:await S.sha(S.json(v))}
}
function prepare(c,message){
  const {kind,mode,spec}=message||{};
  insist(names(message,['kind','mode','spec'])&&kind==='recall'&&['inputs','replies','notes'].includes(mode),
    'Only the count comparison is supported.');
  const b=C.validate(c,spec),plan=W.ownerPlan(c,b),wire=JSON.stringify(plan);
  insist(S.bytes(wire)<=262144,'Use a smaller build for this comparison.');
  return {b,wire,replies:mode!=='inputs',notes:mode==='notes'}
}
function call(python,argv,body,signal){
  return new Promise((resolve,reject)=>{
    if(signal.aborted)return reject(Error('stopped'));
    const worker=cp.spawn(python,argv,{shell:false,windowsHide:true,stdio:['pipe','pipe','ignore'],
      cwd:path.resolve(__dirname,'..'),
      env:{PATH:'/usr/bin:/bin',HOME:os.homedir(),LANG:'en_US.UTF-8',TMPDIR:os.tmpdir()}});
    let length=0,bad=false,hard=null;
    const chunks=[];
    const stop=()=>{
      if(hard)return;
      bad=true;worker.kill('SIGTERM');
      hard=setTimeout(()=>worker.kill('SIGKILL'),2500)
    };
    signal.addEventListener('abort',stop,{once:true});
    const expiry=setTimeout(stop,150000);
    worker.once('error',()=>{bad=true});worker.stdin.once('error',()=>{bad=true});
    worker.stdout.on('data',chunk=>{
      length+=chunk.length;
      if(length<=65536)chunks.push(chunk);
      else stop()
    });
    worker.once('close',status=>{
      clearTimeout(hard);clearTimeout(expiry);signal.removeEventListener('abort',stop);
      if(bad||status!==0||signal.aborted)return reject(Error('owner_refused'));
      try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))}catch{reject(Error('bad_owner_reply'))}
    });
    worker.stdin.end(body)
  })
}
async function compare(c,profile,message,signal,invoke=call){
  insist(profile&&!signal.aborted,'No memory operator.');
  const {python}=profile,{b,wire,replies,notes}=prepare(c,message);
  const v=input(profile.profile,64000);
  insist((await config(c,profile.profile,python)).pin===profile.pin&&await S.sha(S.json(v))===profile.pin,'Changed operator.');
  const args=['-I','-B',path.join(__dirname,'chakra_owner.py'),'recall',
    ...paths.flatMap(k=>['--'+k,v[k]]),'--self',b.who,'--watermark',v.watermarks[b.who],
    '--limit','3','--sweep','--prove',...(replies?['--replies']:[]),...(notes?['--notes']:[])];
  const out=await invoke(python,args,wire,signal);
  insist(!signal.aborted&&out.ok===true&&out.planSHA256===v.planSHA256&&
    out.recipeSHA256===await S.sha(wire)&&out.self===b.who&&out.edition===c.edition.activity&&
    out.revision===c.revision&&out.limit===3&&out.replies===replies&&out.notes===notes&&
    (await config(c,profile.profile,python)).pin===profile.pin,'Unverified comparison.');
  if(out.status==='no_match')return {error:'no_match'};
  insist(out.status==='packed','This comparison did not finish.');
  const keys=['self','revision','edition','budget','mode','verified','limit','replies','notes','recipeSHA256',
              'selectionSHA256','fullInputBytes','cueSentences','trials'];
  const report={...Object.fromEntries(keys.map(k=>[k,out[k]])),schema:'hapa.chakra-recall-sweep/1',
    at:new Date().toISOString().replace(/\.\d{3}Z$/,'+00:00'),buildSHA256:await S.sha(S.json(b))};
  const data=await W.ownerProof(c,b,{...report,digest:await S.sha(S.json(report))});
  return {data}
}
module.exports={compare,config,prepare};
