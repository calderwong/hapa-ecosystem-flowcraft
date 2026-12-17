// Source retention under a shared byte limit. This planner cannot read a
// private record, execute a model, spend a grant or move a quote between seats.
const ChakraFormation=((S,C,T,W)=>{
  'use strict';
  const {insist,json}=S;
  const schema='hapa.chakra-formation/2';
  const goals=['links','cues','whole'];
  function plan(c,team,task){
    const t=W.party(c,team);
    const builds=t.members.map(b=>C.build(c,b.who,{...b,mission:task}));
    for(const b of builds)W.request(c,b);
    return {team:t,task,builds}
  }
  function minimum(t,total){
    // The reserve itself depends on the shared cap. Find the first integer
    // cap which still leaves all selected seat limits available.
    let lo=total,hi=total+2000*(t.members.length-1);
    while(lo<hi){
      const mid=Math.floor((lo+hi)/2);
      if(mid-T.reserve({...t,budget:mid})>=total)hi=mid;
      else lo=mid+1
    }
    return lo
  }
  const sum=(rows,k)=>rows.reduce((n,r)=>n+r[k],0);
  function summary(t,studies,rows){
    const reserved=sum(rows,'budget'),used=sum(rows,'bytes'),cost=minimum(t,reserved);
    return {minimum:cost,reserved,used,reserveAtMinimum:cost-reserved,fits:t.budget>=cost,
      whole:sum(rows,'wholeInputs'),cues:sum(rows,'retainedCues'),quoted:sum(rows,'quotedInputBytes'),
      replies:sum(rows,'responsesIncluded'),notes:sum(rows,'notesIncluded'),
      seats:rows.map((r,i)=>({who:t.members[i].who,savedShare:T.workLimit(t,i),aboveSaved:r.budget>t.members[i].budget,
        proof:studies[i].digest,budget:r.budget,used:r.bytes,strategy:r.strategy,packet:r.packetSHA256,
        inputs:r.returned,cues:r.retainedCues,whole:r.wholeInputs,replies:r.responsesIncluded,notes:r.notesIncluded}))}
  }
  function evaluate(t,proofs){
    const missing=t.members.filter((_,i)=>!proofs[i]).map(m=>m.who);
    const meta={budget:t.budget,reserve:T.reserve(t),seats:t.members.length};
    if(missing.length)return {...meta,status:'unmeasured',missing};
    const [first]=proofs;
    if(proofs.some(p=>W.legacy(p)!==W.legacy(first)))return {...meta,status:'incompatible',reason:'search'};
    if(proofs.some(p=>p.limit!==first.limit||p.notes!==first.notes||p.replies!==first.replies))
      return {...meta,status:'incompatible',reason:'layers'};
    const anchor=proofs.map(p=>p.trials.find(r=>r.strategy==='standard'&&r.budget===p.budget));
    if(anchor.some(r=>r?.status!=='packed'))return {...meta,status:'incompatible',reason:'anchor'};
    const grids=proofs.map((p,i)=>p.trials.filter(r=>r.status==='packed'&&r.returned===p.verified&&
      r.responsesIncluded>=anchor[i].responsesIncluded&&r.notesIncluded>=anchor[i].notesIncluded));
    const selected=sum(proofs,'verified'),cues=sum(proofs,'cueSentences');
    // Each record counts once per reader. Never infer cross-scope uniqueness.
    // Both alternatives may raise individual saved limits. Give the even
    // split the very same headroom and policies, including the lead's remainder.
    const free={...t,members:t.members.map(m=>({...m,budget:t.budget}))};
    const shares=t.members.map((_,i)=>T.workLimit(free,i));
    const equal=grids.map((rows,i)=>rows.filter(r=>r.strategy==='standard'&&r.budget<=shares[i]).at(-1));
    const baseline=equal.every(Boolean)?summary(t,proofs,equal):null;
    let combinations=0,fits=0,best=null,even=null;
    const least={links:null,cues:null,whole:null};
    function visit(rows){
      if(rows.length<grids.length){
        for(const item of grids[rows.length])visit([...rows,item]);
        return
      }
      combinations++;
      const total=sum(rows,'budget'),used=sum(rows,'bytes');
      const whole=sum(rows,'wholeInputs'),retained=sum(rows,'retainedCues');
      for(const goal of goals){
        if((goal==='cues'&&retained!==cues)||(goal==='whole'&&whole!==selected))continue;
        const last=least[goal];
        if(!last||total<last.reserved||(total===last.reserved&&used<last.used))least[goal]=summary(t,proofs,rows)
      }
      if(total>meta.budget-meta.reserve)return;
      fits++;
      // Do not spend every byte on the longest record. Protect the least
      // represented member first. If no cue was marked the condition is vacuous.
      const floor=Math.min(...rows.map((r,i)=>proofs[i].cueSentences?r.retainedCues/proofs[i].cueSentences:1));
      const score=[floor,whole,retained,sum(rows,'quotedInputBytes'),-total,-used];
      const prefer=last=>{
        if(!last)return {rows,score};
        const index=score.findIndex((v,i)=>v!==last.score[i]);
        return index>=0&&score[index]>last.score[index]?{rows,score}:last
      };
      if(rows.every((r,i)=>r.budget<=shares[i]))even=prefer(even);
      best=prefer(best)
    }
    visit([]);
    return {...meta,status:'measured',selected,cues,combinations,fits,baseline,least,
      shares,even:even?summary(t,proofs,even.rows):null,
      best:best?summary(t,proofs,best.rows):null,
      replies:sum(anchor,'responsesIncluded'),notes:sum(anchor,'notesIncluded')}
  }
  async function study(c,t,task,reports){
    const {team,builds}=plan(c,t,task);
    insist(Array.isArray(reports)&&reports.length===builds.length,'Supply a count report or null for each member.');
    const aligned=[];
    for(const [i,b] of builds.entries()){
      const raw=reports[i];
      insist(raw===null||W.isSweep(raw),'Use a comparison from this assignment.');
      aligned.push(raw===null?null:await W.ownerProof(c,b,raw))
    }
    const report={schema,revision:c.revision,team,task,reports:aligned,result:evaluate(team,aligned)};
    return {...report,digest:await S.sha(json(report))}
  }
  async function verify(c,v){
    insist(v?.schema===schema&&v.revision===c.revision,'Choose a current party comparison.');
    const rebuilt=await study(c,v.team,v.task,v.reports);
    insist(json(rebuilt)===json(v),'The measurements or recommendation changed.');
    return rebuilt
  }
  function seat(c,team,task,i,report,choice){
    const b=plan(c,team,task).builds[i];
    insist(b,'Choose a seat.');
    if(!choice)return b;
    const row=report?.trials.find(r=>r.status==='packed'&&r.budget===choice.budget&&
      r.strategy===choice.strategy&&r.packetSHA256===choice.packet);
    insist(b.who===choice.who&&report.digest===choice.proof&&row,'That setting is outside this study.');
    return C.build(c,b.who,{...b,budget:choice.budget})
  }
  return {schema,goals,plan,study,verify,seat}
})(...(typeof module!=='undefined'&&module.exports?[require('./chakra-source.js'),require('./chakra-context.js'),
  require('./chakra-trials.js'),require('./chakra-workshop.js')]:[ChakraSource,ChakraContext,ChakraTrials,ChakraWorkshop]));
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraFormation;
