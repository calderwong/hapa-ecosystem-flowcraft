#!/usr/bin/env node
// Only these source-catalog builds are eligible for the bundled replays.
// Do not load personal setups or transcripts into the presentation.
'use strict';
const W=require('./journeys/chakra-workshop.js'),B=require('./journeys/chakra-run.js'),
  L=require('./chakra-lab.cjs'),T=require('./journeys/chakra-trials.js'),
  C=require('./journeys/chakra-context.js'),{load}=require('./selves.cjs'),{plan}=require('./forge-study.cjs');
async function examples(c,ledger){
  const configs=plan(c,true);
  const proof=id=>configs.find(v=>v.q.id===id).spec;
  const group=(...ids)=>T.party(c,ids.map(id=>C.build(c,id)),8192);
  const solo=C.build(c,'soul',{skills:['skill:knowledge.research']});
  const rows=[
    ['A turn worth remembering','See what happens when the Witness sends a project instead of a tool.',
      W.inspect(c,[group('execution','soul'),T.party(c,[C.build(c,'execution',{budget:8192})],8192)],['relay.remember'])],
    ['One recording, two worlds','Try two instruction styles with the same song and game specialists.',proof('new.island')],
    ['Who looks after this tool?','See where a more specific instruction loses a previously correct pairing.',proof('new.stewards')],
    ['Find a demonstrated skill','Give two versions of the Witness different access to evidence.',
      W.inspect(c,[T.party(c,[solo],4096),T.party(c,[C.build(c,'soul',{mode:'bare'})],4096)],['skill.soul'])],
    ['A solo memory search','Follow one build through three different questions about keeping and retrieving memories.',
      W.inspect(c,[T.party(c,[solo],4096)],['route.recover','route.order','route.passage'])]
  ];
  const results=[];
  for(const [title,invite,spec] of rows){
    const reports=[];
    for(const focus of spec.teams[0].members.length===1?['open']:spec.questions[0].startsWith('new.')?['open','tools','paired']:['open','tools'])
      reports.push(await B.seal(c,spec,ledger,L.answers,'evidence-menu/1',focus));
    results.push({title,invite,spec,reports})
  }
  return results
}
if(require.main===module)(async()=>console.log(JSON.stringify(await examples(await load(),L.readResponses(process.argv[2])))))()
 .catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={examples};
