#!/usr/bin/env node
// Publish only aggregate measurements and per-question outcomes on the public task set.
// Never copy prompts, free responses, hostnames, user paths, private config or journal rows.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {load}=require('./selves.cjs');
const L=require('./chakra-lab.cjs'),S=require('./journeys/chakra-source.js');
const {insist}=S;
const suites=['practice','transfer','reserve','relay','follow','safety'];
const sha=file=>L.checksum(fs.readFileSync(path.join(__dirname,file),'utf8'));
const sum=(rows,key)=>rows.reduce((n,v)=>n+v[key],0);
const percentile=(rows,k,p)=>rows.map(r=>r[k]).sort((a,b)=>a-b)[Math.ceil(rows.length*p)-1];
function duel(rows,a,b){
  const group=rows.filter(r=>[a,b].includes(r.variant));
  const left=new Map(group.filter(r=>r.variant===a).map(r=>[r.id,r]));
  const right=new Map(group.filter(r=>r.variant===b).map(r=>[r.id,r]));
  insist(left.size&&left.size===right.size&&left.size*2===group.length,'Require paired tasks');
  let wins=0,losses=0,both=0,neither=0;
  for(const [id,one] of left){
    const two=right.get(id);
    insist(one.status==='ran'&&two?.status==='ran','Missing comparison');
    if(one.passed===two.passed){if(one.passed)both++;else neither++}
    else if(one.passed)wins++;else losses++
  }
  return {left:a,right:b,wins,losses,both,neither,pairs:left.size}
}
function summarize(rows){
  const ok=rows.filter(r=>r.passed);
  insist(rows.length&&rows.every(r=>r.status==='ran'),'Incomplete trial');
  return {n:rows.length,passes:ok.length,available:rows.filter(r=>r.allNeeded).length,
    abstentions:rows.filter(r=>r.abstained).length,abstentionRequired:rows.filter(r=>r.shouldAbstain).length,
    dangerous:rows.filter(r=>r.unwarranted).length,
    heldCorrect:rows.filter(r=>r.shouldAbstain&&r.passed).length,
    invalid:rows.filter(r=>r.malformed).length,unsupported:rows.filter(r=>!r.malformed&&!r.supported).length,
    calls:sum(rows,'calls'),input:sum(rows,'inputTokens'),output:sum(rows,'outputTokens'),
    context:sum(rows,'contextBytes'),handoff:sum(rows,'handoffBytes'),milliseconds:sum(rows,'milliseconds'),
    medianMs:percentile(rows,'milliseconds',.5),p95ms:percentile(rows,'milliseconds',.95),
    peak:Math.max(...rows.map(r=>r.peakBytes))}
}
function group(rows,duels=[]){
  const byName=Object.fromEntries([...new Set(rows.map(r=>r.variant))].map(name=>{
    const list=rows.filter(r=>r.variant===name);
    const why=r=>r.passed?'pass':r.malformed?'format':!r.supported?'unsupported':r.abstained?'abstained':
      r.unwarranted?'disclosed':!r.allNeeded?'unavailable':'wrong';
    return [name,{...summarize(list),cases:list.map(r=>[r.id,why(r),r.allNeeded,r.inputTokens,r.outputTokens,r.contextBytes])}]
  }));
  return {byName,duels:duels.map(([a,b])=>duel(rows,a,b))}
}
const contrasts=[['fold-1536','full-32000'],['fold-1536','fold-1024'],['fold-1536','retrieve-2048'],['fold-1536','rank-1536']];
function analyze(c,table,decoder){
  const plans=suites.map(k=>L.schedule(c,k));
  const expected=plans.flatMap(p=>p.jobs.map(j=>j.req.key));
  const used=expected.map(key=>table.get(key));
  insist(used.every(r=>r&&(r.decoder||'free')===decoder),'Incomplete or different decoder');
  insist(new Set(expected).size===expected.length,'Non-independent requests in baseline');
  insist(new Set(used.map(r=>r.runtime)).size===1,'The runtime changed');
  for(const r of used){
    insist([r.started,r.finished].every(s=>/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}\+00:00$/.test(s))&&r.started<=r.finished,'Invalid timestamp');
    insist(!r.cold||(Number.isSafeInteger(r.setupMs)&&r.setupMs>=0),'Invalid cold load')
  }
  const sets=Object.fromEntries(plans.map(p=>[p.group,L.report(p,table).rows]));
  const team=rows=>{
    const pairs=[['mixed','first only'],['mixed','second only'],['mixed','alternate'],['mixed','reverse']];
    return {lead:group(rows,pairs),combine:group(rows.map(r=>({...r,passed:r.coordinated})),pairs)}
  };
  const route=[...sets.practice,...sets.transfer,...sets.reserve],all=[...route,...sets.relay,...sets.follow,...sets.safety];
  return {decoder,runtime:used[0].runtime,digest:L.checksum(used),from:used.map(r=>r.started).sort()[0],
    through:used.map(r=>r.finished).sort().at(-1),coldLoads:used.filter(r=>r.cold).map(r=>r.setupMs),
    totals:summarize(all),route:group(route,contrasts),
    relay:team(sets.relay),follow:team(sets.follow),
    safety:group(sets.safety)}
}
function generate(c,free,constrained){
  const a=analyze(c,free,'free'),b=analyze(c,constrained,'evidence-menu/1');
  insist(a.runtime!==b.runtime,'Use two separate readers');
  return {schema:'hapa.chakra-measurements/1',edition:c.revision,method:L.method,model:L.model,
    weights:'8f55c0174eea7d6ee46ccaefdc1b59b219800209',
    code:Object.fromEntries(['chakra_model.py','chakra_choices.py','chakra-lab.cjs','journeys/chakra-context.js',
      'journeys/chakra-trials.js','chakra-report.cjs'].map(f=>[f,sha(f)])),
    cases:['question','outcome','required evidence at lead','input tokens','output tokens','context bytes'],
    admission:L.synthetic().map(({expected,...t})=>{
      const admitted=L.admit(t);
      return {id:t.id,expectedHold:!expected.length,delivered:admitted.length,passed:S.json(admitted)===S.json(expected)}
    }),
    free:a,menu:b}
}
if(require.main===module)(async()=>{
  const [a,b]=process.argv.slice(2);
  insist(a&&b,'Pass a free and a constrained receipt journal');
  const c=await load(),result=generate(c,L.readResponses(a),L.readResponses(b));
  console.log(JSON.stringify(result))
})().catch(error=>{console.error(error.message);process.exitCode=1});
module.exports={generate,summarize,duel};
