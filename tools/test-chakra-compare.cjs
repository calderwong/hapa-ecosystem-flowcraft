'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {load}=require('./selves.cjs'),{prepare,config,compare}=require('./forge-compare.cjs');
const C=require('./journeys/chakra-context.js'),S=require('./journeys/chakra-source.js');
const data=load();
test('only a checked recipe and a source layer can cross the comparison boundary',async()=>{
  const c=await data;
  for(const row of c.selves){
    const spec=C.build(c,row.id);
    const cmd={kind:'recall',mode:'inputs',spec};
    const {b,wire,replies,notes}=prepare(c,cmd);
    assert.deepEqual(b,spec);assert(!replies&&!notes);
    assert.equal(JSON.parse(wire).plans.length,9);
    for(const change of [{mode:'private'},{kind:'answer'},{path:'/tmp/extra'},{spec:{...spec,raw:true}},
      {spec:{...spec,revision:'0'.repeat(64)}}])assert.throws(()=>prepare(c,{...cmd,...change}))
  }
});
test('profile, proof, cancellation and grant checks fail closed',async t=>{
  const c=await data;
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'check-comp-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'profile'),plan=path.join(dir,'plan'),python=process.execPath;
  const text=JSON.stringify(S.ownerPlan(c),null,2)+'\n',sum=await S.sha(text);
  const options={owner:dir,db:dir,bindings:dir,config:dir,reader:dir,plan,node:python,planSHA256:sum,
    watermarks:Object.fromEntries(c.selves.map(row=>[row.id,'d'.repeat(64)]))};
  const write=obj=>fs.writeFileSync(file,JSON.stringify(obj),{mode:0o600});
  fs.writeFileSync(plan,text,{mode:0o600});write(options);
  assert.equal(await config(c,null,null),null);
  await assert.rejects(config(c,file,null));
  fs.chmodSync(file,0o644);await assert.rejects(config(c,file,python));fs.chmodSync(file,0o600);
  fs.symlinkSync(file,path.join(dir,'link'));await assert.rejects(config(c,path.join(dir,'link'),python));
  const original=await config(c,file,python),signal=new AbortController().signal;
  const input={kind:'recall',mode:'inputs',spec:C.build(c,'world')};
  const run=(call,token=signal)=>compare(c,original,input,token,call);
  let called=0;
  const none=async(exe,args,wire)=>{
    called++;
    assert.equal(exe,python);
    assert.deepEqual(args.slice(0,2),['-I','-B']);
    assert(args.includes('--sweep')&&args.includes('--prove')&&!args.includes('--private-output'));
    assert(!args.includes('--replies')&&!args.includes('--notes'));
    return {ok:true,self:'world',planSHA256:sum,revision:c.revision,edition:c.edition.activity,
      recipeSHA256:await S.sha(wire),status:'no_match',limit:3,replies:false,notes:false,extra:'should stay private'}
  };
  await assert.rejects(run(none,AbortSignal.abort()));
  write({...options,db:'/missing'});await assert.rejects(run(none));
  assert.equal(called,0);write(options);
  assert.deepEqual(await run(none),{error:'no_match'});
  await assert.rejects(run(async(...a)=>({...await none(...a),self:'soul'})));
  await assert.rejects(run(async(...a)=>({...await none(...a),status:'packed',trials:[{text:'private'}]})));
  await assert.rejects(run(async(...a)=>{write({...options,owner:'/missing'});return none(...a)}))
});
