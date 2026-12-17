// The ordinary map never invokes a model. Local observation files carry positions
// in a reconstructed menu, never raw responses or a user-provided score.
function makeForgeReader(tools){
  'use strict';
  const R=ChakraRun,{S,c,record,role,get,num,e,fmt,icon,btn,kicker,portrait,pop,close,say,paint,
    $q,steps,spec,loadTrial,visible,voice,refresh}=tools;
  const G=ChakraSweep,limits=makeForgeLimits(tools);
  const examples=(/* CHAKRA_RUNS */null).concat(tools.sweeps,tools.council.report.replays);
  let series=null,active=0,grade='combined';
  let returned=[],current=0,index=0,epoch=0;
  function invalidate(){
    series=null;returned=[];current=index=0;epoch++
  }
  const slugs=['memory','island','stewards','research','search',...tools.sweeps.map(x=>x.id),...tools.council.report.replays.map(x=>x.id)];
  function openReplay(slug){
    const index=slugs.indexOf(slug);
    if(index===-1){say('That recording is unavailable. Choose another matchup.');return}
    return read('sample',index,true)
  }
  function banner(){
    return `<div class="rc-launch">
      <div>${icon('lab')}<span><b>AI answers</b> Compare actual choices with the evidence check.</span></div>
      <div class="fg-row">${btn('compare-limits','Compare limits','fg-link')}${btn('show-runs','Recorded matchups','fg-link')}${btn('local-run','Local model '+icon('arrow'),'fg-link')}</div>
      </div>`
  }
  function catalog(){
    pop('Recorded matchups',`<p>These runs use the full index for each Avatar. Choosing one replaces your current trial. Saved builds stay intact.</p>
      <div class="fg-list">${examples.map((sample,i)=>{
        const teams=sample.spec.teams,lead=get(teams[0].members[0].who);
        return `<button type="button" data-fg="case:${i}" style="--tone:${lead.color}" class="fg-btn ar-recruit">
        ${portrait(lead.id,'fg-mini')}<span><small>${e(teams.map(t=>t.members.map(m=>role(m.who)).join(' + ')).join(' vs '))}</small>
        <b>${e(sample.title)}${sample.sweep?' · seven limits':''}</b><span>${e(sample.invite)}</span></span>${icon('arrow')}</button>`
      }).join('')}</div><p class="fg-muted">These are Qwen4 runs, scored again on this device. Replays use no new model calls.</p>`)
  }
  function help(){
    let advice='',options=[];
    try{R.check(c,spec());options=G.defaults(spec())}catch(err){advice=err.message}
    pop('Run a trial on your computer',`${advice?'':privateDesk.hint+privateDesk.more}<p>Compare the AI’s actual selections with the browser’s evidence check. You’ll need an installed model and the local Forge runner.</p>
      <div class="rc-steps"><h3>1 · Keep the setup</h3>
      ${advice?`<p class="fg-refusal">${e(advice)}</p>`:`<p>Export this trial as <b>trial.json</b>. It keeps the tasks, expected records and both lineups together.</p>
        ${btn('trial-spec',icon('open')+' Export trial','fg-small')}
        <h3>2 · Run it locally</h3>
        <p>Use the operator directory and a new report name. The runner hides the answer key before it makes a model call.</p>
        <pre>./forge-run trial.json --run --output result.json</pre>
        ${options.length>1?`<p>To compare limits instead, keep the original limit in the list. Each Avatar still respects its own ceiling.</p>
        <pre>./forge-run trial.json --limits ${options.join(',')} --run --output series.json</pre>`:''}
        <p>Use <b>--tools</b> to ask for tool IDs. For two-tool questions, <b>--paired</b> also shows the lead a two-slot example. For a menu of tools only, choose <b>--names</b> or <b>--nodes</b> to put the name or ID first. Other records still cost space. For two-tool questions, <b>--council</b> gives the lead one more rule. It must name two tools from different members or decline. A plausible extra answer may still be wrong. Use one option at a time. <b>--free</b> lets the model write its own JSON with the original options.</p>`}
      <h3>3 · Compare the result</h3>
      <p>If you left the page, reopen the trial first. Add one or more matching model reports to compare the same setup under different instructions.</p>
      <div class="fg-row">${btn('file-trial','Open trial','fg-small')}${btn('file-run','Read model result','fg-solid')}</div>
      <input id="rc-trial" aria-label="Trial settings" type="file" accept=".json,application/json" hidden>
      <input id="rc-result" aria-label="Model report" type="file" accept=".json,application/json" hidden></div>
      <p class="fg-muted">Reading a file keeps its contents in this tab. The app cannot verify who operated a local model. Never open a private journal or a conversation here.</p>${advice?'':privateDesk.end}`);
    if(!advice)privateDesk.mount('trials',tools,spec,(data,origin)=>read('run',{size:0,data,origin}))
  }
  function apply(payload,values,grid=null){
    close();
    if(payload)loadTrial(payload);
    if(grid||series){
      series=grid;active=grid?grid.cells.findIndex(x=>x.cap===grid.anchor):0;
      grade='combined';returned=[];current=0;
      if(grid)values=[grid.cells[active].observed]
    }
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
    const h=$q(series?'#rc-compare':'#rc-result-title');
    h?.focus({preventScroll:true});h?.closest('section').scrollIntoView({block:'start',behavior:'instant'})
  }
  async function read(kind,file,direct=false){
    const at=++epoch,here=$q('dialog');
    const alive=()=>at===epoch&&here?.isConnected&&(direct?!here.open:here.open)&&visible();
    try{
      const load=kind==='trial',sample=kind==='sample';
      if(!sample)S.insist(file.size<=(load?131072:524288),'Choose a small trial or summary file.');
      const data=sample?examples[+file]:file.data||JSON.parse(await file.text());
      if(!alive())return;
      const payload=sample?data.spec:load?data:null;
      if(payload)R.check(c,payload);
      const grid=sample?data.sweep:(!load&&data?.schema===G.schema?data:null);
      if(grid){
        const verified=await G.verify(c,payload||spec(),grid);
        verified.recorded=sample;
        for(const cell of verified.cells)if(cell.observed)cell.observed.recorded=sample;
        if(alive()){apply(payload,[],verified);voice()}
        return
      }
      const results=[];
      for(const row of sample?data.reports:load?[]:[data]){
        const result=await R.verify(c,payload||spec(),row);result.recorded=sample;result.origin=file?.origin;
        results.push(result)
      }
      if(alive()){apply(payload,results);voice()}
    }catch(err){
      if(alive()&&direct){say(err.message);return}
      if(alive())here.querySelector('.fg-alert').textContent=err instanceof SyntaxError?'Use a JSON file from the workshop.':err.message
    }
  }
  const name=r=>r.decoder==='paired-origin/1'?'Two sources · '+(r.focus==='nodes'?'ID first':'name first'):(r.focus==='names'?'Name first':r.focus==='nodes'?'ID first':r.focus==='paired'?'Two-pair example':r.focus==='tools'?'Tool instructions':'Open instructions')+
    (r.decoder==='free'?' · free JSON':' · evidence menu');
  function verdict(r){
    return r.invalid?'Invalid format':r.unsupported?'Unsupported choice':r.lead?'Correct':!r.individually?
      'Source absent from the packets':!r.complete?'Lost in the handoff':!r.slots.at(-1).selected.length?'No answer':'Incomplete or wrong answer'
  }
  const metric=(text,n,d)=>`<span><small>${text}</small><b>${n}/${d}</b></span>`;
  function answer(side,n){
    const {team,summary:x}=side,r=side.rows[index];
    const color=get(team.members[0].who).color;
    return `<section class="rc-team" style="--tone:${color}">
      ${kicker((n?'B':'A')+' · '+e(team.members.map(m=>role(m.who)).join(' + ')))}
      <h3 class="${r.lead?'is-yes':'is-no'}">${verdict(r)}</h3>
      <div class="rc-counts">${metric('Sources found',x.individual,x.n)}${metric('Lead received',x.ready,x.n)}${metric(x.combined===null?'Correct':'Lead correct',x.passed,x.n)}
        ${x.combined===null?'':metric('Combined',x.combined,x.n)}</div>
      <div class="ar-reasons">${r.slots.map(slot=>{
        const s=get(slot.who);
        const names=slot.selected.map(id=>c.selves.map(t=>record(t.id,id)).find(Boolean)).filter(Boolean);
        return `<div class="ar-route" style="--tone:${s.color}">${portrait(s.id,'fg-mini')}
          <div><b>${s.title} · ${slot.lead?'final answer':'sent to lead'}</b><p>${slot.format?'Invalid format':slot.unsupported?'Unverified choice':names.map(k=>e(k.name)+' ('+e(k.kind)+')').join(' + ')||'No selection'}</p></div></div>`
      }).join('')}</div>
      <p>${fmt(r.bytes)} context · ${fmt(r.handoff)} handoff · ${num(r.input)} in + ${num(r.output)} out (tokens) · ${num(r.ms)} ms</p>
      ${x.combined!==null?`<p>${r.combined&&!r.lead?'Together the specialists found the right evidence. The lead left part of the answer out.':r.combined?'Combining the specialists’ choices also gave the expected answer.':'Combining the specialists’ choices still missed the exact answer.'}</p>`:''}
    </section>`
  }
  function panel(){
    if(!returned.length)return '';
    const row=returned[current],sides=row.sides,list=sides[0].rows,q=list[index];
    const target=q.need.map(id=>{
      const s=c.selves.find(i=>record(i.id,id)),entry=record(s.id,id);
      return btn('item',e(entry.name)+' '+icon('exit'),'fg-link','data-member="'+s.id+'" data-id="'+e(id)+'" data-context="trial"')
    }).join('');
    const repeated=x=>returned.filter(z=>name(z)===name(x)).length>1;
    return `${series?limits.compare(series,active,grade):''}<section class="ar-report rc-result">
      <div class="ar-heading"><div>${kicker((row.recorded?'Recorded':row.origin?'This computer · '+e(row.origin):'Imported')+' · Qwen4 35B A3B · 4-bit')}
        <h2 id="rc-result-title" tabindex="-1">What the model chose${series?' at '+fmt(series.cells[active].cap):''}</h2>
        <p>${row.calls} recorded model calls · ${list.length} ${list.length===1?'task':'tasks'} · ${row.through.slice(0,16).replace('T',' ')} UTC</p></div>
        ${btn('local-run','Add a result','fg-small')}</div>
      ${series?`<div class="fg-between"><b>${e(name(row))}</b>${btn('back-limits','Compare limits ↑','fg-link')}</div>`:`<div class="ar-browse">${returned.map((x,i)=>btn('view-run:'+i,e(name(x))+(repeated(x)?' · '+(i+1):''),'fg-small',`aria-pressed="${current===i}"`)).join('')}</div>`}
      ${row.decoder==='paired-origin/1'?'<p>For a two-tool question the lead can return two choices from separate members or decline. Two sources can still support a wrong answer. Solo and one-tool questions use the original menu.</p>':''}
      ${['nodes','names'].includes(row.focus)?'<p>The menu contains tools. Other records stay in the context. The prompt asks for '+(row.focus==='names'?'names before IDs.':'IDs before names.')+'</p>':row.focus==='paired'?'<p>The lead sees an example with two answer slots. Its teammate sees the original single slot. Each can still decline or give a partial answer.</p>':row.focus==='tools'?'<p>The prompt asks for tools by their node IDs. The records and costs of the evidence packets are unchanged.</p>':'<p>The model can choose any kind of record. Similar names can lead to the wrong kind of answer.</p>'}
      <div class="ar-browse">${list.length===1?'':list.map((q,i)=>btn('run-part:'+i,`${i+1} · ${sides.map(x=>x.rows[i].lead?'✓':'×').join(' / ')}`,'fg-small',
        `aria-pressed="${i===index}" aria-label="Task ${i+1}"`)).join('')}</div>
      <p class="ar-quote">${e(q.question)}</p>
      <div class="fg-row"><span>Expected</span>${target}</div>
      <div class="ar-columns">${sides.map(answer).join('')}</div>
      <p class="fg-muted">Counts cover the whole set. A combined score uses the distinct choices all members actually made. It counts only an exact match. Costs below each answer cover this question and both copies of each handoff.</p>
      <details><summary>Model and trial details</summary><p>Each participant searched its full Chakra index under its own limit. The model supplied the handoffs. The browser scores evidence delivery separately using ranked extracts. The two answer methods can differ.</p>
        <p>${row.recorded?'Recorded with this source edition.':row.origin?'The local session verified the result against this trial.':'This file matches the saved trial. Its origin is unverified.'} Identical requests share one recorded run. Replaying a file makes no new model calls.</p>
        <code>Trial ${row.trial}</code><code>Result ${row.digest}</code></details>
    </section>`
  }
  function action(k,arg){
    if(k==='compare-limits')return pop('Compare recorded limits',`<p>These questions were run at seven limits. Choose a study to replace your current trial. Saved builds stay intact.</p>
      <div class="fg-list">${tools.sweeps.map((s,i)=>{
        const who=s.spec.teams[0].members[0].who;
        return `<button type="button" data-fg="case:${slugs.indexOf(s.id)}" class="fg-btn ar-recruit" style="--tone:${get(who).color}">
        ${portrait(who,'fg-mini')}<span><small>${i?'Two lead orders':'Solo'}</small><b>${e(s.title)}</b><span>${e(s.invite)}</span></span>${icon('arrow')}</button>`
      }).join('')}</div><p>For your own questions, use Local model and add <b>--limits</b> to the command.</p>`);
    if(k==='tool-data')return download('Hapa-tool-study.json',tools.answerStudy);
    if(series){
      if(k==='limit'||k==='grade'){
        if(k==='grade')grade=arg;
        else{
          const next=series.cells[+arg];
          if(!next?.observed)return;
          active=+arg;returned=[next.observed]
        }
        paint('[data-fg="'+k+':'+arg+'"]');
        say(k==='grade'?'Grading '+(grade==='lead'?'lead answers.':'combined choices.'):
          fmt(series.cells[active].cap)+' selected. '+returned[0].sides.map(s=>(grade==='combined'?(s.summary.combined??s.summary.passed):s.summary.passed)+' of '+s.rows.length+' correct').join(' and '));
        return
      }
      if(k==='inspect-part'){
        index=+arg;paint('#rc-result-title');
        $q('.rc-result').scrollIntoView({block:'start',behavior:'instant'});return
      }
      if(k==='back-limits')return focusReport();
      if(k==='tuned')return download('Hapa-trial-'+series.cells[active].cap+'.json',series.cells[active].trial);
      if(k==='adopt-limit'){
        const cell=series.cells[active];
        apply(cell.trial,[cell.observed]);say('Trials now uses '+fmt(cell.cap)+' per side. Saved builds are unchanged.');return
      }
    }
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
  return {study:limits.study,banner,panel,invalidate,input,action,openReplay}
}
