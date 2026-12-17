// The browser, CLI and private host all verify the same aggregate-only study.
// Pin evidence and catch drift. A local hash cannot authenticate its producer.
const ChakraHistory=(S=>{
  'use strict';
  const schema='hapa.chakra-history-set/1',limit=96*1024;
  const readers=['recent','full','16','48','96','192'],parts=['earlier','later','overall'];
  const need=v=>S.insist(v,'The study must contain the seven matching aggregate pairs for this edition.');
  const integer=n=>Number.isSafeInteger(n)&&n>=0&&n<1e9;
  const fields=(v,names)=>need(v&&typeof v==='object'&&!Array.isArray(v)&&
    S.json(Object.keys(v).sort())===S.json((Array.isArray(names)?names:names.split(' ')).slice().sort()));
  const total=v=>Object.values(v).reduce((x,t)=>x+t,0);
  const count=(v,names)=>{fields(v,names);need(Object.values(v).every(integer))};
  const date=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  // Match the owner's sorted-key JSON even for keys that look like integers.
  function sorted(v){
    if(Array.isArray(v))return '['+v.map(sorted).join(',')+']';
    if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+sorted(v[k])).join(',')+'}';
    return JSON.stringify(v)
  }
  async function verifyRow(c,s,plan,v,route){
    fields(v,'ok revision edition planSHA256 schema self gapHours selection earlier later overall sha256'+(route?'':' cohort scope'));
    const {ok,revision,edition,planSHA256,sha256,...payload}=v;
    need(ok===true&&revision===c.revision&&edition===c.edition.activity&&plan===planSHA256&&v.gapHours===24&&
      v.self===s.id&&v.schema===(route?'hapa.chakra-route-control/1':'hapa.chakra-history/1')&&
      typeof v.selection==='string'&&/^[0-9a-f]{64}$/.test(v.selection)&&await S.sha(sorted(payload))===sha256);
    if(route)return;
    const t=v.scope,h=v.cohort;
    fields(t,'total paths areaLinks humanProjectLinks replyProjectLinks namedByHuman replyOnly nonText hasPair undated interval');
    count(t.paths,'practice context inputProject replyProject');
    fields(h,'practice clocks archive queryPool eligible controls');
  }
  function coverage(s,v){
    const {paths,...t}=v.scope,{clocks,...h}=v.cohort;
    need(Object.values(t).every(integer)&&total(paths)===t.total&&paths.practice===s.inputs&&
      t.areaLinks>=paths.practice+paths.context&&t.humanProjectLinks>=t.namedByHuman&&
      t.replyProjectLinks>=t.replyOnly&&t.total>=t.namedByHuman+t.replyOnly&&t.total>=t.undated+t.interval&&
      t.total>=t.hasPair&&t.nonText<=t.total-paths.practice&&paths.inputProject<=t.namedByHuman&&paths.replyProject<=t.replyOnly);
    count(h,'practice archive queryPool eligible controls');
    need(clocks&&Object.keys(clocks).every(k=>['source','undated','interval'].includes(k)&&integer(clocks[k]))&&
      total(clocks)===h.practice&&h.practice===s.inputs&&h.archive+h.queryPool<=clocks.source&&
      h.eligible+h.controls<=h.queryPool&&v.overall.returning===Math.min(16,h.eligible)&&
      v.overall.controls===Math.min(8,h.controls))
  }
  function check(section,r){
    fields(section,'cases returning controls earliest latest candidates methods');
    const {cases:n,returning:m,controls:z,earliest:a,latest:b,candidates:d,methods}=section;
    need([n,m,z,d].every(integer)&&n===m+z&&n<=24&&10*n<=d&&
      (n?date(a)&&date(b)&&a<=b:a===null&&b===null&&d===0));
    count(r,'returning matched controls quiet excludedByOrder');
    need(r.returning===m&&r.controls===z&&r.matched<=m&&r.quiet<=z&&r.excludedByOrder<=d);
    fields(methods,readers);
    for(const k of readers){
      const x=methods[k];
      count(x,'first top3 top5 bytes lost gained quiet noMatch');
      const base=methods.full.top3;
      need(x.first<=x.top3&&x.top3<=x.top5&&x.top5<=m-x.noMatch&&x.quiet<=z&&
        x.lost<=base&&x.gained<=m-base&&x.top3===base-x.lost+x.gained);
      if(k==='full')need(!x.lost&&!x.gained&&x.bytes>=n&&x.bytes<=131072*n);
      else if(k==='recent')need(!x.bytes&&!x.noMatch&&!x.quiet);
      else need(x.bytes<=n*Number(k))
    }
  }
  const reconciles=(o,a,b,omit=[])=>{
    for(const k of Object.keys(o))if(!omit.includes(k))need(a[k]+b[k]===o[k])
  };
  async function verify(c,input){
    fields(input,'schema areas');
    need(input.schema===schema&&Array.isArray(input.areas)&&input.areas.length===c.selves.length&&
      S.bytes(JSON.stringify(input))<=limit);
    const plan=await S.sha(JSON.stringify(S.ownerPlan(c),null,2)+'\n'),ids=new Set();
    for(const [i,v] of input.areas.entries()){
      fields(v,'study route');
      const {study:t,route:r}=v,s=c.selves[i];
      await verifyRow(c,s,plan,t,false);await verifyRow(c,s,plan,r,true);
      need(t.selection===r.selection&&!ids.has(t.selection));ids.add(t.selection);
      coverage(s,t);
      for(const p of parts)check(t[p],r[p]);
      const {earlier:a,later:b,overall:o}=t;
      need(o.cases>0&&o.earliest===(a.earliest||b.earliest)&&o.latest===(b.latest||a.latest)&&
        (!a.cases||!b.cases||a.latest<b.earliest));
      reconciles(o,a,b,['earliest','latest','methods']);
      for(const k of readers)reconciles(o.methods[k],a.methods[k],b.methods[k]);
      reconciles(r.overall,r.earlier,r.later)
    }
    return structuredClone(input)
  }
  function compare(data,who='all',period='overall'){
    const list=data.areas.filter(x=>who==='all'||x.study.self===who);
    need(list.length&&parts.includes(period));
    const measures=list.map(x=>x.study[period]);
    const combine=(items,keys)=>Object.fromEntries(keys.map(k=>[k,items.reduce((n,x)=>n+x[k],0)]));
    const sum=items=>combine(items,Object.keys(items[0]));
    const anchors=measures.filter(x=>x.cases);
    const methods=Object.fromEntries(readers.map(k=>[k,sum(measures.map(x=>x.methods[k]))]));
    const preserving=readers.slice(2).find(k=>!methods[k].lost&&methods[k].bytes<methods.full.bytes&&
      methods[k].quiet>=methods.full.quiet&&methods.full.top3>0)||null;
    return {who,period,...combine(measures,['cases','returning','controls','candidates']),
      from:anchors.map(x=>x.earliest).sort()[0]||null,to:anchors.map(x=>x.latest).sort().at(-1)||null,
      routes:sum(list.map(x=>x.route[period])),methods,preserving,
      membership:sum(list.map(x=>x.study.scope.paths)),available:list.reduce((n,x)=>n+x.study.cohort.practice,0),
      dated:list.reduce((n,x)=>n+x.study.cohort.clocks.source,0)}
  }
  return {verify,compare,readers,schema,limit,sorted}
})(typeof module!=='undefined'&&module.exports?require('./chakra-source.js'):ChakraSource);
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraHistory;
