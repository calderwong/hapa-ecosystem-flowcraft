#!/usr/bin/env node
// The offline owner can ask one or two parties a question. No listener,
// persistent prompt, model tool call or general-purpose command interface.
'use strict';
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path'),os=require('node:os');
const {parseArgs}=require('node:util'),{load,input}=require('./selves.cjs');
const S=require('./journeys/chakra-source.js'),W=require('./journeys/chakra-workshop.js');
const F=require('./journeys/chakra-field.js'),{privateStat}=require('./forge-local.cjs');
const {insist}=S;
const schema='hapa.chakra-consult/1',limit=131072;
const names=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(' ')===keys;
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const policy=['standard','balance','protect'],layers=['inputs','replies','notes'];
// No inter-Avatar transfer. Return unused shares to the same side in order.
// Honor intentional per-member limits, including a fitted asymmetric lineup.
function shares(team){
  const caps=team.members.map(m=>Math.min(m.budget,limit)),give=caps.map(()=>0);
  let left=team.budget;
  while(left){
    const seats=caps.map((n,i)=>n>give[i]?i:-1).filter(i=>i>=0);
    if(!seats.length)break;
    const amount=Math.max(1,Math.floor(left/seats.length));
    for(const i of seats){
      const inc=Math.min(left,caps[i]-give[i],amount);
      give[i]+=inc;left-=inc
    }
  }
  return give
}
function prepare(c,spec,options={}){
  const v=F.normalize(c,spec);
  insist(S.json(v)===S.json(spec),'Use an exact, current question.');
  const settings={layers:'inputs',policy:'balance',limit:3,...options};
  insist(names(settings,'layers limit policy')&&policy.includes(settings.policy)&&layers.includes(settings.layers)
    &&integer(settings.limit,1,4),'Choose one to four original inputs, a layer and a memory policy.');
  const teams=v.teams.map(team=>{
    insist(team.budget<=limit*3,'Choose at most 384 KiB for a private question.');
    const bytes=shares(team);
    return {budget:team.budget,members:team.members.map((b,i)=>{
      insist(b.budget<=limit&&bytes[i]>=3072,'Set a 3–128 KiB limit for each member and allow at least 3 KiB per seat.');
      return W.request(c,{...b,budget:bytes[i]},v.task)
    })}
  });
  insist(new Set(teams.map(S.json)).size===teams.length,
    'Both sides receive the same context. Change a source, limit, strategy or member.');
  return {schema,revision:c.revision,edition:c.edition.activity,task:v.task,...settings,teams}
}
function plan(request){
  return {revision:request.revision,layers:request.layers,policy:request.policy,limit:request.limit,
    teams:request.teams.map(t=>({budget:t.budget,allocated:t.members.reduce((n,r)=>n+r.budget,0),
      members:t.members.map(r=>({who:r.who,mode:r.mode,bytes:r.budget,pinned:r.terms.length}))}))}
}
function processOne(bin,args,body,signal,ms=360000){
  return new Promise((resolve,reject)=>{
    if(signal.aborted)return reject(Error('stopped'));
    const proc=cp.spawn(bin,args,{shell:false,windowsHide:true,cwd:__dirname,stdio:['pipe','pipe','ignore'],
      env:{PATH:'/usr/bin:/bin',HOME:os.homedir(),LANG:'en_US.UTF-8',TMPDIR:os.tmpdir()}});
    let hard,failed=false,count=0;
    const data=[];
    function stop(){
      if(failed)return;
      failed=true;
      proc.kill('SIGTERM');
      hard=setTimeout(()=>proc.kill('SIGKILL'),2400)
    }
    const timer=setTimeout(stop,ms);
    signal.addEventListener('abort',stop,{once:true});
    proc.once('error',stop);proc.stdin.once('error',stop);
    proc.stdout.on('data',b=>{
      count+=b.length;
      if(count>1536*1024)stop();
      else data.push(b)
    });
    proc.once('close',status=>{
      signal.removeEventListener('abort',stop);clearTimeout(timer);clearTimeout(hard);
      if(status!==0||failed||signal.aborted)return reject(Error('owner_refused'));
      try{resolve(JSON.parse(Buffer.concat(data).toString('utf8')))}catch{reject(Error('owner_refused'))}
    });
    proc.stdin.end(body)
  })
}
async function session(c,profile,memory){
  const home=require('./forge-desk.cjs').config(profile);
  const current=await require('./forge-compare.cjs').config(c,memory.profile,memory.python);
  insist(current&&current.pin===memory.pin,'Memory profile changed.');
  const runtime=input(home.profile,8192);
  return {home,memory,bin:runtime.python}
}
async function run(c,slots,command,payload,signal,invoke=processOne,details=false){
  const {home,memory,bin}=slots;
  insist(['read','answer','source'].includes(command),
    'Unsupported operation.');
  const check=async()=>{
    const active=await session(c,home.profile,memory);
    insist(!signal.aborted&&active.home.pin===home.pin&&active.bin===bin&&!fs.existsSync(home.stop),'Paused or changed.')
  };
  const body=JSON.stringify(payload);
  insist(S.bytes(body)<=768*1024,'Choose a smaller question.');
  await check();
  const r=await invoke(bin,['-I','-B',path.join(__dirname,'forge_consult.py'),
    '--profile',memory.profile,'--runtime',home.profile,'--mode',command,...(details?['--private-output']:[])],body,signal);
  await check();
  insist(r.ok===true&&r.schema===schema&&r.mode===command&&r.revision===c.revision&&r.edition===c.edition.activity&&
    r.request===await S.sha(body)&&r.detailed===details,'Different consultation.');
  if(command==='source'){
    insist(r.checked&&r.position===payload.position&&r.length>=r.position+r.characters,'Different excerpt.');
  }else{
    insist(r.teams.length===payload.teams.length&&r.teams.every((t,i)=>t.budget===payload.teams[i].budget&&
      t.bytes<=t.budget&&t.members.length===payload.teams[i].members.length&&t.members.every((v,j)=>{
        const b=payload.teams[i].members[j];
        return v.who===b.who&&v.budget===b.budget&&['packed','no_match','no_original_fits','increase_context'].includes(v.status)
          &&integer(v.bytes,0,b.budget)&&integer(v.returned,0,payload.limit)&&v.checked===v.returned&&
          (v.status==='packed')===(v.returned>0)
      })),'Mismatched owner evidence.')
  }
  return r
}
async function main(args){
  const {positionals:pos,values:v}=parseArgs({args,allowPositionals:true,options:{
    profile:{type:'string'},'memory-profile':{type:'string'},'memory-python':{type:'string'},
    limit:{type:'string'},policy:{type:'string'},layers:{type:'string'},read:{type:'boolean'},answer:{type:'boolean'},
    'private-output':{type:'boolean'},source:{type:'boolean'}}});
  insist([v.source,v.read,v.answer].filter(Boolean).length<=1&&pos.length===(v.source?0:1),'Choose a question or a source.');
  process.umask(0o077);
  const c=await load(),cmd=v.source?'source':v.answer?'answer':v.read?'read':'plan';
  let body;
  if(v.source){
    const parts=[];let n=0;
    for await(const x of process.stdin){insist((n+=x.length)<8192,'Reference required.');parts.push(x)}
    body=JSON.parse(Buffer.concat(parts).toString('utf8'))
  }else{
    privateStat(pos[0]);
    body=prepare(c,input(pos[0],131072),{layers:v.layers??'inputs',policy:v.policy??'balance',limit:Number(v.limit??3)})
  }
  if(cmd==='plan')return plan(body);
  insist(!v['private-output']||process.stdout.isTTY!==true,'Send private evidence only through a trusted pipe.');
  const memory=await require('./forge-compare.cjs').config(c,v['memory-profile'],v['memory-python']);
  const ctx=await session(c,v.profile,memory),controller=new AbortController();
  const abort=()=>controller.abort();
  const signals=['SIGTERM','SIGINT','SIGHUP'];
  for(const name of signals)process.once(name,abort);
  try{return await run(c,ctx,cmd,body,controller.signal,processOne,!!v['private-output'])}
  finally{for(const name of signals)process.off(name,abort)}
}
module.exports={schema,prepare,plan,session,run,processOne,shares};
if(require.main===module)main(process.argv.slice(2)).then(r=>process.stdout.write(JSON.stringify(r)+'\n'))
  .catch(()=>{console.error('Question unavailable. Check the edition, registration, per-member limits, memory access and STOP status.');process.exitCode=1});
