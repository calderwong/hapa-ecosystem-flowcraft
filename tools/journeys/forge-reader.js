// The workshop never invokes a model. Local observation files carry positions
// in a reconstructed menu, never raw responses or a user-provided score.
function makeForgeReader(tools){
  'use strict';
  const R=ChakraRun,{S,c,record,role,get,num,e,fmt,icon,btn,kicker,portrait,pop,close,say,paint,
    $q,steps,spec,loadTrial,visible,voice,refresh}=tools;
  const examples=/* CHAKRA_RUNS */null;
  let returned=[],current=0,index=0,epoch=0;
  function invalidate(){
    returned=[];current=index=0;epoch++
  }
  function banner(){
    return `<div class="rc-launch">
      <div>${icon('lab')}<span><b>How does a model answer?</b> Try a recorded matchup or bring back a local result.</span></div>
      <div class="fg-row">${btn('show-runs','Recorded matchups','fg-link')}${btn('local-run','Local model '+icon('arrow'),'fg-link')}</div>
      </div>`
  }
  function catalog(){
    pop('Recorded matchups',`<p>These runs use the full index for each Avatar. Choosing one replaces your current trial. Saved builds stay intact.</p>
      <div class="fg-list">${examples.map((sample,i)=>{
        const teams=sample.spec.teams,lead=get(teams[0].members[0].who);
        return `<button type="button" data-fg="case:${i}" style="--tone:${lead.color}" class="fg-btn ar-recruit">
        ${portrait(lead.id,'fg-mini')}<span><small>${e(teams.map(t=>t.members.map(m=>role(m.who)).join(' + ')).join(' vs '))}</small>
        <b>${e(sample.title)}</b><span>${e(sample.invite)}</span></span>${icon('arrow')}</button>`
      }).join('')}</div><p class="fg-muted">These are Qwen4 runs, scored again on this device. The app never starts a model.</p>`)
  }
  function help(){
    let advice='';
    try{R.check(c,spec())}catch(err){advice=err.message}
    pop('Run a trial on your computer',`<p>Compare the AI’s actual selections with the browser’s evidence check. You’ll need an installed model and the local Forge runner.</p>
      <div class="rc-steps"><h3>1 · Keep the setup</h3>
      ${advice?`<p class="fg-refusal">${e(advice)}</p>`:`<p>Export this trial as <b>trial.json</b>. It keeps the tasks, expected records and both lineups together.</p>
        ${btn('trial-spec',icon('open')+' Export trial','fg-small')}
        <h3>2 · Run it locally</h3>
        <p>Use the operator directory and a new report name. The runner hides the answer key before it makes a model call.</p>
        <pre>./forge-run trial.json --run --output result.json</pre>
        <p>Use <b>--tools</b> for a trial that asks for tools only. It tells the model which kind of record to choose. <b>--free</b> lets the model write its own JSON.</p>`}
      <h3>3 · Compare the result</h3>
      <p>If you left the page, reopen the trial first. Add one or more matching model reports to compare the same setup under different instructions.</p>
      <div class="fg-row">${btn('file-trial','Open trial','fg-small')}${btn('file-run','Read model result','fg-solid')}</div>
      <input id="rc-trial" aria-label="Trial settings" type="file" accept=".json,application/json" hidden>
      <input id="rc-result" aria-label="Model report" type="file" accept=".json,application/json" hidden></div>
      <p class="fg-muted">Reading a file keeps its contents in this tab. The app cannot verify who operated a local model. Never open a private journal or a conversation here.</p>`)
  }
  function apply(payload,values){
    close();
    if(payload)loadTrial(payload);
    for(const row of values){
      const pos=returned.findIndex(s=>s.digest===row.digest);
      if(pos<0){
        if(returned.length>=6)returned.shift();
        current=returned.push(row)-1
      }else current=pos
    }
    index=0;
    paint();
    if(values.length)focusReport();
    if(!values.length)say('Trial restored. Choose Local model to add the result.')
  }
  function focusReport(){
    const h=$q('#rc-result-title');
    h?.focus({preventScroll:true});h?.closest('section').scrollIntoView({block:'start',behavior:'instant'})
  }
  async function read(kind,file){
    const at=++epoch,here=$q('dialog');
    const alive=()=>at===epoch&&here?.isConnected&&here.open&&visible();
    try{
      const load=kind==='trial',sample=kind==='sample';
      if(!sample)S.insist(file.size<=(load?131072:524288),'Choose a small trial or summary file.');
      const data=sample?examples[+file]:JSON.parse(await file.text());
      if(!alive())return;
      const payload=sample?data.spec:load?data:null;
      if(payload)R.check(c,payload);
      const results=[];
      for(const row of sample?data.reports:load?[]:[data]){
        const result=await R.verify(c,payload||spec(),row);result.recorded=sample;
        results.push(result)
      }
      if(alive()){apply(payload,results);voice()}
    }catch(err){
      if(alive())here.querySelector('.fg-alert').textContent=err instanceof SyntaxError?'Use a JSON file from the workshop.':err.message
    }
  }
  const name=r=>(r.focus==='tools'?'Tool instructions':'Open instructions')+
    (r.decoder==='free'?' · free JSON':' · evidence menu');
  function verdict(r){
    return r.invalid?'Invalid format':r.unsupported?'Unsupported choice':r.lead?'Correct':!r.individually?
      'Source absent from the packets':!r.complete?'Lost in the handoff':!r.slots.at(-1).selected.length?'No answer':'Wrong selection'
  }
  const metric=(text,n,d)=>`<span><small>${text}</small><b>${n}/${d}</b></span>`;
  function answer(side,n){
    const {team,summary:x}=side,r=side.rows[index];
    const color=get(team.members[0].who).color;
    return `<section class="rc-team" style="--tone:${color}">
      ${kicker((n?'B':'A')+' · '+e(team.members.map(m=>role(m.who)).join(' + ')))}
      <h3 class="${r.lead?'is-yes':'is-no'}">${verdict(r)}</h3>
      <div class="rc-counts">${metric('In packets',x.individual,x.n)}${metric('At lead',x.ready,x.n)}${metric('Correct',x.passed,x.n)}</div>
      <div class="ar-reasons">${r.slots.map(slot=>{
        const s=get(slot.who);
        const names=slot.selected.map(id=>c.selves.map(t=>record(t.id,id)).find(Boolean)).filter(Boolean);
        return `<div class="ar-route" style="--tone:${s.color}">${portrait(s.id,'fg-mini')}
          <div><b>${s.title} · ${slot.lead?'final answer':'sent to lead'}</b><p>${slot.format?'Invalid format':slot.unsupported?'Unverified choice':names.map(k=>e(k.name)+' ('+e(k.kind)+')').join(' + ')||'No selection'}</p></div></div>`
      }).join('')}</div>
      <p>${fmt(r.bytes)} context · ${fmt(r.handoff)} handoff · ${num(r.input)} in + ${num(r.output)} out · ${num(r.ms)} ms</p>
      ${x.combined!==null?`<p>Combining validated selections from all members would give <b>${x.combined}/${x.n}</b> correct on this set.</p>`:''}
    </section>`
  }
  function panel(){
    if(!returned.length)return '';
    const row=returned[current],sides=row.sides,list=sides[0].rows,q=list[index];
    const target=q.need.map(id=>{
      const s=c.selves.find(i=>record(i.id,id)),entry=record(s.id,id);
      return btn('item',e(entry.name)+' '+icon('exit'),'fg-link','data-member="'+s.id+'" data-id="'+e(id)+'" data-context="trial"')
    }).join('');
    const alt=returned.filter(x=>x!==row);
    return `<section class="ar-report rc-result">
      <div class="ar-heading"><div>${kicker((row.recorded?'Recorded':'Imported')+' · Qwen4 35B A3B · 4-bit')}
        <h2 id="rc-result-title" tabindex="-1">What the model chose</h2>
        <p>${row.calls} actual calls · ${list.length} ${list.length===1?'task':'tasks'} · ${row.through.slice(0,16).replace('T',' ')} UTC</p></div>
        ${btn('local-run','Add a result','fg-small')}</div>
      <div class="ar-browse">${returned.map((x,i)=>btn('view-run:'+i,e(name(x))+(alt.some(a=>name(a)===name(x))?' · '+(i+1):''),'fg-small',`aria-pressed="${current===i}"`)).join('')}</div>
      ${row.focus==='tools'?'<p>The prompt asks for tools by their node IDs. The records and costs of the evidence packets are unchanged.</p>':'<p>The model can choose any kind of record. Similar names can lead to the wrong kind of answer.</p>'}
      <div class="ar-browse">${list.length===1?'':list.map((q,i)=>btn('run-part:'+i,`${i+1} · ${sides.map(x=>x.rows[i].lead?'✓':'×').join(' / ')}`,'fg-small',
        `aria-pressed="${i===index}" aria-label="Task ${i+1}"`)).join('')}</div>
      <p class="ar-quote">${e(q.question)}</p>
      <div class="fg-row"><span>Expected</span>${target}</div>
      <div class="ar-columns">${sides.map(answer).join('')}</div>
      <p class="fg-muted">The counts show how many tasks had all the required records across the party, how many reached the lead, and how many the lead answered correctly. Charges include both copies of a handoff. The token and time figures describe the selected question.</p>
      <details><summary>Model and trial details</summary><p>Each participant searched its full Chakra index under its own limit. The model supplied the handoffs. The browser scores evidence delivery separately using ranked extracts. The two answer methods can differ.</p>
        <p>${row.recorded?'Recorded with this source edition.':'This file matches the saved trial. Its origin is unverified.'} Identical requests share one recorded run. Replaying a file makes no new model calls.</p>
        <code>Trial ${row.trial}</code><code>Result ${row.digest}</code></details>
    </section>`
  }
  function action(k,arg){
    if(k==='show-runs')return catalog();
    if(k==='case')return read('sample',arg);
    if(k==='local-run')return help();
    if(k==='file-run'||k==='file-trial')return $q(k==='file-run'?'#rc-result':'#rc-trial').click();
    if(k==='view-run'||k==='run-part'){
      if(k==='view-run')current=+arg;
      else index=+arg;
      paint('[data-fg="'+k+':'+arg+'"]')
    }
  }
  function input(t){
    if((t.id==='rc-result'||t.id==='rc-trial')&&t.files[0]){
      const file=t.files[0];t.value='';
      return read(t.id==='rc-result'?'result':'trial',file)
    }
  }
  return {banner,panel,invalidate,input,action}
}
