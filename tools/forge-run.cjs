#!/usr/bin/env node
// Run design and grading only. The local worker has a separate explicit command.
'use strict';
const R=require('./journeys/chakra-run.js'),L=require('./chakra-lab.cjs'),{load,input}=require('./selves.cjs');
async function run([action,source,file,mode,guide]){
  const c=await load(),trial=input(source);
  if(['prepare','plan','return'].includes(action)){
    const which=action==='return'?mode:file;
    if(which&&which!=='free'&&which!=='menu')throw Error('Use menu or free');
    const reader=which==='free'?'free':'evidence-menu/1';
    const focus=(action==='return'?guide:mode)||'open';
    if(action==='return')return R.seal(c,trial,L.readResponses(file),L.answers,reader,focus);
    const plan=await R.prepare(c,trial,reader,focus);
    if(action==='plan')return {edition:c.revision,trial:plan.trial,reader,tasks:plan.questions.length,
      lineups:plan.spec.teams.length,requests:plan.batch.requests.length,
      calls:plan.batch.requests.reduce((n,r)=>n+r.parts.length,0)};
    return plan.batch
  }
  if(action==='check'){
    const data=input(file),series=require('./journeys/chakra-sweep.js');
    return (data.schema===series.schema?series:R).verify(c,trial,data)
  }
  throw Error('Use plan TRIAL [menu|free] [open|tools|paired|nodes|names], prepare TRIAL [menu|free] [open|tools|paired|nodes|names], return TRIAL JOURNAL [menu|free] [open|tools|paired|nodes|names], check TRIAL RESULT.')
}
if(require.main===module)run(process.argv.slice(2)).then(result=>console.log(JSON.stringify(result)))
  .catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={run};
