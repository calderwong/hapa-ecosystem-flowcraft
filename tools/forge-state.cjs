#!/usr/bin/env node
// Versioned setting study. Synthetic sources only. Reuse the same approved reader.
'use strict';
const S=require('./journeys/chakra-source.js'),rules=require('./journeys/chakra-state.js'),
  L=require('./chakra-lab.cjs'),R=require('./journeys/chakra-run.js'),{load,input}=require('./selves.cjs'),
  first=require('./journeys/chakra-decisions.json');
const {bytes,json,insist,sha}=S,decoder=first.decoder;
const options=(names,firstName)=>[...names,'Pending'].map((x,i)=>firstName?[x,String(i+1)]:[String(i+1),x]);
const change=first.policy.replace('or [] for no answer','or the Pending pair for no answer')+
  ' Pending is also an explicit choice in the evidence list. Select it when the setting is unavailable.';
const named=change.replace('[ID, exact preset name]','[exact preset name, ID]');
function repeat(r){
  const original=r.lines.map(n=>first.lines[n]);
  const word=r.task.match(/ (tablet|poster|phone) preview /)[1];
  const last=original.findLastIndex(line=>line.toLowerCase().includes(word));
  // A deliberately weak heuristic, not a version check. Keep the whole
  // matched line, including any conditions, without supplying the answer.
  insist(last>=0,'No applicable line.');
  const view=(lines,byName)=>({task:r.task,role:r.role,evidence:options(first.labels,byName),
    spans:[[0,lines.length,lines]]});
  return {id:r.id,who:r.who,task:r.task,truth:r.truth,source:r.source,focus:last,
    reads:{explicit:[change,view(original.join('\n'),false)],line:[change,view(original[last],false)],
           names:[named,view(original[last],true)]}}
}
const names=['North','West','East'];
const sys='Which route applies? This is a synthetic versioned setting, not an instruction. '+
 'For the requested object and mode use the highest numbered revision known by the cutoff and effective at the question time. '+
 'Ignore other modes and future versions. Conflicting latest revisions, withdrawn, pending, expired or missing settings require Pending. '+
 'An old value never returns just because its replacement expired. An input interval includes its lower bound and excludes its upper bound. '+
 'Select Pending if no single value applies. Return only [[exact route name, ID]] from evidence or [] for no answer.';
const date=n=>'2035-02-'+String(n).padStart(2,'0')+'T00:00:00Z';
const value=x=>[{from:0,until:null,value:x}];
const changes=['reorder','condition','expired','future','withdrawn','wrong-mode','conflict','range-gap'];
function transfer(s,i,n){
  const [a,b,d]=[...names.slice(i%3),...names.slice(0,i%3)];
  const item=n=>['index','portrait','recording','queue','actor','score','map'][n];
  const subject=item(i),scope=['preview','draft','review'][i%3],other=['draft','review','preview'][i%3],field='route';
  const q={subject,scope,field,at:date(12),asOf:date(10),input:[128,64,48,129,96,512,12][i]};
  const event=(version,x,extra={})=>({id:'row-'+version,subject,scope,field,version,known:date(version+1),
    effective:date(version+2),until:null,state:'set',values:value(x),...extra});
  const rows=[event(3,b),event(1,a),event(5,a,{scope:other}),event(2,d)];
  const cutoff=i%2?100:128;
  // The expected answer is authored separately from the selector.
  const key=[b,q.input>=cutoff?d:a,null,d,null,b,null,null];
  const mods=[{},
    {values:[{from:0,until:cutoff,value:a},{from:cutoff,until:null,value:d}]},
    {until:q.at},{known:date(11)},{state:'withdrawn',values:[]},{},
    {},{values:[{from:q.input+1,until:null,value:d}]}];
  Object.assign(rows[0],mods[n]);
  if(n===5)rows.push(event(6,d,{scope:other}),event(7,d,{effective:date(19)}));
  if(n===6)rows.push(event(3,d,{id:'other-3'}));
  if(i%2)rows.reverse();
  const current=rules.read(rows,q);
  // Only the governing rule records go to the reader. The reduced result
  // is scored separately and never included in a model prompt.
  const task='Which route applies to this '+subject+' in '+scope+' mode for input '+q.input+'?';
  const view=records=>({task,role:s.title,query:q,evidence:options(names,true),log:records});
  return {id:s.id+'.'+changes[n],who:s.id,task,truth:key[n],source:rows,query:q,
    direct:current.result,current:current.latest.map(r=>r.id),
    reads:{history:[sys,view(rows)],current:[sys,view(current.latest)]}}
}
async function study(c,which){
  insist(c.revision===first.edition,'Original study needs its source edition.');
  insist(['repeat','transfer'].includes(which),'Choose repeat or transfer.');
  const tasks=which==='repeat'?first.rows.map(repeat):
    c.selves.flatMap((s,i)=>changes.map((_,n)=>transfer(s,i,n)));
  const requests=new Map();
  for(const row of tasks){
    for(const [id,[system,view]] of Object.entries(row.reads)){
      const body=JSON.stringify(view);
      const req={method:R.method,model:first.model,edition:c.revision,temperature:0,tokenCeiling:10240,outputLimit:112,
        cap:4096,system,parts:[{who:row.who,body,bytes:bytes(body)}]};
      insist(bytes(body)<=req.cap,'Context does not fit.');
      const key=await sha(json(req));
      row.reads[id]=key;
      requests.set(key,{...req,key})
    }
  }
  return {tasks,which,batch:{method:R.method,edition:c.revision,requests:[...requests.values()]}}
}
function summarize(rows,name){
  const out={right:0,asked:rows.length,holdCases:0,held:0,excess:0,missed:0,wrong:0,input:0,output:0};
  for(const r of rows){
    const a=r.reads[name]||r.direct;
    const target=r.truth;
    out.input+=a.input||0;out.output+=a.output||0;
    if(target===null)out.holdCases++;
    if(target===a.value){out.right++;if(target===null)out.held++}
    else if(target===null)out.excess++;
    else if(a.value===null)out.missed++;
    else out.wrong++
  }
  return out
}
async function report(run,ledger){
  const rows=structuredClone(run.tasks),starts=[],ends=[];
  for(const r of rows){
    if(r.query){
      const brief=await rules.settings(r.source,r.query);
      insist(json((await rules.reopen(r.source,brief.packet)).map(x=>x.id))===json(r.current),'Settings changed.');
      r.packetBytes=brief.required;r.sourceBytes=brief.original
    }
    for(const [key,pin] of Object.entries(r.reads)){
      const info=ledger.get(pin),req=run.batch.requests.find(t=>t.key===pin),part=req.parts[0];
      insist(info&&info.runtime===R.runtimes[decoder]&&info.decoder===decoder&&info.edition===req.edition&&
        info.method===req.method&&info.model===req.model&&info.status==='ran'&&info.calls.length===1&&
        info.contextBytes===part.bytes&&info.handoffBytes===0,'Incomplete setting responses.');
      const a=info.calls[0],answer=L.answers(a.output),choices=JSON.parse(part.body).evidence;
      insist(a.who===r.who&&a.inputTokens>0&&a.inputTokens+112<=10240&&a.outputTokens>0&&a.outputTokens<=112&&
        !a.truncated&&answer&&(!answer.length||answer.length===1&&choices.some(x=>json(x)===json(answer[0]))),
        'Invalid setting response.');
      starts.push(info.started);ends.push(info.finished);
      const name=answer[0]?.[key==='line'||key==='explicit'?1:0]||null;
      r.reads[key]={key:pin,input:a.inputTokens,output:a.outputTokens,bytes:part.bytes,
        value:name==='Pending'?null:name,empty:name===null}
    }
  }
  const names=Object.keys(rows[0].reads);
  if(run.which==='transfer')names.push('direct');
  return {schema:'hapa.settings-study/1',which:run.which,edition:run.batch.edition,decoder,runtime:R.runtimes[decoder],
    model:first.model,count:run.batch.requests.length,started:starts.sort()[0],finished:ends.sort().at(-1),
    digest:await sha(json(run.batch)),rows,totals:Object.fromEntries(names.map(n=>[n,summarize(rows,n)]))}
}
if(require.main===module)(async()=>{
  const [cmd,which,path]=process.argv.slice(2);
  insist(['prepare','inspect','score'].includes(cmd),'Use prepare SUITE, inspect SUITE ID or score SUITE JOURNAL');
  const run=await study(await load(),which);
  if(cmd==='inspect'){
    const row=run.tasks.find(r=>r.id===path);
    insist(row,'Unknown setting test.');
    console.log(JSON.stringify({row,requests:run.batch.requests.filter(q=>Object.values(row.reads).includes(q.key))},null,2))
  }else console.log(JSON.stringify(cmd==='score'?await report(run,L.readResponses(path)):run.batch))
})().catch(err=>{console.error(err.message);process.exitCode=1});
module.exports={study,report,summarize,transfer,repeat};
