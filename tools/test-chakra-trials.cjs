'use strict';
const {test,before}=require('node:test'),assert=require('node:assert/strict');
const {load}=require('./selves.cjs'),C=require('./journeys/chakra-context.js'),T=require('./journeys/chakra-trials.js');
let c,qs;
before(async()=>{c=await load();qs=T.cases(c)});
const party=(ids,budget=12288,mode='fold')=>T.party(c,ids.map(k=>C.build(c,k,{mode,budget})),budget);
test('Practice tasks, distinct reserve cases and synthetic decisions have separate denominators',()=>{
  assert.equal(new Set(qs.map(q=>q.id)).size,35);
  for(const key of ['practice','transfer','reserve','skills','relay'])assert.equal(qs.filter(q=>q.split===key).length,7);
  const p=T.policyTests();assert.equal(p.length,12);assert.ok(p.every(x=>x.pass))
});
test('Gold data cannot change what a specialist sees',()=>{
  const q=qs[0],a=party(['soul']);
  const p=T.run(c,[a],[q]).sides[0].rows[0],v=T.run(c,[a],[{...q,need:['node:roomlet']}]).sides[0].rows[0];
  assert.deepEqual(p.delivered,v.delivered);assert.equal(p.bytes,v.bytes);
  assert.ok(p.passed&&!v.passed)
});
test('A missing or refused case makes a comparison incomplete',()=>{
  const q=qs.slice(0,3),small=party(['soul'],300),r=T.run(c,[small,small],q);
  assert.equal(r.comparison.incomplete,3);assert.equal(r.comparison.byteDelta,null);
  assert.equal(r.sides[0].summary.bytes,null);assert.equal(r.sides[0].summary.completed,0);
  assert.throws(()=>T.compareRows(r.sides[0].rows,r.sides[0].rows.slice(1)));
  assert.throws(()=>T.run(c,[party(['soul']),small],q));
  assert.throws(()=>T.run(c,[{...small,revision:'old'}],q))
});
test('Order alternates and swapping sides reverses the paired result',()=>{
  const first=party(['soul']),other=party(['world']);
  const list=qs.filter(q=>q.split==='practice'&&['soul','mind','world'].includes(q.home));
  const a=T.run(c,[first,other],list),b=T.run(c,[other,first],list);
  assert.equal(a.comparison.wins,b.comparison.losses);assert.equal(a.comparison.wins,1);
  assert.deepEqual(a.sides[0].rows.map(r=>r.position),[1,2,1]);
  assert.equal(a.comparison.byteDelta,-b.comparison.byteDelta);
  assert.equal(a.kind,'evidence-delivery')
});
test('Only delivered records score. Duplicate membership is rejected. Both handoff copies cost bytes.',()=>{
  const pair=party(['soul','execution']);
  assert.throws(()=>party(['soul','soul']));
  const q=qs.find(x=>x.id==='relay.remember');
  const r=T.run(c,[pair,party(['soul'])],[q]),row=r.sides[0].rows[0];
  assert.ok(row.passed);assert.equal(r.comparison.wins,1);
  assert.ok(row.handoffBytes>0);assert.equal(row.bytes,row.members.reduce((n,m)=>n+m.initial+m.extra,0)+row.handoffBytes);
  assert.ok(row.bytes<=pair.budget);assert.ok(row.members[1].contribution.includes('node:harness'));
  const notes=row.members[1].supplied.map(k=>C.wireRow(c.view('execution').find(x=>x.id===k),true));
  assert.equal(row.handoffBytes,2*Buffer.byteLength(JSON.stringify({from:'execution',to:'soul',revision:c.revision,records:notes})));
  const missing=T.grade({...row,delivered:[]},q);assert.ok(!missing.passed)
});
test('Whole-record full control, no-evidence control and direct measurements remain separate',()=>{
  const q=qs[0],max=C.maxBytes;
  const r=T.run(c,[party(['soul'],max,'full'),party(['soul'],max,'bare')],[q]);
  assert.equal(r.sides[0].summary.completeSupport,1);assert.equal(r.sides[1].summary.completeSupport,0);
  assert.equal(r.comparison.outcome,'left');assert.ok(r.comparison.byteDelta>0)
});
test('Disjoint custom questions require explicit evidence IDs',()=>{
  assert.throws(()=>T.run(c,[party(['mind'])],[{id:'q',q:'Missing',need:['node:unknown']}]));
  assert.throws(()=>T.run(c,[party(['world'])],[qs[0],qs[0]]))
});
