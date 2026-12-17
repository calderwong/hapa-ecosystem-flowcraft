'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const S=require('./journeys/chakra-source.js'),rules=require('./journeys/chakra-state.js'),
  study=require('./forge-state.cjs'),{load}=require('./selves.cjs');
const g=load();
function example(n){return study.transfer({id:'soul',title:'Witness'},0,n)}
test('Scope, order, valid time, observation cutoff and withdrawal matter independently',async()=>{
  const {source:x,query:q}=example(3);
  const query=(data,d={})=>rules.read(data,{...q,...d}).result;
  assert.equal(query(x).value,'East');
  assert.equal(query([...x].reverse()).value,'East');
  assert.equal(query(x,{asOf:x[0].known}).value,'West');
  assert.equal(query(x,{asOf:x[0].known,at:x[1].effective}).value,'North');
  for(const k of ['scope','subject','field'])assert.equal(query(x,{[k]:'none'}).state,'missing');
  for(const [index,state] of [[2,'expired'],[4,'withdrawn'],[6,'conflict'],[7,'gap']])
    assert.deepEqual(query(example(index).source),{state,value:null});
  assert.throws(()=>query(x,{at:'2035-02-31T12:00:00Z'}));
  const prior=structuredClone(x[0]);
  assert.equal(query(x.concat(prior)).value,'East');
  prior.state='pending';prior.values=[];
  assert.throws(()=>query(x.concat(prior)),/different events/);
  assert.equal(query([prior],{asOf:prior.known}).state,'pending');
  assert.throws(()=>query([{...prior,grant:true}]),/Invalid/);
  assert.throws(()=>query([{...prior,version:-1}]))
});
test('A value must apply uniquely and the same source must reopen',async()=>{
  const {source,query}=example(1);
  const result=rules.read(source,query);
  assert.equal(result.result.value,'East');
  const proof=await rules.settings(source,query);
  assert.equal(proof.required,S.bytes(S.json(proof.packet)));
  assert.deepEqual(await rules.reopen(source,proof.packet),result.latest);
  assert.equal((await rules.settings(source,query,proof.required-1)).status,'too_small');
  assert.equal((await rules.settings(source,query,proof.required)).status,'packed');
  await assert.rejects(rules.reopen(source.slice(1),proof.packet));
  const bad=structuredClone(proof.packet);bad.result.value='North';
  await assert.rejects(rules.reopen(source,bad));
  source[0].values[0].until=129;
  assert.equal(rules.read(source,query).result.state,'ambiguous');
});
test('Case truth stays separate. The selector never receives the key.',async()=>{
  const c=await g;
  for(const [suite,n] of [['repeat',70],['transfer',56]]){
    const {tasks,batch}=await study.study(c,suite);
    assert.equal(tasks.length,n);
    for(const task of tasks){
      if(task.direct)assert.equal(task.truth,task.direct.value);
      for(const key of Object.values(task.reads)){
        const req=batch.requests.find(r=>r.key===key);
        const {key:pin,...payload}=req;
        assert.equal(await S.sha(S.json(payload)),pin);
        const view=JSON.parse(req.parts[0].body);
        assert.deepEqual(Object.keys(view).sort(),(suite==='repeat'?['task','role','spans','evidence']:['task','role','query','evidence','log']).sort());
        assert.equal(view.evidence.length,4);
        if(suite==='transfer')assert.ok(view.log.every(r=>task.source.some(e=>S.json(e)===S.json(r))));
      }
    }
  }
});
test('Projected local results agree with source cases, costs and answer labels',async()=>{
  const c=await g;
  for(const which of ['repeat','transfer']){
    const v=JSON.parse(fs.readFileSync(__dirname+'/journeys/chakra-settings-'+which+'.json'));
    const {tasks,batch}=await study.study(c,which);
    assert.equal(await S.sha(S.json(batch)),v.digest);
    assert.equal(batch.requests.length,v.count);
    assert.equal(v.rows.length,tasks.length);
    for(const [i,row] of tasks.entries()){
      const out=v.rows[i];
      assert.equal(out.truth,row.truth);
      assert.equal(S.json(out.source),S.json(row.source));
      assert.equal(S.json(out.direct),S.json(row.direct));
      for(const [p,key] of Object.entries(row.reads)){
        assert.equal(out.reads[p].key,key);
        assert.equal(out.reads[p].bytes,batch.requests.find(x=>x.key===key).parts[0].bytes)
      }
    }
    for(const [p,value] of Object.entries(v.totals))assert.deepEqual(study.summarize(v.rows,p),value)
  }
})
