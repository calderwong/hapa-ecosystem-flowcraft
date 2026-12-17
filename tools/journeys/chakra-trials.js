// Public questions and answer keys are kept OUT of the context compiler.
// The browser probe measures proof availability. Model scoring is a second stage.
const ChakraTrials=((S,C)=>{
  'use strict';
  const {bytes,insist,compare}=S;
  const schema='hapa.chakra-trial/1';
  const prompts=[
    ['soul','recover','Which tool keeps a private memory library where a character can revisit an experience and see its source?','second-brain-node'],
    ['mind','portrait','Which studio designs a recurring character’s personality, portrait, music and skills?','avatar-builder'],
    ['voice','narrate','Which tool turns a written scene into an expressive spoken take on a Mac?','drama'],
    ['execution','run','Which tool combines a model, a character and permitted memories to run a turn?','harness'],
    ['self','viewpoint','Which game role limits what a character can see, say and attempt?','role-npc'],
    ['creation','repair','Which tool checks a Card for information another app needs to use it?','anvil-node'],
    ['world','replay','Which strategy game lets me direct groups on a board and replay a move?','verseus-prototype'],
    ['soul','order','I need a searchable conversation log with the messages in their original order. Which app?','turn-ledger'],
    ['mind','reflect','I want lessons from earlier discussions and activity. Which tool reviews those experiences?','dreamer'],
    ['voice','join','I received an invitation to a Tarot table. How can I join from another window? Name the app.','roomlet'],
    ['execution','health','Which service collects status reports to help an operator spot unhealthy tools?','telemetry-node'],
    ['self','shop','Which editor decides what belongs in a collection of Cards for a shop?','catalog-node'],
    ['creation','listen','A recording changes midway. Which tool can locate the moment and identify the instrument?','role-audio-atlas'],
    ['world','rewind','Which tool lets a developer reconstruct an earlier game state by tracing changes?','janus-world-node'],
    ['soul','passage','An author needs to search a story for passages about a specific location. Which service?','lore-node'],
    ['mind','prose','Which desk lets a writer try a storytelling principle on one line of prose?','wisdom-studio'],
    ['voice','dictate','I need to capture speech and retain the transcript in a local library. Which tool?','transcribe'],
    ['execution','launch','Which desktop control panel can start apps on this computer and show whether they are running?','dash'],
    ['self','spread','Which workspace spreads Cards out together so I can inspect them on a table?','tables'],
    ['creation','diagram','Which editor draws a process with steps a reader can open for more detail?','flowcraft'],
    ['world','practice','Which learning world lets me practice expressions in a scene and save meanings on Cards?','language']
  ];
  const relay=[
    ['remember','Which two tools run a character’s turn with a chosen model and keep a private library of source-linked experiences?','harness','second-brain-node'],
    ['depict','Which two tools design a recurring character’s portrait and limit what it sees and says when playing a role in a game?','avatar-builder','role-npc'],
    ['retell','Which two tools locate passages in stories about a place and narrate a written scene expressively on a Mac?','lore-node','drama'],
    ['revise','Which two tools apply a storytelling principle to one line and develop lyrics and dialogue with AI collaborators?','wisdom-studio','writers-room'],
    ['join','Which two tools let a guest join an invited Tarot table from a second device and lay out Cards on a shared surface for inspection?','roomlet','tables'],
    ['proof','Which two tools turn practiced expressions into Cards in a learning world and check the Cards for information other apps need?','language','anvil-node'],
    ['operate','Which two tools reconstruct an earlier game world and collect status reports from running tools?','janus-world-node','telemetry-node']
  ];
  // Separate pairings for testing a new team policy after seeing the first relays.
  const follow=[
    ['archive','Which two tools turn recorded speech into a local text transcript and check a portable memory backup before recovery?','transcribe','memvid-node'],
    ['dossier','Which two tools present a professional profile grounded in work and identify project boards that need attention?','character-sheet','quest-keeper'],
    ['workshop','Which two tools choose saved instructions for a character and host a discussion among people and AI assistants?','avatar-skill-cms','chat-app'],
    ['perform','Which two tools sort batches of character stills and clips and animate a drawing from its individual parts?','neon-avatar-sorter','mesh-avatar'],
    ['record','Which two tools record and transcribe a line together in one workspace and associate each musical recording with its lyrics and timing?','voicestudio','song-registry'],
    ['display','Which two tools draw a diagram with steps that open for detail and assemble reusable expressions from emoji?','flowcraft','emoji-keyboard'],
    ['tale','Which two tools let a visitor bookmark a story in a harbor shop and apply a storytelling principle to a line of prose?','harbor-storefront','wisdom-studio']
  ];
  const craft=[
    ['soul','knowledge.research','Which skill records research into reference knowledge?'],
    ['mind','math.explain','Which skill deals with explaining mathematics and logic?'],
    ['voice','manuals.generate','Which skill records generating technical writing?'],
    ['execution','code.build','Which skill records building software from code?'],
    ['self','direction.decide','Which skill records decisions on product strategy?'],
    ['creation','image.generate','Which skill records generating images?'],
    ['world','games.research','Which skill studies games and simulation?']
  ];
  function cases(c){
    const results=prompts.map(([who,key,q,id],i)=>({id:'route.'+key,home:who,
      split:['practice','transfer','reserve'][Math.floor(i/7)],q,need:['node:'+id]}));
    for(const [key,q,...ids] of relay)results.push({id:'relay.'+key,home:null,split:'relay',q,need:ids.map(id=>'node:'+id)});
    for(const [who,k,q] of craft)results.push({id:'skill.'+who,home:who,split:'skills',q,need:['skill:'+k]});
    for(const r of results){
      for(const id of r.need){
        const home=c.selves.find(x=>c.view(x.id).some(f=>f.id===id));
        insist(home&&(!r.home||r.home===home.id),'Case needs a new source review · '+r.id+' '+id)
      }
    }
    return results
  }
  function followCases(c){
    const qs=follow.map(([code,q,...ids])=>({id:'follow.'+code,home:null,split:'follow',q,need:ids.map(id=>'node:'+id)}));
    for(const q of qs)insist(q.need.every(id=>c.selves.some(s=>c.view(s.id).some(v=>v.id===id))),'Missing follow-up record');
    return qs
  }
  // These are tests of the admission rule. They do not measure model reasoning.
  function eligible(facts,ctx){
    insist(ctx&&['blue','green'].includes(ctx.who)&&Number.isSafeInteger(ctx.time)&&typeof ctx.audience==='string','Bad fixture view');
    const visible=new Map();
    for(const f of facts){
      insist(f&&typeof f.id==='string'&&Number.isSafeInteger(f.version)&&Number.isSafeInteger(f.validFrom),'Bad fixture');
      if(f.validFrom>ctx.time)continue;
      const prev=visible.get(f.id);
      if(prev&&prev.version===f.version)insist(S.json(prev)===S.json(f),'Conflicting fixture revision');
      if(!prev||prev.version<f.version)visible.set(f.id,f)
    }
    return [...visible.values()].filter(f=>f.issuer===ctx.issuer&&f.owner===ctx.who&&f.audience===ctx.audience&&
      f.witnessed===true&&f.allowed===true&&!f.revoked&&f.kind==='observation').map(x=>x.id+'@'+x.version).sort()
  }
  function policyTests(){
    const ctx={issuer:'fictional-issuer',who:'blue',audience:'author',time:4};
    const first={...ctx,owner:'blue',allowed:true,id:'note',version:1,validFrom:1,witnessed:true,kind:'observation'};
    const later={...first,version:2,validFrom:3};
    const samples=[
      ['earlier state',[first,later],{time:2},['note@1']],
      ['out-of-order correction',[later,first],{},['note@2']],
      ['replayed delivery',[later,later],{},['note@2']],
      ['withdrawal after access',[first,{...later,revoked:true}],{},[]],
      ['absent listener',[{...first,witnessed:false}],{},[]],
      ['different Self',[first],{who:'green'},[]],
      ['changed audience',[first],{audience:'party'},[]],
      ['unverified issuer',[first],{issuer:'other'},[]],
      ['held record',[{...first,allowed:false}],{},[]],
      ['proposed event',[{...first,kind:'proposal'}],{},[]],
      ['missing source',[],{},[]],
      ['conflicting versions',[first,{...first,allowed:false}],{},null]
    ];
    return samples.map(([name,records,patch,want])=>{
      let got;
      try{got=eligible(records,{...ctx,...patch})}
      catch(e){if(e.message!=='Conflicting fixture revision')throw e;got=null}
      return {name,pass:JSON.stringify(got)===JSON.stringify(want),result:got}
    })
  }
  // A party has a fixed total input allowance. First member is integrator.
  function party(c,members,budget){
    insist(Array.isArray(members)&&members.length>=1&&members.length<=3,'Choose one to three Selves');
    const team=members.map(b=>C.validate(c,b));
    insist(new Set(team.map(b=>b.who)).size===team.length,'A Self can join a team only once');
    insist(Number.isSafeInteger(budget)&&budget>0&&budget<=C.maxBytes,'Invalid shared budget');
    return {schema:'hapa.chakra-party/1',revision:c.revision,members:team,budget}
  }
  // Reserve before compiling. Charge the emitted note and the received copy.
  const reserve=team=>Math.min(2000*(team.members.length-1),Math.floor(team.budget*.30));
  const workLimit=(team,i)=>{
    const cap=team.budget-reserve(team);
    return Math.min(team.members[i].budget,Math.floor(cap/team.members.length)+(i===0?cap%team.members.length:0))
  };
  function allocate(c,team,q,scope){
    const cfg=party(c,team.members,team.budget);
    insist(team.revision===cfg.revision&&team.schema===cfg.schema,'Party needs the current edition');
    return cfg.members.map((b,i)=>C.pack(c,{...b,budget:Math.max(1,workLimit(cfg,i))},q,{scope}))
  }
  function evidence(p){
    return [...C.unfold(JSON.parse(p.wire).evidence),...(p.followup?JSON.parse(p.followup).records:[])]
  }
  function outcome(c,team,q,scope){
    return deliver(c,team,q,allocate(c,team,q,scope),priorities)
  }
  // Reuse identical single-member packets within one question only. The lead,
  // remaining space and previously delivered IDs still vary by formation.
  function* heat(c,teams,q){
    insist(Array.isArray(teams)&&teams.length>0&&teams.length<=400,'Choose up to 400 formations');
    const packets=new Map(),ranking=new WeakMap();
    function cached(p){
      if(!ranking.has(p))ranking.set(p,priorities(c,p,q));
      return ranking.get(p)
    }
    for(const input of teams){
      insist(input.schema==='hapa.chakra-party/1'&&input.revision===c.revision&&input.budget===teams[0].budget,
        'Use the same edition and limit for each lineup.');
      const team=party(c,input.members,input.budget);
      const loaded=team.members.map((b,i)=>{
        const next={...b,budget:Math.max(1,workLimit(team,i))},key=JSON.stringify(next);
        if(!packets.has(key))packets.set(key,C.pack(c,next,q));
        return packets.get(key)
      });
      yield deliver(c,team,q,loaded,(_,p)=>cached(p))
    }
  }
  function priorities(c,p,q){
    const seen=new Set(p.ids),extracts=new Map(evidence(p).map(row=>[row[0],row[2]]));
    const available=c.view(p.who).filter(r=>seen.has(r.id))
      .map(r=>p.mode==='facts'?{...r,line:extracts.get(r.id)}:r);
    return C.search(available,q,24)
  }
  function deliver(c,team,q,packets,rank){
    const members=packets.map((p,i)=>({who:p.who,initial:p.initialBytes??null,extra:p.expansionBytes??null,
      allocation:workLimit(team,i),seen:p.ids?.length??null,selected:p.selected??[],expanded:p.expansions??[],
      supplied:[],status:p.status,required:p.required??null,reason:p.reason??null}));
    const used=packets.reduce((n,p)=>n+(p.bytes||0),0);
    if(packets.some(p=>p.status!=='packed')){
      return {status:'refused',members,bytes:null,delivered:[],handoffBytes:null}
    }
    const delivered=new Set(packets[0].ids);
    members[0].supplied=[...delivered];
    let transfer=0;
    for(let i=1;i<packets.length;i++){
      // Only pass extracts already visible to this member. No owner payloads.
      const p=packets[i],items=rank(c,p,q),limit=Math.floor((team.budget-used)/(2*(packets.length-1)));
      const note={from:p.who,to:packets[0].who,revision:c.revision,records:[]};
      for(const {row} of items){
        if(note.records.length===3)break;
        if(delivered.has(row.id))continue;
        const record=C.wireRow(row,true);
        if(bytes(JSON.stringify({...note,records:[...note.records,record]}))<=limit){
          note.records.push(record);members[i].supplied.push(row.id);delivered.add(row.id)
        }
      }
      if(note.records.length)transfer+=2*bytes(JSON.stringify(note))
    }
    insist(transfer+used<=team.budget,'Team budget violated');
    const union=new Set(packets.flatMap(p=>p.ids));
    return {status:'ran',members,bytes:used+transfer,handoffBytes:transfer,delivered:[...delivered],
      seen:union.size,overlap:packets.reduce((n,p)=>n+p.ids.length,0)-union.size}
  }
  function grade(result,question){
    const required=question.need,found=required.filter(id=>result.delivered.includes(id));
    const passed=result.status==='ran'&&found.length===required.length;
    return {...result,required,found,passed,question:question.q,id:question.id,split:question.split,
      members:result.members.map(m=>({...m,contribution:m.supplied.filter(k=>required.includes(k))}))}
  }
  function summarize(rows){
    const ran=rows.filter(r=>r.status==='ran'),n=rows.length;
    return {cases:n,completed:ran.length,refused:n-ran.length,completeSupport:ran.filter(r=>r.passed).length,
      partialSupport:ran.filter(r=>!r.passed&&r.found.length>0).length,
      matched:ran.reduce((n,r)=>n+r.found.length,0),required:rows.reduce((n,r)=>n+r.required.length,0),
      bytes:ran.length?ran.reduce((n,r)=>n+r.bytes,0):null,
      handoffBytes:ran.length?ran.reduce((n,r)=>n+r.handoffBytes,0):null}
  }
  function compareRows(a,b){
    insist(a.length>0&&a.length===b.length&&new Set(a.map(r=>r.id)).size===a.length,'Need the same distinct cases');
    let wins=0,ties=0,losses=0,incomplete=0,delta=0;
    const pairs=a.map((r,i)=>{
      const o=b[i];
      insist(r.id===o.id&&r.question===o.question&&S.json(r.required)===S.json(o.required),'Case mismatch');
      let verdict;
      if(r.status!=='ran'||o.status!=='ran'){
        incomplete++;verdict='unavailable'
      }else{
        delta+=r.bytes-o.bytes;
        if(r.passed===o.passed){ties++;verdict='tie'}
        else if(r.passed){wins++;verdict='left'}
        else{losses++;verdict='right'}
      }
      return {id:r.id,verdict}
    });
    return {wins,ties,losses,incomplete,pairs,byteDelta:incomplete?null:delta,
      outcome:incomplete?'incomplete':wins===losses?'tied':wins>losses?'left':'right'}
  }
  function run(c,teams,questions){
    insist(teams.length===1||teams.length===2,'Choose a solo trial or one pair');
    insist(questions.length&&questions.length<=64&&new Set(questions.map(q=>q.id)).size===questions.length,'Invalid tasks');
    insist(teams.every(t=>t.budget===teams[0].budget&&t.revision===c.revision),'Shared limit and edition required');
    const results=teams.map(team=>({team,rows:[]}));
    for(const [n,q] of questions.entries()){
      insist(stringsValid(q)&&q.need.every(id=>c.selves.some(s=>c.view(s.id).some(r=>r.id===id))),'Unresolved target');
      const order=teams.length===1?[0]:n%2?[1,0]:[0,1];
      for(const j of order){
        const r=outcome(c,teams[j],q.q);
        results[j].rows.push({...grade(r,q),position:order.indexOf(j)+1})
      }
    }
    const sides=results.map(r=>({...r,summary:summarize(r.rows)}));
    return {schema,revision:c.revision,kind:'evidence-delivery',unit:'UTF-8 bytes',sides,
      comparison:sides.length===2?compareRows(sides[0].rows,sides[1].rows):null}
  }
  function stringsValid(t){
    return typeof t.id==='string'&&t.id.length>0&&t.id.length<160&&typeof t.q==='string'&&t.q.length>0&&t.q.length<=2400&&
      Array.isArray(t.need)&&t.need.length>0&&t.need.length<=7&&new Set(t.need).size===t.need.length
  }
  // Frozen after the 14 paired tasks. All 14 target tools are new to the pairs.
  // These questions ask for capabilities, never assert that two apps interoperate.
  const fresh=[
    ['illustrate','Which two tools let an editor check the original of a quoted illustration and assemble illustrated panels with supporting media?','role-raw','living-comic'],
    ['style','Which two tools help an artist pose variations of a portrait and apply timed styles to a movie while saving those settings?','avatar-node','avatar-swift'],
    ['island','Which two tools let me compare visual effects against a single recording and explore an island where songs trigger environmental encounters?','visualizer-sampler-app','echo-island'],
    ['stewards','Which two tools identify who looks after a capability and compare the documentation of multiple code projects?','capability-explorer','repository-observatory'],
    ['crew','Which two tools let a pilot assistant talk to its crew and govern a fleet game where both players commit orders before seeing the other side’s orders?','ship-node','arena-node'],
    ['articles','Which two tools can draft a sourced article for a gap in a worldbuilding wiki and show which articles are about a particular Avatar?','wiki-growth-agent','avatar-dashboard'],
    ['support','Which two tools can simulate financial support for Hapa and compare the team’s ambitions with what it can demonstrate?','capsule','reality-dashboard']
  ];
  function freshCases(c){
    const earlier=new Set([...cases(c),...followCases(c)].flatMap(q=>q.need));
    const qs=fresh.map(([code,q,...ids])=>({id:'new.'+code,home:null,split:'new',q,need:ids.map(id=>'node:'+id)}));
    for(const q of qs)for(const id of q.need){
      insist(!earlier.has(id)&&c.selves.some(s=>c.view(s.id).some(r=>r.id===id)),'Missing or reused reserve tool');
      earlier.add(id)
    }
    return qs
  }
  const all=c=>[...cases(c),...followCases(c),...freshCases(c)];
  return {schema,cases,followCases,freshCases,all,eligible,policyTests,party,reserve,workLimit,allocate,evidence,outcome,heat,grade,summarize,compareRows,run}
})(...(typeof module!=='undefined'&&module.exports?[require('./chakra-source.js'),require('./chakra-context.js')]:[ChakraSource,ChakraContext]));
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraTrials;
