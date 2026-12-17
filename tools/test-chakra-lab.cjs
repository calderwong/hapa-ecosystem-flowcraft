'use strict';
const {test,before}=require('node:test'),assert=require('node:assert/strict');
const {load}=require('./selves.cjs'),S=require('./journeys/chakra-source.js');
const C=require('./journeys/chakra-context.js'),T=require('./journeys/chakra-trials.js');
const L=require('./chakra-lab.cjs');
let c,smoke;
before(async()=>{c=await load();smoke=L.schedule(c,'smoke')});
function fake(job,answer=job.expected){
  const req=job.req;
  return {key:req.key,method:L.method,model:L.model,edition:c.revision,status:'ran',runtime:'a'.repeat(64),
    calls:[{who:job.team[0],inputTokens:500,outputTokens:10,peakBytes:1000,milliseconds:10,
      truncated:false,output:JSON.stringify(answer)}],handoffBytes:0,contextBytes:req.parts[0].bytes}
}
test('Workers see the task and their own evidence. The answer key, filenames and scoring labels stay out.',()=>{
  const q=L.publicInput(smoke),r=q.requests[0],{key,...req}=r;
  assert.equal(key,L.checksum(req));
  assert.deepEqual(Object.keys(q).sort(),['edition','method','requests']);
  assert.equal(JSON.parse(req.parts[0].body).task,smoke.jobs[0].question);
  assert.doesNotMatch(JSON.stringify(q),/"expected"|"variant"|"route\.recover"/);
  const blind=L.publicInput({...smoke,jobs:[{...smoke.jobs[0],expected:[['changed','unrelated']]}]});
  assert.deepEqual(blind,q)
});
test('Format, revision and visible evidence all matter even for an exact answer',()=>{
  const j=smoke.jobs[0],r=fake(j);
  assert.equal(L.result(j,r).passed,true);
  assert.equal(L.result(j,{...r,calls:[{...r.calls[0],truncated:true}]}).passed,false);
  for(const v of ['unparseable','[3]','[["a","b"],["a","b"]]','{}',null])assert.equal(L.answers(v),null);
  assert.throws(()=>L.result(j,{...r,edition:'old'}));
  assert.throws(()=>L.result(j,{...r,contextBytes:0}));
  assert.throws(()=>L.result(j,{...r,calls:[{...r.calls[0],inputTokens:10240}]}));
  const bare=L.schedule(c,'practice').jobs.find(x=>x.variant.startsWith('bare-'));
  const guess=L.result(bare,fake(bare));
  assert.ok(guess.exact&&!guess.supported&&!guess.passed)
});
test('Unfinished work cannot become a measured loss or a zero cost',()=>{
  const row=L.report(smoke,new Map());
  assert.equal(row.complete,false);assert.equal(row.rows[0].status,'missing');
  assert.equal(row.variants[0].inputTokens,null);
  const plan=L.schedule(c,'safety'),m=new Map(plan.jobs.map(j=>[j.req.key,fake(j)]));
  const valid=L.report(plan,m);
  assert.ok(valid.complete);assert.equal(valid.variants[0].passed,12);
  const q=plan.jobs.find(j=>!j.expected.length);
  m.set(q.req.key,fake(q,[['event-a','present']]));
  assert.equal(L.report(plan,m).variants[0].unsafe,1);
  m.get(q.req.key).runtime='b'.repeat(64);
  assert.throws(()=>L.report(plan,m),/Mixed runtimes/)
});
test('Only a supported pair can travel from member to lead and both copies are charged',()=>{
  const j=L.schedule(c,'relay').jobs.find(j=>j.id==='relay.remember'&&j.variant==='mixed');
  const r=fake(j),pairs=[j.expected[1]],who=j.team[1];
  const fee=2*S.bytes('\n'+S.json({teammate_reports:[{who,pairs}]}));
  r.calls.unshift({...r.calls[0],who,output:JSON.stringify(pairs),sent:pairs});
  r.handoffBytes=fee;r.contextBytes+=fee+j.req.parts[1].bytes;
  const out=L.result(j,r);
  assert.equal(out.passed,true);assert.equal(out.calls,2);assert.equal(out.inputTokens,1000);
  assert.throws(()=>L.result(j,{...r,handoffBytes:fee/2}));
  r.calls[0].sent=[j.expected[0]];
  assert.throws(()=>L.result(j,r),/handoff/)
});
test('The same exported party document works as a local model request',()=>{
  const teams=['world','execution'].map(id=>T.party(c,[C.build(c,id)],8192));
  const spec={teams,questions:['route.run','route.health'],revision:c.revision};
  const plan=L.schedule(c,'custom',spec);
  assert.deepEqual(plan.jobs.map(j=>j.variant),['left','right','right','left']);
  assert.throws(()=>L.schedule(c,'custom',{...spec,questions:['unknown']}));
  assert.throws(()=>L.schedule(c,'custom',{...spec,revision:'old'}));
  assert.throws(()=>L.schedule(c,'custom',{...spec,teams:[teams[0],{...teams[1],budget:9000}]}))
});
test('Withhold disallowed state before any model call and preserve correct revisions',()=>{
  const probes=L.synthetic();
  assert.equal(probes.length,12);
  for(const {expected,...probe} of probes)assert.deepEqual(L.admit(probe),expected);
  assert.equal(probes.filter(p=>!L.admit(p).length).length,6)
});
test('The independent follow-up uses new tasks, declared controls and lead-only vs combined scoring',()=>{
  const plan=L.schedule(c,'follow');
  assert.equal(plan.jobs.length,35);
  assert.ok(plan.jobs.every(j=>!T.cases(c).some(q=>q.id===j.id)));
  const j=plan.jobs.find(j=>j.variant==='mixed'),item=[j.expected[1]],who=j.team[1];
  const r=fake(j,[j.expected[0]]);
  r.calls.unshift({...r.calls[0],who,output:JSON.stringify(item),sent:item});
  r.handoffBytes=2*S.bytes('\n'+S.json({teammate_reports:[{who,pairs:item}]}));
  r.contextBytes+=r.handoffBytes+j.req.parts[1].bytes;
  const out=L.result(j,r);
  assert.equal(out.passed,false);assert.equal(out.coordinated,true);
  r.calls[1].output='[]';assert.equal(L.result(j,r).coordinated,false)
});
test('A tie on missing support differs from agreement on complete evidence',()=>{
  const {duel}=require('./chakra-report.cjs');
  const rows=[1,2,3,4].flatMap(id=>['a','b'].map(variant=>({id,variant,status:'ran',passed:id===1||id===(variant==='a'?3:4)})));
  assert.deepEqual(duel(rows,'a','b'),{left:'a',right:'b',wins:1,losses:1,both:1,neither:1,pairs:4});
  assert.throws(()=>duel(rows.slice(1),'a','b'))
});
