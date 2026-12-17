#!/usr/bin/env node
// Test the same question against the same initial records, using different answer menus.
'use strict';
const {load}=require('./selves.cjs'),S=require('./journeys/chakra-source.js'),C=require('./journeys/chakra-context.js'),
  R=require('./journeys/chakra-run.js'),T=require('./journeys/chakra-trials.js'),W=require('./journeys/chakra-workshop.js'),
  L=require('./chakra-lab.cjs'),cases=require('./journeys/chakra-answers.json');
const decoder='evidence-menu/1';
function spec(c,{members,task},budget){
  const orders=members.length===1?[members]:[members,members.slice().reverse()];
  return W.inspect(c,orders.map(ids=>T.party(c,ids.map(k=>C.build(c,k,{budget})),budget)),[task])
}
async function prepare(c){
  const requests=new Map(),rows=[];
  const used=new Set(T.all(c).concat(require('./journeys/chakra-scout.json')).flatMap(q=>q.need));
  for(const item of cases){
    for(const id of item.task.need){
      S.insist(!used.has(id),'Repeated tool among earlier answer keys: '+id);
      used.add(id)
    }
    for(const budget of item.members.length===1?[1536,4096]:[4096,8192]){
      const input=spec(c,item,budget),plans=[];
      for(const focus of ['tools','nodes','names']){
        const plan=await R.prepare(c,input,decoder,focus);
        for(const req of plan.batch.requests)requests.set(req.key,req);
        plans.push(plan)
      }
      rows.push({input,plans})
    }
  }
  return {rows,batch:{method:R.method,edition:c.revision,requests:[...requests.values()]}}
}
async function grade(c,data,ledger){
  const rows=[],summary={};
  for(const row of data.rows){
    const question=row.input.questions[0],budget=row.input.teams[0].budget;
    for(const p of row.plans){
      const result=await R.seal(c,row.input,ledger,L.answers,decoder,p.focus);
      const scored=await R.verify(c,row.input,result);
      for(const [i,t] of scored.sides.entries()){
        const v=t.rows[0],n=t.team.members.length;
        rows.push({id:question.id,budget,order:i,size:n,focus:p.focus,trial:result.trial,digest:result.digest,
          key:v.key,input:v.input,output:v.output,bytes:v.bytes,handoff:v.handoff,delivered:v.individually,ready:v.complete,
          lead:v.lead,combined:v.combined,selected:v.slots.map(slot=>[slot.who,slot.selected])});
        const group=n+'-'+budget+'-'+p.focus;
        const s=summary[group]??={n:0,evidence:0,ready:0,lead:0,exact:0,input:0,output:0};
        s.n++;s.evidence+=v.individually;s.ready+=v.complete;s.lead+=v.lead;s.exact+=v.combined??v.lead;
        s.input+=v.input;s.output+=v.output
      }
    }
  }
  const calls=data.batch.requests.map(r=>ledger.get(r.key));
  return {schema:'hapa.tool-selection/1',edition:c.revision,rows,summary,
    requests:calls.length,calls:calls.reduce((n,r)=>n+r.calls.length,0),decoder,runtime:R.runtimes[decoder],
    started:calls.map(r=>r.started).sort()[0],finished:calls.map(r=>r.finished).sort().at(-1)}
}
if(require.main===module)(async()=>{
  const [cmd,file]=process.argv.slice(2);
  const c=await load(),run=await prepare(c);
  S.insist(['prepare','score'].includes(cmd),'Choose prepare or score JOURNAL');
  console.log(JSON.stringify(cmd==='prepare'?run.batch:await grade(c,run,L.readResponses(file))))
})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={spec,prepare,grade};
