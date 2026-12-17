'use strict';
const {test,before}=require('node:test'),assert=require('node:assert/strict');
const {load}=require('./selves.cjs'),C=require('./journeys/chakra-context.js'),T=require('./journeys/chakra-trials.js');
const W=require('./journeys/chakra-workshop.js'),D=require('./journeys/chakra-draft.js');
let c,archive,known;
before(async()=>{c=await load();archive=T.followCases(c)[0];known=T.cases(c).find(q=>q.id==='relay.remember')});
test('goal only, no keys, every distinct ordered lineup and an editable strongest solo',()=>{
  const input=D.request(c,'draft',known.q);
  const result=D.run(c,input),{rank,pick}=result;
  assert.equal(rank.length,259);
  assert.equal(new Set(rank.map(v=>v.who.join(':'))).size,259);
  for(const n of [1,2,3])assert.equal(rank.filter(v=>v.size===n).length,[0,7,42,210][n]);
  assert.deepEqual(new Set(rank[0].who),new Set(['execution','soul']));
  assert.equal(rank[0].id,pick);
  assert.deepEqual(new Set(result.hints.map(v=>v.id)),new Set(known.need));
  assert(!JSON.stringify(input).includes('node:harness'));
  const [selected,solo]=D.materialize(c,input,[pick,rank.find(r=>r.size===1).id]);
  assert.equal(selected.budget,solo.budget);
  assert.equal(solo.members[0].budget,solo.budget);
  assert.throws(()=>D.trial(c,input,[pick]),/evidence/);
  assert.throws(()=>D.run(c,{...input,need:known.need}),/edition/);
  assert.throws(()=>D.run(c,{...input,value:known}),/Describe/)
});
test('changed expected records alter the grade only. Cached tournament and normal trial agree',()=>{
  const first=W.wrap(c,C.build(c,'soul',{mode:'retrieve',budget:3072})),set=[known.id,archive.id];
  const combo=W.wrap(c,T.party(c,[first.value,C.build(c,'execution',{mode:'rank'})],9344),'Memory keepers');
  const input=D.request(c,'league',set,8192,[first,combo,first]);
  const {rank}=D.run(c,input);
  assert.equal(rank.length,261);
  assert.equal(rank.filter(v=>v.entries.length===2).length,1);
  assert.equal(rank.filter(v=>v.base).length,259);
  const key=need=>D.run(c,{...input,value:[{q:known.q,need,split:'custom',id:'custom.memo'}]});
  const a=key(known.need),b=key(archive.need);
  const costs=s=>s.rank.map(({id,bytes,handoffBytes,overlap})=>[id,bytes,handoffBytes,overlap]).sort((a,b)=>a[0]-b[0]);
  assert.deepEqual(costs(a),costs(b));
  assert.notDeepEqual(a.rank,b.rank);
  for(const r of rank.filter(v=>v.id%38===0||v.entries.length||v.id===rank[0].id)){
    const hit=W.run(c,D.trial(c,input,[r.id])).sides[0];
    for(const k of ['completeSupport','completed','refused','matched','required','bytes','handoffBytes'])assert.equal(r[k],hit.summary[k]);
    assert.equal(r.overlap,hit.rows.reduce((n,y)=>n+y.overlap,0));
    assert.deepEqual(r.misses,set.map((_,i)=>i).filter(i=>!hit.rows[i].passed));
    assert(r.bytes<=set.length*input.budget);
    assert.equal(hit.team.budget,8192)
  }
});
test('no evidence, stale builds, duplicate tasks and unplayable caps cannot win',()=>{
  const request=D.request(c,'draft','quzxv890pq');
  assert.equal(D.run(c,request).pick,null);
  const miss=D.run(c,{...request,value:known.q+' quzxv890pq'});
  assert(miss.unmatched.includes('quzxv890pq'));
  const tiny=D.run(c,D.request(c,'league',[known.id],128));
  assert.equal(tiny.pick,null);
  assert(tiny.rank.every(v=>v.refused===1&&v.bytes===null&&v.overlap===null));
  assert.throws(()=>D.run(c,{...request,revision:'older'}),/edition/);
  assert.throws(()=>D.run(c,{...request,entries:[{...W.wrap(c,C.build(c,'mind')),revision:'wrong'}]}));
  assert.throws(()=>D.run(c,D.request(c,'league',[known.id,known.id])),/distinct/);
  assert.throws(()=>D.materialize(c,request,[0,0]),/different/);
  assert.throws(()=>D.materialize(c,request,[null]),/Unknown/);
  assert.throws(()=>D.run(c,{...request,budget:65537}),/64 KiB/)
});
test('an action word is prose unless an explicit ID is supplied',()=>{
  const q=T.followCases(c).find(x=>x.id==='follow.record');
  assert.deepEqual(new Set(D.shortlist(c,q.q).map(h=>h.id)),new Set(q.need));
  assert.equal(D.shortlist(c,'Which tool is node:transcribe?')[0].id,'node:transcribe')
});
