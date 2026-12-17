'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {load}=require('./selves.cjs'),D=require('./forge-desk.cjs'),R=require('./journeys/chakra-run.js');
const [question]=require('./journeys/chakra-field-examples.json');
const c=load(),ask={kind:'ask',mode:'answer',spec:question.spec};
function temporary(t){
  const working=fs.mkdtempSync(path.join(os.tmpdir(),'forge-unit-')),profile=path.join(working,'profile.json');
  t.after(()=>fs.rmSync(working,{recursive:true,force:true}));
  fs.writeFileSync(profile,JSON.stringify({python:process.execPath,harness:working,working}),{mode:0o600});
  return D.config(profile)
}
test('only current, bounded rehearsals and questions, without operator options',async()=>{
  const v=await c,ok=structuredClone(ask);
  const {calls,flags}=D.validate(v,ok);
  assert(calls<=6);assert.deepEqual(flags,['--answer']);
  for(const change of [{mode:'--free'},{kind:'trials'},{argv:[]},{spec:{...ask.spec,revision:'wrong'}},
    {spec:{...ask.spec,harness:'no'}},{spec:{...ask.spec,message:'x'.repeat(140000)}}])
    assert.throws(()=>D.validate(v,{...ok,...change}));
  const trial={kind:'trials',mode:'open',spec:{teams:ask.spec.teams,revision:v.revision,questions:['relay.remember']}};
  assert.deepEqual(D.validate(v,trial).flags,[]);
  assert.throws(()=>D.validate(v,{...trial,mode:'answer'}));
  const tooMany={...trial,spec:{...trial.spec,questions:require('./journeys/chakra-trials.js').all(v).slice(0,10).map(x=>x.id)}};
  R.check(v,tooMany.spec);assert.throws(()=>D.validate(v,tooMany),/smaller/)
});
test('the private host serializes jobs, checks trial and receipt, respects STOP, rejects substituted inputs',async t=>{
  const v=await c,cfg=temporary(t),key=await R.keyOf(ask.spec);
  let count=0;
  const op=D.operator(v,cfg,()=>{},async(args,opts)=>{
    count++;
    assert(args.includes('--answer')&&args.includes(cfg.profile));
    opts.plan({trial:key,maximumCalls:1});
    const data={...question.answer,trial:count===1?key:'swapped'};
    fs.writeFileSync(args.at(-1),JSON.stringify(data),{mode:0o600});
    return {status:'checked',digest:data.digest}
  });
  const first=op.submit(ask);
  assert.equal((await op.submit(ask)).error,'busy');
  const result=await first;
  assert.equal(result.data.digest,question.answer.digest);assert.equal(result.left,7);
  assert.equal((await op.submit(ask)).error,'invalid');
  fs.writeFileSync(cfg.stop,'');
  assert.equal((await op.submit(ask)).error,'paused');
  fs.unlinkSync(cfg.stop);
  fs.writeFileSync(cfg.profile,JSON.stringify({python:process.execPath,harness:__dirname,working:path.dirname(cfg.profile)}));
  assert.equal((await op.submit(ask)).error,'paused');
  assert.equal(count,2);await op.close();assert.equal((await op.submit(ask)).error,'busy')
});
test('no execution after cancellation or while held, including during planning',async t=>{
  const cfg=temporary(t),v=await c;
  const op=D.operator(v,cfg,()=>{},()=>assert.fail('cancelled jobs must not enter the runner'));
  const result=op.submit(ask);await op.stop();
  assert.equal((await result).error,'stopped');assert.deepEqual(fs.readdirSync(cfg.dir),[]);
  const signal=AbortSignal.abort();
  await assert.rejects(D.execute(signal,()=>{})('no',[],{}),/Stopped/);
  fs.chmodSync(cfg.profile,0o644);assert.throws(()=>D.config(cfg.profile));
  await op.close()
});
