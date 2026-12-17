'use strict';
const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const R=require('./journeys/chakra-run.js'),W=require('./journeys/chakra-workshop.js'),
  S=require('./journeys/chakra-source.js'),{plan}=require('./forge-study.cjs'),
  examples=require('./journeys/chakra-runs.json');
let c;
before(async()=>{c=await require('./selves.cjs').load()});
const sample=examples[1],trial=sample.spec,report=sample.reports[1];
async function changed(edit){
  const {digest,...values}=structuredClone(report);
  edit(values);
  return {...values,digest:await S.sha(S.json(values))}
}
test('replay all ten observed results, including orders where a prompt helped and hurt',async()=>{
  assert.equal(examples.length,5);
  const outcomes=[];
  for(const {spec,reports} of examples){
    const steps=[];
    for(const row of reports){
      const v=await R.verify(c,spec,row);
      assert.equal(v.trial,await R.keyOf(spec));
      steps.push(v.sides.map(side=>[side.summary.passed,side.summary.combined]))
    }
    outcomes.push(steps)
  }
  assert.equal(outcomes.flat().length,10);
  assert.deepEqual(outcomes[1],[[[0,0],[0,0]],[[0,1],[0,1]],[[0,1],[0,1]]]);
  assert.deepEqual(outcomes[2],[[[0,0],[0,1]],[[0,0],[0,0]],[[0,0],[0,0]]]);
  assert.deepEqual(outcomes[3],[[[1,null],[0,null]]])
});
test('a custom answer key is withheld and still bound to its observation',async()=>{
  const make=need=>W.inspect(c,examples[4].spec.teams,[{id:'custom.recover',q:'Which source remembers a conversation?',split:'custom',need:[need]}]);
  const a=await R.prepare(c,make('node:second-brain-node'));
  const b=await R.prepare(c,make('node:turn-ledger'));
  assert.notEqual(a.trial,b.trial);
  assert.deepEqual(a.batch,b.batch);
  const doubled=await R.prepare(c,W.inspect(c,[...trial.teams.slice(0,1),trial.teams[0]],trial.questions));
  assert.equal(doubled.jobs.length,2);
  assert.equal(doubled.batch.requests.length,1)
});
test('reject stale or mixed observations, changed members, targets, unequal caps and invalid dates',async()=>{
  for(const edit of [
    x=>x.revision='0'.repeat(64),x=>x.teams.reverse(),x=>x.teams[0].members.reverse(),
    x=>x.teams[0].members[0].budget++,x=>x.questions=['new.stewards'],x=>x.questions.push(x.questions[0]),
    x=>x.teams[0].budget--,x=>x.extra=true
  ]){
    const item=structuredClone(trial);edit(item);
    await assert.rejects(R.verify(c,item,report))
  }
  const unequal=structuredClone(trial);unequal.teams[0].budget--;
  assert.throws(()=>R.check(c,unequal),/shared limit/);
  await assert.rejects(R.prepare(c,examples[3].spec,'evidence-menu/1','tools'),/Only use tool/);
  await assert.rejects(R.verify(c,trial,{...report,focus:'open'}),/altered/);
  for(const edit of [
    r=>r.runtime=R.runtimes.free,r=>r.edition='c'.repeat(64),r=>r.runs.pop(),
    r=>r.runs.push(r.runs[1]),r=>r.runs[0]=r.runs[1],r=>r.runs[1].calls.reverse(),
    r=>r.runs[0].started='2099-02-01T23:00:01.123+00:00',
    r=>r.runs[0].calls[1].chosen=[99999],r=>r.runs[0].calls[0].outputTokens=9999,
    r=>r.runs[0].calls[0].inputTokens=10240,r=>r.runs[0].handoff++,r=>r.runs[0].bytes--,
    r=>r.runs[0].calls[0].unaccepted=1,r=>r.runs[0].calls[1].chosen=[0,0],
    r=>r.runs[1].calls.pop(),r=>r.focus='open',r=>r.score='100%'
  ])await assert.rejects(R.verify(c,trial,await changed(edit)))
});
test('recalculate all four study totals with exact assigned order and previously unused target IDs',async()=>{
  const seen=new Set();
  for(const kind of ['handoff','held','pair-original','pair-new']){
    const d=require('./journeys/chakra-'+kind+'.json');
    const paired=kind.startsWith('pair-');
    const rows=plan(c,kind==='held'||kind==='pair-new').filter(s=>!paired||s.focus==='tools')
      .map(s=>paired?{...s,focus:'paired'}:s);
    assert.equal(c.revision,d.edition);
    assert.equal(d.runtime,R.runtimes[d.decoder]);
    assert.equal(rows.length,d.rows.length);
    assert.equal(d.requests,rows.length*2);
    assert.equal(d.calls,d.requests*2);
    for(const [i,s] of rows.entries()){
      assert.equal(await R.keyOf(s.spec),d.rows[i].trial);
      assert.equal(s.focus,d.rows[i].focus);
      if(s.focus==='open')for(const k of s.q.need){
        if(kind==='held')assert(!seen.has(k));
        seen.add(k)
      }
      const ex=examples.find(x=>S.json(x.spec)===S.json(s.spec));
      if(ex)assert.equal(ex.reports.find(r=>r.focus===s.focus).digest,d.rows[i].digest)
    }
    for(const t of d.totals){
      const rows=d.rows.filter(x=>(x.split===t.split||t.split==='both')&&x.focus===t.focus)
        .flatMap(x=>t.order==='both'?x.orders:[x.orders[t.order]]);
      assert.equal(t.n,rows.length);
      for(const [j,name] of ['packets','lead','correct','combined','input','output','handoff','bytes'].entries()){
        assert.equal(t[name],rows.reduce((s,v)=>s+Number(v[j]),0))
      }
    }
  }
});

test('the two-slot study changes only the lead example in every order',async()=>{
  let n=0;
  for(const fresh of [false,true])for(const s of plan(c,fresh).filter(row=>row.focus==='tools')){
    const make=focus=>R.prepare(c,s.spec,'evidence-menu/1',focus);
    const base=await make('tools'),dual=await make('paired');
    for(const [i,{request:original}] of base.jobs.entries()){
      const {key:was,...old}=structuredClone(original);
      const {key,...updated}=dual.jobs[i].request;
      const [lead]=old.parts;
      lead.body=lead.body.replace('[[ID,exact name]]','[[ID,exact name],[ID,exact name]]');
      lead.bytes=Buffer.byteLength(lead.body);
      assert.notEqual(was,key);
      assert.deepEqual(updated,old);
      n++
    }
  }
  assert.equal(n,42);
  await assert.rejects(R.prepare(c,examples.at(-1).spec,'evidence-menu/1','paired'),/two-tool/)
});
