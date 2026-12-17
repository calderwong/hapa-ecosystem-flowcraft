'use strict';
// All review marks here are mechanical test inputs. No person has rated these.
const {test}=require('node:test'),assert=require('node:assert/strict'),R=require('./journeys/chakra-reviews.js'),
  F=require('./journeys/chakra-field.js'),S=require('./journeys/chakra-source.js'),K=require('./field-examples.cjs'),
  CLI=require('./forge-field.cjs'),c=require('./selves.cjs').load();
const main=require('./journeys/chakra-field-relay.json'),second=require('./journeys/chakra-field-rounds.json');
const lookup=k=>[...main,...second].find(x=>x.id===k);
const clone=x=>structuredClone(x);
async function rate(x,bit=0,a='yes',b=a){
  const {spec,answer}=x;
  const grades=[a,b].slice(0,spec.teams.length).map(mark=>Array.isArray(mark)?mark:spec.criteria.map(()=>mark));
  return {schema:R.schema,spec,answer,verdict:await F.assess(await c,spec,answer,bit,grades)}
}
async function reverse(sample){
  const spec=clone(sample.spec);
  spec.teams.reverse();
  return {spec,answer:await F.seal(await c,spec,new Map(sample.answer.runs.map(r=>[r.key,r])))}
}
test('one-record collaboration enforces a real menu, frozen context and strictly scoped handoff',async()=>{
  const v=await c;
  const plan=await K.study(v,null,'relay');
  assert.equal(await S.sha(JSON.stringify(plan)+'\n'),'730569c4f4321da0293ef20a164ccf126c3b0f5a9256bb8d500bfc2aad9235ac');
  const rounds=await K.study(v,null,'rounds');
  assert.equal(await S.sha(JSON.stringify(rounds)+'\n'),'385957784cfefc1876a5042b5056ee60ffa7e948b25c5945efcca91985271694');
  const other=await K.study(v);
  for(const [i,x] of plan.requests.entries())assert.deepEqual(x.parts,other.requests[i].parts);
  for(const x of [...main,...second]){
    const y=await CLI.run(['sample',x.id,'relay']);
    assert.deepEqual(x,y);
    const checked=await F.verify(v,y.spec,y.answer);
    for(const part of checked.sides.flatMap(t=>t.calls.slice(0,-1))){
      assert(!part.truncated&&part.sent.length<=1);
      assert(part.text==='No match'||part.citations.length===1)
    }
  }
  const {spec,answer}=clone(lookup('memory'));
  answer.runs[1].calls[0].text+=' extra';
  const {digest,...changed}=answer;
  await assert.rejects(F.verify(v,spec,{...changed,digest:await S.sha(S.json(changed))}),/specialist/)
});
test('identical, reversed answers and swapped parties replay once. Changed judgments require a decision',async()=>{
  const v=await c,one=lookup('progress'),picked=await rate(one,0,'yes','partial');
  const r=await R.compare(v,[picked,await rate(one,1,'partial','yes'),await rate(await reverse(one),0,'partial','yes')]);
  assert.equal(r.duplicates,2);assert.equal(r.kept,1);assert.equal(r.compared,1);assert.equal(r.distinct,1);
  assert.equal(r.groups[0].candidate,null);
  const next=await R.compare(v,[{schema:R.book,reviews:r.items},await rate(one,0,'partial','yes')]);
  assert.equal(next.compared,0);assert.equal(next.held,1);
  assert.equal(next.groups[0].rows[0].data,null);
  assert.match(next.groups[0].rows[0].reason,/Conflicting/);
  const bad=clone(picked);bad.verdict.reviews[0].points++;
  await assert.rejects(R.compare(v,[bad]));
  await assert.rejects(R.compare(v,[{...picked,profile:{}}]));
  await assert.rejects(R.compare(v,Array(25).fill(picked)));
  await assert.rejects(R.compare(v,[]))
});
test('independent lineups and programs, unresolved grades, incomplete calls and single sides stay distinct',async()=>{
  const v=await c,one=lookup('progress'),a=await rate(one);
  const original=await rate(await CLI.run(['sample','progress']));
  const b=await rate(lookup('change'),0,'unsure');
  const spec={...one.spec,teams:[one.spec.teams[0]]};
  const answer=await F.seal(v,spec,new Map(one.answer.runs.map(r=>[r.key,r])));
  const r=await R.compare(v,[a,original,b,await rate(lookup('player')),await rate({spec,answer})]);
  assert.equal(r.groups.length,5);
  assert.equal(r.held,3);
  assert.equal(r.compared,2);
  assert(r.groups.every(g=>g.candidate===null));
  assert.equal(r.groups.find(g=>g.sides.length===1).sides[0].input,null)
});
// Construct isolated trusted-shape controls from the same packet reader. The
// values below are artificial, kept in memory, never performance data.
async function synthetic(task){
  const v=await c,spec={...lookup('progress').spec,task},batch=await F.prepare(v,spec);
  const ledger=new Map();
  for(const [j,r] of batch.batch.requests.entries()){
    const {body,who}=r.parts[0];
    const text='['+F.evidence(body).keys().next().value+']';
    const call={input:500*(j+1),output:16,who,ms:10,bodyHash:await S.sha(body),text,promptHash:'f'.repeat(64),truncated:false,sent:[]};
    const dt='2026-01-01T00:00:00.000+00:00';
    ledger.set(r.key,{key:r.key,runtime:F.relay,calls:[call],started:dt,finished:dt,transfer:0,bytes:r.parts[0].bytes})
  }
  return {spec,answer:await F.seal(v,spec,ledger)}
}
test('token saving has to preserve each criterion, including on tasks where total scores tie',async()=>{
  const v=await c,a=await synthetic('When is a service running and which tools check status across projects?'),
    b=await synthetic('Where can I see the history of tasks on the project boards?');
  const same=await R.compare(v,[await rate(await synthetic('Alpha'))]);
  assert.equal(same.held,1);
  assert.equal(same.groups[0].rows[0].reason,'Same input on both sides');
  const first=await rate(a);
  const g=(await R.compare(v,[first,await rate(b,1)])).groups[0];
  assert.equal(g.compared,2);assert.equal(g.sides[g.candidate].input,1000);
  assert.equal(g.sides[g.candidate].ties,2);
  assert.equal(g.sides[g.candidate].points,12);
  for(const [x,y] of [
    [['partial','yes','yes'],['yes','partial','yes']],
    [['no','yes','yes'],['no','yes','yes']],['unsure','yes']
  ])assert.equal((await R.compare(v,[first,await rate(b,0,x,y)])).groups[0].candidate,null);
  const fresh=await synthetic('What did the telemetry service report for a tool on this project?');
  fresh.answer.runs[1].calls[0].text='no supporting citation';
  const {digest,...raw}=fresh.answer;
  fresh.answer.digest=await S.sha(S.json(raw));
  assert.equal((await R.compare(v,[first,await rate(fresh)])).groups[0].candidate,null)
});
