'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {view}=require('./forge-private.cjs'),S=require('./forge-scores.cjs');
const C=require('./journeys/chakra-context.js'),T=require('./journeys/chakra-trials.js');
const F=require('./journeys/chakra-field.js'),Q=require('./journeys/chakra-consult.js');
const catalog=require('./selves.cjs').load();
const ctx={home:{pin:'local-profile',stop:__filename+'.missing'},memory:{pin:'private-watermark'}};
const words='frozen-amber-example',label='never-leave-memory';
async function example(task='Who selected '+words+'?'){
  const c=await catalog;
  const teams=['soul','mind'].map(who=>T.party(c,[C.build(c,who,{budget:8192,name:label})],8192));
  const question=F.design(c,task,teams,['Name the project','Support the claim','Give the date']);
  const req=Q.prepare(c,question);
  const spec={question,options:{}};
  const data={mode:'answer',detailed:true,overlap:1,teams:req.teams.map((row,i)=>({bytes:380,budget:8192,distinct:1,members:[
    {who:row.members[0].who,status:'packed',budget:8192,bytes:380,checked:1,returned:1,whole:1,
     quotes:[{label:'H1',text:words,ref:{who:row.members[0].who,letter:'H',id:'fixture-turn',start:0,size:words.length,length:words.length}}],
     run:{runtime:'sensor-1',input:180+i,output:48,ms:25,unmatched:i,citations:1,labels:['H1'],
        status:i?'truncated':'referenced',text:words}}]}))};
  return {c,spec,req,data,observe:()=>S.observe(c,ctx,spec,req,data)}
}
test('hidden order, latest exact repeat per setup, skipped and tied judgments',async()=>{
  const a=await example(),b=await example('Other question');
  const early=S.judge(a.observe(),[0,1],['a','a','a']);
  const late=S.judge(a.observe(),[1,0],['a','both','']);
  const other=S.judge(b.observe(),[1,0],['b','neither','a']);
  assert.deepEqual(late.marks,['b','both','']);
  assert.equal(early.setup,other.setup);
  assert.notEqual(late.question,other.question);
  assert.throws(()=>S.judge(a.observe(),[1,1],['a','a','a']));
  assert.throws(()=>S.judge(a.observe(),[0,1],['x','b','']));
  const book=S.aggregate([late,other,{...early,at:1}]);
  assert.equal(book.attempts,3);
  const [g]=book.groups;
  assert.equal(g.questions,2);
  assert.deepEqual(g.votes,{a:1,b:2,both:1,neither:1,unrated:1});
  assert.equal(g.results[0].input,360);
  assert.equal(g.results[1].cut,2);
  assert.equal(g.overlap,2);
  const change=()=>assert.notEqual(a.observe().setup,late.setup);
  a.req.limit=2;change();a.req.limit=3;
  a.spec.question.criteria[0]='Intact source';change();a.spec.question.criteria[0]='Name the project';
  a.data.teams[1].members[0].run.runtime='sensor-2';assert.throws(a.observe);
  a.data.teams[0].members[0].run.runtime='sensor-2';change()
});
test('one local save per disclosure, fixed marks, no raw prompts, sources or profile values',async t=>{
  const {c,spec,data}=await example(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'score-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const cfg={dir,stop:path.join(dir,'STOP')},disk=S.book(cfg,()=>1048576);
  const op=view(c,ctx,async()=>data),r=await op.run(spec,'answer',new AbortController().signal);
  assert.throws(()=>op.save(r.id,disk));
  const {sides}=op.reveal(r.id,['a','','both']);
  op.reveal(r.id,['b','b','b']);
  assert.deepEqual(disk.read(),{attempts:0,groups:[]});
  assert.deepEqual(fs.readdirSync(dir),[]);
  const result=op.save(r.id,disk);
  assert.deepEqual(op.save(r.id,disk),result);
  op.clear();assert.throws(()=>op.save(r.id,disk));
  const [g]=disk.read().groups;
  assert.equal(g.key,result.key);assert.equal(g.votes[sides[0].position?'b':'a'],1);
  assert.equal(g.votes.unrated,1);
  const list=fs.readdirSync(dir);
  assert.equal(list.length,2);
  const fname=path.join(dir,list.find(f=>f.endsWith('.json')));
  const body=fs.readFileSync(fname,'utf8'),v=JSON.parse(body);
  assert.equal(fs.statSync(fname).mode&0o777,0o600);
  assert.doesNotMatch(body,/Name the project|frozen-amber|never-leave|fixture-turn|sensor-1|watermark|local-profile/);
  assert.throws(()=>disk.add({...v.score,extra:'unexpected'}));
  v.score.results[0].ms=words;assert.throws(()=>disk.add(v.score));
  fs.writeFileSync(cfg.stop,'', {mode:0o600});assert.throws(disk.read);
  fs.unlinkSync(cfg.stop);
  fs.writeFileSync(fname,body.replace('"input":180','"input":183'));
  assert.throws(disk.read,/changed/);
  fs.writeFileSync(fname,body);fs.chmodSync(fname,0o644);
  assert.throws(disk.read,/private/);
  fs.chmodSync(fname,0o600);
  fs.renameSync(path.join(dir,'.memory-score-key'),path.join(dir,'moved-key'));
  assert.throws(disk.read,/Keep the score key/)
});
test('per-reader associations count checked inputs and keep undelivered replies visible',async()=>{
  const {c,spec,req,data}=await example();
  data.teams[0].members[0].projectLinks=['input','reply','reply_not_packed','other'];
  Object.assign(data.teams[0].members[0],{checked:4});
  Object.assign(data.teams[0],{distinct:4});
  const point=S.judge(S.observe(c,ctx,spec,req,data),[0,1],['','','']);
  const [a,b]=S.aggregate([point]).groups[0].results;
  assert.deepEqual([a.probed,a.direct,a.responder,a.omitted,b.probed],[4,1,2,1,0]);
  const previous=structuredClone(point);
  for(const r of previous.results)for(const k of ['probed','direct','responder','omitted'])delete r[k];
  assert.equal(S.aggregate([previous]).groups[0].results[0].probed,null);
  assert(!JSON.stringify(point).includes('reply_not_packed'))
});
test('one reader, no evidence, no fake votes or measured model calls',async()=>{
  const {c,spec,req,data}=await example();
  data.teams.length=1;
  data.teams[0].members=[{who:'soul',budget:8192,bytes:0,checked:0,status:'no_match'}];
  data.teams[0].distinct=data.teams[0].bytes=0;
  data.overlap=null;
  const p=S.observe(c,ctx,spec,req,data);
  assert.throws(()=>S.judge(p,[0],['a']));
  const [g]=S.aggregate([S.judge(p,[0],[])]).groups;
  assert.equal(g.results[0].missing,1);
  assert.equal(g.results[0].measured,0);assert.equal(g.overlap,null);
  assert.equal(Object.values(g.votes).reduce((a,b)=>a+b),0)
});
