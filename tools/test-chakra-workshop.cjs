'use strict';
const {test,before}=require('node:test'),assert=require('node:assert/strict');
const {load}=require('./selves.cjs'),C=require('./journeys/chakra-context.js'),T=require('./journeys/chakra-trials.js');
const W=require('./journeys/chakra-workshop.js');
let c,a,b;
before(async()=>{c=await load();a=C.build(c,'execution');b=C.build(c,'soul')});
function storage(){
  const m=new Map();
  return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}
}
test('Revisions append. A saved party has a copy of its members even after a build is removed.',()=>{
  const disk=storage(),s=W.shelf(c,disk);
  const x=s.save(W.wrap(c,a)),y=s.save(W.wrap(c,{...a,mode:'rank'}));
  assert.equal(x.id,1);assert.equal(y.id,2);
  assert.equal(s.save(W.wrap(c,a)).existing,true);
  const team=T.party(c,[a,b],8192);
  s.save(W.wrap(c,team,'Two readers'));s.remove(x.id);
  const fresh=W.shelf(c,disk);
  assert.deepEqual(fresh.get(3).value,team);
  assert.equal(fresh.get(2).value.mode,'rank');
  const v=fresh.get(3);v.value.members[0].budget=1;
  assert.deepEqual(fresh.get(3).value,team);assert.throws(()=>fresh.get(1))
});
test('Stale tabs, quota failures and invalid histories cannot destroy the existing shelf',()=>{
  const disk=storage(),first=W.shelf(c,disk),second=W.shelf(c,disk);
  first.save(W.wrap(c,a));
  assert.throws(()=>second.save(W.wrap(c,b)),/another tab/);
  assert.ok(!W.shelf(c,null).info().local);
  disk.setItem=()=>{throw Error('capacity')};
  first.save(W.wrap(c,b));
  assert.equal(first.info().count,2);assert.equal(first.info().local,false);
  assert.equal(W.shelf(c,disk).info().count,1);
  const bad=W.shelf(c,{getItem:()=>'{corrupt',setItem:()=>assert.fail('unexpected write')});
  assert.equal(bad.info().local,false)
});
test('Portable settings reject unknowns, missing members, stale source and outside slots',()=>{
  const parse=v=>W.parse(c,JSON.stringify(v));
  assert.deepEqual(parse(a).value,a);
  const team=T.party(c,[a,b],8192);
  assert.deepEqual(parse(W.wrap(c,team,'Plan')).value,team);
  for(const q of [{...a,revision:'older'},{...a,memory:'secret'}, {...a,pins:['node:second-brain-node']},
    {...team,members:[b,b]}, {...team,other:'something'}, {...W.wrap(c,a),name:'different'},'x'.repeat(128*1024)])
    assert.throws(()=>parse(q))
});
test('A sweep reports the smallest observed cap, including refusers, without inferring a universal optimum',()=>{
  const x=W.inspect(c,[T.party(c,[b],4096)],['route.recover']);
  const scan=W.sweep(c,x,[1,2048,4096]);
  assert.equal(scan.smallest,2048);assert.equal(scan.results[0].refused,1);
  assert.equal(W.sweep(c,{...x,questions:['route.health']},[2048]).smallest,null);
  assert.throws(()=>W.sweep(c,x,[2,2]));
  assert.throws(()=>W.sweep(c,{...x,revision:'old'},[2048]))
});
test('A private custom trial requires explicit expected evidence and cannot inject it into retrieval',()=>{
  const team=T.party(c,[b],4096),q={id:'custom.home',split:'custom',q:'Which service links a memory to a source?',need:['node:second-brain-node']};
  const run=need=>W.run(c,W.inspect(c,[team],[{...q,need}])).sides[0].rows[0];
  assert.deepEqual(run(q.need).delivered,run(['node:harness']).delivered);
  assert.throws(()=>run(['node:fake']));assert.throws(()=>run([...q.need,...q.need]));
  assert.throws(()=>W.run(c,{revision:'earlier',teams:[team],questions:['route.recover']}))
});
