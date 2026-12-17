'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {view,reading,passage,headers}=require('./forge-private.cjs');
const C=require('./journeys/chakra-context.js'),T=require('./journeys/chakra-trials.js');
const F=require('./journeys/chakra-field.js'),catalog=require('./selves.cjs').load();
const synthetic='Never echo <script>globalThis.untrusted=1</script> & "quotes"';
const stamp='2025-03-08',name='unrelated-private-id-17',full='🌙 '+synthetic+' remainder';
const ref={id:name,who:'soul',letter:'H',start:2,size:[...synthetic].length,length:[...full].length};
const quote={label:'H1',ref,at:stamp,text:synthetic};
const answer={text:'<img src="file:secret">',status:'referenced',labels:['H1'],citations:1,input:24,output:6,ms:50,unmatched:0};
const data={mode:'answer',detailed:true,teams:[{bytes:320,budget:8192,distinct:1,members:[
  {status:'packed',bytes:320,budget:8192,who:'soul',checked:1,returned:1,whole:0,replies:0,notes:0,quotes:[quote],run:answer}
]}],overlap:null};
const source={text:full,position:0,length:ref.length,characters:ref.length,checked:true};
const safe=obj=>assert.doesNotMatch(JSON.stringify(obj),/unrelated-private-id|Never echo|img src|untrusted|2025-03-08/);
const request=async()=>{
  const c=await catalog,b=C.build(c,'soul',{budget:8192});
  const question=F.design(c,'Locate a source for this assignment.',[T.party(c,[b],8192)]);
  return {question,options:{limit:1,layers:'inputs',policy:'balance'}}
};
const local={home:{stop:__filename+'.missing'}};
test('inert text, cited labels and whole Unicode positions, no private details in side comparison',()=>{
  const {doc,sides,refs}=reading(data,[0]);
  assert.match(doc,/&lt;script&gt;/);
  assert.match(doc,/&lt;img/);
  assert.doesNotMatch(doc,/<script|<img|unrelated-private-id/);
  assert.match(doc,/<details open>.*Cited/);
  assert.match(headers['Content-Security-Policy'],/^sandbox; default-src 'none'/);
  assert.equal(headers['Cache-Control'],'no-store');
  assert.equal(sides[0].members[0].run.input,24);safe(sides);
  const original=passage(refs[0],source);
  assert.match(original,/🌙 <mark>Never echo .*<\/mark> remainder/);
  assert.throws(()=>passage(refs[0],{...source,checked:false}));
  assert.throws(()=>passage(refs[0],{...source,characters:source.characters-1}));
  for(const letter of ['H','R','N']){
    const row={...data.teams[0].members[0],quotes:[{...quote,label:letter+'1',ref:{...ref,letter}}]};
    assert.match(reading({...data,teams:[{members:[row]}]},[0]).doc,new RegExp({H:'Human input',R:'Assistant reply',N:'Earlier interpretation'}[letter]))
  }
});
test('one fetch per display, no arbitrary reference, no access after discard, no replay on a replacement',async()=>{
  let calls=0;
  const op=view(await catalog,local,async (cmd,body)=>{
    if(cmd==='source'){calls++;assert.deepEqual(body.ref,ref);return source}
    assert.equal(cmd,'answer');return data
  }),signal=new AbortController().signal;
  const first=await op.run(await request(),'answer',signal);
  safe(first);safe(op.reveal(first.id));
  assert.equal(op.take(first.url+'2'),null);
  assert.match(op.take(first.url),/Never echo/);
  assert.equal(op.take(first.url),null);
  const requestSource={id:first.id,index:0,position:0};
  for(const forged of [{id:'no'},{index:-1},{index:1},{position:ref.length},{path:'untrusted'},{ref}])
    await assert.rejects(op.run({...requestSource,...forged},'source',signal));
  assert.equal(calls,0);
  const hit=await op.run(requestSource,'source',signal);
  safe(hit);assert.equal(calls,1);
  const other=await op.run(await request(),'answer',signal);
  assert.throws(()=>op.reveal(first.id));
  assert.equal(op.take(hit.url),null);
  op.clear();assert.equal(op.take(other.url),null);assert.throws(()=>op.reveal(other.id));
  await assert.rejects(op.run(requestSource,'source',signal))
});
test('a cancelled operation cannot reveal a late result',async()=>{
  const controller=new AbortController();
  const op=view(await catalog,local,async()=>{controller.abort();return data});
  await assert.rejects(op.run(await request(),'answer',controller.signal));
  const late=view(await catalog,local,async()=>{late.clear();return data});
  await assert.rejects(late.run(await request(),'answer',new AbortController().signal))
});
