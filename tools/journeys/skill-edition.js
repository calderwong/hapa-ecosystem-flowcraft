// The iframe creates this view of its own copy. The packet and its revision stay intact.
function integrateActivity(source,tree){
  const a=tree.activity;
  if(!a)return source;
  const m=a.measurements;
  const names=tree.documents;
  const profile=source['contributions.json'];
  const bucket=b=>({exchanges:b.inputs,threads:b.conversations,sentWords:b.inputWords,
    replyWords:b.replyWords,paired:b.paired,withoutReply:b.inputs-b.paired});
  const calendar=a.calendar.map(b=>({platform:b.harness,month:b.month,...bucket(b)}));
  const months={},years={};
  for(const row of calendar){
    const year=row.month==='undated'?'undated':row.month.slice(0,4);
    const yr=years[year]??={threads:a.years[year].conversations};
    const mo=months[row.month]??={threads:0};
    mo.threads+=row.threads;
    for(const item of [mo,yr]){
      for(const k of ['exchanges','sentWords','replyWords','paired','withoutReply'])item[k]=(item[k]||0)+row[k]
    }
  }
  const totals={exchanges:m.textInputs,threads:m.textConversations,sentWords:m.inputWords,
    replyWords:m.textReplyWords,exchangedWords:m.inputWords+m.textReplyWords,
    dated:m.textInputs-a.allText.undated,undated:a.allText.undated,paired:m.textPairs,withoutReply:m.textInputs-m.textPairs,
    mediaOrEmpty:m.nontext,partial:a.responses.partial,nonterminal:a.responses.nonterminal,
    active:a.responses.open,replyMessages:m.textReplyParts??null};
  const channels=Object.fromEntries(Object.entries(a.channels).map(([name,b])=>[name,bucket(b)]));
  const conversations={channels,months,years,totals,first:a.allText.first,latest:a.allText.last};
  const skills={...profile.skills,personal:tree.totals.personal,crossConversation:tree.totals.recurring,
    repeatPersonal:tree.skills.filter(s=>s.inputs>1).length,
    personalExamples:tree.skills.reduce((n,s)=>n+s.inputs,0)};
  const definitions={...profile.definitions,
    exchange:'One human text input, including an unanswered request. Replies are linked to it in source order. A second analysis of an input adds no turns.',
    skill:'A skill here pairs an activity with a subject, such as comparing approaches to software design. The miner reads the human message and considers its conversation and earlier notes. '+(m.roleRead?'A separate reading checks who did what. ':'')+'Up to three activities can be recorded for one input.',
    dates:'Dated inputs use UTC. An interval is placed at its recorded start. Undated inputs keep their source order outside the calendar.',
    words:'Words include pasted text, code and visible updates. The reply count uses the text linked to human text inputs. It does not measure how many words someone read.'};
  const updated={...profile,schema:'hapa.human-input-view/2',asOf:a.through,scope:'Human text inputs through '+a.through+'. Project and reading records have their own source dates.',
    measuredUtc:undefined,definitions,calendar,skills,conversations,withinHapa:{mentions:a.mentions},
    evidence:{edition:a.edition,through:a.through,snapshot:a.snapshot,baseAsOf:profile.asOf}};
  const original=source[names.skills],subjects=new Map(tree.subjects.map(s=>[s.id,s]));
  const current=tree.skills.map((x,i)=>{
    const t=subjects.get(x.subject),before=x.pointer?original.skills[i]:null;
    const d=x.evidence;
    return {...(before||{}),label:x.label,family:t.chakra,topic:t.topic,action:x.action,
      personal:x.inputs,personalThreads:x.conversations,firstPersonal:x.first,lastPersonal:x.last,
      id:x.id,details:d||null,origin:before?'linked':'current',refreshedAt:a.through}
  });
  const layer=source[names.matches],byKey=new Map(layer.entries.map(p=>[p.projectKey,p]));
  const label=new Map(tree.skills.map(s=>[s.id,s.label]));
  const entries=tree.work.map(p=>{
    const old=byKey.get(p.key);
    const item=a.projects[p.key];
    return {projectKey:p.key,repoId:p.repoId,aliases:old?.aliases||[],app:old?.app||p.name,
      minedSkills:old?.minedSkills||[],requests:item.inputs,replyOnly:item.responseOnly,titleOnly:null,
      threads:item.conversations,firstReplyOnly:item.responseFirst,lastReplyOnly:item.responseLast,
      firstRequest:item.first,lastRequest:item.last,months:item.months,
      patterns:p.patterns,leading:p.leading.map(b=>({label:label.get(b.id),turns:b.requests}))}
  });
  return {...source,'contributions.json':updated,
    [names.skills]:{schema:'hapa.skill-index-view/2',updated:a.through,skills:current},
    [names.matches]:{schema:'hapa.project-activity-view/2',updated:a.through,entries}}
}
if(typeof module!=='undefined'&&module.exports)module.exports=integrateActivity;
