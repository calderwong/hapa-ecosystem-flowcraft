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

test('the owner can compare searches within one lineup at the identical cap',async()=>{
  const c=await catalog,a=C.build(c,'soul',{budget:8192}),b=C.build(c,'execution',{budget:8192});
  const q=F.design(c,'Check an original decision.',[T.party(c,[a,b],16384)]);
  const baseline=Q.prepare(c,q);
  const both=Q.prepare(c,q,{partners:'compare'});
  assert.deepEqual(both.teams[0],baseline.teams[0]);
  assert.deepEqual(both.teams[1],{...baseline.teams[0],widen:true});
  assert.deepEqual(Q.plan(both).teams.map(t=>t.allocated),[16384,16384]);
  assert.deepEqual(Q.plan(both).teams.map(t=>t.widen),[false,true]);
  assert.deepEqual(Q.prepare(c,q,{partners:'widen'}).teams,[both.teams[1]]);
  const alone=F.design(c,q.task,[T.party(c,[a],16384)]);
  assert.throws(()=>Q.prepare(c,q,{partners:'compare',limit:1}));
  assert.throws(()=>Q.prepare(c,alone,{partners:'widen'}));
  assert.throws(()=>Q.prepare(c,q,{partners:'outside'}));
  assert.throws(()=>Q.prepare(c,F.design(c,q.task,[...q.teams,...alone.teams]),{partners:'compare'}))
});

test('the installed command checks permissions and prints the same inert plan without a memory profile',async()=>{
  const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'forge-test-')),file=path.join(folder,'input.json');
  const c=await catalog,a=C.build(c,'soul',{budget:8192}),b=C.build(c,'execution',{budget:8192});
  const q=F.design(c,'Check one original.',[T.party(c,[a,b],16384)]);
  fs.writeFileSync(file,JSON.stringify(q),{mode:0o600,flag:'wx'});
  const call=()=>cp.spawnSync(process.execPath,[require.resolve('./forge-consult.cjs'),file,'--partners','compare'],
    {timeout:10000,maxBuffer:8192,encoding:'utf8'});
  try{
    const body=call();assert.equal(body.status,0);
    assert.deepEqual(JSON.parse(body.stdout),Q.plan(Q.prepare(c,q,{partners:'compare'})));
    fs.chmodSync(file,0o644);
    const rejected=call();assert.equal(rejected.status,1);assert.equal(rejected.stdout,'')
  }finally{fs.unlinkSync(file);fs.rmdirSync(folder)}
});

test('one budget for six originals on either side, including a team of three',async()=>{
  const c=await catalog;
  for(let n=1;n<=3;n++){
    const t=T.party(c,['world','self','soul'].slice(0,n).map(who=>C.build(c,who,{budget:8192})),16384);
    const q=F.design(c,'What changed?',[t]);
    const side=Q.plan(Q.prepare(c,q,{limit:'six'})).teams[0];
    assert.equal(side.perMember*n,6);
    assert.equal(side.budget,16384);
    assert.throws(()=>Q.prepare(c,q,{limit:6}))
  }
});
