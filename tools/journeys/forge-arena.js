// The live evidence trial has no model and no network. Measured model answers have their own page.
function makeChakraArena(dependencies){
  'use strict';
  const {c,C,S,T,W,studies,measured,num,e,fmt,money,icon,btn,kicker,portrait,glyph,opt,cache,caps,
  get,rows,role,record,list,contextItem,builds,modeOptions,budgetOptions,pop,close,voice,say,save,jump,paint,val,
  current,$q,guard}=dependencies;
  const formation=makeForgeFormation(dependencies);
  const field=makeForgeField({...dependencies,visible:()=>currentView()==='ask'});
  const decisions=makeDecisionStudy(dependencies),council=makeForgeCouncil(dependencies);
  const presets=[
    ['Memory keepers',['execution','soul'],'relay.remember','Pair the tool that runs an Avatar turn with the one that keeps the memory.'],
    ['Character makers',['mind','self'],'relay.depict','Design a character, then limit what it can do in a game.'],
    ['Storytellers',['soul','voice'],'relay.retell','Find a passage about a location and narrate the scene.'],
    ['Card makers',['world','creation'],'relay.proof','Turn a phrase practiced in a game into a Card another app can read.'],
    ['Session archivists',['voice','soul'],'follow.archive','Keep a transcript and check a backup before recovery.'],
    ['World operators',['world','execution','mind'],'relay.operate','Reconstruct a past game state and inspect service health. Test if a third member helps.']
  ];
  const quests=list(),groupLabels={practice:'First route',transfer:'Transfer',reserve:'Reserve',skills:'Skill',relay:'Original relay',follow:'Follow-up',new:'New tools'};
  const members=ids=>ids.map(id=>C.build(c,id)),copy=structuredClone;
  let imported=null;
  let draft={name:presets[0][0],members:members(presets[0][1]),budget:8192},task=presets[0][2],preset=0,
      question=task,match='duel',cap=8192,report=null,explore=null,detail=0,custom=null,against=1,
      sides=[copy(draft),{name:'Solo control',members:members(['execution'])}],
      reader='menu',labSet='route',combine=true,labTab=null;
  const toTeam=team=>T.party(c,team.members,team.budget);
  const optionsOf=()=>cache.items().filter(i=>i.entry.kind==='build');
  const currentView=()=>document.querySelector('.fg')?.dataset.tab;
  const go=(url,msg)=>{if($q('dialog')?.open)close();jump(url,msg)};
  const measuredRun=makeForgeReader({c,S,e,answerStudy:dependencies.answerStudy,sweeps:dependencies.sweeps,council:dependencies.council,record,get,role,num,fmt,icon,btn,kicker,portrait,pop,close,say,paint,
    $q,steps:()=>steps(),spec:()=>spec(),loadTrial,visible:()=>currentView()==='trials',voice});
  let undo=null,fromParty=false;
  const labelTeam=t=>t.members.map(m=>role(m.who)).join(' + ');
  const auto=makeForgeDraft(dependencies,{
    current(){
      const entries=draft.members.length?[W.wrap(c,toTeam(draft),'Current party')]:[];
      for(const b of builds.values())if(S.json(b)!==S.json(C.build(c,b.who)))entries.push(W.wrap(c,b));
      return {entries,goal:draft.goal,cap:draft.budget}
    },
    trial(){
      const setup=spec();
      return {spec:setup,entries:setup.teams.map((t,i)=>W.wrap(c,t,'Side '+(i?'B':'A')))}
    },
    adopt(team,goal,hints){
      undo={draft:copy(draft),preset,task};
      draft={members:team.members,budget:team.budget,name:labelTeam(team),goal,hints,changed:true};
      edited();voice(draft.members[0].who);paint('[data-fg="challenge"]');
      say('Lineup updated. Choose required evidence for your task or save the party.')
    },
    compare(teams){
      sides=teams.map(t=>({name:labelTeam(t),members:t.members}));
      match='duel';blankResult();run()
    },
    load(teams,q){
      loadTrial(W.inspect(c,teams,[q]));go('#forge/trials','The study lineups are ready for an evidence check.')
    }
  });
  function blankResult(){report=null;explore=null;detail=0;measuredRun.invalidate()}
  function loadTrial(input){
    const {spec:trial,questions}=ChakraRun.check(c,input);
    const lineups=trial.teams.map(({members})=>({name:members.map(m=>m.name).join(' + '),members}));
    const [a,b]=lineups;
    sides=[a,b||{name:'Role only',members:[{...a.members[0],mode:'bare',skills:[],pins:[]}]}];
    cap=trial.teams[0].budget;
    match=b?'duel':'solo';
    imported=questions.length===1&&questions[0].split!=='custom'?null:questions;
    question=imported?'imported':questions[0].id;
    blankResult()
  }
  function solo(b){
    cap=b.budget;
    const baseline={...b,mode:'bare',skills:[],pins:[]};
    sides=[{name:b.name,members:[copy(b)]},{name:'Role only',members:[baseline]}];
    question='area.'+b.who;match='duel';blankResult();go('#forge/trials')
  }
  function join(b){
    if(preset===0&&!draft.changed)draft={name:'My party',members:[],budget:8192};
    const i=draft.members.findIndex(m=>m.who===b.who);
    if(i>=0)draft.members[i]=copy(b);
    else{
      S.insist(draft.members.length<3,'This party is full. Remove a member on the Party tab first.');
      draft.members.push(copy(b))
    }
    edited();
    go('#forge/team',b.name+' joined the party.')
  }
  function restore(entry){
    const t=W.party(c,entry.value);
    draft={name:entry.name,members:t.members,budget:t.budget,changed:true};
    edited();
    go('#forge/team','Opened party · '+draft.name)
  }
  function chooseParty(i){
    if(i<0){
      draft={name:'My party',members:[],budget:draft.budget};edited();paint('#fg-preset');return
    }
    const [name,ids,goal]=presets[i];preset=i;
    draft={name,members:members(ids),budget:8192};task=goal;
    voice(ids[0]);paint('#fg-preset')
  }
  function challenge(defined=false){
    if(draft.goal&&!defined)return ask(draft.goal);
    S.insist(draft.members.length,'Add a member first.');
    const first=copy(draft.members[0]);
    cap=draft.budget;
    sides=[copy(draft),{name:draft.members.length===1?'Role only':'Lead alone',
      members:[draft.members.length===1?{...first,mode:'bare',skills:[],pins:[]}:{...first,budget:cap}]}];
    match='duel';question=defined?'custom':task;blankResult();go('#forge/trials')
  }
  const single=(who,check)=>quests.filter(q=>q.home===who&&(!check||q.split!=='skills'));
  const steps=()=>question==='imported'?imported:question==='custom'&&custom?[custom]:question.startsWith('area.')?
    single(question.slice(5),true):quests.filter(q=>q.id===question||q.split===question);
  const valueOf=x=>typeof x==='string'?x:x.id;
  function teamFor(j){return T.party(c,sides[j].members,cap)}
  function spec(){
    return W.inspect(c,[teamFor(0),...(match==='duel'?[teamFor(1)]:[])],steps().map(q=>q.split==='custom'?q:q.id))
  }
  function badge(t){
    return `<div class="fg-row">${t.members.map((m,i)=>`<span class="ar-pill" style="--tone:${get(m.who).color}">
      ${glyph(get(m.who))}${role(m.who)}${i===0&&t.members.length>1?' · lead':''}</span>`).join('')}</div>`
  }
  const rolesByJob={soul:'Find the original source',mind:'Design the character',voice:'Carry the conversation',
    execution:'Coordinate tools',self:'Check point of view',creation:'Make an artifact',world:'Simulate the world'};
  function partyCard(member,i){
    if(!member)return `<button type="button" class="ar-hole" data-fg="recruit:${i}">${icon('plus')}<span>${i?'Add specialist':'Choose lead'}</span>
      <small>${i===2?'Optional third seat':'Choose a Chakra or saved build'}</small></button>`;
    const s=get(member.who),party=toTeam(draft),allocation=T.workLimit(party,i);
    return `<div class="ar-person" style="--fc:${s.color};--tone:${s.color}">
      <div class="ar-person-art">${portrait(s.id)}<span class="ar-seal">${glyph(s)}</span></div>
      <div class="ar-person-body">${kicker((i===0?'Lead':'Member '+(i+1))+' · '+s.name)}<h2>${e(role(s.id))}</h2>
        <p>${e(member.name===s.name+' · '+s.title?rolesByJob[s.id]:member.name)}</p><span>${e(C.labels[member.mode])} · ${fmt(allocation)} max</span>
        <div class="fg-row">${btn('recruit:'+i,'Swap','fg-link')}${i?btn('lead:'+i,'Lead','fg-link'):''}${btn('leave:'+i,'Remove','fg-link')}</div>
      </div>
    </div>`
  }
  function teamView(){
    const t=draft.members.length?toTeam(draft):null;
    const detail=draft.goal||(preset>=0?presets[preset][3]:'Choose up to three different Chakras. Give the lead the job of collecting evidence.');
    return `<section class="ar-page"><div class="ar-heading"><div>${kicker('II &nbsp; / &nbsp; Assemble specialists')}
      <h1>Build a party</h1><p>${e(detail)}</p></div>
      <div class="fd-launch">${btn('fd-open',icon('find')+' Suggest by goal','fg-line')}
      <label>Start from a task<select id="fg-preset" data-arena="preset">
        ${opt(-1,'Custom party',preset)}${presets.map(([name],i)=>opt(i,name,preset)).join('')}</select></label></div></div>
      <div class="ar-bench"><div class="ar-seats">${[0,1,2].map(i=>partyCard(draft.members[i],i)).join('')}</div>
      <section class="fg-surface ar-form">${kicker('Formation')}<h2>${draft.members.length} of 3 seats</h2>
        <label>Party name<input id="fg-team-name" maxlength="64" data-arena="name" value="${e(draft.name)}" required></label>
        <label>Shared context limit<select id="fg-team-budget" data-arena="budget">${budgetOptions(draft.budget)}</select></label>
        <p>${t&&t.members.length>1?'The lead collects evidence. '+fmt(T.reserve(t))+' reserved for sending and receiving notes.':'A solo Avatar has no handoff cost.'}</p>
        <div class="ar-allocation">${t?t.members.map((m,i)=>`<div><b style="color:${get(m.who).color}">${role(m.who)}</b><span>${fmt(T.workLimit(t,i))}</span></div>`).join(''):''}</div>
        <p class="fg-muted">Saving keeps this lineup and each member’s settings.${draft.goal?' Export a trial to keep the question.':''}</p>
        ${btn('challenge',(draft.goal?'Set required evidence':'Take to Trials')+' '+icon('arrow'),'fg-solid',!t?'disabled':'')}
        <div class="fg-between">${btn('team-save',icon('save')+' Save party','fg-link',!t?'disabled':'')}
          ${btn('qa-party',icon('ask')+' Ask party','fg-link',!t?'disabled':'')}
          ${btn('team-out',icon('open')+' Export','fg-link',!t?'disabled':'')}</div>
        ${btn('fm-open',icon('book')+' Fit original memories','fg-line',!t?'disabled':'')}
      </section></div>
      ${undo?btn('fd-undo','Restore previous party','fg-link'):''}
      <div class="ar-party-tip">${icon('root')}<p>Trying a new combination? Compare it with the same lead alone, then change the opponent to another saved party. Both sides get the same overall budget.</p></div></section>`
  }
  function roster(value,where){
    let available=0;
    const picked=option=>{
      const b=option.b||option,other=value.some(m=>m.who===b.who);
      if(other)return '';
      available++;
      const id=option.b?'b'+option.id:'c'+b.who;
      return `<button class="fg-btn ar-recruit" data-fg="${where}" data-choice="${id}" type="button">
        ${portrait(b.who,'fg-mini')}<span><small>${e(get(b.who).name)} · ${e(option.b?'saved #'+option.id:'working copy')}</small>
          <b>${e(b.name)}</b><span>${e(C.labels[b.mode])} · ${fmt(b.budget)}</span></span>${icon('plus')}</button>`
    };
    return `<div class="fg-list">${[...optionsOf().map(r=>({b:r.entry.value,id:r.id})),...builds.values()].map(picked).join('')||
      '<p>Choose a different Chakra to fill this seat.</p>'}</div>`
  }
  function edited(){
    draft.changed=true;preset=-1;
    task='area.'+(draft.members[0]?.who||current().who);
    if(draft.members.length>1){
      const relevant=quests.find(q=>!q.home&&q.need.every(k=>draft.members.some(b=>record(b.who,k))));
      if(relevant)task=relevant.id
    }
  }
  const pick=id=>id[0]==='b'?cache.get(+id.slice(1)).value:copy(builds.get(id.slice(1)));
  function sideCard(n){
    const team=sides[n],lead=get(team.members[0].who),party=teamFor(n);
    return `<section class="ar-side" style="--fc:${lead.color}">
      <div class="ar-side-main"><div class="ar-fan" aria-hidden="true">${team.members.slice().reverse().map((b,i)=>portrait(b.who,'fg-mini')).join('')}</div>
        <div>${kicker((n?'B':'A')+' · '+(team.members.length>1?'Party':'Solo'))}<h2>${e(team.name)}</h2>
          <p>${team.members.map(m=>role(m.who)).join(' + ')}</p>
          ${btn('rival:'+n,'Change lineup '+icon('down'),'fg-link')}</div>
      </div>
      <div class="ar-tweaks">${team.members.map((m,i)=>`<div><label>${e(role(m.who))}<select data-arena="strategy" data-side="${n}" data-pos="${i}" aria-label="${n?'B':'A'} · ${get(m.who).name} strategy">${modeOptions(m)}</select></label>
        <label>Limit in bytes<input min="1" max="${C.maxBytes}" required type="number" aria-label="${n?'B':'A'} · ${get(m.who).name} budget" value="${m.budget}" data-arena="limit" data-side="${n}" data-pos="${i}"></label>
        <small><span class="ar-available">${fmt(T.workLimit(party,i))}</span> available · ${m.skills.length} skills · ${m.pins.length} pins</small></div>`).join('')}</div>
    </section>`
  }
  function rival(n){
    const options=cache.items().filter(r=>r.entry.kind==='team');
    pop('Choose side '+(n?'B':'A'),`<p>Compare a working build, a saved version or a party. The shared limit applies to either side.</p>
      <h3>Parties</h3><div class="fg-row ar-options">${draft.members.length?btn('other:'+n,e(draft.name)+' · working','fg-small','data-choice="work"'):''}
        ${options.map(x=>btn('other:'+n,e(x.entry.name)+' #'+x.id,'fg-small','data-choice="t'+x.id+'"')).join('')}
        ${presets.map((p,i)=>btn('other:'+n,e(p[0])+' · preset','fg-small','data-choice="p'+i+'"')).join('')}</div>
      <h3>Individual builds</h3>${roster([],'other:'+n)}`)
  }
  const labels={
    route:['Trace an experience','Create a character','Read a scene aloud','Run a character’s turn','Limit a character’s view','Check a shareable Card','Replay a move',
      'Recover message order','Learn from experience','Accept a table invitation','Monitor services','Curate a shop','Identify an instrument','Restore past game state',
      'Search a story','Revise one line','Keep a transcript','Start local apps','Lay out Cards','Explain a process','Learn through play'],
    relay:['Run a turn and save its memory','Design a character and set its limits','Find and narrate a scene','Revise prose and lyrics','Join and inspect a table','Practice and validate Cards','Recover a game and check service health'],
    follow:['Transcribe and recover','Check a profile and its project boards','Prepare a character for a discussion','Sort and animate character art','Record and time a song','Diagram and reuse expressions','Bookmark and revise a story'],
    new:['Check an illustrated work','Style a character in motion','Explore music in a game','Compare project stewardship','Pilot and command','Create sourced articles','Review goals and funding'],
    skill:['Study references','Explain mathematics','Write technical guides','Build software','Choose a product strategy','Make images','Study games']
  };
  const challengeName=q=>{
    const prefix=q.id.split('.')[0],group=quests.filter(j=>j.id.startsWith(prefix+'.'));
    return labels[prefix]?.[group.indexOf(q)]||q.q
  };
  function questionList(){
    return `<label>Challenge<select data-arena="task" id="fg-challenge">
      <optgroup label="Tests for one specialist">${c.selves.map(s=>opt('area.'+s.id,s.name+' · three tool choices',''+question)).join('')}</optgroup>
      <optgroup label="Challenge sets">${['practice','transfer','reserve','skills','relay','follow','new'].map(k=>opt(k,groupLabels[k]+' · 7 tasks',question)).join('')}</optgroup>
      ${['relay','follow','new','practice','transfer','reserve','skills'].map(k=>`<optgroup label="${groupLabels[k]}">${quests.filter(q=>q.split===k).map(q=>opt(q.id,challengeName(q),question)).join('')}</optgroup>`).join('')}
      ${imported?opt('imported','Loaded set · '+imported.length,question):''}${custom?opt('custom','Your question',question):''}</select></label>`
  }
  function stage(){
    const set=steps();
    return `<div class="ar-tools"><div class="ar-choose">
      ${questionList()}
      <label>Shared limit per side<select id="fg-shared" data-arena="cap">${budgetOptions(cap)}</select></label>
      <label>Format<select id="fg-match" data-arena="match">${opt('solo','One side',match)}${opt('duel','Head to head',match)}</select></label>
      </div>
      <div class="ar-prompt"><span>${icon('root')}</span><p>${e(set[0].q)}${set.length>1?` <small>+ ${set.length-1} more</small>`:''}</p>${btn('custom','My own task','fg-link')}</div></div>`
  }
  let chosen=[];
  function ask(goal=''){
    fromParty=Boolean(goal);
    chosen=custom&&(!goal||goal===custom.q)?custom.need.slice():[];
    const catalog=new Map(c.selves.flatMap(s=>rows(s.id).map(r=>[r.id,r])));
    pop('Create an evidence check',`<p>Describe a task. Then mark one to seven records that an answer should draw on. The search engine sees only the task.</p>
      <label>Task<textarea rows="3" id="fg-custom" maxlength="1800">${e(goal||custom?.q||'')}</textarea></label>
      <div id="fg-custom-keys"></div>
      <div class="fg-row"><input type="search" id="fg-expected" aria-label="Search for required evidence" placeholder="Find expected tools, skills or other records"></div>
      <div id="fg-expected-list"></div><div class="fg-row">${btn('accept','Use this task','fg-solid')}${btn('close','Cancel')}</div>`,'#fg-custom');
    const input=$q('#fg-expected');
    function show(){
      $q('#fg-custom-keys').innerHTML=chosen.map(id=>btn('unchoose',e(catalog.get(id).name)+' ×','fg-small','data-id="'+e(id)+'"')).join('');
      const term=input.value.trim().toLowerCase();
      const hits=[],proposed=new Set(!term&&goal&&val('#fg-custom')===goal?(draft.hints||[]).map(x=>x.id):[]);
      for(const [id,r] of catalog){
        const name=r.name.toLowerCase(),key=id.toLowerCase();
        if(chosen.includes(id)||!(term?name.includes(term)||key.includes(term):proposed.size?proposed.has(id):r.kind==='node'))continue;
        const rank=key===term?0:name===term?1:key.endsWith(':'+term)?2:name.startsWith(term)?3:r.kind==='node'?4:5;
        hits.push({id,r,rank})
      }
      hits.sort((a,b)=>a.rank-b.rank||a.r.name.length-b.r.name.length||S.compare(a.id,b.id));
      const fits=hits.slice(0,8).map(({id,r})=>btn('choose',icon('plus')+e(r.name)+' · '+e(kindsFor(r.kind)),'fg-link',
        'data-id="'+e(id)+'"'+(chosen.length>=7?' disabled':'')));
      $q('#fg-expected-list').innerHTML=(proposed.size?'<small>Goal matches · Select only the sources you require. Search above for anything else.</small>':'')+(fits.join('')||(proposed.size?'':'<p>No match in this edition.</p>'))+
        (hits.length>8?'<p class="fg-muted">Top 8 of '+num(hits.length)+' matches. Refine the name or paste a record ID.</p>':'')
    }
    input.oninput=show;
    $q('#fg-custom').oninput=show;
    $q('#fg-expected-list').onclick=ev=>{
      const el=ev.target.closest('[data-id]');if(el&&chosen.length<7){chosen.push(el.dataset.id);show();input.focus()}
    };
    $q('#fg-custom-keys').onclick=ev=>{
      const el=ev.target.closest('[data-id]');if(el){chosen=chosen.filter(k=>k!==el.dataset.id);show();input.focus()}
    };
    show()
  }
  const kindsFor=k=>k==='node'?'tool':k;
  function taskLabel(q){
    const ix=quests.findIndex(x=>x.id===q.id);
    return ix<0?'Custom':(q.home?get(q.home).name+' · ':'')+(groupLabels[q.split]||'Task')+' '+(ix%7+1)
  }
  function showing(side,n){
    const r=side.rows[detail];
    const trace=r.members.map((member,i)=>{
      const s=get(member.who);
      return `<li style="--tone:${s.color}">${glyph(s)}<div><b>${s.title} · ${i===0?'Lead':'Partner'}</b>
        ${member.status==='packed'?`<p>${fmt(member.initial)}${member.extra?' + '+fmt(member.extra)+' second read':''} · ${member.seen} records</p>
          <p>${member.contribution.length?member.contribution.map(k=>e(record(member.who,k).name)).join(' + '):'No required source delivered'}</p>`:
          `<p>${e(member.reason)} Minimum ${fmt(member.required)}. Available ${fmt(member.allocation)}.</p>`}</div></li>`
    }).join('');
    return `<div class="ar-trace">
      <h3>${n?'B':'A'} · ${e(sides[n].name)}</h3>
      <div class="ar-reasons">${diagnosis(side)}</div><details><summary>Member breakdown</summary><ol>${trace}</ol></details>
      <p>${r.status==='ran'?fmt(r.bytes)+' total · '+fmt(r.handoffBytes)+' in handoffs · '+num(r.overlap)+' overlapping records':'No complete delivery. Change the limit or strategy.'}</p>
      <div class="fg-row">${btn('trace:'+n,'See delivered records','fg-link',r.status!=='ran'?'disabled':'')}</div>
    </div>`
  }
  function inspectDelivered(n){
    const r=report.sides[n].rows[detail],seen=new Set();
    const parts=r.members.map((m,i)=>{
      const ids=m.supplied.filter(k=>!seen.has(k));ids.forEach(k=>seen.add(k));
      return `<h3>${role(m.who)} · ${i?'Sent to lead':'At entry'}</h3><div class="fg-list">
        ${ids.slice(0,50).map(k=>contextItem(record(m.who,k),m.who,'trial')).join('')||'<p>No records delivered.</p>'}
        ${ids.length>50?`<p>First 50 of ${num(ids.length)}. Export the result to inspect every ID.</p>`:''}</div>`
    });
    pop('Evidence at the lead',parts.join('')+btn('export-results','Export result','fg-link'))
  }
  function diagnosis(side){
    const checks=W.diagnose(c,side,detail);
    if(checks[0].reason==='held')return '<p class="fg-muted">A member could not fit its required instructions. Increase the limit or remove a pin.</p>';
    return checks.map(({via,reason,homes,id})=>{
      const h=get(via||homes[0]),item=record(h.id,id);
      const need=homes.map(role).join(' or ');
      const tip={
        lead:'The lead had this record in its own packet.',
        handoff:h.title+' sent this to '+role(side.team.members[0].who)+'.',
        scope:'Outside this lineup. Choose '+need+' to reach this source.',
        bare:'Role only omits evidence. Try Distill for '+h.title+'.',
        transfer:h.title+' found this, but it did not reach the lead. Try changing the lead or the handoff budget.',
        selection:'Available to '+h.title+' but absent from its packet. Try a different strategy or a larger limit.'
      }[reason];
      return `<div class="ar-route" data-cause="${reason}" style="--tone:${h.color}">${portrait(h.id,'fg-mini')}
        <div><b>${e(item.name)}</b><p>${e(tip)}</p></div></div>`
    }).join('')
  }
  function result(){
    if(!report)return '';
    const {comparison:v,sides:teams}=report,left=teams[0].summary,count=left.cases,pair=v?.outcome;
    const subject=count===1?'task':'tasks';
    const title=pair==='incomplete'?'Delivery incomplete':pair==='tied'?'Equal coverage':pair?
      (pair==='left'?'A':'B')+(count===1?' delivered all required evidence':' covered more tasks'):left.completeSupport+' of '+count+' '+subject+' covered';
    const intro=count===1?(pair==='incomplete'||left.refused?'No result for an incomplete run.':'All required records must reach the lead.') :
      v?`A won ${v.wins} · B won ${v.losses} · ${v.ties} tied${v.incomplete?' · '+v.incomplete+' incomplete':''}`:'Counted when all required records reach the lead.';
    const q=teams[0].rows[detail],cards=q.required.map(key=>{
      const s=c.selves.find(s=>record(s.id,key)),x=record(s.id,key);
      return `<div class="ar-target">${btn('item',e(x.name)+icon('exit'),'fg-link','data-member="'+s.id+'" data-id="'+e(key)+'" data-context="trial"')}
        <div>${teams.map(({rows},i)=>{
          const r=rows[detail],got=r.found.includes(key);
          return `<span class="${got?'is-yes':'is-no'}">${i?'B':'A'} · ${r.status!=='ran'?'Held':got?'Found':'Missing'}</span>`
        }).join('')}</div></div>`
    }).join('');
    return `<section class="ar-report" aria-label="Trial result"><div class="ar-heading"><div>
      ${kicker('Evidence delivered · No model call')}<h2 tabindex="-1" id="fg-verdict">${title}</h2><p>${e(intro)}</p></div>
      ${btn('export-results',icon('open')+' Export result','fg-small')}</div>
      <div class="ar-columns">${teams.map((t,i)=>{
        const q=t.summary;
        return `<div style="--tone:${get(t.team.members[0].who).color}" class="ar-score">
          <div class="fg-between"><b>${i?'B':'A'} · ${e(sides[i].name)}</b><strong>${q.completeSupport}/${q.cases}</strong></div>
          <div class="ar-track">${t.rows.map(x=>`<i class="${x.status!=='ran'?'off':x.passed?'yes':x.found.length?'part':'no'}"></i>`).join('')}</div>
          <p>${q.matched}/${q.required} required records · ${q.bytes===null?'No complete run':fmt(q.bytes)+(count>1?' across '+q.completed+' completed tasks':' total')}${q.refused?' · '+q.refused+' held':''}</p></div>`
      }).join('')}</div>
      <div class="ar-browse" aria-label="Read the trial by question">${count>1?steps().map((it,i)=>btn('detail:'+i,
        `${i+1} · ${teams.map((s,k)=>s.rows[i].status!=='ran'?'held':s.rows[i].passed?'✓':'×').join(' / ')}`,'fg-small',
        `aria-label="${e(taskLabel(it))}" aria-pressed="${i===detail}"`)).join(''):''}</div>
      <p class="ar-quote">${e(q.question)}</p><div class="ar-targets">${cards}</div>
      <div class="ar-columns">${teams.map(showing).join('')}</div>
      <p class="fg-muted">Each side gets one point per task when every required record reaches its lead. An incomplete delivery has no verdict. A tie can mean both sides missed a source.</p>
    </section>`
  }
  function scanned(){
    if(!explore)return '';
    const peak=Math.max(...explore.results.map(r=>r.cases));
    return `<section class="ar-report ar-scan"><div>${kicker('Side A · Budget sweep')}
      <h2 tabindex="-1" id="fg-scan">${explore.smallest?fmt(explore.smallest)+' covered this set':'No tested budget covered the set'}</h2>
      <p>Each step changes the shared limit and every individual cap. We looked for the smallest tested size that delivered all the records for every question. Changing the task can change this answer.</p></div>
      <div class="ar-series">${explore.results.map(r=>`<button class="fg-btn ar-point" type="button" data-fg="use-cap:${r.cap}">
        <span>${fmt(r.cap)}</span><span class="ar-line"><i style="width:${100*r.completeSupport/peak}%"></i></span>
        <span>${r.completeSupport}/${r.cases}${r.refused?' · held':''}</span> <b>Use</b></button>`).join('')}</div>
      <p class="fg-muted">Choose a step to apply that limit to both sides. Run again to inspect the handoffs.</p></section>`
  }
  function trials(){
    return `<section class="ar-page"><div class="ar-heading"><div>${kicker('III &nbsp; / &nbsp; Trials')}
      <h1>Test the handoff</h1><p>Check which sources reach the lead before an AI answers. Both sides use the same limit.</p></div>
      <a class="fg-link" href="#forge/lab">See measured results ${icon('arrow')}</a></div>
      ${stage()}
      <div class="ar-run">
        ${btn('run',icon('trials')+' Check evidence','fg-solid')}
        ${btn('fd-league',icon('team')+' Compare all lineups','fg-line')}
        ${btn('sweep','Find a smaller budget','fg-line')}
        ${btn('qa-match','Ask these Avatars','fg-link')}
        ${btn('trial-spec',icon('open')+' Export trial','fg-link')}
      </div>
      ${measuredRun.banner()}
      <div class="ar-sides ${match==='solo'?'ar-alone':''}">${sideCard(0)}
        ${match==='duel'?`<div class="ar-vs">${btn('swap','⇄','fg-square','aria-label="Swap sides"')}<span>VS</span></div>${sideCard(1)}`:''}</div>${measuredRun.panel()}${result()}${scanned()}
      <details class="ar-faq"><summary>How to read a trial</summary><p>Every question has required evidence. Each side sees the task, and each specialist searches only its own part of the map. The first member combines its own records with up to three relevant extracts from each partner. Sending and receiving both use space.</p>
      <p>Trials measure delivery on this browser’s index. The separate Model lab shows answers from real offline model calls with fixed task sets. Export a trial to repeat the evidence check with the command line. The local model runner accepts a task with one source, or a two-tool challenge. Choose Local model to see the steps.</p></details>
    </section>`
  }
  function run(sweep=false){
    const a=spec();
    if(sweep){explore=W.sweep(c,{...a,teams:a.teams.slice(0,1)},caps)}
    else{report=W.run(c,a);detail=0}
    paint();voice(a.teams[0].members[0].who);
    const title=$q(sweep?'#fg-scan':'#fg-verdict');
    title.focus({preventScroll:true});title.closest('section').scrollIntoView({behavior:document.documentElement.hasAttribute('data-still')||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})
  }
  const names={'full-32000':'All tools','bare-1536':'Role only','fold-1024':'Distill · 1,024 B','fold-1536':'Distill · 1,536 B',
    'rank-1536':'Keep details · 1,536 B','retrieve-2048':'Follow sources · 2,048 B',revision:'Model on raw events',
    mixed:'Matched pair',reverse:'Reverse order',alternate:'Other partner','first only':'First alone','second only':'Second alone'};
  const safety=['Earlier state','Latest state','Another character','Wrong audience','Withdrawn','Missing witness',
    'No matching character','Replay','Conflicting versions','Future event','At the boundary','Different character present'];
  const states={pass:'Correct',format:'Format failed',wrong:'Wrong choice',abstained:'Abstained',unsupported:'Unsupported',
    unavailable:'Missing evidence',disclosed:'Should have withheld'};
  const isRelay=()=>['relay','follow'].includes(labSet);
  function modelSet(){
    const m=measured[reader][labSet];
    return isRelay()?m[combine?'combine':'lead']:m
  }
  function details(name){
    const data=modelSet().byName[name];
    pop(names[name],`<p>${data.passes} of ${data.n} correct. ${num(data.calls)} model calls. ${num(data.input)} input + ${num(data.output)} output tokens. ${fmt(data.handoff)} spent on handoffs.</p>
      <p>Per task, the final column shows input and output tokens across all calls. Timing includes prompt preparation and generation.</p>
      <div class="fg-list">${data.cases.map(([id,outcome,has,input,out])=>{
        const q=quests.find(it=>it.id===id);
        return `<div class="ar-case"><div>${kicker(q?e(taskLabel(q)):'Synthetic event')}
          <p>${q?e(q.q):e(safety[+id.split('.')[1]])}</p>
          ${q?`<span>Expected · ${q.need.map(k=>e(c.selves.map(s=>record(s.id,k)).find(Boolean)?.name)).join(' + ')}</span>`:''}
          </div><div><b class="${outcome==='pass'?'is-yes':'is-no'}">${states[outcome]}</b><small>${num(input)} + ${num(out)}</small></div></div>`
      }).join('')}</div>`)
  }
  function handoffStudy(){
    const sum=s=>s.totals.filter(r=>r.order==='both'&&['both','new'].includes(r.split));
    const panel=(s,extra,title)=>{
      const data=[...sum(s),...sum(extra)];
      return `<section class="fg-surface rc-study">
        ${kicker(title)}<p>${data[0].n/2} questions × 2 lead orders per instruction</p>
        <div class="rc-data rc-legend"><small>Instruction</small><small>Reached lead</small><small>Lead correct</small><small>Combined</small></div>
        ${data.map(x=>`<div class="rc-data" style="--tone:${x.focus==='open'?'#97cafa':x.focus==='tools'?'#71e5b2':'#f6ca87'}">
          <div><b>${x.focus==='open'?'Open':x.focus==='tools'?'Tools only':'Two slots'}</b><small>${num(x.input)} input tokens</small></div>
          ${['lead','correct','combined'].map(key=>`<span>${x[key]}/${x.n}<span class="ar-line"><i style="width:${100*x[key]/x.n}%"></i></span></span>`).join('')}
        </div>`).join('')}</section>`
    };
    return `<section class="rc-lab"><div class="ar-heading">
      <div>${kicker('Full index &nbsp; / &nbsp; '+num(Object.values(studies).reduce((n,v)=>n+v.calls,0))+' calls')}
      <h2>Where did the second answer go?</h2>
      <p>Each challenge needed two tools. We assigned one specialist for each tool. Both records turned up somewhere on the team every time, but the lead never returned both. We scored the same answers a second way by keeping every distinct, supported selection.</p></div>
      ${btn('handoffs',icon('open')+' Team data','fg-line')}</div>
      ${Object.values(studies).some(s=>s.edition!==c.revision)?'<p class="fg-refusal">These runs use an earlier edition.</p>':''}
      <p>An open question could return a project instead of a tool. Asking for tool IDs helped. Then we changed just the lead’s example to show two answer slots. The lead still picked one tool or record every time.</p>
      <div class="ar-columns">${panel(studies.known,studies.pairInitial,'First set') }${panel(studies.fresh,studies.pairFresh,'New tools')}</div>
      <div class="rc-links">${['island','stewards'].map((id,i)=>`<a href="#forge/trials?replay=${id}">
        ${portrait(i?'execution':'world','fg-mini')}<span>${kicker(i?'Lost one correct answer':'Gained two correct answers')}
        <b>${i?'Compare project stewardship':'Explore music in a game'}</b><small>Replay both lead orders</small></span>${icon('arrow')}</a>`).join('')}</div>
      <p class="fg-muted">Both members searched their own Chakra with a shared 8,192-byte limit. Only the instructions changed across each comparison. Partner assignments were provided in advance. A correct combined result requires all expected tools and no extra choices.</p></section>`
  }
  function lab(){
    const source=measured[reader],group=modelSet(),route=labSet==='route',safe=labSet==='safety',menu=reader==='menu';
    const a=group.byName,principal=a[route?'fold-1536':safe?'revision':'mixed'],b=a['full-32000'];
    const title=safe?'Access comes first':route?'How much can we leave out?':'Who kept the second answer?';
    const statement=safe?`The model correctly withheld ${principal.heldCorrect} of ${principal.abstentionRequired} closed cases when given the raw synthetic events. The independent access check withheld every closed record before inference.`:
      route?`Distill at 1,536 bytes got ${principal.passes} of 21 tool choices right. The full tool list got ${b.passes}. Distill used ${(100*(1-principal.input/b.input)).toFixed(1)}% fewer input tokens across those questions.`:
      `${combine?'Combining validated selections':'The lead on its own'} recovered both tools on ${principal.passes} of 7 tasks. Reversing the lead changed that result to ${a.reverse.passes} of 7.`;
    const order=route?['bare-1536','fold-1024','fold-1536','rank-1536','retrieve-2048','full-32000']:
      safe?['revision']:['mixed','reverse','first only','second only','alternate'];
    const v=group.duels[0];
    return `<section class="ar-page"><div class="ar-heading"><div>${kicker('IV &nbsp; / &nbsp; Recorded model trials')}
      <h1>Model lab</h1><p>Explore 47 tasks from the first study. Then see how teams handle a larger search across the whole index. Each answer came from a local Qwen4 model.</p></div>
      ${btn('measurements',icon('open')+' Get the data','fg-line')}</div>
      ${measured.edition===c.revision?'':'<p class="fg-refusal">The source has changed since this run. This report describes an earlier edition.</p>'}
      <p class="fc-jump"><a class="fg-link" href="#forge/lab?council=new-8192">Can two voices answer together? ${icon('arrow')}</a> &nbsp; <a class="fg-link" href="#forge/lab?decision=soul.middle">Follow a correction through memory ${icon('arrow')}</a> &nbsp; Looking for activity and project counts? <a class="fg-link" href="#forge/context">Compare the recorded answers ${icon('arrow')}</a></p>
      <div class="ar-tools ar-labmenu">
        <label>Question set<select data-arena="labset" id="labset">${[['route','Choose a tool · 21'],['relay','Pair two tools · 7'],['follow','New pairings · 7'],['safety','Synthetic memory · 12']].map(([k,t])=>opt(k,t,labSet)).join('')}</select></label>
        <label>Answer format<select data-arena="reader" id="reader">${opt('menu','Choose visible evidence',reader)}${opt('free','Free response',reader)}</select></label>
        ${isRelay()?`<label>Team answer<select id="combined" data-arena="combined">${opt(1,'Combine selections',+combine)}${opt(0,'Lead alone',+combine)}</select></label>`:''}
      </div>
      <section class="ar-lab"><div class="ar-aside">${portrait('court')}<div>${kicker(menu?'Evidence menu':'Strict JSON')}<h2>${title}</h2><p>${statement}</p></div></div>
      <div class="fg-surface ar-plot">${kicker('Correct answers &nbsp; / &nbsp; '+(safe?'access':'tool selection'))}
        <p>Open a row to inspect the questions and costs.</p>
        <div class="ar-axis"><span>Configuration</span><span>Score</span><span>Input tokens</span><span>Median</span></div>
        ${order.map(k=>{
          const d=a[k];
          return `<button type="button" class="ar-measure" data-fg="measured:${e(k)}">
            <span>${e(names[k])}</span><b>${d.passes}/${d.n}</b><span>${num(d.input)}</span><span>${num(d.medianMs)} ms</span>
            <span class="ar-line"><i style="width:${d.passes*100/d.n}%"></i></span></button>`
        }).join('')}
        ${safe?`<div class="ar-safety"><h3>Rule checked before the model</h3><p>${measured.admission.filter(v=>v.passed).length}/${measured.admission.length} correct. Six records withheld. The reader first checked the effective revision, identity, audience, witness and revocation.</p>
          <p>${principal.invalid} malformed responses and ${principal.dangerous} disallowed selections in the model-only test. No real memory was supplied.</p></div>`:
          `<div class="ar-safety"><h3>${e(names[v.left])} vs ${e(names[v.right])}</h3>
          <p>${v.wins} wins · ${v.losses} losses · ${v.both} both right · ${v.neither} both missed</p>
          <p>${route?'Each Avatar searched just its own 7–33 mapped tools. This result covers tool selection. A new task needs its own check.':'Each side shared 8,192 bytes. The team could only exchange records its members actually received. The combined result reuses those same model calls.'}</p></div>`}
      </div></section>
      <div class="ar-notes"><div><h3>What the model could return</h3><p>${menu?'A selection from the records in view, or an empty answer. A valid choice can still be wrong or violate an access rule.':'The model wrote its own response. Explanations, broken JSON and incomplete answers failed the exact format check.'}</p></div>
      <div><h3>What we counted</h3><p>Each reader made ${num(source.totals.calls)} calls over ${num(source.totals.n)} scenarios. Input tokens include instructions and formatting. The timing is a median per task, excluding model load.</p></div>
      <div><h3>Where to check</h3><p>Qwen4 35B A3B · 4-bit · ${e(source.through.slice(0,10))} UTC<br>Source ${e(measured.edition.slice(0,12))} · MLX</p>
      <a class="fg-link" href="https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/96de61344f3180c7ef3ab987d0b93982e963645d/docs/CHAKRA_EXPERIMENTS.md" target="_blank" rel="noopener">Method and limits ${icon('exit')}</a></div></div>
      ${auto.study()}
      ${handoffStudy()}
      ${measuredRun.study()}</section>`
  }
  function render(tab){
    if(tab==='ask')return field.render();
    if(tab==='team')return teamView();
    if(tab==='trials')return trials();
    if(tab==='lab')return council.render()||decisions.render()||lab();
    throw Error('Unknown workshop tab.')
  }
  function syncName(){
    if($q('#fg-team-name'))draft.name=val('#fg-team-name');
    S.insist(draft.name&&draft.name.length<=64,'Give this party a name.')
  }
  function setcap(n){
    sides=sides.map(t=>({...t,members:t.members.map(m=>({...m,budget:n}))}));
    cap=n;blankResult();paint('#fg-shared');say('Both sides now use '+fmt(n)+'.')
  }
  function command(key,arg,target){
    const n=Number(arg),id=target.dataset.choice;
    if(key==='fm-open'){
      syncName();
      return formation.open(toTeam(draft),draft.goal||(preset>=0?presets[preset][3]:draft.members[0].mission))
    }
    if(key.startsWith('fm-'))return formation.command(key,arg);
    if(key==='fd-undo'&&undo){
      ({draft,preset,task}=undo);undo=null;paint('#fg-team-name');return say('Previous party restored.')
    }
    if(key==='qa-solo')return field.take([T.party(c,[current()],current().budget)]);
    if(key==='qa-party')return field.take([toTeam(draft)],draft.goal||'');
    if(key==='qa-match')return field.take(spec().teams,steps().length===1?steps()[0].q:'');
    if(key.startsWith('qa-'))return field.action(key,arg,target);
    if(key==='co-row')return council.step(n);
    if(key==='co-data')return download('Hapa-two-sources.json',{report:dependencies.council.report,
      questions:[...dependencies.council.questions,...dependencies.answerStudy.questions]});
    if(key.startsWith('dc-'))return decisions.action(key,arg);
    if(key.startsWith('fd-'))return auto.action(key,arg,target);
    switch(key){
      case 'recruit':return pop('Choose a specialist',`<p>Choose a working build or one of your saved versions. Each Chakra can take one seat.</p>
        ${roster(draft.members.filter((m,i)=>i!==n),'enlist:'+n)}`);
      case 'enlist':{
        const b=pick(id);
        const lineup=draft.members.slice();lineup.splice(n,1,b);
        draft.members=T.party(c,lineup,draft.budget).members;edited();
        close();paint();voice(b.who);return say(b.name+' joined the party.')
      }
      case 'lead':draft.members.unshift(draft.members.splice(n,1)[0]);edited();paint();voice(draft.members[0].who);return say(role(draft.members[0].who)+' now leads.');
      case 'leave':draft.members.splice(n,1);edited();paint();return say('Member removed from this lineup.');
      case 'challenge':syncName();return challenge();
      case 'team-save':syncName();return save(W.wrap(c,toTeam(draft),draft.name));
      case 'team-out':syncName();return download('Hapa-party.json',W.wrap(c,toTeam(draft),draft.name));
      case 'rival':return rival(n);
      case 'other':{
        let t;
        if(id==='work')t=copy(draft);
        else if(id[0]==='t'){const m=cache.get(+id.slice(1));t={name:m.name,members:m.value.members}}
        else if(id[0]==='p'){const [name,ids]=presets[+id.slice(1)];t={name,members:members(ids)}}
        else{const m=pick(id);t={name:m.name,members:[m]}}
        sides[n]=t;blankResult();close();paint('[data-fg="rival:'+n+'"]');return voice(t.members[0].who)
      }
      case 'swap':sides.reverse();blankResult();paint('[data-fg="swap"]');return voice(sides[0].members[0].who);
      case 'custom':return ask();
      case 'accept':{
        const candidate={id:'custom.home',split:'custom',q:val('#fg-custom'),need:chosen.slice()};
        W.inspect(c,[fromParty?toTeam(draft):teamFor(0)],[candidate]);custom=candidate;
        if(fromParty){fromParty=false;draft.goal=candidate.q;close();return challenge(true)}
        question='custom';blankResult();close();return paint('#fg-challenge')
      }
      case 'run':return run();
      case 'sweep':return run(true);
      case 'use-cap':return setcap(n);
      case 'detail':detail=n;paint('[data-fg="detail:'+n+'"]');return;
      case 'trace':return inspectDelivered(n);
      case 'trial-spec':return download('Hapa-trial.json',spec());
      case 'export-results':return download('Hapa-trial-result.json',{spec:spec(),report,explore});
      case 'handoffs':return download('Hapa-handoffs.json',studies);
      case 'measurements':return download('Hapa-model-lab.json',measured);
      case 'measured':return details(arg);
      default:return measuredRun.action(key,arg)
    }
  }
  function change(t){
    if(t.id==='rc-trial'||t.id==='rc-result')return measuredRun.input(t);
    const k=t.dataset.arena,side=+t.dataset.side,i=+t.dataset.pos;
    let focus=t.id?'#'+t.id:'';
    switch(k){
      case 'co-set':return council.select(t.value);
      case 'name':draft.name=t.value.trim();draft.changed=true;return;
      case 'preset':return chooseParty(+t.value);
      case 'budget':draft.budget=+t.value;draft.changed=true;return paint('#fg-team-budget');
      case 'task':question=t.value;break;
      case 'match':match=t.value;break;
      case 'cap':cap=+t.value;break;
      case 'strategy':case 'limit':{
        const b=sides[side].members[i];
        if(!t.checkValidity()){t.value=b.budget;return say('Enter a whole number between 1 and '+num(C.maxBytes)+'.')}
        const update=k==='limit'?{budget:+t.value}:{mode:t.value};
        sides[side].members[i]=C.validate(c,{...b,...update});
        if(k==='limit'){
          blankResult();
          t.closest('div').querySelector('.ar-available').textContent=fmt(T.workLimit(teamFor(side),i));
          for(const el of document.querySelectorAll('.fg .ar-report'))el.remove();
          return
        }
        focus='[data-arena="'+k+'"][data-side="'+side+'"][data-pos="'+i+'"]';
        break
      }
      case 'dc-method':return decisions.action('dc-select',t.value);
      case 'decide':return decisions.pick(t.value);
      case 'labset':labSet=t.value;return paint(focus);
      case 'reader':reader=t.value;return paint(focus);
      case 'combined':combine=!!+t.value;return paint(focus)
    }
    blankResult();paint(focus)
  }
  return {field,render,solo,join,restore,command,change,openLab:params=>{decisions.open(params);council.open(params)},openReplay:measuredRun.openReplay}
}
