'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {load}=require('./selves.cjs'),S=require('./journeys/chakra-source.js'),C=require('./journeys/chakra-context.js'),
  R=require('./journeys/chakra-run.js'),G=require('./journeys/chakra-sweep.js'),T=require('./journeys/chakra-trials.js');
const examples=require('./journeys/chakra-runs.json'),ready=load();
const read=p=>p.body.split('\n').flatMap(line=>{
  const x=JSON.parse(line);return C.unfold([...(x.evidence||x.records),...(x.context||[])])
});
const mask=x=>x[0].startsWith('node:')?x:[x[1],x[0],...x.slice(2)];
test('restrict choices by type while keeping all context and preserving the exact cost of reordering',async()=>{
  const c=await ready;
  for(const i of [0,4]){
    const t=examples[i].spec,plain=await R.prepare(c,t,'evidence-menu/1','tools');
    const ids=await R.prepare(c,t,'evidence-menu/1','nodes'),names=await R.prepare(c,t,'evidence-menu/1','names');
    for(const [n,req] of ids.batch.requests.entries())for(const [m,x] of req.parts.entries()){
      const y=names.batch.requests[n].parts[m],o=plain.batch.requests[n].parts[m];
      assert.deepEqual(read(x).map(S.json).sort(),read(o).map(S.json).sort());
      const alternatives=y.body.split('\n').flatMap(s=>JSON.parse(s).evidence||JSON.parse(s).records);
      assert.ok(alternatives.every(t=>t[1].startsWith('node:')));
      const fromNames=y.body.split('\n').flatMap(s=>{
        const v=JSON.parse(s);return [...(v.evidence||v.records).map(mask),...C.unfold(v.context||[])]
      });
      assert.equal(y.bytes,x.bytes);
      assert.deepEqual(fromNames,read(x));
      assert.ok(!y.body.includes('"need":'))
    }
  }
  await assert.rejects(R.prepare(c,examples[4].spec,'free','nodes'));
  await assert.rejects(R.prepare(c,examples[3].spec,'evidence-menu/1','names'));
});
test('a tied answer count is a regression if a different answer went missing',()=>{
  const row=(cap,flags,input,invalid=false)=>({cap,observed:{sides:[{summary:{input,output:16},rows:flags.map((lead,id)=>({id,lead,invalid}))}]}});
  const opts=[{cap:2,reason:'held'},row(320,[false,true],8),row(420,[true,true],30),row(512,[true,false],12),
    row(600,[true,true],19),row(900,[true,true],11,true),row(1024,[true,false],40)];
  const cmp=G.compare(opts,1024,0,false);
  assert.equal(cmp.preserves,512);
  assert.deepEqual(cmp.byCap[1].lost,[0]);
  assert.deepEqual(cmp.byCap[1].gained,[1]);
  assert.equal(cmp.complete,600);
  assert.equal(cmp.smallest,420);
  const zero=G.compare([row(1,[false],1),row(2,[false],40)],2,0,false);
  assert.equal(zero.preserves,null);assert.equal(zero.complete,null);
});
test('non-viable settings never become zero scores and member ceilings do not increase',async()=>{
  const c=await ready,spec=examples[4].spec;
  const p=await G.prepare(c,spec,[4096,512,2048,8192]);
  assert.equal(p.cells[0].trial,undefined);assert.ok(p.cells[0].reason);
  assert.equal(p.cells.at(-1).trial.teams[0].members[0].budget,4096);
  assert.equal(p.cells.at(-1).trial.teams[0].budget,8192);
  for(const l of [[4],[12,5],[1,4096,4096],[-1,4096],[NaN,4096]])await assert.rejects(G.prepare(c,spec,l))
})

test('the two recorded series regrade against the exact edition, settings and distinct requests',async()=>{
  const c=await ready,samples=require('./journeys/chakra-sweeps.json');
  for(const [i,{spec,sweep}] of samples.entries()){
    const r=await G.verify(c,spec,sweep),ok=r.sides.map(x=>x.combined||x.lead);
    assert.equal(r.cells.length,7);assert.ok(r.cells[0].reason);assert.equal(r.calls,i?72:18);
    assert.deepEqual(ok.map(x=>x.smallest),i?[3584,8192]:[1280]);
    assert.deepEqual(ok.map(x=>x.complete),i?[3584,8192]:[1280]);
    if(i){
      assert.ok(r.sides.every(x=>x.lead.preserves===null));
      assert.equal(ok[1].byCap[2].lost.length,2)
    }
    const stale=structuredClone(spec);stale.teams[0].members[0].name='Someone else';
    await assert.rejects(G.verify(c,stale,sweep));
    const {digest,...fake}=structuredClone(sweep);
    fake.reports[1].runs[0].calls[0].inputTokens++;
    await assert.rejects(G.verify(c,spec,{...fake,digest:await S.sha(S.json(fake))}),/report was altered/);
    fake.reports[0]=sweep.reports[1];
    await assert.rejects(G.verify(c,spec,{...fake,digest:await S.sha(S.json(fake))}),/refused configuration/);
    await assert.rejects(G.verify(c,spec,{...sweep,summary:{score:9}}))
  }
});
test('the real tool study reuses no earlier target and each reported answer, cost and summary matches the task',async()=>{
  const c=await ready,study=await require('./selves.cjs').run(['tool-study']);
  const p=await require('./forge-answers.cjs').prepare(c);
  assert.equal(study.current,true);
  const {questions,report}=study;
  assert.equal(questions.length,12);assert.equal(report.calls,180);
  assert.equal(report.rows.length,108);assert.equal(p.batch.requests.length,108);
  const items=new Map(questions.map(x=>[x.task.id,x]));
  const keys=new Map(p.batch.requests.map(r=>[r.key,r]));
  const totals={};
  for(const row of report.rows){
    const req=keys.get(row.key);
    assert.ok(req);keys.delete(row.key);
    assert.equal(req.parts.length,row.size);
    assert.equal(row.bytes,req.parts.reduce((v,x)=>v+x.bytes,0)+row.handoff);
    const answers=items.get(row.id).task.need.slice().sort();
    const hit=arr=>S.json([...new Set(arr)].sort())===S.json(answers);
    assert.equal(hit(row.selected.at(-1)[1]),row.lead);
    if(row.size>1)assert.equal(hit(row.selected.flatMap(s=>s[1])),row.combined);
    const g=totals[[row.size,row.budget,row.focus].join('-')]??={n:0,evidence:0,ready:0,lead:0,exact:0,input:0,output:0};
    g.n++;g.lead+=row.lead;g.evidence+=row.delivered;g.ready+=row.ready;
    g.input+=row.input;g.output+=row.output;g.exact+=row.combined??row.lead
  }
  assert.deepEqual(totals,report.summary);
  assert.equal(totals['2-4096-tools'].exact,9);
  assert.equal(totals['2-8192-tools'].exact,6);
  assert.equal(totals['2-8192-names'].exact,8)
});

test('current filters and primary project locators cover all seven Selves exactly once',async()=>{
  const c=await ready,W=require('./journeys/chakra-workshop.js'),seen=new Set();
  for(const s of c.selves){
    const rows=c.view(s.id),projectRows=rows.filter(x=>x.kind==='project');
    for(const r of rows.filter(x=>x.turn||x.primary===s.id)){
      const out=W.lookup(c,s.id,r.id);
      assert.equal(out.namespace,s.namespace);assert.equal(out.revision,c.revision);
      if(r.turn){
        assert.equal(out.selection,r.turn);
        assert.ok(r.turn.endsWith(c.edition.activity))
      }else assert.equal(out.project,r.id.slice('project:'.length));
      assert.equal(seen.has(r.id),false);seen.add(r.id)
    }
    for(const r of projectRows.filter(r=>r.primary!==s.id)){
      assert.throws(()=>W.lookup(c,s.id,r.id),/primary Self/);
      assert.equal(W.lookup(c,r.primary,r.id).project,r.id.slice('project:'.length))
    }
    assert.throws(()=>W.lookup(c,s.id,'node:second-brain-node'));
  }
  assert.equal(seen.size,956)
});
