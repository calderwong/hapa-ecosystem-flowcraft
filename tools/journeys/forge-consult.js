// The map can explain the whole allocation without being able to resolve a
// memory. A private desk may additionally display one inert, isolated reading.
function openConsult(tools,q,preset){
  'use strict';
  const {c,pop,e,num,fmt,kicker,role,opt,$q,portrait,get,voice,icon}=tools;
  const Q=ChakraConsult,ready=location.origin==='https://forge.invalid'&&window.forgeOperator?.canConsult;
  const action=(key,label,cl='fg-small')=>`<button type="button" class="fg-btn ${cl}" data-private-run data-consult="${key}">${label}</button>`;
  const settings={layers:'inputs',limit:preset==='matched'?'six':3,policy:'balance',partners:'independent'};
  const plan=Q.plan(Q.prepare(c,q,settings));
  let together=plan.teams.length===2;
  const list=Q.projects(c,q),auto=plan.teams.flatMap(t=>t.members).find(m=>m.project)?.project;
  const explicit=auto&&list.find(p=>p.id==='project:'+auto);
  const byId=new Map(list.map(p=>[p.id,p]));
  const scopeName=p=>p.name+' · '+get(p.who).name;
  const projectArg=id=>/^project:[a-zA-Z0-9_-]+$/.test(id)?id:"'"+id.replaceAll("'","'\\''")+"'";
  const canWiden=plan.teams.some(t=>t.members.slice(1).some(m=>!m.project&&m.mode!=='recent'));
  const controls=(field,label,values)=>`<label>${label}<select id="rq-${field}">${values.map(([k,v])=>opt(k,v,settings[field])).join('')}</select></label>`;
  const count=plan.teams.reduce((n,t)=>n+t.members.length,0);
  if(canWiden&&preset==='widen'&&!together)settings.partners='compare';
  const team=(row,i)=>`<section class="rq-side">
    ${kicker('Lineup '+(i?'B':'A')+' · '+fmt(row.allocated)+' allocated')}<small class="rq-max"></small>
    ${row.members.map((m,j)=>`<div class="rq-seat" style="--tone:${get(m.who).color}">${portrait(m.who,'fg-mini')}
      <div><b>${e(q.teams[i].members[j].name)}</b><small>${m.project?'Exact project · '+e(byId.get('project:'+m.project)?.name||m.project):e(ChakraContext.labels[m.mode])+(m.pinned?' · '+m.pinned+' equipped':'')}</small></div>
      <strong>${fmt(m.bytes)}</strong></div>`).join('')}</section>`;
  pop(ready?'Ask with Second Brain':'Plan a Second Brain question',`
    <div class="rq-panel">
      <div class="rq-start">
        ${kicker('Private sources &nbsp; / &nbsp; '+fmt(plan.teams[0].budget)+' per side')}
        <p class="rq-task">${e(q.task)}</p>
        <div class="rq-grid">${plan.teams.map(team).join('')}</div>
        <p>Each Avatar reads its own evidence and answers separately. A party never passes private text between members. ${together?'You can compare both sets of answers before revealing the lineups.':''}</p>
        <div class="rq-controls">
        ${controls('layers','Include',[['inputs','Human inputs'],['replies','Inputs and replies'],['notes','Also earlier interpretations']])}
        ${controls('limit','Original inputs',[...[1,2,3,4].map(n=>[n,n+' per reader']),['six','6 per side']])}
        ${controls('policy','Keep within the limit',[['balance','Balanced'],['protect','Originals first'],['standard','Standard']])}</div>
        <p id="rq-total" class="fg-muted"></p>
        ${list.length?`<section class="rq-scope">
          <div class="rq-fields">
            <label>Search these original records
              <select id="rq-scope" ${explicit?'disabled':''}>${explicit?opt(explicit.id,scopeName(explicit),explicit.id):
              opt('','Usual search across the available records','')+list.map(p=>opt(p.id,scopeName(p),'')).join('')}</select>
            </label>
            ${!together&&!explicit?`<label hidden id="rq-match">Search method
              <select id="rq-methods"><option value="only">Project only</option><option value="compare">Compare with usual search</option></select>
            </label>`:''}
          </div>
          <div id="rq-summary" aria-live="polite"></div>
        </section>`:''}
        ${canWiden?`<div class="rq-strategy">
          ${controls('partners','Partner search',[['independent','Independent'],['widen','Look for different sources'],...(together?[]:[['compare','Compare both searches']])])}
          <p id="rq-method"></p></div>`:''}
        <p class="fg-muted">Balanced fills spare room with exact wording. Originals first keeps possible conditions ahead of replies or notes. Standard takes the first excerpts that fit.</p>
        ${ready?`<div class="rq-notice"><b>Only on this Mac</b><p>Read the passages yourself or send each selection to local Qwen4 for a short answer with citations. This uses fixed source instructions in place of the map answer style. The review criteria stay with you.</p>
          <p>Original passages may contain personal text. Closing this panel clears them. No answer is added to memory. <span id="rq-calls">${count===1?'One model call':'Up to '+count+' model calls'}</span> for an answer.</p>
          <div class="fg-row">${action('answer',icon('ask')+' Ask with memory','fg-solid')+action('read',icon('book')+' Read passages only','fg-line')}</div></div>`:`<p>The map can prepare settings without opening any conversations. To use original passages, save this question and run it with your local owner profile. Keep the exported file private.</p>
          <div class="fg-row"><button data-fg="qa-out" class="fg-btn fg-solid">Save question</button></div><pre class="rq-command"></pre>
          <p class="fg-muted">Add the operator profile flags from the guide. Use <b>--answer</b> instead of <b>--read</b> to include local model measurements.</p>
          <a target="_blank" rel="noopener noreferrer" class="fg-link" href="https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/design/constellations-illuminated/docs/CHAKRA_OWNER.md#run-a-question-on-local-originals">Owner guide ↗</a>`}
      </div>
      <div class="rq-wait" hidden><div class="dg-meter"><i style="width:42%"></i></div>
        <button type="button" class="fg-btn fg-line" id="rq-stop">Stop</button></div>
      <p class="rq-state" role="status"></p><div class="rq-result"></div>
    </div>`,'#rq-layers','fg-proof-window rq-window');
  const d=$q('dialog'),host=d.querySelector('.rq-panel'),one=t=>host.querySelector(t);
  const focus=()=>byId.get(one('#rq-scope')?.value);
  const comparing=()=>!!focus()&&one('#rq-methods')?.value==='compare';
  const options=()=>({project:explicit?null:focus()?.id||null,compareProject:comparing(),layers:one('#rq-layers').value,policy:one('#rq-policy').value,limit:one('#rq-limit').value==='six'?'six':+one('#rq-limit').value,partners:one('#rq-partners')?.value||'independent'});
  const refreshLimits=()=>{
    const totals=plan.teams.map((t,i)=>{
      const n=t.members.length,k=Q.perMember(options().limit,n);
      host.querySelectorAll('.rq-max')[i].textContent=`Up to ${n*k} originals${n>1?' · '+k+' per reader':''}`;
      return n*k
    });
    one('#rq-total').textContent=new Set(totals).size>1?
      'The lineups have different numbers of readers. Choose 6 per side to give both the same number of original inputs.':
      options().limit==='six'?'Each side can select six inputs. Fewer may match or fit.':'Fewer records may match the task or fit the limit.'
  };
  one('#rq-limit').addEventListener('change',refreshLimits);refreshLimits();
  function changeScope(){
    const field=one('#rq-partners'),p=focus(),method=one('#rq-methods');
    if(method){
      one('#rq-match').hidden=!p;
      method.disabled=!p;
      if(!p)method.value='only'
    }
    if(field){
      const locked=!!p&&!explicit;
      field.disabled=locked||+one('#rq-limit').value===1;
      if(field.disabled)field.value='independent';
      const hint=locked?'Project filtering uses independent searches.':field.disabled?'Choose at least two inputs to look for different sources.':field.value==='independent'?
        'Each Avatar picks its best matches. Two can choose the same source.':
        'Keep the first match. If another member already found a later source, look for a close match in this reader’s own records. Keep pinned, recent and exact searches intact.';
      one('#rq-method').textContent=(field.value==='compare'?'Read twice with this same party and budget. Judge the results before revealing which search was used. ':'')+hint
    }
    const compare=comparing()||field?.value==='compare';
    together=plan.teams.length===2||compare;
    if(ready)one('#rq-calls').textContent='Up to '+count*(compare?2:1)+' model call'+(count===1&&!compare?'':'s');
    const summary=one('#rq-summary');
    if(!summary)return;
    if(!p){
      summary.textContent='Choose a specific project to restrict its reader’s search. The list follows your current lineup.';
      return
    }
    const k=ChakraWorkshop.lookup(c,p.who,p.id),available=!!k.inputs||!!k.responses&&one('#rq-layers').value!=='inputs';
    const warning=available?'':k.responses?'Choose Inputs and replies to include the reply-only matches.':'There are no linked mentions for this edition.';
    const scope=get(p.who).name;
    summary.innerHTML=`<p><b>${e(scope)} · ${num(k.inputs)} human inputs · ${num(k.responses)} reply-only matches</b></p>
      <p>${comparing()?'One run uses the usual search. The other limits '+e(scope)+' to this project.':e(scope)+' can only select originals linked to this project.'} ${count>1?'Other readers keep their own searches. ':''}The link may fall outside an excerpt. Check the speaker in the original.</p>
      ${warning?`<p class="rq-caution">${warning}</p>`:''}`
  }
  host.addEventListener('change',event=>{if(event.target.matches('#rq-partners,#rq-limit,#rq-layers,#rq-scope,#rq-methods'))changeScope()});
  changeScope();
  if(!ready){
    const command=()=>{
      const v=options();
      one('.rq-command').textContent='node tools/forge-consult.cjs question.json --read --layers '+v.layers+' --limit '+v.limit+' --policy '+v.policy+' --partners '+v.partners+
        (v.project?' --project '+projectArg(v.project)+(v.compareProject?' --compare-project':''):'')
    };
    host.addEventListener('change',command);command();return
  }
  const session=window.forgeOperator,out=one('.rq-result'),start=one('.rq-start'),wait=one('.rq-wait'),state=one('.rq-state');
  let current=null,active=false,stopped=false,removed=false,timer=null,openedPlan=null;
  const fresh=()=>!removed&&d.open&&host.isConnected;
  const stop=()=>{
    if(active&&!stopped){stopped=true;state.textContent='Stopping…';void session.stop().catch(()=>{})}
  };
  function remove(){
    if(removed)return;
    stop();removed=true;
    clearTimeout(timer);current=null;out.replaceChildren();
    window.removeEventListener('hashchange',remove);
    d.removeEventListener('forge-reset',remove);
    d.removeEventListener('close',closed);
    void session.discard().catch(()=>{})
  }
  // close is queued by the browser. A previous use of this same dialog can
  // finish closing after the next use has already started. Discard the old
  // content synchronously and never invalidate a still-open new reading.
  function closed(){if(!d.open)remove()}
  d.addEventListener('forge-reset',remove);
  d.addEventListener('close',closed);
  window.addEventListener('hashchange',remove);
  one('#rq-stop').addEventListener('click',stop);
  const view=(url,title)=>`<iframe title="${title}" sandbox="" referrerpolicy="no-referrer" src="${e(url)}"></iframe>`;
  function review(){
    if(!together)return '';
    return `<section class="rq-review"><h3>Which side helped?</h3><p>Judge each criterion before revealing the builds. Keep unknowns open. Nothing is scored automatically.</p>
      ${q.criteria.map((v,k)=>`<label>${e(v)}<select data-rq-mark="${k}"><option value="">Not scored</option><option value="a">Side 1</option><option value="b">Side 2</option><option value="both">Both</option><option value="neither">Neither</option></select></label>`).join('')}</section>`
  }
  function display(r,mode){
    start.hidden=true;current=r;
    timer=setTimeout(()=>{if(fresh()){remove();tools.close()}},Math.max(0,r.until-Date.now()));
    out.innerHTML=`<div class="rq-top">
      ${kicker((together?'Lineups hidden':'Private reading')+' &nbsp; / &nbsp; '+(mode==='answer'?'Qwen4':'No model used'))}
      <p class="rq-task">${e(q.task)}</p>
      <p class="fg-muted">H marks a human input, R a reply and N a prior interpretation. A human input can contain quoted or pasted text. Labels start over for each reader.</p>
      </div>${view(r.url,'Private readings')}
      ${r.sources.length?`<section class="rq-follow"><label>Check a passage in context
        <select id="rq-pick">${r.sources.map((v,i)=>opt(i,v.label,0)).join('')}</select></label>
        ${action('source','Open original '+icon('arrow'),'fg-line')}</section><div class="rq-original"></div>`:''}
      ${review()}<div class="fg-row rq-reveal">${action('reveal',together?'Reveal lineups and cost':'See cost and sources','fg-solid')}</div>
      <div class="rq-cost"></div><p class="fg-muted">The reading closes after 12 minutes or when the session ends. Closing clears passages, answers and any unsaved ratings. The question stays in the editor.</p>`;
    one('#rq-pick')?.addEventListener('change',()=>one('.rq-original').replaceChildren());
    one('.rq-top').scrollIntoView({block:'start'});
    one('iframe').focus({preventScroll:true})
  }
  function expand(r){
    const frame=one('.rq-original'),idx=+one('#rq-pick').value,length=current.sources[idx].length;
    frame.innerHTML=`<div class="fg-between"><span>${num(r.start+1)}–${num(r.end)} of ${num(length)} characters</span>
      <div class="fg-row">${r.start?`<button class="fg-btn fg-small" data-private-run data-consult="source" data-window="${Math.max(0,r.start-2400)}">Previous</button>`:''}
      ${r.end<length?`<button class="fg-btn fg-small" data-private-run data-consult="source" data-window="${r.end}">Next</button>`:''}
      <button type="button" class="fg-btn fg-link" id="rq-hide">Hide</button></div></div>${view(r.url,'Original passage in context')}`;
    one('#rq-hide').onclick=()=>{frame.replaceChildren();one('#rq-pick').focus()};
    frame.scrollIntoView({block:'start'});frame.querySelector('iframe').focus({preventScroll:true})
  }
  function reveal(r){
    const cost=one('.rq-cost');
    const side=(row,i)=>{
      const builds=(q.teams[row.position]||q.teams[0]).members,runs=row.members.map(m=>m.run).filter(m=>Number.isFinite(m?.input));
      const total=k=>num(runs.reduce((n,a)=>n+a[k],0));
      const linkNote=m=>{
        if(!m.projectLinks)return '';
        const kinds={input:'human input',reply:'reply only',reply_not_packed:'reply only · no reply fit',other:'no link in selected layers'};
        const at=m.projectLinks.map((key,j)=>'H'+(j+1)+' · '+kinds[key]);
        return `<small class="rq-links"><b>${m.projectLinks.filter(x=>x!=='other').length} of ${m.checked} linked to ${e(focus().name)}</b>
          ${at.map(s=>e(s)).join('<br>')}</small>`
      };
      const result=m=>{
        const p=m.run;
        if(m.status!=='packed')return 'No passage delivered';
        const checked=num(m.checked)+' checked · '+num(m.whole)+' whole';
        if(!p)return checked;
        return checked+(Number.isFinite(p.input)?' · '+num(p.citations)+' matched labels'+(p.unmatched?' · '+num(p.unmatched)+' unknown':''):' · No answer')
      };
      return `<section class="rq-side">
        ${kicker((together?'Side '+(i+1)+' &nbsp; / &nbsp; ':'')+(row.position?'Lineup B':'Lineup A'))}
        ${builds.length>1?`<p><b>${row.widen?'Look for different sources':'Independent search'}</b></p>`:''}
        ${row.members.map((m,j)=>`<div class="rq-seat" style="--tone:${get(m.who).color}">${portrait(m.who,'fg-mini')}
          <div><b>${e(builds[j].name)}</b><small>Reader ${j+1} · ${e(role(m.who))} · ${fmt(m.bytes)} of ${fmt(m.budget)}</small>
          <small>${result(m)}</small>
          ${openedPlan.teams[row.position].members[j].project?`<small>Project filter · ${e(byId.get('project:'+openedPlan.teams[row.position].members[j].project).name)}</small>`:comparing()?'<small>Usual search</small>':''}${linkNote(m)}</div></div>`).join('')}
        <p>${num(row.distinct)} distinct source records${builds.length>1?' across '+num(row.members.reduce((v,m)=>v+m.checked,0))+' selections':''}<br>${fmt(row.bytes)} of ${fmt(row.budget)}</p>
        ${runs.length?`<p><b>${total('input')} tokens in</b> · ${total('output')} out<br>${total('ms')} ms across ${runs.length} model call${runs.length>1?'s':''}</p>`:'<p>No model calls measured.</p>'}
      </section>`
    };
    const marks=[...host.querySelectorAll('[data-rq-mark]')];
    for(const m of marks)m.disabled=true;
    one('.rq-reveal').hidden=true;
    cost.innerHTML=`<h3 tabindex="-1">Where the context went</h3>
      ${together?`<p>${num(r.overlap)} records appeared on both sides. ${num(r.sides[0].distinct-r.overlap)} appeared only on Side 1 and ${num(r.sides[1].distinct-r.overlap)} only on Side 2. You scored ${marks.filter(m=>m.value).length} of ${marks.length} criteria. Your choices are above.</p>`:''}
      <div class="rq-grid">${r.sides.map(side).join('')}</div>
      ${focus()?'<p>The project index checks the original exchange. H1 is the first input for this reader. A reply-only match belongs to its reply, even if the excerpt omits the name. A link does not establish that a person wrote or approved a change.</p>':''}
      <p class="fg-muted">Bytes count the memory packets. Token counts cover each model’s instructions, question and selected passages. Timing excludes lookup and model loading. A matching label points to a passage. Read it to judge the answer.</p>
      <section class="rq-save"><h3>Keep this measurement?</h3>
        <p>Save the lineup settings, totals and your ratings on this Mac. Private fingerprints let the desk recognize repeat questions. No question, answer, passage or source ID goes in the file.</p>
        <div class="fg-row">${action('save','Save measurement','fg-solid')} <span role="status"></span></div>
      </section>`;
    cost.scrollIntoView({block:'start'});cost.querySelector('h3').focus({preventScroll:true})
  }
  const errors={busy:'Finish the active job or open a fresh desk after eight jobs.',paused:'Local access is paused. Check the operator profile.',
    expired:'This reading has expired. Close the panel and start a new reading.',
    stopped:'Stopped. No new reading was kept.',gesture:'Use the button in this window to start a reading.',
    measurements:'Couldn’t save. Check space, access and the local score files in your desk folder.',
    private:'The session is unavailable. Reopen this question in a new local desk.'};
  host.addEventListener('click',async event=>{
    const button=event.target.closest('[data-consult]');
    if(!button||active||!fresh())return;
    const mode=button.dataset.consult,idx=+(one('#rq-pick')?.value??0);
    if(['source','reveal','save'].includes(mode)&&!current)return;
    if(mode==='scores')return openMemoryScores(tools,event);
    const payload=mode==='source'?{id:current.id,index:idx,position:button.dataset.window!==undefined?
      +button.dataset.window:Math.max(0,current.sources[idx].start-600)}:mode==='save'?current.id:
      mode==='reveal'?{id:current.id,marks:Array.from(host.querySelectorAll('[data-rq-mark]'),m=>m.value)}:{question:q,options:options()};
    const controls=[...host.querySelectorAll('select:enabled,button:enabled:not(#rq-stop)')];
    active=true;stopped=false;
    const msg=mode==='save'?'Saving the measurement…':mode==='answer'?'Checking originals, then asking each Avatar locally…':mode==='reveal'?'Revealing…':'Verifying the original sources…';
    wait.hidden=mode==='reveal'||mode==='save';state.textContent=msg;
    if(!wait.hidden){wait.scrollIntoView({block:'center'});one('#rq-stop').focus({preventScroll:true})}
    try{
      if(mode==='read'||mode==='answer')openedPlan=Q.plan(Q.prepare(c,q,payload.options));
      const pending=session.start(event,'consult',payload,mode,()=>{});
      if(mode==='source')one('.rq-original').replaceChildren();
      for(const b of controls)b.disabled=true;
      const r=await pending;
      if(!fresh())return;
      if(stopped||r.error){
        state.textContent=(stopped?errors.stopped:errors[r.error])||'No reading returned. Check the local profile and the pinned source edition.';
        state.scrollIntoView({block:'center'});return
      }
      state.textContent=Number.isFinite(r.left)?r.left+' local jobs left in this session.':'';
      if(mode==='source')expand(r.reading);
      else if(mode==='reveal')reveal(r);
      else if(mode==='save'&&r.saved){
        const footer=one('.rq-save');
        footer.innerHTML=`<h3 tabindex="-1">Measurement saved</h3>
          <p>Setup <code>${e(r.key)}</code> · Open your scores to compare costs and ratings. This closes the current reading.</p>
          ${action('scores','View memory scores '+icon('arrow'),'fg-line')}`;
        footer.querySelector('h3').focus()
      }
      else display(r.reading,mode)
    }catch{
      if(fresh())state.textContent='Could not open this reading. Close the panel and check the local session.'
    }finally{
      active=false;wait.hidden=true;
      for(const b of controls)if(!b.hasAttribute('data-rq-mark')||!one('.rq-reveal')?.hidden)b.disabled=false;
      if(fresh()&&d.contains(document.activeElement)&&document.activeElement===one('#rq-stop'))button.focus()
    }
  })
}

// Explicit score access is separate from opening a reading. The private host
// returns setup-level totals only. It keeps no original text in this record.
async function openMemoryScores(tools,trigger){
  'use strict';
  const {pop,$q,e,num,fmt,role,portrait,get,kicker,icon}=tools;
  const session=window.forgeOperator;
  if(location.origin!=='https://forge.invalid'||!session?.canConsult)return;
  const title='Memory scores';
  if(!trigger){
    pop(title,`<div class="rq-panel">
      <p>Compare saved Second Brain readings on this Mac. See how often each lineup helped, how many original inputs it shared with its rival, and how much context it used.</p>
      <p class="fg-muted">Only measurements you chose to save appear here. Opening scores reads local totals without loading conversations or running a model.</p>
      <button class="fg-btn fg-solid" data-private-run data-consult="scores">Read saved scores ${icon('arrow')}</button>
    </div>`,'[data-consult="scores"]');
    $q('dialog [data-consult="scores"]').onclick=event=>openMemoryScores(tools,event);
    return
  }
  // Request before replacing the originating control. The operator checks the
  // exact click in the open dialog. Redirects and synthetic clicks cannot read.
  const next=session.start(trigger,'consult',null,'scores',()=>{});
  pop(title,'<div class="rq-panel rq-totals" role="region" aria-label="Saved measurements"><p role="status">Reading local scores…</p></div>','','fg-proof-window rq-window');
  const slot=$q('dialog .rq-totals');
  const book=await next.catch(()=>null);
  if(!slot?.isConnected||!slot.closest('dialog[open]'))return;
  if(!book||book.error){
    slot.textContent=book?.error==='paused'?'The desk is paused. Check the profile and STOP control.':
      'Scores unavailable. Check the private files, score key and session. The desk won’t show a partial total.';
    return
  }
  if(!book.groups.length){
    slot.innerHTML='<h3>No saved measurements yet</h3><p>Choose Use Second Brain, read the passages or ask a question, then reveal the lineups. Choose Save measurement to keep a result here.</p>';
    return
  }
  const metric=(k,n)=>num(n)+' '+k+(n===1?'':'s');
  const group=(g,i)=>{
    const {layout:l,votes:v,results}=g,pair=results.length===2;
    const layers={inputs:'Human inputs',replies:'Inputs + replies',notes:'Inputs + replies + interpretations'};
    const policies={standard:'Standard',balance:'Balanced',protect:'Originals first'};
    const label=side=>side.members.map(m=>e(get(m.who).name)).join(' + ');
    const complete=pair&&results.every((r,k)=>!r.missing&&(l.mode==='read'||r.measured===g.questions*l.sides[k].members.length));
    const cost=results.map(r=>l.mode==='read'?r.bytes:r.input),unit=l.mode==='read'?'packet bytes':'input tokens';
    const [a,b]=cost,cheaper=a<b?'A':'B',difference=Math.abs(a-b);
    const saving=!complete?'':difference?`Lineup ${cheaper} used ${num(difference)} fewer ${unit} (${(100*difference/Math.max(a,b)).toFixed(1)}% less).`:`Both sides used the same number of ${unit}.`;
    const sum=v.a+v.b+v.both+v.neither;
    const side=(s,j)=>{
      const r=results[j],tone=get(s.members[0].who).color;
      const votes=j?v.b:v.a;
      const missed=l.mode==='answer'?s.members.length*g.questions-r.measured:0;
      const value=cost[j];
      const measure=l.mode==='answer'?r.measured>0:true;
      const scale=Math.max(1,...cost);
      return `<div class="rq-side" style="--tone:${tone}">
        ${kicker((pair?'Lineup '+(j?'B':'A')+' &nbsp; / &nbsp; ':'')+fmt(s.cap)+' per question')}
        <div class="rq-seat"><div class="rq-faces">${s.members.map(m=>portrait(m.who,'fg-mini')).join('')}</div>
          <div><b>${label(s)}</b>${s.members.length>1?' <small>'+(s.wider?'Look for different sources':'Independent search')+'</small>':''}</div></div>
        <p class="rq-alloc">${s.members.map(m=>e(role(m.who))+' · '+e(ChakraContext.labels[m.mode])+' · '+fmt(m.cap)+(m.focused?' · Project filter':'')).join('<br>')}</p>
        ${pair?`<p class="rq-votes">${sum?`<strong>${num(votes)}</strong> of ${num(sum)} rated criteria favored this side alone`:'No rated criteria'}</p>`:''}
        ${measure?`<div class="rq-weight"><b>${num(value)} ${unit}</b>
          <div aria-hidden="true"><i style="width:${value*100/scale}%"></i></div></div>`:'<p>No model calls measured</p>'}
        <p>${num(r.distinct)} distinct originals across ${num(r.selected)} selections<br>
        ${r.probed?`${num(r.direct)} input links · ${num(r.responder)} reply-only across ${num(r.probed)} project checks${r.omitted?' · '+num(r.omitted)+' replies omitted':''}<br>`:''}
        ${l.mode==='answer'?num(r.bytes)+' packet bytes'+(r.measured?`<br>${num(r.output)} output tokens · ${metric('call',r.measured)} · ${num(r.ms)} ms`:''):'Read passages only · No model'}</p>
        ${r.missing||missed||r.cut||r.unknown?`<p class="rq-missing">${[r.missing&&r.missing+' without passages',missed&&missed+' unmeasured',r.cut&&r.cut+' cut short',r.unknown&&r.unknown+' unmatched references'].filter(Boolean).join(' · ')}</p>`:''}
      </div>`
    };
    return `<details class="rq-group" ${i?'':'open'}>
      <summary>${l.sides.map(label).join(' <span>vs</span> ')} <small>${metric('question',g.questions)} · ${l.mode==='answer'?'Answers':'Readings'} · ${e(g.key)}</small></summary>
      <div class="rq-detail">
        <p>${layers[l.layers]} · ${policies[l.policy]} · ${l.limit==='six'?'6 inputs per side':l.limit+' per reader'}<br>
          ${metric('save',g.attempts)} · Last reading ${e(new Date(g.latest).toLocaleString())}</p>
        ${saving?`<p class="rq-saving">${saving}</p>`:''}
        <div class="rq-grid">${l.sides.map(side).join('')}</div>
        ${pair?`<p><b>${num(v.both)} both &nbsp; · &nbsp; ${num(v.neither)} neither &nbsp; · &nbsp; ${num(v.unrated)} unscored</b>
          <br>${num(g.overlap)} original inputs selected by both sides, summed across questions.</p>`:''}
      </div></details>`
  };
  slot.innerHTML=`<h3 tabindex="-1">${metric('measurement',book.attempts)} · ${metric('setup',book.groups.length)}</h3>
    <p>Compare your ratings with the cost of each lineup. Each question counts once per setup, using its latest saved reading.</p>
    <details class="rq-how"><summary>How these totals work</summary><p class="fg-muted">One setup keeps the same builds, limits, criteria, source edition and method. Earlier attempts stay on disk. Original inputs count once per side per question. Costs sum across questions and readers. Timing covers generation and prompt processing only.</p></details>
    <div class="rq-listed"></div>${book.groups.length>6?'<button class="fg-btn fg-line">Show more setups</button>':''}`;
  let shown=0;
  const more=slot.querySelector('button'),append=()=>{
    const next=book.groups.slice(shown,shown+6);
    slot.querySelector('.rq-listed').insertAdjacentHTML('beforeend',next.map((g,i)=>group(g,shown+i)).join(''));
    if(shown)slot.querySelectorAll('.rq-group summary')[shown]?.focus();
    shown+=next.length;
    if(shown===book.groups.length)more?.remove()
  };
  if(more)more.onclick=append;
  append();slot.querySelector('h3').focus()
}
