'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('./journeys/chakra-source.js'),A=require('./journeys/chakra-attribution.js');
const catalog=require('./selves.cjs').load();
async function seal(v){
  const {digest,...rest}=v;
  return {...rest,digest:await S.sha(S.json(rest))}
}
function fixture(c,n=1){
  const one={visible:n,correct:n,readVisible:n,won:0,lost:0,falseHuman:0,missedHuman:0,
    ms:n*10,bytes:n*128,input:n*100,output:n,matrix:[[0,0,0,0],[0,0,0,0],[0,0,n,0],[0,0,0,0]]};
  const entry=self=>({self, counts:{available:n,selected:n,masked:0,sizeOrFormat:0,noLiteral:0,overQuota:0,
      cases:n,labels:[0,0,n,0]},
    arms:Object.fromEntries(A.arms.map(k=>[k,{...structuredClone(one),input:n*(k==='directory'?45:100)}]))});
  return {schema:A.schema,model:'qwen4-35b-a3b-4bit',engine:{mlx:'0.32.5','mlx-lm':'0.32.2+qwen4.9e1accb',
    transformers:'5.20.2'},edition:c.edition.activity,revision:c.revision,draw:'a'.repeat(64),runtime:'b'.repeat(64),
    areas:c.selves.map(x=>entry(x.id)).reverse()}
}
test('all seven exact scopes, held vs zero; unlabeled content and impossible claims denied', async()=>{
  const c=await catalog,data=await seal(fixture(c));
  const v=await A.verify(c,data),a=A.compare(v);
  assert.equal(a.cheapest,'directory');assert.equal(a.cases,7);
  assert.equal(A.compare(v,'voice').results.directory.input,45);
  assert.equal(A.compare(await A.verify(c,await seal(fixture(c,0)))).cheapest,null);
  for(const edit of [x=>x.revision='a'.repeat(64),x=>x.areas.reverse(),x=>x.areas[1].self=x.areas[0].self,
    x=>x.areas[3].counts.masked=2,x=>x.areas[0].source='extra',x=>x.areas[0].arms.prefix.won=1,
    x=>x.areas[0].arms.directory.falseHuman=1,x=>x.areas[0].arms.find.output=9,
    x=>x.areas[0].arms.full.matrix[1][0]=1,x=>x.areas[0].arms.find.visible=0]){
    const other=structuredClone(data);edit(other);
    await assert.rejects(A.verify(c,await seal(other)))
  }
  await assert.rejects(A.verify(c,{...data,digest:'1'.repeat(64)}))
});
test('false attribution and loss of evidence both prevent a cheaper choice',async()=>{
  const c=await catalog,x=fixture(c);
  const d=x.areas[0].arms;
  for(const arm of [d.directory,d.find]){
    arm.matrix[2]=[0,1,0,0];arm.falseHuman=1;arm.lost=1;arm.correct=arm.readVisible=0
  }
  d.prefix.input=1;d.prefix.visible=0;d.prefix.readVisible=0;
  const result=A.compare(await A.verify(c,await seal(x)));
  assert.equal(result.cheapest,'full');
  assert.equal(result.results.prefix.visible,6);
  assert.equal(result.results.directory.falseHuman,1)
});
