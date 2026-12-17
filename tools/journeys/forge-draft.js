// The two modes deliberately ask different questions. Discovery has no answer
// key. A league requires one and calls the same grader as the trial screen.
function makeForgeDraft(deps,actions){
  'use strict';
  const {c,C,S,W,scouting,e,num,fmt,icon,btn,kicker,glyph,portrait,get,record,role,cache,pop,
    close,budgetOptions,$q,val}=deps,D=ChakraDraft;
  const {report,tasks}=scouting;
  const samples=[
    ['Character & song','Design a recurring character and make a music video that cuts on the beat.'],
    ['Research notes',tasks[3].q],
    ['Session recovery','Convert a voice recording to a searchable transcript and verify its backup.']
  ];
  let goal='',result=null,rivals=[],filter='all',page=0,chosen=null,trace=0,labels=[],saved=true;
  const omit=message=>`<p class="fg-refusal">${e(message)}</p>`;
  function entries(others){
    const local=saved?cache.items():[];
    labels=others.map(v=>v.name).concat(local.map(v=>'#'+v.id+' · '+v.entry.name));
    return [...others,...local.map(x=>x.entry)]
  }
  const via=id=>result.rank.find(t=>t.id===id);
  const names=t=>t.who.map(role).join(' + ');
  const spelling=t=>t.entries.map(i=>labels[i]).filter(Boolean).join(' · ');
  const heading=t=>spelling(t)?names(t)+' · '+spelling(t):names(t);
  const sigils=t=>`<span class="fd-sigils" aria-hidden="true">${t.who.map(id=>
    `<span style="--tone:${get(id).color}">${portrait(id,'fg-mini')}</span>`).join('')}</span>`;
  const size=n=>['','Solo','Pair','Trio'][n];
  const savedToggle=()=>cache.info().count?
    `<label class="fd-check"><input type="checkbox" id="fd-saved"${saved?' checked':''}>Include ${cache.info().count} saved setups</label>`:'';
  function run(input){
    const host=$q('#fd-output'),popup=$q('.fg-window');
    const alive=()=>host?.isConnected&&popup?.open&&host===$q('#fd-output');
    result=null;
    const iter=D.evaluate(c,input);
    host.innerHTML=`<p role="status" tabindex="-1" class="fd-busy">Checking lineups on this device…</p>`;
    const control=$q('[data-fg="fd-search"]');
    if(control)control.disabled=true;
    function frame(){
      if(!alive())return;
      try{
        const start=performance.now();
        let next;
        do{
          next=iter.next();
          if(!next.done&&next.value)host.firstChild.textContent='Checking lineups · '+next.value.done+' of '+next.value.total+' questions';
        }while(!next.done&&performance.now()-start<21);
        if(!next.done)return requestAnimationFrame(frame);
        if(control)control.disabled=false;
        result=next.value;
        if(input.mode==='draft'){
          chosen=result.pick;
          displayDraft()
        }else{
          const first=result.pick??result.rank[0].id;
          const other=result.rank.find(t=>t.size===1&&t.id!==first&&!t.refused)||result.rank.find(t=>t.id!==first);
          rivals=[first,other.id];filter='all';page=0;
          displayLeague()
        }
      }catch(err){
        if(control)control.disabled=false;
        host.innerHTML=omit(err.message)
      }
    }
    requestAnimationFrame(frame)
  }
  function openDraft(){
    const state=actions.current();
    goal=state.goal||goal||samples[0][1];
    pop('Find a party for your goal',`<div class="fd-search">
      <label>What do you want to accomplish?<textarea id="fd-goal" rows="2" maxlength="1800">${e(goal)}</textarea></label>
      <label>Shared limit<select id="fd-limit">${budgetOptions(Math.min(65536,state.cap))}</select></label>
      ${btn('fd-search',icon('find')+' Suggest a party','fg-solid')}
    </div><div class="fg-between fd-actions"><div class="fg-row">${samples.map(([name],i)=>btn('fd-fill:'+i,name,'fg-link')).join('')}</div>${savedToggle()}</div>
    <div id="fd-output"><div class="fd-intro">${glyph(get('soul'))}
      <p>Describe a goal in your own words. Forge looks for tools, skills and other records, then checks which lineups can get them to the lead. Your question stays on this device.</p></div></div>`,
      '#fd-goal','fd-window');
    const expire=()=>{
      const output=$q('#fd-output');
      const fresh=output.cloneNode(false);output.replaceWith(fresh);
      $q('[data-fg="fd-search"]').disabled=false;
      goal=val('#fd-goal');
      if($q('#fd-saved'))saved=$q('#fd-saved').checked;
      result=null
    };
    for(const node of [$q('#fd-goal'),$q('#fd-limit'),$q('#fd-saved')])if(node)node.oninput=expire;
    $q('#fd-goal').onkeydown=event=>{
      if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){
        event.preventDefault();
        $q('[data-fg="fd-search"]').click()
      }
    }
  }
  function search(){
    goal=val('#fd-goal');
    const state=actions.current();
    const extras=state.entries;
    run(D.request(c,'draft',goal,Number(val('#fd-limit')),entries(extras)))
  }
  function chooseBucket(n){
    const ranked=result.rank.filter(t=>n==='saved'?t.entries.length:t.size===n);
    return ranked.find(t=>t.matched)||ranked[0]
  }
  const draftTabs=()=>[1,2,3,'saved'].map(n=>{
    const t=chooseBucket(n);
    return !t||(n==='saved'&&chooseBucket(t.size)?.id===t.id)?'':btn('fd-show:'+t.id,(n==='saved'?'Your setups':size(n))+
      ' · '+(t.refused?'over limit':t.matched+'/'+t.required),'fg-small',
      'aria-pressed="'+(chosen===t.id)+'"'+(t.refused?' disabled':''))
  }).join('');
  function displayDraft(focus=false){
    const host=$q('#fd-output');
    if(!result.hints.length){
      host.innerHTML=omit('No direct match in this edition. Name a tool, a material or an action. No lineup has been selected.');
      return
    }
    if(chosen===null){
      host.innerHTML=omit(result.rank.every(r=>r.refused)?'No lineup fits. Increase the shared limit.':
        'The lead did not receive a matching record. Raise the limit or use more specific words.');
      return
    }
    const item=via(chosen),members=D.materialize(c,result.input,[item.id])[0].members;
    const uncovered=result.unmatched.slice(0,12);
    const detail=members.map((m,i)=>`<div style="--tone:${get(m.who).color}">
      ${portrait(m.who)}<span>${kicker((i?'Member '+(i+1):'Lead')+' · '+get(m.who).name)}
      <b>${e(role(m.who))}</b><small>${e(C.labels[m.mode])}</small></span></div>`).join('');
    const matches=result.hints.map((r,i)=>{
      const from=item.sources.find(s=>s.i===i);
      return `<li style="--tone:${from?get(from.via).color:'#9bacc3'}">
        <div><b>${e(r.name)}</b><small>${from?(item.who[0]===from.via?'Lead · ':'From ')+role(from.via):'Didn’t reach the lead'}</small></div>
        <p>${e(r.line)}</p></li>`
    }).join('');
    const summary=item.id===result.pick?'Suggested lineup':item.matched===item.required?'Alternative with full coverage':'Alternative';
    host.innerHTML=`<div class="fg-between fd-top"><div>${kicker(summary)}<h3>${e(heading(item))}</h3></div>
      <div class="fg-row" aria-label="Best available by group size">${draftTabs()}</div></div>
      <div class="fd-scene"><div><div class="fd-portraits">${detail}</div>
        <div class="fd-spend">${fmt(item.bytes)} used · ${fmt(item.handoffBytes)} in handoffs · ${item.overlap} duplicate records</div>
        <div class="fg-row">${btn('fd-adopt','Use this lineup '+icon('arrow'),'fg-solid')}
          ${btn('fd-input',icon('open')+' Export search','fg-link')}</div></div>
      <div><h3>${item.matched} of ${item.required} likely matches reached the lead</h3>
        <ul class="fd-evidence">${matches}</ul>
        ${uncovered.length?`<small>Words without a direct match · ${e(uncovered.join(', '))}${result.unmatched.length>12?'…':''}</small>`:''}</div></div>
      <details class="fd-about"><summary>How Forge compared ${num(result.rank.length)} lineups</summary>
        <p>Each person searches their own records. The lead gets its own choices and short notes from partners. A handoff counts twice, once to send and once to receive. The search favors the highest ranked matches, then fewer members and lower cost. The first member leads.</p>
        <p>Matching words in descriptions can miss intent. You decide what evidence really matters in Trials. No AI answered this question. Exporting saves your question and the compared setups to a local file.</p>
      </details>`;
    if(focus)host.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    else host.querySelector('h3')?.setAttribute('role','status')
  }
  function openLeague(){
    const {spec,entries:other}=actions.trial();
    const count=spec.questions.length;
    const cap=spec.teams[0].budget;
    S.insist(cap<=65536,'Choose a shared limit up to 64 KiB for the league.');
    pop('Compare every lineup',`<div class="fg-between fd-subtitle">
        <p>${count} ${count===1?'question':'questions'} · ${fmt(cap)} per side per question · Evidence only</p>
        ${savedToggle()}</div><div id="fd-output"></div>`,'','fd-window');
    const runAgain=()=>{
      const out=$q('#fd-output');
      out.replaceWith(out.cloneNode(false));
      if($q('#fd-saved'))saved=$q('#fd-saved').checked;
      run(D.request(c,'league',spec.questions,cap,entries(other)))
    };
    if($q('#fd-saved'))$q('#fd-saved').oninput=runAgain;
    runAgain()
  }
  const keyOf=t=>t.refused?'Held':t.completeSupport+'/'+t.completed;
  function displayLeague(focus){
    const host=$q('#fd-output'),{rank,input}=result;
    const keep=rank.filter(t=>filter==='all'||String(t.size)===filter||filter==='mine'&&t.entries.length);
    const count=6,begin=page*count;
    const table=keep.slice(begin,begin+count).map(t=>{
      const selected=rivals.indexOf(t.id);
      return `<li class="fd-row" data-slot="${selected}">
        <div>${sigils(t)}<span><b>${e(names(t))}</b>
          <small>${e(spelling(t)||'Standard · '+size(t.size))}</small></span></div>
        <div><b>${keyOf(t)}</b><small>${t.refused?num(t.refused)+' over limit':t.matched+'/'+t.required+' sources'}</small></div>
        <div><b>${t.refused?'—':fmt(t.bytes)}</b><small>${t.refused?'Incomplete':fmt(t.handoffBytes)+' in notes'}</small></div>
        <div>${['A','B'].map((s,i)=>btn('fd-assign:'+t.id,s,'fg-small','data-side="'+i+'" aria-pressed="'+(selected===i)+'" aria-label="Side '+s+' · '+e(heading(t))+'"')).join('')}</div>
      </li>`
    }).join('');
    const best=rank[0],complete=rank.filter(x=>!x.refused).length;
    const leader=result.pick===null?'No complete lineup delivered a match':best.completeSupport?
      names(best)+' covered '+best.completeSupport+' of '+input.value.length:'No lineup delivered every source for a question';
    const sides=rivals.map((id,n)=>{
      const t=via(id);
      return `<div class="fd-current"><b>${n?'B':'A'}</b><span>${e(heading(t))}
        <small>${t.refused?num(t.refused)+' held':keyOf(t)+' complete · '+num(t.overlap)+' duplicates'}</small></span></div>`
    }).join('');
    host.innerHTML=`<div class="fd-scorehead"><div>${kicker(num(complete)+' of '+rank.length+' lineups fit every question')}
        <h3>${e(leader)}</h3></div><div class="fg-row">${[['all','All'],['1','Solo'],['2','Pair'],['3','Trio'],['mine','Your setups']].map(
        ([k,v])=>btn('fd-filter:'+k,v,'fg-small','aria-pressed="'+(filter===k)+'"')).join('')}</div></div>
      <div class="fd-vs">${sides}${btn('fd-compare',icon('trials')+' Compare A & B','fg-solid')}</div>
      <div class="fd-row fd-columns"><div>Lead first</div><div>Complete</div><div>Total bytes</div><div>Assign</div></div>
      <ol class="fd-board">${table}</ol>
      <div class="fg-between fd-nav"><div class="fg-row">
        ${btn('fd-prev','← Back','fg-small',!page?'disabled':'')}
        <small role="status">${keep.length?begin+1:0}–${Math.min(begin+count,keep.length)} of ${keep.length}</small>
        ${btn('fd-next','Next →','fg-small',begin+count>=keep.length?'disabled':'')}
      </div>${btn('fd-input',icon('open')+' Export setup','fg-link')}&nbsp;${btn('fd-report',icon('open')+' All results','fg-link')}</div>
      <details class="fd-about"><summary>Scoring, limits and ties</summary>
        <p>We compare every order of one, two and three different specialists, your current sides and any included saved versions. Identical configurations share one result. Standard builds can use their whole allocation. Your builds keep their own smaller limits.</p>
        <p>Every required source must reach the lead for a question to count as complete. We rank by complete questions, then required records delivered, then fewer members and fewer bytes. A high rank here measures which records arrived. The model may still add an unrelated choice. Costs include sending and receiving notes. Duplicates count records seen by more than one member, summed across questions. Teams that do not fit every question come last.</p>
        <p>These are evidence checks. Choose any two sides for details or a separate model run. Exported files include your tasks and the settings you chose to compare.</p></details>`;
    if(focus)host.querySelector(focus)?.focus({preventScroll:true})
  }
  function study(){
    const data=report.totals.filter(t=>typeof t.size==='number');
    if(c.revision!==report.edition)return omit('This team study used a previous edition.');
    return `<section class="fd-study">
      <div class="ar-heading"><div>${kicker('Party selection &nbsp; / &nbsp; '+num(report.calls)+' local calls')}
        <h2>When did an extra member hurt?</h2>
        <p>Seven new questions each needed two tools from different Chakras. Forge chose lineups from the words of the question. The pairs returned six exact sets. The trios found both tools each time but six also chose a third, unrelated record.</p></div>
        ${btn('fd-study-out',icon('open')+' Study data','fg-line')}</div>
      <div class="fd-study-grid">${data.map(t=>`<div class="fg-surface" style="--tone:${['','#9dbdf7','#77e8c0','#e8b8ff'][t.size]}">
        <div class="fg-between">${kicker(size(t.size))}<span>${num(t.input)} input tokens</span></div>
        <div class="fd-tally"><b>${t.exact}/${t.n}</b> exact sets</div><div class="fd-marks">${
          report.rows.map((r,i)=>{
            const v=r.orders.find(o=>o.size===t.size);
            return btn('fd-case:'+i,icon(v.exact?'check':'close'),'fd-mark','aria-label="Task '+(i+1)+' · '+size(t.size)+' · '+(v.exact?'exact':'miss')+'" aria-pressed="'+(i===trace)+'" data-good="'+v.exact+'"')
          }).join('')}</div><p>${t.complete}/${t.n} delivered both to the lead<br>${t.lead}/${t.n} returned both in the lead’s answer</p></div>`).join('')}</div>
      <div id="fd-readback">${readback()}</div>
      <p class="fg-muted">Each side had ${fmt(report.budget)}. The same local model made every choice. An exact set includes all distinct selections across that lineup with no extras. A solo could search only one Chakra. The best pair and trio could have different leaders. These results describe this task set.</p>
    </section>`
  }
  function readback(){
    const row=report.rows[trace],q=tasks.find(t=>t.id===row.id);
    const title=id=>c.selves.map(s=>record(s.id,id)).find(Boolean)?.name||id;
    return `<div class="fd-read"><div>${kicker('Question '+(trace+1)+' of '+report.rows.length)}
      <h3>${e(q.q)}</h3><p>Expected · ${e(q.need.map(title).join(' + '))}</p>
      ${btn('fd-load:'+trace,'Open pair vs trio '+icon('arrow'),'fg-link')}</div>
      <div>${row.orders.slice().sort((a,b)=>a.size-b.size).map(v=>`<div class="fd-case"><b>${size(v.size)}</b><span>${
        v.members.map((k,i)=>{
          const s=v.slots.find(slot=>slot.who===k);
          return `<small style="--tone:${get(k).color}"><b>${e(role(k))}${!i&&v.size>1?' (lead)':''}</b> · ${
            s.selected.length?s.selected.map(id=>`<span class="${q.need.includes(id)?'':'is-no'}">${e(title(id))}${q.need.includes(id)?'':' (extra)'}</span>`).join(', '):'No selection'}</small>`
        }).join('')}</span></div>`).join('')}</div></div>`
  }
  function action(key,arg,target){
    const n=Number(arg);
    switch(key){
      case 'fd-open':return openDraft();
      case 'fd-fill':{
        const input=$q('#fd-goal');input.value=samples[n][1];input.oninput();input.focus();return
      }
      case 'fd-search':return search();
      case 'fd-show':chosen=n;return displayDraft(true);
      case 'fd-adopt':{
        const [team]=D.materialize(c,result.input,[chosen]);
        close();actions.adopt(team,result.input.value,result.hints);return
      }
      case 'fd-league':return openLeague();
      case 'fd-filter':filter=arg;page=0;return displayLeague('[data-fg="fd-filter:'+arg+'"]');
      case 'fd-assign':{
        const side=+target.dataset.side,already=rivals.indexOf(n);
        if(already===1-side)rivals.reverse();else rivals[side]=n;
        return displayLeague('[data-fg="fd-assign:'+n+'"][data-side="'+side+'"]')
      }
      case 'fd-next':case 'fd-prev':page+=key==='fd-next'?1:-1;return displayLeague('[data-fg="'+key+'"]:not(:disabled),.fd-nav button:not(:disabled)');
      case 'fd-compare':{
        const pair=D.materialize(c,result.input,rivals);
        close();actions.compare(pair);return
      }
      case 'fd-input':return download('Hapa-party-search.json',result.input);
      case 'fd-report':return download('Hapa-lineups.json',result);
      case 'fd-study-out':return download('Hapa-lineup-study.json',scouting);
      case 'fd-case':{
        trace=n;$q('#fd-readback').innerHTML=readback();
        for(const el of document.querySelectorAll('.fd-marks .fd-mark'))el.setAttribute('aria-pressed',String(el.dataset.fg===key+':'+arg));
        return
      }
      case 'fd-load':{
        const r=report.rows[n],q=tasks.find(t=>t.id===r.id);
        const input=D.request(c,'draft',q.q,report.budget);
        const teams=D.materialize(c,input,[2,3].map(size=>r.orders.find(x=>x.size===size).id));
        S.insist(teams.every(t=>S.json(t.members.map(m=>m.who))===S.json(r.orders.find(x=>x.size===t.members.length).members)),'This study needs its original lineups.');
        return actions.load(teams,q)
      }
      default: throw Error('Unknown lineup action.')
    }
  }
  return {study,action}
}
