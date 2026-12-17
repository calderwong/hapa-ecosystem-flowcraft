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
  const call=(args=['--partners','compare'])=>cp.spawnSync(process.execPath,[require.resolve('./forge-consult.cjs'),file,...args],
    {timeout:10000,maxBuffer:8192,encoding:'utf8'});
  try{
    const body=call();assert.equal(body.status,0);
    assert.deepEqual(JSON.parse(body.stdout),Q.plan(Q.prepare(c,q,{partners:'compare'})));
    const project='project:1305251138';
    assert.deepEqual(JSON.parse(call(['--project',project,'--compare-project']).stdout),Q.plan(Q.prepare(c,q,{project,compareProject:true})));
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

test('every project routes only through its primary Self, with the original question and limits intact',async()=>{
  const c=await catalog,api=require('./journeys/chakra-consult.js'),S=require('./forge-scores.cjs');
  const task='Which decisions changed this project?';
  const ids=new Set(),groups=[0,0,0];
  for(const s of c.selves){
    const b=C.build(c,s.id,{budget:8192}),t=T.party(c,[b],8192);
    const q=F.design(c,task,[t]),plain=api.prepare(c,q),choices=api.projects(c,q);
    assert(choices.length>0);
    for(const p of choices){
      assert.equal(p.who,s.id);assert(!ids.has(p.id));ids.add(p.id);
      const evidence=require('./journeys/chakra-workshop.js').lookup(c,s.id,p.id);
      groups[evidence.inputs?0:evidence.responses?1:2]++;
      const m=api.prepare(c,q,{project:p.id,compareProject:true});
      const target=p.id.slice(8);
      assert.deepEqual(m.teams[0],plain.teams[0]);
      assert.deepEqual(m.teams[1].members[0],{...plain.teams[0].members[0],target,projects:[target]});
      assert.deepEqual(api.plan(m).teams.map(t=>t.members[0].project),[null,target]);
      assert.equal(m.teams[1].members[0].front.task,task);
    }
    const project=choices[0].id;
    const elsewhere=c.selves.find(x=>x.id!==s.id).id;
    const adjacent=C.build(c,elsewhere,{budget:8192});
    const duo=F.design(c,task,[T.party(c,[b,adjacent],16384)]);
    const compared=api.prepare(c,duo,{project,compareProject:true});
    assert.deepEqual(compared.teams[0].members[1],compared.teams[1].members[1]);
    const other=F.design(c,task,[T.party(c,[adjacent],8192)]);
    assert.throws(()=>api.prepare(c,other,{project}));
    const exact=F.design(c,choices[0].name,[t]);
    assert.throws(()=>api.prepare(c,exact,{project,compareProject:true}));
    for(const options of [{project:'bad'}, {project:false},{compareProject:true},{project,compareProject:'true'},{project,partners:'compare'}])
      assert.throws(()=>api.prepare(c,q,options));
    const match=F.design(c,task,[t,T.party(c,[adjacent],8192)]);
    assert.throws(()=>api.prepare(c,match,{project,compareProject:true}));
    const first=api.prepare(c,q,{project}),second=api.prepare(c,q,{project:choices[1].id});
    const thumb=body=>S.observe(c,{home:{pin:'unit'}},{question:q},body,{
      mode:'read',overlap:null,teams:[{budget:8192,bytes:0,distinct:0,
        members:[{checked:0,budget:8192,status:'no_match'}]}]});
    assert.notEqual(thumb(first).setup,thumb(second).setup);
    assert.equal(thumb(first).layout.sides[0].members[0].focused,true);
    assert(!JSON.stringify(thumb(first)).includes(project.slice(8)))
  }
  assert.equal(ids.size,204);
  assert.deepEqual(groups,[91,95,18])
});
