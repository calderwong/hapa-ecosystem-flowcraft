#!/usr/bin/env node
// Operator-controlled bridge. The recipe contains no executable, destination,
// decoder, checkpoint path or service address. Nothing runs from the web page.
'use strict';
const child=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const {parseArgs}=require('node:util');
const F=require('./journeys/chakra-field.js');
const G=require('./journeys/chakra-sweep.js'),R=require('./journeys/chakra-run.js'),L=require('./chakra-lab.cjs');
const {insist}=require('./journeys/chakra-source.js');
const {load,input}=require('./selves.cjs');
const privateStat=(f,dir=false)=>{
  const s=fs.lstatSync(f);
  insist((dir?s.isDirectory():s.isFile())&&s.uid===process.getuid()&&!(s.mode&0o077),'Use private owner files and scratch.');
  return s
};
const exclusive=(dest,body)=>{
  const fd=fs.openSync(dest,fs.constants.O_CREAT|fs.constants.O_EXCL|fs.constants.O_WRONLY|fs.constants.O_NOFOLLOW,0o600);
  try{fs.writeFileSync(fd,body);fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
};
async function run(argv,options={}){
  process.umask(0o077);
  const {values:v,positionals:p}=parseArgs({args:argv,allowPositionals:true,options:{
    profile:{type:'string'},limits:{type:'string'},answer:{type:'boolean'},council:{type:'boolean'},names:{type:'boolean'},nodes:{type:'boolean'},run:{type:'boolean'},output:{type:'string'},paired:{type:'boolean'},tools:{type:'boolean'},free:{type:'boolean'},
    seconds:{type:'string'},help:{type:'boolean'}}});
  if(v.help){console.log('TRIAL --profile PROFILE [--tools | --paired | --names | --nodes | --council | --answer] [--free] [--limits 1536,2048,4096] [--run --output NEW_REPORT] [--seconds 45..1800]');return}
  insist(p.length===1&&v.profile&&!!v.run===!!v.output,'Use --help for the local runner.');
  insist([v.tools,v.paired,v.names,v.nodes,v.council].filter(Boolean).length<=1&&!(v.council&&v.free),'Choose one instruction condition.');
  if(v.answer)insist(![v.free,v.names,v.tools,v.paired,v.nodes,v.council,v.limits].some(Boolean),
    'Open questions use --answer alone.');
  const secs=Number(v.seconds||900);
  insist(Number.isInteger(secs)&&secs>=45&&secs<=1800,'Choose 45–1800 seconds.');
  const cfgFile=path.resolve(v.profile);
  privateStat(cfgFile);
  const cfg=input(cfgFile);
  insist(['python','harness','working'].every(k=>typeof cfg[k]==='string'&&path.isAbsolute(cfg[k]))&&
    Object.keys(cfg).length===3,'Use a trusted profile with python, harness and working paths.');
  const base=cfg.working,stop=path.join(base,'STOP');
  privateStat(base,true);
  const source=path.resolve(p[0]),dest=v.run?path.resolve(v.output):null;
  const spec=input(source),isRelay=v.answer&&spec.schema===F.routed;
  const pathToWorker=path.resolve(__dirname,isRelay?'chakra_relay.py':v.answer?'chakra_field.py':v.council?'chakra_council.py':v.free?'chakra_model.py':'chakra_choices.py');
  const journal=path.join(base,isRelay?'relay.private.jsonl':v.answer?'field.private.jsonl':v.council?'council.private.jsonl':v.free?'model.private.jsonl':'choices.private.jsonl');
  const decoder=isRelay?'pass-one/1':v.answer?F.method:v.council?'paired-origin/1':v.free?'free':'evidence-menu/1',guide=v.council?'names':v.nodes?'nodes':v.names?'names':v.paired?'paired':v.tools?'tools':'open';
  if(dest)insist(dest.endsWith('.json')&&!fs.existsSync(dest)&&fs.statSync(path.dirname(dest)).isDirectory(),
    'Choose a fresh .json output in a local directory.');
  const c=await load(),limits=v.limits?.split(',').map(x=>/^[1-9][0-9]*$/.test(x)?Number(x):NaN);
  const plan=v.answer?await F.prepare(c,spec):limits?await G.prepare(c,spec,limits,decoder,guide):await R.prepare(c,spec,decoder,guide);
  const estimate=plan.batch.requests.reduce((n,r)=>n+r.parts.length,0);
  const estimateInfo={trial:plan.trial,decoder,guide,tasks:plan.questions.length,sides:spec.teams.length,
    limits:plan.caps,refused:plan.cells?.filter(x=>x.reason).map(x=>x.cap),requests:plan.batch.requests.length,maximumCalls:estimate,run:!!v.run};
  if(options.plan)options.plan(estimateInfo);
  else console.error(JSON.stringify(estimateInfo));
  insist(!fs.existsSync(stop),'Stopped by operator.');
  const folder=fs.mkdtempSync(path.join(base,'forge-')),job=path.join(folder,'request.json');
  try{
    // One temporary prompt file (<4 MiB) and a single foreground child.
    exclusive(job,JSON.stringify(plan.batch));
    const args=['-I','-B',pathToWorker,'--harness',cfg.harness,'--journal',journal,'--seconds',String(secs),
      ...v.run?[]:['--check'],job];
    const invoke=options.invoke||child.spawnSync;
    const res=await invoke(cfg.python,args,{shell:false,windowsHide:true,timeout:(secs+35)*1000,
      stdio:['ignore','inherit','inherit'],killSignal:'SIGTERM',cwd:path.resolve(__dirname,'..'),
      env:{PATH:'/usr/bin:/bin',LANG:'en_US.UTF-8',HOME:require('node:os').homedir(),TMPDIR:require('node:os').tmpdir()}});
    insist(!res.error&&!res.signal&&res.status===0,'Model run incomplete. Keep its existing journal.');
    if(!v.run)return;
    insist(!fs.existsSync(stop),'Stopped by operator.');
    privateStat(journal);
    insist(await R.keyOf(input(source))===plan.trial,'The source trial changed during this run.');
    const checker=v.answer?F:limits?G:R;
    const sealed=await checker.seal(c,spec,L.readResponses(journal),L.answers,decoder,guide,limits);
    await checker.verify(c,spec,sealed);
    exclusive(dest,JSON.stringify(sealed)+'\n');
    const v2=await checker.verify(c,spec,input(dest));
    const receipt={status:'checked',digest:v2.digest,requests:v2.requests,calls:v2.calls,
      sides:v2.sides.map(s=>v.answer?{status:s.status,input:s.input,output:s.output}:limits?{lead:s.lead.complete,combined:s.combined?.complete}:s.summary)};
    if(!options.plan)console.log(JSON.stringify(receipt));
    return receipt;
  }finally{
    // Only this invocation's unique scratch file is transient. A journal is never removed.
    if(fs.existsSync(job))fs.unlinkSync(job);
    fs.rmdirSync(folder)
  }
}
module.exports={run,privateStat,exclusive};
if(require.main===module)run(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1});
