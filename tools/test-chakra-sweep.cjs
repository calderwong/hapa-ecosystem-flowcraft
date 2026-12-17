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
