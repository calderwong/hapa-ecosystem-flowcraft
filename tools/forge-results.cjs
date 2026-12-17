#!/usr/bin/env node
'use strict';
const {load}=require('./selves.cjs'),S=require('./journeys/chakra-source.js'),F=require('./journeys/chakra-fit.js'),
  {report}=require('./forge-facts.cjs'),L=require('./chakra-lab.cjs');
async function data(c,free,numbers,inventory){
  const saved={schema:'hapa.chakra-fact-results/1',edition:c.revision};
  S.insist(inventory.revision===c.revision&&inventory.split==='all','Use this edition’s full source check.');
  const {misses,...summary}=inventory;
  saved.inventory=summary;
  for(const split of ['initial','next']){
    const a=await report(c,free,split),b=await report(c,numbers,split,'record-and-two-counts/1');
    S.insist(a.batch===b.batch&&a.calls===b.calls&&a.rows.every((r,i)=>{
      const u=b.rows[i];return r.key===u.key&&r.input===u.input&&r.evidence===u.evidence&&r.used===u.used;
    }),'Readers need identical packets and tokenizer input.');
    saved[split]={free:a,numbers:b}
  }
  return saved
}
if(require.main===module)(async()=>{
  const [free,numbers]=process.argv.slice(2);
  const c=await load();
  const obj=await data(c,L.readResponses(free),L.readResponses(numbers),F.inventory(c));
  console.log(JSON.stringify(obj))
})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={data};
