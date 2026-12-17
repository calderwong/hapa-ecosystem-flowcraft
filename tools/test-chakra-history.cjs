'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const H=require('./journeys/chakra-history.js'),S=require('./journeys/chakra-source.js');
const source=require('./selves.cjs').load();

async function sign(v){
  const {ok,revision,edition,planSHA256,sha256,...payload}=v;
  v.sha256=await S.sha(H.sorted(payload));
  return v
}

async function example(){
  const c=await source,planSHA256=await S.sha(JSON.stringify(S.ownerPlan(c),null,2)+'\n');
  const areas=await Promise.all(c.selves.map(async s=>{
    const share={ok:true,revision:c.revision,edition:c.edition.activity,planSHA256,
      self:s.id,gapHours:24,selection:await S.sha(s.id)};
    const cohort={practice:s.inputs,clocks:{source:s.inputs},archive:20,queryPool:8,eligible:2,controls:2};
    const scope={total:s.inputs,paths:{practice:s.inputs,context:0,inputProject:0,replyProject:0},
      areaLinks:s.inputs,humanProjectLinks:0,replyProjectLinks:0,namedByHuman:0,replyOnly:0,nonText:0,hasPair:0,undated:0,interval:0};
    const cell=(n,earliest,latest)=>({returning:n,controls:n,cases:n*2,candidates:n*24,earliest,latest,
      methods:Object.fromEntries(H.readers.map(k=>[k,{
        first:n,top3:n,top5:n,bytes:k==='recent'?0:k==='full'?120*n:n*Number(k),
        lost:0,gained:0,quiet:0,noMatch:0
      }]))});
    const route=n=>({returning:n,matched:n,controls:n,quiet:n,excludedByOrder:0});
    const a='2024-01-03',b='2024-02-03';
    return {study:await sign({...share,schema:'hapa.chakra-history/1',scope,cohort,
      earlier:cell(1,a,a),later:cell(1,b,b),overall:cell(2,a,b)}),
      route:await sign({...share,schema:'hapa.chakra-route-control/1',earlier:route(1),later:route(1),overall:route(2)})}
  }));
  return {schema:H.schema,areas}
}
test('the same ratios and query limits are available for the Forge, agents and command line',async()=>{
  const c=await source,x=await example(),v=await H.verify(c,x);
  x.areas.length=0;
  const r=H.compare(v);
  assert.equal(r.cases,28);assert.equal(r.routes.quiet,14);
  assert.equal(r.preserving,'16');
  assert.equal(H.compare(v,'world','earlier').cases,2);
  assert.throws(()=>H.compare(v,'alien'));
  assert.equal(H.sorted({b:{96:1,192:2}}),'{"b":{"192":2,"96":1}}')
});
test('no private fields, unpaired studies, changed totals, mixed editions or trials outside their bounds',async()=>{
  const c=await source,valid=await example();
  const reject=d=>assert.rejects(()=>H.verify(c,d));
  await reject({...valid,extra:'text'});
  await reject({...valid,areas:valid.areas.slice(1)});
  for(const bad of [
    x=>x.study.selection='a'.repeat(64),x=>x.study.revision='b'.repeat(64),
    x=>x.study.cohort.prompt='some text',x=>x.study.scope.paths.practice--,
    x=>x.study.earlier.methods['16'].bytes=300,
    x=>x.study.overall.methods.recent.bytes=1,x=>x.study.overall.methods.full.top3=1,
    x=>x.route.overall.matched=3,x=>x.route.later.quiet--,x=>x.route.earlier.returning=0,
    x=>x.study.later.earliest=x.study.earlier.earliest,x=>x.study.later.methods.extra=7,
    x=>x.study.earlier.methods['16'].lost=1,x=>x.study.cohort.clocks.other=1
  ]){
    const v=structuredClone(valid),x=v.areas[0];bad(x);
    // Recomputing a checksum cannot make an invalid interpretation valid.
    await sign(x.study);await sign(x.route);
    await reject(v)
  }
});
