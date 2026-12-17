// A single bounded series for both the headless worker and the offline reader.
// Keep the user's original trial as the reference, including each member's ceiling.
const ChakraSweep=((S,T,W,R)=>{
  'use strict';
  const schema='hapa.chakra-sweep/1',{insist,json,bytes,sha}=S;
  const cacheLimit=256;
  function resize(c,spec,cap){
    return W.inspect(c,spec.teams.map(t=>T.party(c,t.members,cap)),spec.questions)
  }
  function bounds(spec,limits){
    const base=spec.teams[0].budget;
    insist(Array.isArray(limits)&&limits.length>=2&&limits.length<=8&&limits.every(n=>Number.isSafeInteger(n)&&n>0)&&
      new Set(limits).size===limits.length&&limits.includes(base),'Include the original limit and one to seven other distinct positive limits.');
    return limits.slice().sort((a,b)=>a-b)
  }
  function defaults(spec){
    const base=spec.teams[0].budget;
    return [...new Set([1024,1536,2048,3072,4096,6144,8192].filter(n=>n<base).concat([base]))].slice(-5)
  }
  async function prepare(c,input,limits,decoder='evidence-menu/1',focus='open'){
    const {spec,questions}=R.check(c,input),caps=bounds(spec,limits),anchor=spec.teams[0].budget;
    const cells=[],unique=new Map();
    insist(spec.teams.length*questions.length*caps.length<=cacheLimit,'Split this comparison into fewer questions or limits.');
    for(const cap of caps){
      const trial=resize(c,spec,cap);
      let reason;
      for(const team of trial.teams){
        for(const q of questions){
          const fail=T.allocate(c,team,q.q).find(t=>t.status!=='packed');
          if(fail){reason=fail.reason;break}
        }
        if(reason)break
      }
      if(reason){
        insist(cap!==anchor,'The original setup does not fit. Raise the original limit or reduce equipment first.');
        cells.push({cap,reason});
        continue
      }
      const plan=await R.prepare(c,trial,decoder,focus);
      for(const job of plan.batch.requests)unique.set(job.key,job);
      cells.push({cap,trial})
    }
    const batch={method:R.method,edition:c.revision,requests:[...unique.values()]};
    insist(bytes(json(batch))<=3900000,'Reduce the number of limits or tasks in this series.');
    return {cells,anchor,caps,questions,spec,trial:await R.keyOf(spec),decoder,focus,batch}
  }
  function compare(cells,anchor,n,combine){
    const hit=r=>combine?(r.combined??r.lead):r.lead;
    const raw=cell=>cell.observed.sides[n].rows;
    const base=raw(cells.find(x=>x.cap===anchor)),reference=base.filter(hit).length;
    const byCap=cells.map(cell=>{
      if(!cell.observed)return {cap:cell.cap,reason:cell.reason};
      const rows=raw(cell),summary=cell.observed.sides[n].summary;
      insist(rows.length===base.length&&rows.every((r,i)=>r.id===base[i].id),'Results cover different tasks.');
      const lost=rows.filter((r,i)=>hit(base[i])&&!hit(r)).map(r=>r.id);
      const gained=rows.filter((r,i)=>!hit(base[i])&&hit(r)).map(r=>r.id);
      return {cap:cell.cap,right:rows.filter(hit).length,lost,gained,input:summary.input,output:summary.output,
        ms:summary.milliseconds,transfer:summary.handoff,bytes:summary.bytes,invalid:rows.filter(r=>r.invalid||r.unsupported).length}
    });
    // No credit for an empty baseline or malformed answers. No averaging
    // away an individual regression. A minimum refers only to tested limits.
    const viable=byCap.filter(r=>!r.reason&&!r.invalid&&r.right>0&&!r.lost.length);
    const solve=viable.filter(r=>r.right===base.length);
    const cheapest=list=>list.slice().sort((a,b)=>a.input-b.input||a.output-b.output||a.cap-b.cap)[0]?.cap??null;
    return {anchor,reference,total:base.length,byCap,complete:cheapest(solve),
      smallest:solve.length?Math.min(...solve.map(x=>x.cap)):null,
      preserves:reference?cheapest(viable.filter(x=>x.cap<=anchor)):null}
  }
  async function seal(c,spec,ledger,answers,decoder,focus,limits){
    const plan=await prepare(c,spec,limits,decoder,focus),reports=[];
    for(const cell of plan.cells)reports.push(cell.reason?null:await R.seal(c,cell.trial,ledger,answers,decoder,focus));
    const raw={schema,trial:plan.trial,decoder:plan.decoder,focus:plan.focus,limits:plan.caps,reports};
    insist(bytes(json(raw))<504*1024,'Reduce the size of this comparison.');
    return {...raw,digest:await sha(json(raw))}
  }
  async function verify(c,spec,receipt){
    insist(receipt?.schema===schema&&Array.isArray(receipt.reports)&&Array.isArray(receipt.limits)&&
      Object.keys(receipt).sort().join(' ')==='decoder digest focus limits reports schema trial'&&
      receipt.limits.length===receipt.reports.length&&bytes(json(receipt))<=512*1024,'Incomplete measured series.');
    const {digest,...raw}=receipt;
    insist(await sha(json(raw))===digest&&await R.keyOf(spec)===receipt.trial,'Different settings, source edition or modified series.');
    const plan=await prepare(c,spec,receipt.limits,receipt.decoder,receipt.focus);
    insist(json(plan.caps)===json(receipt.limits),'Changed order of limits.');
    const seen=new Map(),cells=[];
    let calls=0;
    for(const [i,cell] of plan.cells.entries()){
      const out=receipt.reports[i];
      if(cell.reason){
        insist(out===null,'A refused configuration has an unexpected result.');
        cells.push(cell);
        continue
      }
      insist(out&&out.focus===receipt.focus&&out.decoder===receipt.decoder,'Missing or different reader in the series.');
      const observed=await R.verify(c,cell.trial,out);
      for(const run of out.runs){
        const proof=json(run);
        if(seen.has(run.key))insist(seen.get(run.key)===proof,'One request has conflicting receipts.');
        else{seen.set(run.key,proof);calls+=run.calls.length}
      }
      cells.push({...cell,observed})
    }
    insist(seen.size===plan.batch.requests.length,'Incomplete series.');
    return {schema,trial:plan.trial,digest,decoder:plan.decoder,focus:plan.focus,anchor:plan.anchor,
      requests:seen.size,calls,cells,sides:spec.teams.map((t,n)=>({
        lead:compare(cells,plan.anchor,n,false),combined:t.members.length>1?compare(cells,plan.anchor,n,true):null}))}
  }
  return {schema,resize,defaults,prepare,verify,seal,compare}
})(...(typeof module!=='undefined'&&module.exports?[require('./chakra-source.js'),require('./chakra-trials.js'),
  require('./chakra-workshop.js'),require('./chakra-run.js')]:[ChakraSource,ChakraTrials,ChakraWorkshop,ChakraRun]));
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraSweep;
