// A draft sees a goal, never a target list. A league sees the key only after delivery.
// Both use the same packet compiler and byte accounting as single trials.
const ChakraDraft=((S,C,T,W)=>{
  'use strict';
  const {insist}=S,format='hapa.party-search/1',index=new WeakMap(),nodes=new WeakMap();
  const sameKeys=(o,fields)=>o&&Object.keys(o).length===fields.length&&fields.every(k=>Object.hasOwn(o,k));
  function inventory(c){
    if(!index.has(c))index.set(c,[...new Map(c.selves.flatMap(s=>c.view(s.id).map(r=>[r.id,r]))).values()]);
    return index.get(c)
  }
  function shortlist(c,goal){
    insist(typeof goal==='string'&&goal.length<=1800&&goal.trim()&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(goal),
      'Describe the work in up to 1,800 characters.');
    const q=goal.trim(),two=/^which two tools /i.test(q),tools=two||/\b(?:which|what) (?:hapa )?(?:tools?|apps?|nodes?)\b/i.test(q);
    const single=tools&&/\b(?:which|what) (?:hapa )?(?:tool|app|node)\b/i.test(q);
    const keep=two?2:single?1:4;
    const byAction=!two&&!single&&!/\b(?:skill|memory|history|protocol|evidence|research|request|activity|exchange|discussion|book|example|reading|record|practice|project)s?\b/i.test(q);
    const clauses=byAction?q.split(/[,;.!\n]|\b(?:and|then|followed by|before)\b/i).map(x=>x.trim()).filter(x=>C.terms(x).length>=2).slice(0,4):[];
    // Search a common index once. A record shared between areas gets one vote.
    if((tools||clauses.length>1)&&!nodes.has(c))nodes.set(c,inventory(c).filter(r=>r.kind==='node'));
    const pool=(tools||clauses.length>1)?nodes.get(c):inventory(c),tokens=[...new Set(C.terms(q))];
    const remaining=C.search(pool,q,24,{prose:true})
      .filter(x=>x.hits.length||q.toLowerCase().includes(x.row.id.toLowerCase()));
    // Reward complementary functions. A long shared word root in the actual
    // description can add a match, but cannot be the only reason for a pick.
    for(const option of remaining){
      const words=C.terms(option.row.line);
      const extra=tokens.filter(t=>t.length>=6&&!option.hits.includes(t)&&words.some(w=>
        w.length>=6&&w.slice(0,6)===t.slice(0,6)));
      option.hits.push(...extra);
      option.score+=extra.length*6
    }
    const seen=new Set(),picked=[];
    const merit=x=>x.score*(1-.45*x.hits.filter(t=>seen.has(t)).length/Math.max(1,x.hits.length));
    if(clauses.length>1)for(const part of clauses){
      const hit=C.search(pool,part,5,{prose:true}).find(h=>h.hits.length>=2||part.toLowerCase().includes(h.row.id));
      if(!hit||picked.some(h=>h.row.id===hit.row.id))continue;
      const pos=remaining.findIndex(x=>x.row.id===hit.row.id);
      const best=pos<0?hit:remaining.splice(pos,1)[0];
      picked.push(best);
      best.hits.forEach(w=>seen.add(w))
    }
    while(remaining.length&&picked.length<keep){
      remaining.sort((a,b)=>merit(b)-merit(a)||S.compare(a.row.id,b.row.id));
      const item=remaining.shift();
      if(picked.length&&!two&&merit(item)<.4*Math.max(...picked.map(x=>x.score)))break;
      if(clauses.length>1&&picked.length&&!item.hits.some(t=>!seen.has(t)))continue;
      picked.push(item);
      item.hits.forEach(word=>seen.add(word))
    }
    return picked.map(({row,hits},i)=>({
      matchedTerms:hits,
      id:row.id,name:row.name,kind:row.kind,line:row.line,homes:[...row.homes],priority:keep-i
    }))
  }
  function field(c,limit,entries){
    insist(Number.isInteger(limit)&&limit>0&&limit<=65536,'Choose up to 64 KiB per lineup for this comparison. Individual trials support larger limits.');
    insist(Array.isArray(entries)&&entries.length<=100,'Supply at most 100 builds and parties.');
    const saved=entries.map(entry=>W.setup(c,entry)),teams=[],seen=new Map();
    function insert(members,i){
      const team=T.party(c,members,limit),key=S.json(team.members);
      if(!seen.has(key)){
        seen.set(key,teams.length);
        teams.push({id:teams.length,team,base:i===undefined,entries:[]})
      }
      if(i!==undefined)teams[seen.get(key)].entries.push(i)
    }
    const base=c.selves.map(s=>C.build(c,s.id,{budget:limit}));
    for(const a of base){
      insert([a]);
      for(const b of base)if(a!==b){
        insert([a,b]);
        for(const d of base)if(d!==a&&d!==b)insert([a,b,d])
      }
    }
    saved.forEach((r,i)=>insert(r.kind==='team'?r.value.members:[r.value],i));
    return {saved,teams}
  }
  const order=(a,b)=>Number(!!a.refused)-Number(!!b.refused)||a.refused-b.refused||
    b.completeSupport-a.completeSupport||b.matched-a.matched||a.size-b.size||a.bytes-b.bytes||a.id-b.id;
  const suggested=(a,b)=>Number(!!a.refused)-Number(!!b.refused)||b.weight-a.weight||
    b.matched-a.matched||a.size-b.size||a.bytes-b.bytes||a.id-b.id;
  function request(c,mode,value,budget=8192,entries=[]){
    insist(['draft','league'].includes(mode),'Choose draft or league.');
    return {schema:format,revision:c.revision,mode,budget,value,entries}
  }
  function* evaluate(c,raw){
    insist(sameKeys(raw,['schema','revision','mode','value','budget','entries'])&&raw.schema===format&&
      raw.revision===c.revision&&['draft','league'].includes(raw.mode),'Use the party search from this edition.');
    const {value,budget,mode}=raw,draft=mode==='draft';
    const {teams,saved}=field(c,budget,raw.entries),lineups=teams.map(x=>x.team);
    let questions,hints=[],checked;
    if(draft){
      hints=shortlist(c,value);
      questions=hints.length?[{q:value.trim()}]:[];
      checked=value.trim()
    }else{
      insist(Array.isArray(value)&&value.length>0&&value.length<=64,'Choose 1 to 64 questions.');
      checked=W.inspect(c,lineups.slice(0,1),value).questions;
      const all=new Map(T.all(c).map(q=>[q.id,q]));
      questions=checked.map(x=>typeof x==='string'?all.get(x):x);
      insist(new Set(questions.map(q=>q.id)).size===questions.length,'Choose distinct questions.')
    }
    const input=request(c,mode,checked,budget,saved);
    const unmatched=draft?[...new Set((checked.match(/[\p{L}\p{N}]+/gu)||[])
      .filter(term=>C.terms(term).some(word=>!hints.some(h=>h.matchedTerms.includes(word)))))]:[];
    const rank=teams.map(({id,team,entries,base})=>({
      id,entries,who:team.members.map(m=>m.who),size:team.members.length,base,
      completed:0,refused:0,completeSupport:0,matched:0,required:0,overlap:null,bytes:null,handoffBytes:null,
      ...(draft?{weight:0,sources:[]}:{misses:[],holds:[]})
    }));
    if(!questions.length)rank.length=0;
    for(const [j,q] of questions.entries()){
      let n=0;
      for(const result of T.heat(c,lineups,q.q)){
        const row=rank[n++];
        row.required+=draft?hints.length:q.need.length;
        if(result.status!=='ran'){
          row.refused++;
          if(!draft)row.holds.push(j)
        }else{
          row.completed++;
          row.bytes=(row.bytes??0)+result.bytes;
          row.handoffBytes=(row.handoffBytes??0)+result.handoffBytes;
          row.overlap=(row.overlap??0)+result.overlap;
          if(draft){
            for(const [i,h] of hints.entries()){
              const source=result.members.find(m=>m.supplied.includes(h.id));
              if(source){row.weight+=h.priority;row.sources.push({i,via:source.who});row.matched++}
            }
            if(row.matched===hints.length)row.completeSupport++
          }else{
            const graded=T.grade(result,q);
            row.matched+=graded.found.length;
            if(graded.passed)row.completeSupport++;
            else row.misses.push(j)
          }
        }
        if(n%32===0)yield null
      }
      yield {done:j+1,total:questions.length}
    }
    rank.sort(draft?suggested:order);
    return {input,kind:draft?'suggested-records':'evidence-delivery',unit:'UTF-8 bytes',hints,unmatched,rank,
      pick:draft?(rank.find(t=>t.matched>0)?.id??null):(rank.find(t=>!t.refused&&t.matched>0)?.id??null)}
  }
  function run(c,input){
    const iter=evaluate(c,input);
    let v;do{v=iter.next()}while(!v.done);
    return v.value
  }
  function materialize(c,input,ids){
    insist(input?.schema===format&&input.revision===c.revision&&Array.isArray(ids)&&
      ids.length>0&&ids.length<=2&&new Set(ids).size===ids.length,'Choose one or two different lineups in this edition.');
    const {teams}=field(c,input.budget,input.entries);
    return ids.map(i=>{
      insist(Number.isSafeInteger(i)&&teams[i],'Unknown lineup.');
      return structuredClone(teams[i].team)
    })
  }
  const trial=(c,input,ids)=>{
    insist(input.mode==='league','Mark the evidence before making a graded trial.');
    return W.inspect(c,materialize(c,input,ids),input.value)
  };
  return {format,shortlist,request,evaluate,run,materialize,trial}
})(...(typeof module!=='undefined'&&module.exports?[require('./chakra-source.js'),require('./chakra-context.js'),
  require('./chakra-trials.js'),require('./chakra-workshop.js')]:[ChakraSource,ChakraContext,ChakraTrials,ChakraWorkshop]));
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraDraft;
