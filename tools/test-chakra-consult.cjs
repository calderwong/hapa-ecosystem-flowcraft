'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Q=require('./forge-consult.cjs'),C=require('./journeys/chakra-context.js'),T=require('./journeys/chakra-trials.js');
const F=require('./journeys/chakra-field.js'),catalog=require('./selves.cjs').load();
test('an unused share stays on its side, unequal choices survive',()=>{
  const allocate=(budget,...limits)=>Q.shares({budget,members:limits.map(budget=>({budget}))});
  assert.deepEqual(allocate(32768,12288,16384),[12288,16384]);
  assert.deepEqual(allocate(16384,4096,20000,10000),[4096,6144,6144]);
  assert.deepEqual(allocate(16385,4096,20000,10000),[4096,6145,6144]);
  for(const n of [2,3])for(let total=3072;total<11000;total+=101){
    const caps=[3072,5120,5400].slice(0,n),amount=allocate(total,...caps);
    assert(amount.every((x,i)=>x<=caps[i]&&Number.isInteger(x)));
    assert.equal(amount.reduce((x,y)=>x+y),Math.min(total,caps.reduce((x,y)=>x+y)))
  }
});
test('one exact question, no rubric or option injection, independent per-Self evidence',async()=>{
  const c=await catalog;
  const a=C.build(c,'soul',{budget:8192,skills:['skill:knowledge.research']}),b=C.build(c,'execution');
  const task='Locate evidence for a change in the task board';
  const v=F.design(c,task,[T.party(c,[a],16384),T.party(c,[a,b],16384)],['unseen criterion']);
  const m=Q.prepare(c,v);
  assert.equal(m.teams.length,2);
  assert.equal(JSON.stringify(m).includes('unseen criterion'),false);
  assert.equal(m.layers,'inputs');
  for(const party of m.teams)for(const r of party.members){
    assert.equal(r.front.task,task);
    assert.equal(r.lookups.length,+(r.who==='soul'));
    assert.equal(r.avatar,'hapa-chakra-'+r.who)
  }
  for(const choice of [{file:'a'},{layers:'all'},{limit:8},{policy:'code'}])assert.throws(()=>Q.prepare(c,v,choice));
  for(const change of [{extra:'flag'},{revision:'wrong'}])assert.throws(()=>Q.prepare(c,{...v,...change}));
  const other=F.design(c,task,[T.party(c,[a],8192),T.party(c,[{...a,name:'Same reader'}],8192)]);
  assert.throws(()=>Q.prepare(c,other),/same context/);
  const low=F.design(c,task,[T.party(c,[a,b],4096)]);
  assert.throws(()=>Q.prepare(c,low),/3–128/);
  const off=F.design(c,task,[T.party(c,[{...a,mode:'bare',skills:[]}],8192)]);
  assert.throws(()=>Q.prepare(c,off),/strategy/);
});
