'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('./journeys/chakra-source.js'),C=require('./journeys/chakra-context.js'),
 T=require('./journeys/chakra-trials.js'),W=require('./journeys/chakra-workshop.js'),
 F=require('./journeys/chakra-formation.js'),data=require('./selves.cjs').load();
const task='Which tool runs a turn and which tool can keep the evidence?';
const team=(c,budget,n=2)=>T.party(c,['execution','soul','voice'].slice(0,n).map(id=>C.build(c,id)),budget);
const seal=async x=>({...x,digest:await S.sha(S.json(x))});
async function fixture(c,b,notes=false){
  const bundle=W.ownerPlan(c,b),h='a'.repeat(64);
  const v={at:'2026-07-01T12:00:00+00:00',schema:'hapa.chakra-recall-sweep/1',
    self:b.who,revision:c.revision,edition:c.edition.activity,budget:b.budget,mode:b.mode,verified:2,limit:3,
    replies:true,notes,recipeSHA256:await S.sha(JSON.stringify(bundle)),selectionSHA256:h,
    fullInputBytes:5000,cueSentences:5,buildSHA256:await S.sha(S.json(b)),trials:[]};
  for(const {request,budget} of bundle.plans){
    for(const strategy of Object.keys(W.policyNames)){
      const full=budget>=16384&&strategy==='balance';
      const keep=budget>=(b.who==='soul'?8192:4096)&&strategy!=='standard';
      v.trials.push({strategy,budget,status:'packed',selectionSHA256:h,packetSHA256:h,bytes:budget-40,
        beforeEvidenceBytes:S.bytes(JSON.stringify(request.front))+95,returned:2,wholeInputs:full?2:0,
        quotedInputBytes:full?5000:150,retainedCues:keep||strategy==='protect'?5:0,addedQuotes:0,
        responsesIncluded:strategy==='protect'?0:1,notesIncluded:0})
    }
  }
  return seal(v)
}
test('explicit missing members, mismatched layers, changed mission or member, extra fields and forged result',async()=>{
  const c=await data,t=team(c,16384),p=F.plan(c,t,task),a=await fixture(c,p.builds[0]),b=await fixture(c,p.builds[1]);
  const partial=await F.study(c,t,task,[a,null]);
  assert.deepEqual(partial.result.missing,['soul']);
  assert.equal(partial.result.best,undefined);
  assert.equal((await F.study(c,t,task,[a,await fixture(c,p.builds[1],true)])).result.reason,'layers');
  for(const reports of [[a],[a,b,b],[b,a],[a,{...b,body:'invented'}]])await assert.rejects(F.study(c,t,task,reports));
  await assert.rejects(F.study(c,t,task+' Revised',[a,b]));
  await assert.rejects(F.verify(c,{...partial,ignored:true}));
  await assert.rejects(F.verify(c,{...partial,result:{status:'measured'}}))
});
test('protect both source channels and each seat under the same ceiling, allow asymmetric use',async()=>{
  const c=await data,t=team(c,14288),p=F.plan(c,t,task);
  const reports=await Promise.all(p.builds.map(b=>fixture(c,b)));
  const r=await F.study(c,t,task,reports);
  assert.deepEqual(await F.verify(c,r),r);
  const x=r.result;
  assert.equal(x.reserve,2000);
  assert.deepEqual(x.shares,[6144,6144]);
  assert.equal(x.least.links.minimum,8144);
  assert.equal(x.least.cues.minimum,14288);
  assert.equal(x.least.whole.minimum,34768);
  assert.equal(x.best.cues,10);assert.equal(x.even.cues,5);
  assert.equal(x.baseline.cues,0);
  assert.deepEqual(x.best.seats.map(s=>s.strategy),['balance','balance']);
  assert.equal(F.seat(c,t,task,1,reports[1],x.best.seats[1]).budget,8192);
  assert.throws(()=>F.seat(c,t,task,0,reports[0],x.best.seats[1]));
  const less=(await F.study(c,{...t,budget:14287},task,reports)).result;
  assert(!less.least.cues.fits);assert.equal(less.best.cues,5)
});
test('exact cap includes a variable handoff reserve for three seats and none for solo',async()=>{
  const c=await data;
  for(const n of [1,3]){
    const t=team(c,4096,n),p=F.plan(c,t,task);
    const reports=await Promise.all(p.builds.map(b=>fixture(c,b)));
    const r=(await F.study(c,t,task,reports)).result;
    assert.equal(Boolean(r.best),n===1);
    const b=r.least.links.minimum;
    assert.equal(b-T.reserve({...t,budget:b}),n*3072);
    assert(b-1-T.reserve({...t,budget:b-1})<n*3072)
  }
});

test('exact project routing is unambiguous in the primary Self, older reports never mix into a new fit',async()=>{
  const c=await data,t=team(c,16384),p=F.plan(c,t,task);
  const row=c.view('soul').find(x=>x.kind==='project'&&x.primary==='soul');
  const project=row.id.slice(8),b=C.build(c,'soul');
  let titles=0;
  for(const s of c.selves){
    for(const x of c.view(s.id).filter(x=>x.kind==='project'&&x.primary===s.id)){
      assert.equal(W.directProject(c,s.id,x.name),x.id.slice(8));titles++;
    }
  }
  assert(titles);
  assert.equal(W.request(c,b,row.name).target,project);
  assert.equal(W.request(c,b,row.id).target,project);
  assert.equal(W.request(c,b,'Explain '+row.name).target,null);
  assert.equal(W.request(c,C.build(c,'world'),row.id).target,null);
  const a=await fixture(c,p.builds[0]),d=await fixture(c,p.builds[1]);
  const previous=async(r,i)=>{
    const {digest,...v}=r;
    return seal({...v,recipeSHA256:await S.sha(JSON.stringify(W.ownerPlan(c,p.builds[i],1)))})
  };
  const old=await previous(a,0);
  assert.equal((await F.study(c,t,task,[old,d])).result.reason,'search');
  const study=await F.study(c,t,task,[old,await previous(d,1)]);
  assert.equal(study.result.status,'measured');
  assert.equal((await F.verify(c,JSON.parse(JSON.stringify(study)))).reports.every(W.legacy),true)
});
