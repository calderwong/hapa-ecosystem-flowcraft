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

test('An owner report carries no quotes, matches the exact build and does not authorize a lookup',async()=>{
  const S=require('./journeys/chakra-source.js'),b=C.build(c,'soul',{skills:['skill:knowledge.research'],budget:4096});
  const req=W.request(c,b);
  assert.equal(req.lookups.length,1);
  assert.throws(()=>W.request(c,{...b,budget:512}));
  assert.throws(()=>W.request(c,{...b,mode:'bare'}));
  const value={schema:'hapa.chakra-recall-proof/1',at:'2026-01-01T10:00:00+00:00',
    self:b.who,revision:b.revision,edition:c.edition.activity,budget:b.budget,bytes:3800,mode:b.mode,
    returned:1,verified:2,wholeInputs:1,responsesIncluded:0,notesIncluded:1,distinctConversations:1,
    reopened:{human:1,response:0,interpretation:1},selectedFilters:1,equippedFilters:1,selectedInputProjects:0,
    selectedReplyOnlyProjects:0,equippedProjects:0,buildSHA256:await S.sha(S.json(b)),
    recipeSHA256:await S.sha(JSON.stringify(req)),packetSHA256:'1'.repeat(64)};
  const sign=async o=>({...o,digest:await S.sha(S.json(o))});
  const sealed=await sign(value);
  assert.equal((await W.ownerProof(c,b,sealed)).returned,1);
  await assert.rejects(W.ownerProof(c,b,{...sealed,notesIncluded:2}));
  await assert.rejects(W.ownerProof(c,b,await sign({...value,packet:{}})));
  await assert.rejects(W.ownerProof(c,b,await sign({...value,bytes:b.budget+1})));
  await assert.rejects(W.ownerProof(c,b,await sign({...value,returned:2})));
  await assert.rejects(W.ownerProof(c,{...b,name:'Another version'},sealed))
})

test('a sweep preserves channels and original bindings with bounded results',async()=>{
  const S=require('./journeys/chakra-source.js');
  const b=C.build(c,'soul',{budget:8192}),cmd=W.ownerPlan(c,b);
  const sha=x=>S.sha(S.json(x)),seal=async x=>({...x,digest:await sha(x)});
  const h='a'.repeat(64),data={at:'2026-01-01T10:00:00+00:00',schema:'hapa.chakra-recall-sweep/1',
    self:b.who,revision:c.revision,edition:c.edition.activity,budget:b.budget,mode:b.mode,verified:2,limit:2,
    replies:true,notes:false,recipeSHA256:await S.sha(JSON.stringify(cmd)),selectionSHA256:h,
    fullInputBytes:7021,cueSentences:5,buildSHA256:await sha(b),trials:[]};
  for(const {request,budget} of cmd.plans){
    assert.deepEqual(request,W.request(c,{...b,budget}));
    for(const strategy of Object.keys(W.policyNames)){
      const full=budget>=32768&&strategy==='balance';
      data.trials.push({strategy,budget,status:'packed',selectionSHA256:h,packetSHA256:h,bytes:budget-50,
        beforeEvidenceBytes:S.bytes(JSON.stringify(request.front))+130,returned:2,wholeInputs:full?2:0,
        quotedInputBytes:full?7021:200,retainedCues:full||strategy==='protect'?5:0,addedQuotes:strategy==='protect'?1:0,
        responsesIncluded:strategy==='protect'?0:1,notesIncluded:0})
    }
  }
  const verified=await W.ownerProof(c,b,await seal(data));
  assert.equal(W.smallest(verified,'links').budget,3072);
  assert.equal(W.smallest(verified,'cues').budget,32768);
  assert.equal(W.smallest(verified,'whole').budget,32768);
  for(const mutate of [
    v=>v.trials[1].responsesIncluded=0,v=>v.trials[0].source='text',v=>v.trials.pop(),
    v=>v.trials[0].wholeInputs=2,v=>v.trials[0].selectionSHA256='b'.repeat(64),v=>v.trials[0].bytes+=200,
    v=>v.trials[0].retainedCues=6,v=>v.trials.reverse(),v=>v.recipeSHA256='0'.repeat(64),v=>v.replies=false
  ]){
    const changed=structuredClone(data);mutate(changed);
    await assert.rejects(W.ownerProof(c,b,await seal(changed)))
  }
});
