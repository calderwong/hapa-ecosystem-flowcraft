#!/usr/bin/env node
// Freeze party selection before scoring these new authored requests.
// The trial carries the answer keys but the draft and model never see them.
'use strict';
const {load}=require('./selves.cjs'),S=require('./journeys/chakra-source.js'),
  T=require('./journeys/chakra-trials.js'),W=require('./journeys/chakra-workshop.js'),
  D=require('./journeys/chakra-draft.js'),R=require('./journeys/chakra-run.js'),
  L=require('./chakra-lab.cjs'),tasks=require('./journeys/chakra-scout.json');
const decoder='evidence-menu/1',focus='tools',cap=8192;
function choose(c,q){
  const {input,rank,hints}=D.run(c,D.request(c,'draft',q,cap));
  const ids=[1,2,3].map(size=>rank.find(t=>t.size===size&&!t.refused).id);
  const teams=ids.map(id=>D.materialize(c,input,[id])[0]);
  return {teams,ids,suggestions:hints.map(h=>h.id),pick:rank[0].size}
}
async function study(c,ledger){
  const requests=new Map(),rows=[];
  const seen=new Set(T.all(c).flatMap(q=>q.need));
  for(const [i,q] of tasks.entries()){
    const {teams,ids,suggestions,pick}=choose(c,q.q);
    for(const id of q.need){S.insist(!seen.has(id),'Repeated target');seen.add(id)}
    const orders=[];
    for(const n of [[0,1,2],[1,2,0],[2,0,1]][i%3]){
      const spec=W.inspect(c,[teams[n]],[q]);
      const {batch}=await R.prepare(c,spec,decoder,focus);
      for(const r of batch.requests)requests.set(r.key,r);
      if(!ledger)continue;
      const report=await R.seal(c,spec,ledger,L.answers,decoder,focus);
      const verified=await R.verify(c,spec,report);
      const answer=verified.sides[0].rows[0],d=W.run(c,spec).sides[0].rows[0];
      orders.push({size:n+1,id:ids[n],members:teams[n].members.map(m=>m.who),
        trial:verified.trial,digest:verified.digest,delivery:d.passed,individually:answer.individually,
        complete:answer.complete,lead:answer.lead,combined:answer.combined,exact:answer.combined??answer.lead,
        slots:answer.slots.map(s=>({who:s.who,selected:s.selected})),input:answer.input,output:answer.output,
        bytes:answer.bytes,handoff:answer.handoff})
    }
    if(ledger)rows.push({id:q.id,pick,suggestions,orders})
  }
  if(!ledger)return {method:R.method,edition:c.revision,requests:[...requests.values()]};
  const totals=[1,2,3,'pick'].map(size=>{
    const entries=rows.map(r=>r.orders.find(x=>x.size===(size==='pick'?r.pick:size)));
    return {size,n:entries.length,...Object.fromEntries(['delivery','individually','complete','lead','exact','input','output','bytes','handoff']
      .map(k=>[k,entries.reduce((n,r)=>n+Number(r[k]),0)]))}
  });
  const raw=[...requests.keys()].map(k=>ledger.get(k));
  return {schema:'hapa.party-proof/1',edition:c.revision,selector:'ad771006d86ae580b317efa91991670afc854d20',budget:cap,
    decoder,runtime:R.runtimes[decoder],focus,requests:requests.size,calls:raw.reduce((n,r)=>n+r.calls.length,0),
    from:raw.map(r=>r.started).sort()[0],through:raw.map(r=>r.finished).sort().at(-1),rows,totals}
}
async function replay(c,ledger,id,size){
  const q=tasks.find(q=>q.id===id);
  S.insist(q&&[1,2,3].includes(size),'Choose a valid study question and size.');
  const v=choose(c,q.q),spec=W.inspect(c,[v.teams[size-1]],[q]);
  return {spec,reports:[await R.seal(c,spec,ledger,L.answers,decoder,focus)]}
}
if(require.main===module)(async()=>{
  const [mode,path,id,size]=process.argv.slice(2);
  S.insist(['prepare','score','replay'].includes(mode),'Use prepare, score JOURNAL or replay JOURNAL TASK SIZE');
  const c=await load(),ledger=mode==='prepare'?null:L.readResponses(path);
  console.log(JSON.stringify(mode==='replay'?await replay(c,ledger,id,+size):await study(c,ledger)))
})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={choose,study,replay};
