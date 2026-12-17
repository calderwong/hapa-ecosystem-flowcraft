'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {load}=require('./selves.cjs'),F=require('./journeys/chakra-field.js'),S=require('./journeys/chakra-source.js'),
  C=require('./journeys/chakra-context.js'),T=require('./journeys/chakra-trials.js'),K=require('./field-examples.cjs');
const CLI=require('./forge-field.cjs'),samples=require('./journeys/chakra-field-examples.json');
const c=load(),copy=v=>structuredClone(v),seal=async answer=>{
  const {digest,...data}=answer;return {...data,digest:await S.sha(S.json(data))}
};

test('build and cap checks, current source, equal party budgets, criterion privacy',async()=>{
  const v=await c,solo=(who,n)=>T.party(v,[C.build(v,who)],n);
  const a=solo('soul',8192),b=solo('voice',8192),task='Which project can narrate a passage?';
  const make=(w=[a,b],rubric)=>F.design(v,task,w,rubric);
  assert.throws(()=>make([]));assert.throws(()=>make([a,a]));
  assert.throws(()=>make([a,solo('mind',4096)]));assert.throws(()=>make([a,b],['a','a']));
  assert.throws(()=>make([a],[' ']));assert.throws(()=>make([a],Array(6).fill('x')));
  assert.throws(()=>F.design(v,' ',[a]));assert.throws(()=>F.design(v,'x'.repeat(1501),[a]));
  assert.throws(()=>F.normalize(v,{...make(),revision:'archived'}));
  assert.throws(()=>F.normalize(v,{...make(),profile:{}}));
  assert.throws(()=>F.normalize(v,{...make(),teams:[{...a,owner:'someone'}]}));
  await assert.rejects(F.prepare(v,make([solo('soul',1)])),/little room/);
  const first=await F.prepare(v,make([a,b],['QUESTION_CRITERION'])),next=await F.prepare(v,make());
  assert(!JSON.stringify(first.batch).includes('QUESTION_CRITERION'));
  assert.deepEqual(first.batch,next.batch);assert.notEqual(first.trial,next.trial);
  const alias=copy(a);alias.members[0].name='Same packet';
  const shared=await F.prepare(v,make([a,alias]));
  assert.equal(shared.keys.length,2);
  for(const req of shared.batch.requests){
    assert.equal(req.parts.length,1);
    assert.equal(req.reserve,0);
    assert.equal(S.bytes(req.parts[0].body),req.parts[0].bytes)
  }
});
test('handoff reopens cited original records only, skips inventions and counts both copies in UTF-8',()=>{
  const records=[['node:a','Alpha','Name 🔥'],['project:p','Beta','두'],['node:third','Gamma','C']];
  const body=JSON.stringify({evidence:records});
  const raw='[node:a] <img src=x> [node:bogus] [node:a] [project:p] [node:third]';
  assert.deepEqual(F.cite(raw),['node:a','node:bogus','project:p','node:third']);
  const moved=F.forward(body,'soul',raw,1000),cost=2*Buffer.byteLength(moved);
  assert.deepEqual(JSON.parse(moved),{specialist:'soul',records:records.slice(0,2)});
  assert.equal(F.forward(body,'soul',raw,cost),moved);
  assert.equal(F.forward(body,'soul',raw,0),'');
  assert.equal(F.forward(body,'soul','[node:bogus]',999),'');
  assert.ok(2*Buffer.byteLength(F.forward(body,'soul',raw,cost-1))<=cost-1)
});
test('reproduce the pinned open questions and replay every member, citation, transfer and token total',async()=>{
  const v=await c;
  assert.deepEqual(K.cases(v,'all'),samples.map(({answer,...x})=>x));
  let calls=0;
  for(const {spec,answer,id} of samples){
    assert.deepEqual(await CLI.run(['sample',id]),samples.find(s=>s.id===id));
    const study=await F.verify(v,spec,answer);
    assert.equal(study.requests,2);
    calls+=study.calls;
    for(const [i,y] of study.sides.entries()){
      const parts=F.parts(v,spec)[i];
      assert.equal(y.bytes,parts.reduce((n,p)=>n+p.bytes,y.transfer));
      assert.equal(y.calls.at(-1).who,spec.teams[i].members[0].who);
      assert.equal(y.output,y.calls.reduce((n,p)=>n+p.output,0));
      assert.equal(y.input,y.calls.reduce((n,p)=>n+p.input,0));
      assert.equal(y.calls.filter(x=>x.lead).length,1);
      for(const x of y.calls)for(const cite of x.citations)assert.ok(x.text.includes('['+cite.record[0]+']'))
    }
    const outputs=new Map(answer.runs.map(r=>[r.key,r]));
    assert.deepEqual(await F.seal(v,spec,outputs),answer);
    outputs.delete(answer.runs[0].key);await assert.rejects(F.seal(v,spec,outputs),/Missing answer/);
  }
  assert.equal(calls,19)
});
test('an unknown citation or no evidence stays visible and earns no automatic grade',async()=>{
  const v=await c,{spec,answer}=samples[0];
  for(const [text,truncated,status] of [
    ['[node:absent-from-here]',false,'unknown citations'],['',false,'empty'],
    ['<script>alert(0)</script>',false,'no references'],['[node:harness]',true,'truncated']
  ]){
    const a=copy(answer);
    Object.assign(a.runs[0].calls.at(-1),{text,truncated});
    const fresh=await seal(a),masked=await F.blind(v,spec,fresh,0);
    assert.equal(masked.answers[0].status,status);
    assert.equal(masked.answers[0].text,text);
    if(status==='unknown citations')assert.deepEqual(masked.answers[0].missing,['node:absent-from-here']);
    assert(!('score' in masked.answers[0]))
  }
});
test('changing a digest, handoff or body refuses even plausible edits',async()=>{
  const v=await c,{spec,answer}=samples[0];
  await assert.rejects(F.verify(v,{...spec,task:'New question'},answer));
  await assert.rejects(F.verify(v,{...spec,criteria:['Changed review']},answer));
  await assert.rejects(F.verify(v,spec,{...answer,digest:'0'.repeat(64)}));
  for(const change of [a=>a.bytes++,a=>a.transfer++,a=>a.runtime='0'.repeat(64),a=>a.calls.reverse(),
    a=>a.calls[0].bodyHash='0'.repeat(64),a=>a.calls[0].sent=['node:extra'],a=>a.calls.at(-1).input=10240,
    a=>a.calls[0].who='missing',a=>a.calls[0].output=129,a=>a.calls.pop(),a=>a.unknown=true]){
    const altered=copy(answer);change(altered.runs[1]);
    await assert.rejects(F.verify(v,spec,await seal(altered)))
  }
});
test('votes bind hidden order, questions, answer bytes, criteria and declared grades',async()=>{
  const v=await c,{spec,answer}=samples[0];
  const yes=spec.criteria.map(()=>'yes'),partial=yes.map(()=>'partial'),unknown=yes.map(()=>'unsure');
  const original=await F.blind(v,spec,answer,0),reverse=await F.blind(v,spec,answer,1);
  assert.deepEqual(reverse.answers,original.answers.slice().reverse());
  for(const a of original.answers)assert.deepEqual(Object.keys(a).sort(),['missing','status','support','text']);
  assert(!('teams' in original));assert(!('calls' in original));
  for(const [marks,finding] of [[[yes,partial],'first'],[[partial,yes],'second'],[[partial,partial],'tie'],[[partial,unknown],'incomplete']]){
    const vote=await F.assess(v,spec,answer,1,marks);
    assert.equal(vote.finding,finding);
    assert.deepEqual(vote.order,[1,0]);assert.equal(vote.reviews[0].key,answer.runs[1].key);
    assert.deepEqual(vote,await F.checkVote(v,spec,answer,vote));
    if(finding==='incomplete')assert.equal(vote.reviews[1].points,null);
    await assert.rejects(F.checkVote(v,spec,answer,{...vote,order:[0,1]}));
    const x=copy(answer);x.runs[0].calls[0].text+='Changed.';
    await assert.rejects(F.checkVote(v,spec,await seal(x),vote))
  }
  const broken=copy(answer);
  broken.runs[1].calls.at(-1).truncated=true;
  assert.equal((await F.assess(v,spec,await seal(broken),1,[yes,yes])).finding,'incomplete');
  await assert.rejects(F.assess(v,spec,answer,0,[yes,[]]));
  await assert.rejects(F.assess(v,spec,answer,2,[partial,yes]));
  const half=F.design(v,spec.task,[spec.teams[0]],spec.criteria);
  const a=await F.seal(v,half,new Map(answer.runs.map(r=>[r.key,r])));
  assert.equal((await F.assess(v,half,a,1,[yes])).finding,'reviewed')
});
test('separate development and fresh tasks. Recheck frozen jobs, changes only to the answer instructions, count transfer',async()=>{
  const v=await c,jobs=await K.study(v);
  assert.equal(await S.sha(JSON.stringify(jobs)+'\n'),'ef00cdd0b1f3ca89b582d53a8b14e2caa3d1c72e5f403c75fa1e893e6b217969');
  assert.equal(jobs.requests.length,12);
  assert.equal(new Set(jobs.requests.flatMap(r=>r.parts.map(p=>p.who))).size,7);
  for(const group of ['initial','short']){
    const q=await K.study(v,null,group);
    assert.equal(q.requests.length,6);
    for(const [i,x] of q.requests.entries()){
      const y=jobs.requests[i];
      assert.deepEqual(y.parts,x.parts);assert.equal(y.reserve,x.reserve);
      assert.notEqual(y.key,x.key);assert.notEqual(y.system,x.system)
    }
    for(const sample of samples.slice(0,3)){
      const s=await CLI.run(['sample',sample.id,group]);
      assert.equal(s.spec.task,sample.spec.task);
      assert.deepEqual(s.spec.teams,sample.spec.teams);
      await F.verify(v,s.spec,s.answer);
      await assert.rejects(F.verify(v,sample.spec,s.answer));
      if(group==='initial')assert(s.answer.runs.every(x=>x.calls.every(q=>q.truncated)))
    }
  }
});
