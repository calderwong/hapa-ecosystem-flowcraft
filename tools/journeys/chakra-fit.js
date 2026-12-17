// Evaluate the values that survive in an actual serialized context. The
// grading side reads the original aggregate using the source reference.
const ChakraFit=((S,C,T,Q)=>{
  'use strict';
  const {bytes,insist,json}=S;
  const cases=Q.questions;
  const treatments=[
    {name:'fold',mode:'fold',limit:1536},
    {name:'rank',mode:'rank',limit:1536},
    {name:'large',mode:'rank',limit:4096},
    {name:'facts',mode:'facts',limit:1536}
  ];
  const counts=values=>Array.isArray(values)&&values.length===2&&values.every(v=>Number.isSafeInteger(v)&&v>=0);
  function reference(c,item){
    const src=c.resolve({who:item.who,id:item.source,atRevision:c.revision});
    const page=src.records.find(p=>p.doc==='Skill-Activity.json');
    insist(page&&item.kind===src.row.kind&&Object.hasOwn(Q.labels,item.kind),'Use a current fact source.');
    const v=page.value;
    const expected=item.kind==='skill'?[v.inputs,v.conversations]:item.kind==='activity'?[v.roles?.q,v.roles?.d]:[v.inputs,v.responseOnly];
    insist(counts(expected),'The requested values are unknown in this edition.');
    return {id:item.source,name:src.row.name,labels:Q.labels[item.kind],expected,doc:page.doc,pointer:page.pointer,route:src.row.route}
  }
  const patterns={
    skill:/^(\d+) tagged inputs across (\d+) conversations\./,
    activity:/^\d+ tagged human inputs\. Asked (\d+), demonstrated (\d+), reported \d+\./,
    project:/^(\d+) human inputs named this project\. (\d+) matches only in responses\./
  };
  function inspect(packet,ref){
    if(packet.status!=='packed')return {status:'budget',present:false,pass:false,line:null};
    const seen=T.evidence(packet).filter(row=>row[0]===ref.id);
    if(!seen.length)return {status:'absent',present:false,pass:false,line:null};
    let line=null;
    for(const row of seen){
      if(row[1]!==ref.name)return {status:'conflict',present:true,pass:false,line:null};
      for(const v of row.slice(2,4)){
        if(typeof v!=='string')continue;
        const found=v.match(patterns[ref.id.split(':')[0]]);
        if(!found)continue;
        if(!ref.expected.every((x,i)=>x===Number(found[i+1])))return {status:'conflict',pass:false,present:true,line:v};
        line=v
      }
    }
    return {status:line?'supported':'description',present:true,pass:!!line,line:line||seen[0][2]}
  }
  const reason={budget:'Required instructions do not fit',absent:'Record left out',description:'Counts left out',conflict:'Source conflict',supported:'Both counts present'};
  function check(c,item,b,ref=reference(c,item)){
    insist(b.who===item.who,'This benchmark needs the matching specialist.');
    const packed=C.pack(c,b,item.q);
    const observation=inspect(packed,ref);
    return {id:item.id,...observation,mode:b.mode,budget:b.budget,used:packed.bytes??null,
      required:packed.required??null,records:packed.ids?.length??null,full:packed.fullBytes}
  }
  function table(c,item){
    const ref=reference(c,item);
    return treatments.map(t=>({name:t.name,...check(c,item,C.build(c,item.who,{budget:t.limit,mode:t.mode}),ref)}))
  }
  // All positions describe observed packet costs, not an abstract optimum.
  // Evaluate the actual config, including its pins. Split out refusals.
  function tune(c,item,build,limits=[960,1024,1152,1280,1536,2048,3072,4096,8192]){
    insist(Array.isArray(limits)&&limits.length>=1&&limits.length<=20,'Choose one to twenty byte limits.');
    const b=C.validate(c,build),ref=reference(c,item);
    insist(b.who===item.who,'Choose the corresponding specialist.');
    const rows=[];
    for(const mode of new Set(['fold','rank','facts',b.mode])){
      for(const budget of [...new Set(limits)].sort((a,b)=>a-b)){
        const value=check(c,item,{...b,budget,mode},ref);
        rows.push(value)
      }
    }
    const best=rows.filter(x=>x.pass).sort((a,b)=>a.used-b.used||a.budget-b.budget)[0]||null;
    return {revision:c.revision,b,item,ref,rows,best}
  }
  function roll(entries){
    const n=entries.length,ran=entries.filter(r=>r.used!==null),supported=ran.filter(r=>r.pass);
    const sum=(selector)=>ran.length?ran.reduce((n,r)=>n+selector(r),0):null;
    return {n,ran:ran.length,present:ran.filter(r=>r.present).length,pass:supported.length,bytes:sum(r=>r.used),
      reasons:Object.fromEntries(Object.keys(reason).map(k=>[k,entries.filter(x=>x.status===k).length]))}
  }
  function inventory(c,split='all'){
    const list=cases(c,split);
    const items=list.map(item=>({item,table:table(c,item)}));
    const group=kind=>treatments.map((t,i)=>({name:t.name,...roll(items.filter(x=>!kind||x.item.kind===kind).map(x=>x.table[i]))}));
    return {schema:'hapa.chakra-fact-coverage/1',revision:c.revision,split,unique:new Set(list.map(x=>x.source)).size,
      totals:group(),byKind:Object.fromEntries(Object.keys(Q.names).map(k=>[k,group(k)])),
      misses:items.flatMap(({item,table})=>table.filter(t=>!t.pass).map(t=>[item.id,t.name,t.status]))}
  }
  return {cases,reference,reason,inspect,check,tune,table,treatments,inventory,roll,counts,labels:Q.labels,names:Q.names}
})(...(typeof module!=='undefined'&&module.exports?[require('./chakra-source.js'),require('./chakra-context.js'),
  require('./chakra-trials.js'),require('./chakra-questions.js')]:[ChakraSource,ChakraContext,ChakraTrials,ChakraQuestions]));
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraFit;
