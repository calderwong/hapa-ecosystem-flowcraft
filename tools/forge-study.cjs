#!/usr/bin/env node
// Full index, original and fresh paired tasks, both lead orders. Compare instructions and the lead format.
// Teams are assigned by the target tools' areas. This isolates handoffs and
// selection, not the separate problem of finding the right teammates.
'use strict';
const T=require('./journeys/chakra-trials.js'),C=require('./journeys/chakra-context.js'),S=require('./journeys/chakra-source.js'),
 W=require('./journeys/chakra-workshop.js'),R=require('./journeys/chakra-run.js'),L=require('./chakra-lab.cjs');
const {load}=require('./selves.cjs');
function plan(c,fresh=false){
  const tasks=fresh?T.freshCases(c):[...T.cases(c).filter(q=>q.split==='relay'),...T.followCases(c)];
  const home=id=>c.selves.find(s=>c.view(s.id).some(r=>r.id===id)).id;
  const jobs=[];
  for(const [i,q] of tasks.entries()){
    const people=q.need.map(key=>C.build(c,home(key)));
    const spec=W.inspect(c,[T.party(c,people,8192),T.party(c,[...people].reverse(),8192)],[q.id]);
    for(const focus of i%2?['tools','open']:['open','tools'])jobs.push({q,focus,spec})
  }
  return jobs
}
async function study(c,ledger,fresh=false,paired=false){
  const requests=new Map(),rows=[],reader='evidence-menu/1';
  for(const item of plan(c,fresh)){
    if(paired&&item.focus!=='tools')continue;
    const {q,spec}=item,focus=paired?'paired':item.focus;
    const {batch}=await R.prepare(c,spec,reader,focus);
    for(const r of batch.requests)requests.set(r.key,r);
    if(!ledger)continue;
    const sealed=await R.seal(c,spec,ledger,L.answers,reader,focus),value=await R.verify(c,spec,sealed);
    rows.push({id:q.id,split:q.split,focus,digest:sealed.digest,trial:value.trial,
      orders:value.sides.map(({rows:[r]})=>[r.individually,r.complete,r.lead,r.combined,r.input,r.output,r.handoff,r.bytes])});
  }
  if(!ledger)return {method:R.method,edition:c.revision,requests:[...requests.values()]};
  const totals=[];
  for(const split of (fresh?['new']:['relay','follow','both']))for(const focus of (paired?['paired']:['open','tools']))for(const order of [0,1,'both']){
    const values=rows.filter(r=>(r.split===split||split==='both')&&r.focus===focus)
      .flatMap(r=>order==='both'?r.orders:[r.orders[order]]);
    const [packets,lead,correct,combined,input,output,handoff,bytes]=values[0].map((_,i)=>values.reduce((n,v)=>n+Number(v[i]),0));
    totals.push({split,focus,order,n:values.length,packets,lead,correct,combined,input,output,handoff,bytes})
  }
  const calls=[...requests.keys()].map(k=>ledger.get(k));
  return {schema:'hapa.chakra-handoff/1',edition:c.revision,requests:requests.size,
    calls:calls.reduce((n,r)=>n+r.calls.length,0),decoder:reader,runtime:R.runtimes[reader],from:calls.map(r=>r.started).sort()[0],
    through:calls.map(r=>r.finished).sort().at(-1),totals,rows}
}
if(require.main===module)(async()=>{
  const [mode,value,option]=process.argv.slice(2),paired=(option||value)==='paired',journal=value;
  S.insist(['prepare','score','reserve','held'].includes(mode),'Use prepare or score JOURNAL');
  console.log(JSON.stringify(await study(await load(),mode==='score'||mode==='held'?L.readResponses(journal):null,['reserve','held'].includes(mode),paired)))
})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={plan,study};
