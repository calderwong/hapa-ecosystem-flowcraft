#!/usr/bin/env node
// Use a file for questions and assessment criteria so private text stays out of command arguments.
'use strict';
const {load,input}=require('./selves.cjs'),W=require('./journeys/chakra-workshop.js'),
  T=require('./journeys/chakra-trials.js'),F=require('./journeys/chakra-field.js');
async function run([mode,...args]){
  const c=await load(),[a,b,d]=args;
  if(mode==='reviews'){
    const reader=require('./journeys/chakra-reviews.js');
    if(args.length>reader.max)throw Error('Choose at most 24 assessments.');
    return reader.compare(c,args.map(path=>input(path,reader.limit+8192)))
  }
  if(mode==='sample'&&a){
    const samples=b==='initial'?require('./journeys/chakra-field-original.json'):
      b==='short'?require('./journeys/chakra-field-short.json'):
      b==='relay'?[...require('./journeys/chakra-field-relay.json'),...require('./journeys/chakra-field-rounds.json')]:(!b||b==='cited')?
        require('./journeys/chakra-field-examples.json'):bad();
    return samples.find(x=>x.id===a)??bad()
  }
  const task=input(a);
  if(mode==='ask'){
    const teams=[b,d].filter(Boolean).map(path=>{
      const t=W.parse(c,JSON.stringify(input(path)));
      return T.party(c,t.kind==='build'?[t.value]:t.value.members,task.budget)
    });
    return F.design(c,task.task,teams,task.criteria)
  }
  if(mode==='plan'||mode==='prepare'){
    const v=await F.prepare(c,task);
    return mode==='plan'?{trial:v.trial,requests:v.batch.requests.length,calls:v.batch.requests.reduce((n,r)=>n+r.parts.length,0)}:v.batch
  }
  if(mode==='return')return F.seal(c,task,require('./chakra-lab.cjs').readResponses(b));
  if(mode==='check')return F.verify(c,task,input(b));
  if(mode==='blind')return F.blind(c,task,input(b),Number(d));
  if(mode==='judge'){
    const {bit,marks}=input(d);
    return F.assess(c,task,input(b),bit,marks)
  }
  if(mode==='review')return F.checkVote(c,task,input(b),input(d));
  bad()
}
function bad(){
  throw Error('Use sample ID [initial|short|cited|relay] | ask BRIEF BUILD_OR_PARTY [OPPONENT] | plan QUESTION | prepare QUESTION | return QUESTION JOURNAL | check QUESTION REPORT | blind QUESTION REPORT 0_OR_1 | judge QUESTION REPORT MARKS | review QUESTION REPORT VOTE | reviews SAVED...')
}
if(require.main===module)run(process.argv.slice(2)).then(v=>console.log(JSON.stringify(v)))
  .catch(e=>{console.error(e instanceof SyntaxError?'Use a valid JSON file.':e.message);process.exitCode=1});
module.exports={run};
