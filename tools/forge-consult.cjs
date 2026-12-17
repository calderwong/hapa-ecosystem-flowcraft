#!/usr/bin/env node
// The offline owner can ask one or two parties a question. No listener,
// persistent prompt, model tool call or general-purpose command interface.
'use strict';
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path'),os=require('node:os');
const {parseArgs}=require('node:util'),{load,input}=require('./selves.cjs');
const S=require('./journeys/chakra-source.js'),{insist}=S;
const {privateStat}=require('./forge-local.cjs');
const {prepare,plan,shares,integer,schema,perMember}=require('./journeys/chakra-consult.js');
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
    const focused=new Set(payload.teams.flatMap(t=>t.members.filter(r=>r.target).map(r=>r.who)));
    insist(r.teams.length===payload.teams.length&&r.teams.every((t,i)=>t.budget===payload.teams[i].budget&&
      t.widen===payload.teams[i].widen&&integer(t.bytes,0,t.budget)&&t.members.length===payload.teams[i].members.length&&t.members.every((v,j)=>{
        const b=payload.teams[i].members[j];
        return v.who===b.who&&v.budget===b.budget&&['packed','no_match','no_original_fits','increase_context'].includes(v.status)
          &&integer(v.bytes,0,b.budget)&&integer(v.returned,0,perMember(payload.limit,t.members.length))&&v.checked===v.returned&&
          (v.status==='packed')===(v.returned>0)
          &&(focused.has(v.who)&&v.returned?Array.isArray(v.projectLinks)&&v.projectLinks.length===v.returned&&
            v.projectLinks.every(x=>x==='input'||x==='other'&&!b.target||
              payload.layers!=='inputs'&&['reply','reply_not_packed'].includes(x)):v.projectLinks===undefined)
      })),'Mismatched owner evidence.')
  }
  return r
}
async function main(args){
  const {positionals:pos,values:v}=parseArgs({args,allowPositionals:true,options:{
    profile:{type:'string'},'memory-profile':{type:'string'},'memory-python':{type:'string'},
    project:{type:'string'},'compare-project':{type:'boolean'},
    limit:{type:'string'},policy:{type:'string'},layers:{type:'string'},partners:{type:'string'},read:{type:'boolean'},answer:{type:'boolean'},
    'private-output':{type:'boolean'},source:{type:'boolean'}}});
  insist([v.source,v.read,v.answer].filter(Boolean).length<=1&&pos.length===(v.source?0:1),'Choose a question or a source.');
  process.umask(0o077);
  const c=await load(),cmd=v.source?'source':v.answer?'answer':v.read?'read':'plan';
  let body;
  if(v.source){
    insist(!v.project&&!v['compare-project'],'A passage is already bound to its original.');
    const parts=[];let n=0;
    for await(const x of process.stdin){insist((n+=x.length)<8192,'Reference required.');parts.push(x)}
    body=JSON.parse(Buffer.concat(parts).toString('utf8'))
  }else{
    privateStat(pos[0]);
    body=prepare(c,input(pos[0],131072),{project:v.project??null,compareProject:!!v['compare-project'],layers:v.layers??'inputs',policy:v.policy??'balance',partners:v.partners??'independent',limit:v.limit==='six'?'six':Number(v.limit??3)})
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
