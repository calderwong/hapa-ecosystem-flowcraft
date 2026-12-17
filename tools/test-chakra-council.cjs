'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {load}=require('./selves.cjs'),R=require('./journeys/chakra-run.js'),
  S=require('./journeys/chakra-source.js'),K=require('./forge-council.cjs');
const c=load(),a=['A','node:a'],b=['B','node:b'],d=['D','node:d'];
const exact=(got,need)=>S.json([...new Set(got)].sort())===S.json(need.slice().sort());
test('different participants are required to support distinct selections',()=>{
  for(const [sources,chosen,want] of [
    [[[a,b],[]],[a,b],false],[[[a],[a]],[a,a],false],[[[a,b],[b]],[b,a],true],
    [[[],[a],[b]],[a,b],true],[[[a],[b]],[d,a],false],[[[a,b],[d]],[],true],[[[a],[b]],[a],false]
  ])assert.equal(R.independent(sources,chosen),want)
});
test('frozen blinded inputs and independent controls have no graded targets',async()=>{
  const v=await c,plan=await K.prepare(v);
  assert.equal(plan.batch.requests.length,94);
  assert.equal(plan.batch.requests.reduce((n,x)=>n+x.parts.length,0),182);
  const bytes=JSON.stringify(plan.batch)+'\n';
  assert.equal(await S.sha(bytes),'259f0af618f8ac64cc0b7cf68bbb5ee5cd02b2db3bcafebd8a03156b756b341c');
  for(const req of plan.batch.requests)for(const part of req.parts){
    assert.ok(!part.body.includes('"need":')&&!part.body.includes('teammate_reports'));
  }
});
test('reconstruct both leader answers and every grouped result from the actual selections',async()=>{
  const v=await c,{questions,report}=await require('./selves.cjs').run(['council']);
  assert.equal(report.edition,v.revision);
  const known=new Map(questions.map(q=>[q.task.id,q.task.need])),summary={};
  const keys=new Set();
  for(const r of report.rows){
    const need=known.get(r.task),k=r.group+'-'+r.budget;
    assert.ok(need&&!keys.has(r.key));keys.add(r.key);
    const grp=summary[k]??={n:0,available:0,reached:0,lead:0,combined:0,joint:0,declined:0,wrong:0,input:0,outputA:0,outputB:0};
    grp.n++;grp.available+=r.available;grp.reached+=r.received;grp.lead+=exact(r.lead,need);
    grp.combined+=exact([...r.lead,...r.support.flat()],need);grp.joint+=exact(r.joint,need);
    grp.wrong+=r.joint.length>0&&!exact(r.joint,need);grp.declined+=!r.joint.length;
    grp.input+=r.input;grp.outputA+=r.output[0];grp.outputB+=r.output[1];
    if(r.order.length===2)assert.ok(!r.joint.length||r.joint.length===2&&r.support.flat().some(id=>r.joint.includes(id)));
    if(r.group==='solo')assert.deepEqual(r.joint,r.lead);
    if(r.group==='empty')assert.deepEqual(r.joint,[]);
    if(['wrong','empty'].includes(r.group))assert.equal(r.available,false)
  }
  assert.equal(keys.size,94);assert.deepEqual(summary,report.grouped);
  assert.equal(report.replays.length,3);
  for(const example of report.replays){
    const [regular,joint]=example.reports;
    const x=await R.verify(v,example.spec,regular),y=await R.verify(v,example.spec,joint);
    assert.equal(y.decoder,'paired-origin/1');
    for(const [i,side] of y.sides.entries()){
      const r=report.rows.find(t=>t.key===side.rows[0].key);
      assert.deepEqual(r.joint,side.rows[0].slots.at(-1).selected);
      assert.deepEqual(r.lead,x.sides[i].rows[0].slots.at(-1).selected);
    }
    const {digest,...changed}=structuredClone(joint);
    changed.runs[0].calls.at(-1).chosen=[0];
    await assert.rejects(R.verify(v,example.spec,{...changed,digest:await S.sha(S.json(changed))}))
  }
});
