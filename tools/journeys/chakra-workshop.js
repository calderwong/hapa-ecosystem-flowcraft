// Portable builds contain settings and source references, never retrieved originals.
const ChakraWorkshop=((S,C,T)=>{
  'use strict';
  const {insist,bytes}=S,library='hapa.chakra-library/1',format='hapa.chakra-setup/1';
  const e=(thing,keys)=>!!thing&&typeof thing==='object'&&!Array.isArray(thing)&&Object.keys(thing).length===keys.length&&
    keys.every(k=>Object.hasOwn(thing,k));
  const labelOK=name=>typeof name==='string'&&name===name.trim()&&name.length>0&&name.length<=64&&!/[\u0000-\u001f\u007f]/.test(name);
  const clone=v=>structuredClone(v);
  function lookup(c,who,id){
    const s=c.selves.find(x=>x.id===who),r=s&&c.view(who).find(x=>x.id===id);
    insist(r,'This record is outside the chosen Self.');
    const result={namespace:s.namespace,revision:c.revision,record:id};
    if(r.kind==='project'){
      insist(who===r.primary,'Open this project with its primary Self.');
      const project=r.id.slice('project:'.length);
      const linked=c.resolve({who,id,atRevision:c.revision}).records.find(p=>p.doc==='Skill-Activity.json'&&p.pointer==='/projects/'+project);
      insist(linked&&[linked.value.inputs,linked.value.responseOnly].every(n=>Number.isSafeInteger(n)&&n>=0),'Missing owner counts.');
      return {...result,project,inputs:linked.value.inputs,responses:linked.value.responseOnly}
    }
    insist((r.kind==='skill'||r.kind==='activity')&&r.turn,'This record has no current activity filter.');
    return {...result,selection:r.turn}
  }
  function filters(c,who){
    insist(c.selves.some(x=>x.id===who),'Choose a Self.');
    return c.view(who).filter(x=>x.turn||x.primary===who).map(x=>lookup(c,who,x.id))
  }
  function party(c,t){
    insist(e(t,['schema','revision','members','budget'])&&t.schema==='hapa.chakra-party/1'&&t.revision===c.revision,
      'This party needs its original source edition.');
    return T.party(c,t.members,t.budget)
  }
  function setup(c,src){
    insist(e(src,['schema','revision','kind','name','value'])&&src.schema===format&&src.revision===c.revision&&
      ['build','team'].includes(src.kind)&&labelOK(src.name),'Use a build or team from this edition.');
    const item=src.kind==='team'?party(c,src.value):C.validate(c,src.value);
    insist(src.kind==='team'||item.name===src.name,'Build name differs from its label.');
    return {schema:format,revision:c.revision,kind:src.kind,name:src.name,value:item}
  }
  const wrap=(c,value,name=value.name)=>setup(c,{schema:format,revision:c.revision,
    kind:value.schema===C.schema?'build':'team',name,value});
  function parse(c,raw){
    insist(typeof raw==='string'&&bytes(raw)<=128*1024,'Open a recipe file under 128 KiB.');
    let v;
    try{v=JSON.parse(raw)}catch{throw Error('The file needs to contain JSON.')}
    if(v?.schema===C.schema)return wrap(c,v);
    if(v?.schema==='hapa.chakra-party/1')return wrap(c,v,'Imported party');
    return setup(c,v)
  }
  function book(c,raw){
    if(raw===null)return {schema:library,revision:c.revision,next:1,items:[]};
    insist(typeof raw==='string'&&bytes(raw)<=512*1024,'The saved library is too large to load safely.');
    const db=JSON.parse(raw);
    insist(e(db,['schema','revision','next','items'])&&db.schema===library&&db.revision===c.revision&&
      Number.isSafeInteger(db.next)&&db.next>0&&Array.isArray(db.items)&&db.items.length<=80,'Unexpected saved library.');
    let last=0;
    for(const row of db.items){
      insist(e(row,['id','entry'])&&Number.isSafeInteger(row.id)&&row.id>last&&row.id<db.next,'Invalid saved version.');
      row.entry=setup(c,row.entry);last=row.id
    }
    return db
  }
  function shelf(c,storage){
    const key='hapa/forge/1/'+c.revision;
    let raw=null,db,local=true,reason='';
    try{raw=storage.getItem(key);db=book(c,raw)}
    catch{
      local=false;db=book(c,null);
      reason='Saved builds could not be opened. This tab keeps new builds in memory. Export to keep them.'
    }
    function commit(newState){
      const next=JSON.stringify(newState);
      insist(bytes(next)<=512*1024,'Library full. Export a build and remove it before making another.');
      if(local){
        let current;
        try{current=storage.getItem(key)}catch{current=undefined}
        insist(raw===current,'The library changed in another tab. Export your work before reloading.');
        try{
          storage.setItem(key,next);
          insist(storage.getItem(key)===next,'Save was not readable.');
          raw=next
        }catch{local=false;reason='Storage is full or unavailable. Export your changes before closing this tab.'}
      }
      db=newState
    }
    function save(entry){
      const value=setup(c,entry);
      const existing=db.items.find(x=>S.json(x.entry)===S.json(value));
      if(existing)return {id:existing.id,existing:true};
      insist(db.items.length<80,'80 versions saved. Export and remove a version to free a slot.');
      const id=db.next;
      commit({...db,next:id+1,items:[...db.items,{id,entry:value}]});
      return {id,existing:false}
    }
    function get(id){
      const row=db.items.find(r=>r.id===id);
      insist(row,'This saved version is unavailable.');
      return clone(row.entry)
    }
    function remove(id){
      get(id);
      commit({...db,items:db.items.filter(x=>x.id!==id)})
    }
    return {get,save,remove,items:()=>clone(db.items).reverse(),info:()=>({local,reason,count:db.items.length})}
  }
  // Prepare a combined packet on the operator's machine. Everything here remains
  // inert. Only the owner can authenticate, find a turn or open its original.
  // A full title is an explicit project lookup only in its owning area.
  // Partial names, aliases and mentions in prose remain search terms.
  function directProject(c,who,task){
    const key=s=>s.normalize('NFKC').toLowerCase().trim();
    const value=key(task);
    const matches=c.view(who).filter(x=>x.kind==='project'&&x.primary===who&&
      (key(x.name)===value||x.id===value));
    return matches.length===1?matches[0].id.slice(8):null
  }
  function request(c,build,q,version=2){
    const b=C.validate(c,build),s=S.choose(c,b.who),task=q||b.mission;
    insist(['fold','rank','retrieve','recent','facts'].includes(b.mode),'For owner recall, choose a strategy with room for evidence.');
    insist(b.budget<=128*1024,'Owner recall has a 128 KiB packet limit.');
    const smallest=C.pack(c,{...b,budget:1},task).floorBytes;
    const local=Math.max(smallest,Math.floor(b.budget*.4));
    insist(local+800<=b.budget,'Increase the budget to hold both the assignment and an original.');
    const part=C.pack(c,{...b,budget:local},task);
    insist(part.status==='packed','Could not fit the required public evidence.');
    const rows=c.view(b.who),pins=[...b.skills,...b.pins].map(id=>rows.find(x=>x.id===id));
    const projects=new Set(),lookups=new Set(),terms=new Set();
    for(const r of pins){
      if(r.turn)lookups.add(r.turn);
      // An association in another Chakra cannot grant access to its corpus.
      if(r.kind==='project'&&r.primary===b.who)projects.add(r.id.slice(8));
      else if(r.kind==='node'){
        for(const p of rows)if(p.kind==='project'&&p.primary===b.who&&p.terms.split(' ')[1]===r.id.slice(5))projects.add(p.id.slice(8))
      }
      terms.add(r.name.slice(0,120))
    }
    insist([1,2].includes(version),'Choose a known search version.');
    const target=version===2?directProject(c,b.who,task):null;
    return {schema:'hapa.chakra-owner-request/'+version,revision:c.revision,who:b.who,avatar:s.avatar,mode:b.mode,budget:b.budget,
      ...(version===2?{target}:{}),projects:target?[target]:[...projects],lookups:[...lookups],terms:[...terms],
      front:JSON.parse(part.wire),second:part.followup?JSON.parse(part.followup):null}
  }
  function ownerPlan(c,build,version=2){
    const b=C.validate(c,build),current=request(c,b,undefined,version);
    const caps=[...new Set([3072,4096,6144,8192,12288,16384,32768,65536,131072,b.budget])].sort((a,b)=>a-b);
    const plans=caps.map(budget=>{
      if(budget===b.budget)return {budget,request:current};
      try{return {budget,request:request(c,{...b,budget},undefined,version)}}
      catch(err){
        if(err.message!=='Increase the budget to hold both the assignment and an original.')throw err;
        return {budget,request:null}
      }
    });
    return {schema:'hapa.chakra-owner-budgets/1',who:b.who,anchor:b.budget,plans}
  }
  const policyNames={standard:'Standard',balance:'Balanced',protect:'Originals first'};
  const number=(v,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
  const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
  const instant=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+00:00$/.test(v)&&Number.isFinite(Date.parse(v));
  function checkCounts(row,proof){
    insist(number(proof.fullInputBytes)&&proof.fullInputBytes>0&&number(row.quotedInputBytes,proof.fullInputBytes)&&
      row.quotedInputBytes>0&&row.quotedInputBytes<=row.bytes&&number(proof.cueSentences)&&
      number(row.retainedCues,proof.cueSentences)&&number(row.addedQuotes,row.retainedCues)&&
      number(row.returned,proof.verified)&&row.returned>0&&number(row.wholeInputs,row.returned)&&
      number(row.responsesIncluded,row.returned)&&number(row.notesIncluded,row.returned)&&
      (row.wholeInputs<proof.verified||(row.retainedCues===proof.cueSentences&&
        row.quotedInputBytes===proof.fullInputBytes&&row.addedQuotes===0)),'Inconsistent quotation counts.')
  }
  const isSweep=v=>v?.schema==='hapa.chakra-recall-sweep/1';
  // Preserve the original digest and wire format. Tag an earlier verified
  // report only in memory, so it cannot be silently replayed as today's ranker.
  const earlier=new WeakSet(),legacy=v=>earlier.has(v);
  function checkedCopy(v,first){
    const out=clone(v);
    if(first)earlier.add(out);
    return out
  }
  async function proofSeries(c,b,v){
    let cmd=ownerPlan(c,b);
    const first=await S.sha(JSON.stringify(cmd))!==v.recipeSHA256;
    if(first)cmd=ownerPlan(c,b,1);
    const {digest,...plain}=v;
    insist(e(v,['schema','self','revision','edition','budget','mode','verified','limit','replies','notes','recipeSHA256',
      'selectionSHA256','fullInputBytes','cueSentences','trials','at','buildSHA256','digest'])
      &&Array.isArray(v.trials)&&v.trials.length===cmd.plans.length*3&&typeof v.replies==='boolean'&&typeof v.notes==='boolean'&&
      number(v.limit,12)&&number(v.verified,v.limit)&&v.verified>0&&number(v.fullInputBytes)&&v.fullInputBytes>0&&
      number(v.cueSentences)&&instant(v.at)&&hex(v.selectionSHA256)&&digest===await S.sha(S.json(plain)),
      'Incomplete or changed comparison. Import the count report only.');
    insist(v.self===b.who&&v.revision===c.revision&&v.edition===c.edition.activity&&v.budget===b.budget&&v.mode===b.mode&&
      v.buildSHA256===await S.sha(S.json(b))&&v.recipeSHA256===await S.sha(JSON.stringify(cmd)),
      'Open the exact saved version and source edition used for this comparison.');
    const common=['budget','status','strategy'];
    for(const [i,row] of v.trials.entries()){
      const plan=cmd.plans[Math.floor(i/3)];
      insist(row?.budget===plan.budget&&row.strategy===Object.keys(policyNames)[i%3],'Missing or reordered settings.');
      if(row.status!=='packed'){
        insist(e(row,common)&&row.status===(plan.request?'no_original_fits':'map_does_not_fit'),'Unknown held state.');
        continue
      }
      insist(plan.request&&e(row,[...common,'bytes','beforeEvidenceBytes','returned','wholeInputs','quotedInputBytes',
        'retainedCues','addedQuotes','responsesIncluded','notesIncluded','packetSHA256','selectionSHA256'])&&
        hex(row.packetSHA256)&&hex(row.selectionSHA256)&&number(row.bytes,plan.budget)&&
        number(row.beforeEvidenceBytes,row.bytes-row.quotedInputBytes)&&
        row.beforeEvidenceBytes>=bytes(JSON.stringify(plan.request.front))&&
        (v.notes||!row.notesIncluded)&&(v.replies||!row.responsesIncluded)&&
        (row.returned===v.verified)===(row.selectionSHA256===v.selectionSHA256),'Inconsistent selection or cost.');
      checkCounts(row,v);
      if(row.strategy==='standard')insist(!row.addedQuotes,'Unexpected standard excerpts.');
      if(row.strategy==='balance'){
        const first=v.trials[i-1];
        insist(first.status==='packed'&&first.selectionSHA256===row.selectionSHA256&&first.returned===row.returned&&
          first.responsesIncluded===row.responsesIncluded&&first.notesIncluded===row.notesIncluded&&
          first.wholeInputs<=row.wholeInputs&&first.quotedInputBytes<=row.quotedInputBytes&&
          first.retainedCues<=row.retainedCues,'Balanced result lost earlier evidence.')
      }
    }
    return checkedCopy(v,first)
  }
  function smallest(v,criterion){
    insist(isSweep(v)&&['links','cues','whole'].includes(criterion),'Choose an owner comparison and a preservation goal.');
    const base=v.trials.find(t=>t.strategy==='standard'&&t.budget===v.budget);
    if(base?.status!=='packed')return null;
    const rows=v.trials.filter(t=>t.status==='packed'&&t.returned===v.verified&&
      t.responsesIncluded>=base.responsesIncluded&&t.notesIncluded>=base.notesIncluded&&
      (criterion==='links'||(criterion==='whole'?t.wholeInputs===v.verified:t.retainedCues===v.cueSentences)));
    return rows.sort((a,b)=>a.budget-b.budget||a.bytes-b.bytes)[0]||null
  }
  async function ownerProof(c,build,v){
    const b=C.validate(c,build),enhanced=v?.schema==='hapa.chakra-recall-proof/2';
    if(isSweep(v))return proofSeries(c,b,v);
    let cmd=request(c,b);
    const first=await S.sha(JSON.stringify(cmd))!==v?.recipeSHA256;
    if(first)cmd=request(c,b,undefined,1);
    const expected=[
      'self','revision','edition','budget','bytes','returned','verified','wholeInputs','responsesIncluded','notesIncluded',
      'reopened','recipeSHA256','packetSHA256','mode','selectedFilters','equippedFilters','selectedInputProjects',
      'selectedReplyOnlyProjects','equippedProjects','distinctConversations','at','schema','buildSHA256','digest'];
    if(enhanced)expected.push('strategy','fullInputBytes','quotedInputBytes','cueSentences','retainedCues','addedQuotes');
    insist(e(v,expected)&&(enhanced||v.schema==='hapa.chakra-recall-proof/1')&&
      e(v.reopened,['human','response','interpretation',...(enhanced&&v.addedQuotes?['cautions']:[])]),
      'Choose the summary from --prove --report. Keep original conversations outside this workshop.');
    const {digest,...plain}=v;
    insist(digest===await S.sha(S.json(plain))&&typeof v.packetSHA256==='string'&&/^[a-f0-9]{64}$/.test(v.packetSHA256)&&
      typeof v.at==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+00:00$/.test(v.at)&&Number.isFinite(Date.parse(v.at)),
      'This summary has changed or is incomplete.');
    insist(v.self===b.who&&v.revision===c.revision&&v.edition===c.edition.activity&&v.budget===b.budget&&v.mode===b.mode&&
      await S.sha(S.json(b))===v.buildSHA256&&await S.sha(JSON.stringify(cmd))===v.recipeSHA256,
      'Open the exact saved version and source edition used for this lookup.');
    for(const k of ['returned','verified','wholeInputs','responsesIncluded','notesIncluded','selectedFilters','equippedFilters',
      'selectedInputProjects','selectedReplyOnlyProjects','equippedProjects','distinctConversations','bytes']){
      insist(Number.isSafeInteger(v[k])&&v[k]>=0,'Unexpected count.')
    }
    insist(v.verified<=12&&v.verified>=v.returned&&v.returned>=v.distinctConversations&&v.distinctConversations>0&&
      v.wholeInputs<=v.returned&&v.responsesIncluded<=v.returned&&v.notesIncluded<=v.returned&&
      v.equippedFilters===cmd.lookups.length&&v.selectedFilters<=v.equippedFilters&&v.equippedProjects===cmd.projects.length&&
      v.selectedInputProjects+v.selectedReplyOnlyProjects<=v.equippedProjects&&v.bytes>bytes(JSON.stringify(cmd.front))&&
      v.bytes<=b.budget&&v.reopened.human===v.returned&&v.reopened.response===v.responsesIncluded&&
      v.reopened.interpretation===v.notesIncluded,'Inconsistent owner evidence.');
    if(enhanced){
      insist(['protect','balance'].includes(v.strategy)&&(v.reopened.cautions??0)===v.addedQuotes,'Additional quote check failed.');
      checkCounts(v,v)
    }
    return checkedCopy(v,first)
  }
  function inspect(c,teams,ids){
    insist(Array.isArray(ids)&&ids.length&&Array.isArray(teams)&&teams.length>0,'Choose a team and a task.');
    const q=T.all(c),known=new Map(q.map(k=>[k.id,k]));
    const questions=ids.map(id=>{
      if(typeof id==='string'){
        insist(known.has(id),'Choose a task in this edition.');
        return known.get(id).id
      }
      insist(e(id,['id','split','q','need'])&&id.split==='custom'&&/^custom\.[a-z0-9-]{1,42}$/.test(id.id)&&
        typeof id.q==='string'&&id.q.length<=1800&&id.q.trim()!==''&&Array.isArray(id.need)&&id.need.length>0&&
        id.need.length<=7&&new Set(id.need).size===id.need.length&&id.need.every(k=>typeof k==='string'&&
        c.selves.some(s=>c.view(s.id).some(r=>r.id===k))),'Choose distinct evidence for this question.');
      return {...id,q:id.q.trim(),need:[...id.need]}
    });
    return {revision:c.revision,teams:teams.map(x=>party(c,x)),questions}
  }
  function run(c,spec){
    insist(spec?.revision===c.revision,'Trial needs the current source.');
    const v=inspect(c,spec.teams,spec.questions);
    const lookup=new Map(T.all(c).map(q=>[q.id,q]));
    return T.run(c,v.teams,v.questions.map(q=>typeof q==='string'?lookup.get(q):q))
  }
  // Only score whether required evidence makes it to the lead. No model runs here.
  function sweep(c,spec,limits){
    insist(spec?.revision===c.revision&&spec.teams?.length===1&&Array.isArray(limits)&&limits.length>0&&
      limits.length<=24&&new Set(limits).size===limits.length,'Provide one team and up to 24 distinct budgets.');
    const input=inspect(c,spec.teams,spec.questions);
    const results=limits.map(cap=>{
      const team=T.party(c,input.teams[0].members.map(b=>({...b,budget:cap})),cap);
      const side=run(c,{...input,teams:[team]}).sides[0];
      return {cap,...side.summary,misses:side.rows.filter(row=>!row.passed).map(row=>row.id)}
    }).sort((a,b)=>a.cap-b.cap);
    return {revision:c.revision,kind:'evidence-delivery',results,
      smallest:results.find(r=>r.cases===r.completeSupport)?.cap??null}
  }
  // Explain from the immutable trial trace after scoring. Never use the key in retrieval.
  function diagnose(c,side,index){
    const r=side.rows[index];
    insist(side.team.revision===c.revision&&r,'Choose a trial in this edition.');
    return r.required.map(id=>{
      const homes=c.selves.filter(s=>c.view(s.id).some(x=>x.id===id)).map(s=>s.id);
      const possible=r.members.filter(m=>homes.includes(m.who));
      const source=r.members.find(m=>m.supplied.includes(id));
      const withheld=possible.find(m=>m.selected.includes(id)||m.expanded.includes(id));
      const owns=possible.filter(m=>side.team.members.find(b=>b.who===m.who).mode!=='bare');
      const reason=r.status!=='ran'?'held':source?(source===r.members[0]?'lead':'handoff'):
        !possible.length?'scope':!owns.length?'bare':withheld?'transfer':'selection';
      return {id,reason,homes,via:source?.who||withheld?.who||owns[0]?.who||possible[0]?.who||null}
    })
  }
  return {format,lookup,filters,party,wrap,setup,parse,shelf,inspect,run,sweep,diagnose,request,directProject,legacy,ownerProof,ownerPlan,policyNames,isSweep,smallest}
})(...(typeof module!=='undefined'&&module.exports?[require('./chakra-source.js'),require('./chakra-context.js'),
  require('./chakra-trials.js')]:[ChakraSource,ChakraContext,ChakraTrials]));
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraWorkshop;
