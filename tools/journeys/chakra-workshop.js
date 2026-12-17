// Portable builds contain settings and source references, never retrieved originals.
const ChakraWorkshop=((S,C,T)=>{
  'use strict';
  const {insist,bytes}=S,library='hapa.chakra-library/1',format='hapa.chakra-setup/1';
  const e=(thing,keys)=>!!thing&&typeof thing==='object'&&!Array.isArray(thing)&&Object.keys(thing).length===keys.length&&
    keys.every(k=>Object.hasOwn(thing,k));
  const labelOK=name=>typeof name==='string'&&name===name.trim()&&name.length>0&&name.length<=64&&!/[\u0000-\u001f\u007f]/.test(name);
  const clone=v=>structuredClone(v);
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
  function inspect(c,teams,ids){
    insist(Array.isArray(ids)&&ids.length&&Array.isArray(teams)&&teams.length>0,'Choose a team and a task.');
    const q=[...T.cases(c),...T.followCases(c)],known=new Map(q.map(k=>[k.id,k]));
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
    const lookup=new Map([...T.cases(c),...T.followCases(c)].map(q=>[q.id,q]));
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
  return {format,party,wrap,setup,parse,shelf,inspect,run,sweep,diagnose}
})(...(typeof module!=='undefined'&&module.exports?[require('./chakra-source.js'),require('./chakra-context.js'),
  require('./chakra-trials.js')]:[ChakraSource,ChakraContext,ChakraTrials]));
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraWorkshop;
