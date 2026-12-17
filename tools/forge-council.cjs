#!/usr/bin/env node
// Same tasks, messages and frozen team order. Only the allowed final answer changes.
'use strict';
const {load}=require('./selves.cjs'),S=require('./journeys/chakra-source.js'),C=require('./journeys/chakra-context.js'),
  R=require('./journeys/chakra-run.js'),T=require('./journeys/chakra-trials.js'),W=require('./journeys/chakra-workshop.js'),
  L=require('./chakra-lab.cjs'),known=require('./journeys/chakra-answers.json'),fresh=require('./journeys/chakra-council.json');
const decoders=['evidence-menu/1','paired-origin/1'];
function trials(c){
  const used=new Set(T.all(c).concat(require('./journeys/chakra-scout.json'),known.map(t=>t.task)).flatMap(q=>q.need));
  const plans=[];
  function add(item,group,budget,setup){
    const spec=W.inspect(c,setup.map(members=>T.party(c,members.map(t=>C.build(c,t.who,{budget,mode:t.mode||'fold'})),budget)),[item.task]);
    plans.push({group,spec})
  }
  const orders=({members})=>[members,members.slice().reverse()].map(ids=>ids.map(who=>({who})));
  for(const item of known){
    const solo=item.members.length===1;
    for(const n of solo?[1536]:[4096,8192])add(item,solo?'solo':'known',n,orders(item).slice(0,solo?1:2))
  }
  for(const item of fresh){
    const {task,members}=item;
    for(const [i,id] of task.need.entries()){
      S.insist(!used.has(id)&&c.view(members[i]).some(r=>r.id===id),'Check tool identity and earlier use: '+id);
      used.add(id)
    }
    for(const n of [4096,8192])add(item,'new',n,orders(item));
    // Same task, remove the support member's evidence or replace them with
    // an unrelated member who can offer plausible alternatives. Both orders.
    S.insist(!task.need.some(id=>c.view('self').some(x=>x.id===id)),'Pick a neutral control.');
    add(item,'empty',8192,orders(item).map(([lead,other])=>[lead,{...other,mode:'bare'}]));
    add(item,'wrong',8192,orders(item).map(([lead])=>[lead,{who:'self'}]));
  }
  return plans
}
async function prepare(c){
  const jobs=trials(c),requests=new Map();
  for(const job of jobs){
    const arms=await Promise.all(decoders.map(d=>R.prepare(c,job.spec,d,'names')));
    S.insist(S.json(arms[0].batch)===S.json(arms[1].batch),'Reader changed prompt');
    for(const r of arms[0].batch.requests)requests.set(r.key,r)
  }
  return {jobs,batch:{edition:c.revision,method:R.method,requests:[...requests.values()]}}
}
async function grade(c,{batch,jobs},logs){
  const out=[],grouped={},replays=[];
  for(const {group,spec} of jobs){
    const task=spec.questions[0],budget=spec.teams[0].budget;
    const reports=[],answers=[];
    for(const [i,decoder] of decoders.entries()){
      const report=await R.seal(c,spec,logs[i],L.answers,decoder,'names');
      reports.push(report);
      answers.push(await R.verify(c,spec,report))
    }
    if(task.id==='custom.cardtrail'&&budget===8192)replays.push({id:'two-'+group,title:{
      new:'Trace a Card, then sign a file',wrong:'What if the partner has the wrong role?',empty:'What if a teammate brings no evidence?'
    }[group],invite:'Compare a normal answer with the two-source rule.',spec,reports});
    for(let i=0;i<spec.teams.length;i++){
      const [a,b]=answers.map(v=>v.sides[i].rows[0]);
      S.insist(a.key===b.key&&a.complete===b.complete&&a.input===b.input&&
        S.json(a.slots.slice(0,-1).map(x=>x.selected))===S.json(b.slots.slice(0,-1).map(x=>x.selected)),
        'Inputs or member choices differed');
      const key=group+'-'+budget;
      const counts=grouped[key]??={n:0,available:0,reached:0,lead:0,combined:0,joint:0,declined:0,wrong:0,
        input:0,outputA:0,outputB:0};
      counts.n++;counts.available+=a.individually;counts.reached+=a.complete;counts.lead+=a.lead;
      counts.combined+=a.combined??a.lead;counts.joint+=b.lead;
      counts.input+=a.input;counts.outputA+=a.output;counts.outputB+=b.output;
      const selected=b.slots.at(-1).selected;
      counts.declined+=!selected.length;counts.wrong+=!!selected.length&&!b.lead;
      out.push({group,budget,task:task.id,key:a.key,order:spec.teams[i].members.map(m=>m.who),
        received:b.complete,available:b.individually,support:a.slots.slice(0,-1).map(q=>q.selected),
        lead:a.slots.at(-1).selected,joint:selected,combined:a.combined,input:a.input,output:[a.output,b.output],
        digests:reports.map(r=>r.digest)})
    }
  }
  return {schema:'hapa.chakra-council/1',edition:c.revision,decoders,requestsPerReader:batch.requests.length,
    callsPerReader:batch.requests.reduce((s,r)=>s+r.parts.length,0),grouped,rows:out,replays}
}
if(require.main===module)(async()=>{
  const [cmd,a,b]=process.argv.slice(2),c=await load(),planned=await prepare(c);
  S.insist(['prepare','score'].includes(cmd),'Choose prepare or score MENU_JOURNAL JOINT_JOURNAL');
  console.log(JSON.stringify(cmd==='prepare'?planned.batch:await grade(c,planned,[a,b].map(f=>L.readResponses(f)))))
})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={prepare,grade,trials};
