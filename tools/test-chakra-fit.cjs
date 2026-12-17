'use strict';
const {test,before}=require('node:test'),assert=require('node:assert/strict');
const {load}=require('./selves.cjs'),S=require('./journeys/chakra-source.js'),C=require('./journeys/chakra-context.js'),
  T=require('./journeys/chakra-trials.js'),W=require('./journeys/chakra-workshop.js'),F=require('./journeys/chakra-fit.js'),
  {prepare,grade}=require('./forge-facts.cjs');
let c,a,b;
before(async()=>{c=await load();a=F.cases(c);b=F.cases(c,'next')});

test('two fixed disjoint sets cover all areas. Source counts include direct and response-only evidence',async()=>{
  const digest=await S.sha(S.json({source:c.revision,known:a,next:b}));
  assert.equal(digest,'08256dd6951724119c366104bb7bcd21e61f26fe67d7edaf7081858ab35bd9bd');
  assert.equal(new Set([...a,...b].map(v=>v.source)).size,42);
  for(const list of [a,b])for(const s of c.selves){
    const group=list.filter(q=>q.who===s.id);
    assert.deepEqual(group.map(q=>q.kind),['project','skill','activity']);
    for(const q of group){
      const check=F.table(c,q);
      assert.ok(check.at(-1).pass);
      assert.equal(check.at(-1).used<=1536,true);
      assert.equal(check[0].pass,q.kind!=='project')
    }
  }
  const all=F.cases(c,'all');
  assert.equal(all.length,c.coverage.counts.skill+c.coverage.counts.activity+c.coverage.counts.project);
  assert.equal(new Set(all.map(x=>x.source)).size,all.length)
});
test('a category word inside the project name does not change the requested measure',()=>{
  const all=F.cases(c,'all');
  for(const source of ['project:1477824438','project:1477976275']){
    const q=all.find(x=>x.source===source);
    const p=F.check(c,q,C.build(c,q.who,{mode:'facts',budget:1536}));
    assert.ok(p.pass)
  }
});
test('exact attribution survives an equipped build and a handoff without silently adding permission',()=>{
  const q=a.find(x=>x.source==='project:hapa-npc'),ref=F.reference(c,q);
  assert.deepEqual(ref.expected,[0,10]);
  const skill=c.view('self').find(r=>r.kind==='skill').id;
  const build=C.build(c,'self',{mode:'facts',skills:[skill],pins:[ref.id],budget:8192});
  const p=C.pack(c,build,q.q);
  assert.ok(F.inspect(p,ref).pass);
  assert.deepEqual(p.ids,[skill,ref.id]);
  assert.ok(W.request(c,build,q.q).front.evidence.some(row=>row[2]?.includes('10 matches only in responses')));
  const other=C.build(c,'soul',{mode:'bare'}),duo=T.party(c,[other,build],12288);
  assert.ok(T.outcome(c,duo,q.q).delivered.includes(ref.id));
  assert.equal(C.pack(c,{...build,budget:p.floorBytes-1},q.q).status,'refused');
  assert.equal(C.pack(c,{...build,budget:p.floorBytes},q.q).bytes,p.floorBytes);
  assert.throws(()=>F.tune(c,q,other),/specialist/)
});
test('counts need the correct source, record name, role, value and qualifier. Missing is not zero',()=>{
  const q=a[0],ref=F.reference(c,q),p=C.pack(c,C.build(c,q.who,{mode:'facts'}),q.q);
  function observe(text,id=ref.id,name=ref.name){
    return F.inspect({...p,wire:JSON.stringify({evidence:[[id,name,text]]})},ref)
  }
  assert.equal(observe('Named in requests').status,'description');
  assert.equal(observe('0 human inputs named this project. 0 matches only in responses.').status,'conflict');
  assert.equal(observe('Numbers',ref.id,'Some other name').pass,false);
  assert.equal(observe('Other','node:example').status,'absent');
  assert.equal(F.inspect({status:'refused'},ref).status,'budget');
  const unknown={resolve:()=>({row:{kind:'project'},records:[{doc:ref.doc,value:{inputs:null,responseOnly:0}}]})};
  assert.throws(()=>F.reference(unknown,q),/unknown/);
  const short=C.pack(c,C.build(c,q.who,{mode:'fold',budget:1536}),q.q);
  const output=JSON.stringify([ref.id,...ref.expected]);
  assert.equal(grade(q,ref,short,{output}).status,'unsupported');
  assert.equal(grade(q,ref,p,{output}).status,'correct');
  assert.equal(grade(q,ref,p,{output,truncated:true}).status,'format');
  assert.equal(grade(q,ref,p,{output:JSON.stringify([ref.id,...ref.expected.slice().reverse()])}).status,'values');
  assert.equal(grade(q,ref,p,{output:'[]'}).status,'withheld')
});
test('the reader never sees a classification key, answer, or benchmark label',async()=>{
  const {batch}=await prepare(c,'initial');
  assert.equal(batch.requests.length,84);
  for(const request of batch.requests){
    assert.deepEqual(Object.keys(request.parts[0]),['who','body','bytes']);
    const card=JSON.parse(request.parts[0].body);
    assert.equal(card.recall.revision,c.revision);
    assert.ok(a.some(t=>t.q===card.task));
    for(const k of ['expected','source','split','answer','score'])assert.equal(Object.hasOwn(card,k),false)
  }
});
test('budget sweep replays its winner and refusal, without changing the working copy',()=>{
  const q=b[0],cfg=C.build(c,q.who);
  const t=F.tune(c,q,cfg,[200,1024,1536,4096]),x=t.best;
  assert.equal(x.pass,true);
  assert.equal(F.check(c,q,{...cfg,mode:x.mode,budget:x.budget}).used,x.used);
  assert.equal(Math.min(...t.rows.filter(x=>x.pass).map(x=>x.used)),x.used);
  assert.equal(F.tune(c,q,cfg,[200]).best,null);
  assert.equal(cfg.mode,'fold');
  assert.throws(()=>F.tune(c,q,cfg,[0]),/budget/)
});

test('same blinded model requests, different readers, original and held task totals',async()=>{
  const record=require('./journeys/chakra-facts.json');
  assert.equal(record.edition,c.revision);
  for(const key of ['initial','next']){
    const pair=record[key],fresh=await prepare(c,key);
    assert.equal(pair.free.batch,pair.numbers.batch);
    assert.equal(pair.free.batch,await S.sha(S.json(fresh.batch)));
    for(const [j,t] of pair.free.rows.entries()){
      const u=pair.numbers.rows[j];assert.equal(t.key,u.key);
      assert.equal(t.input,u.input);
      assert.equal(t.evidence,u.evidence);
      const q=fresh.schedule[j];
      assert.equal(t.key,q.key);
      assert.equal(t.used,q.p.bytes);
      assert.equal(F.inspect(q.p,F.reference(c,q.q)).status,t.evidence);
      if(t.status==='correct'||u.status==='correct')assert.equal(t.evidence,'supported')
    }
    for(const value of Object.values(pair))for(const summary of value.totals){
      const rows=value.rows.filter(x=>x.name===summary.name);
      assert.equal(summary.n,21);
      assert.equal(summary.correct,rows.filter(x=>x.status==='correct').length);
      assert.equal(summary.format,rows.filter(x=>x.status==='format').length);
      assert.equal(summary.input,rows.reduce((n,v)=>n+v.input,0));
      assert.equal(summary.source,rows.filter(x=>x.evidence==='supported').length)
    }
  }
});
