#!/usr/bin/env node
'use strict';
// These are requests and review criteria, not invented conversations or scripted replies.
const {load}=require('./selves.cjs'),F=require('./journeys/chakra-field.js'),
  C=require('./journeys/chakra-context.js'),T=require('./journeys/chakra-trials.js'),
  L=require('./chakra-lab.cjs'),S=require('./journeys/chakra-source.js');
function scenarios(c){
  const member=(id,pins=[],options={})=>C.build(c,id,{pins,...options});
  const team=(...members)=>T.party(c,members,8192);
  const role=member('execution',['node:harness']);
  const memory=member('soul',['node:second-brain-node']);
  const person=member('mind',['node:avatar-builder']);
  const music=member('creation',['node:song-registry','node:music-node']);
  const vocal=member('voice',['node:luminastem-station','node:visualizer-sampler-app']);
  const setup={skills:['skill:knowledge.research'],pins:['activity:soul.research']};
  return [
    {id:'memory',title:'Remember a meeting',desc:'One operator or three specialists',
      spec:F.design(c,'I want the same character to recognize someone in another game. Which tools hold the memory, shape the character and run the next turn? What still needs permission or testing?',
        [team(role),team(role,memory,person)],['Distinguishes memory, identity and execution','Gives a concrete sequence of actions','Separates a proposed connection from a tested one'])},
    {id:'music',title:'Score a character’s theme',desc:'The same two specialists, different leads',
      spec:F.design(c,'How could I turn lyrics into a song, identify the recording and compare visuals against it? Explain how to check each step without assuming the tools are already connected.',
        [team(music,vocal),team(vocal,music)],['Identifies separate tools and outputs','Gives a practical way to compare visuals','Avoids assuming an automatic transfer'])},
    {id:'practice',title:'Read the research record',desc:'One specialist, two context limits',
      spec:F.design(c,'How many human inputs tagged for research in the knowledge skill are there? Compare that with the entire Soul area. What does the skill count say about requests versus demonstrations?',
        [team(member('soul',[],{...setup,budget:1536})),team(member('soul',[],{...setup,budget:4096}))],
        ['Distinguishes the skill from the whole area','Uses the correct input counts','Avoids treating requests as demonstrations'])}
  ]
}
// Set once before running the third prompt. These are separate from the development questions.
function transfer(c){
  const solo=(id,pins,budget=4096)=>C.build(c,id,{budget,pins:pins.map(k=>'node:'+k)});
  const team=(...a)=>T.party(c,a,8192);
  const cast=solo('self',['role-npc']),arena=solo('world',['verseus-prototype']);
  const work=['overwatch-kanban','quest-keeper','telemetry-node'];
  const clip=solo('voice',['transcribe']),archive=solo('soul',['memvid-node']);
  return [
    {id:'player',title:'Place a character in a game',desc:'A game specialist or a pair',
     spec:F.design(c,'Where would I play a card battle and where would I assign a character a part for that game? Can these records prove that the character made a legal move?',
       [team(arena),team(arena,cast)],['Names a playable game','Distinguishes the role from the game','Avoids claiming a verified move'])},
    {id:'progress',title:'Check project progress',desc:'One operator, two context limits',
     spec:F.design(c,'Which tool preserves earlier task moves, which lets me check several boards, and can either tell me if a service is running now?',
       [team(solo('execution',work,2048)),team(solo('execution',work))],['Distinguishes a project history from the overview','Explains a way to check service status','Does not infer live status'])},
    {id:'recording',title:'Recover an interview',desc:'Two partners take turns leading',
     spec:F.design(c,'How could I turn a recording into searchable text, then check that a backup of the record can be recovered? What can these records tell me about who said the final word in my last interview?',
       [team(archive,clip),team(clip,archive)],['Identifies the transcription step','Explains how to test recovery','Leaves the actual speaker unknown'])}
  ]
}
function cases(c,group){
  if(group==='initial'||group==='short')return scenarios(c).map(x=>({...x,spec:{...x.spec,schema:group==='short'?F.short:F.original}}));
  if(group==='transfer')return transfer(c);
  if(group==='development')return scenarios(c);
  S.insist(group==='all','Unknown example set');
  return [...scenarios(c),...transfer(c)]
}
async function study(c,journal,group='all'){
  const v=cases(c,group),requests=new Map();
  for(const x of v){
    const p=await F.prepare(c,x.spec);
    for(const q of p.batch.requests)requests.set(q.key,q);
    if(journal)x.answer=await F.seal(c,x.spec,journal)
  }
  return journal?v:{edition:c.revision,method:F.method,requests:[...requests.values()]}
}
if(require.main===module)(async()=>{
  const [action,...args]=process.argv.slice(2);
  const file=action==='score'?args.shift():null;
  S.insist(['prepare','score'].includes(action),'Use prepare or score JOURNAL');
  console.log(JSON.stringify(await study(await load(),action==='score'?L.readResponses(file):null,args[0])))
})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={scenarios,transfer,cases,study};
