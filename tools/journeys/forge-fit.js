// Live comparisons always use the working copy. Recorded answers always use
// their original source and empty slots, even when a different build is open.
function makeForgeFit(deps){
  'use strict';
  const {c,C,S,get,record,builds,prompts,e,num,fmt,icon,portrait,glyph,kicker,btn,opt,paint,jump,say,
    voice,pop,$q,observations}=deps,F=ChakraFit;
  const scopes=['project','skill','activity'],tests=[...F.cases(c),...F.cases(c,'next')],catalog=F.cases(c,'all');
  const pickAll=new Map([...tests,...catalog].map(r=>[r.id,r]));
  const named=q=>record(q.who,q.source).name;
  let entry,mode='fold',cap=1536,grade='next',snapshot;
  function open(query,who){
    const id=query.get('case');
    const stay=entry?.who===who?entry:null;
    entry=pickAll.get(id)||stay||tests.find(x=>x.who===who&&x.kind==='project');
    if(id&&id!==entry.id)say('That record is outside this edition. Showing an available comparison.');
    if(id)mode='fold';
    if(['initial','next'].includes(entry.split))grade=entry.split;
    snapshot=null;
    return entry.who
  }
  function gradeAvailable(){
    return observations&&observations.edition===c.revision
  }
  function navigate(next){jump('#forge/context?case='+encodeURIComponent(next.id))}
  function change(t){
    const v=t.value;
    if(t.id==='fc-who')return navigate(tests.find(q=>q.who===v&&q.kind===entry.kind&&q.split===grade));
    if(t.id==='fc-question')return navigate(pickAll.get(v));
    if(t.id==='fc-type')return navigate(tests.find(q=>q.who===entry.who&&q.split===grade&&q.kind===v));
    if(t.id==='fc-limit'){cap=+v;return paint('#fc-limit')}
    if(t.id==='fc-set'){grade=v;return paint('#fc-set')}
  }
  function choices(){
    const group=catalog.filter(x=>x.who===entry.who&&x.kind===entry.kind)
      .sort((a,b)=>named(a).localeCompare(named(b)));
    const recorded=tests.filter(x=>x.who===entry.who&&x.kind===entry.kind);
    const ids=new Set(recorded.map(q=>q.source));
    const entries=group.filter(x=>!ids.has(x.source)||entry.id===x.id);
    return `<section class="ar-tools fc-pick">
      <label>Specialist<select data-fit id="fc-who">${c.selves.map(s=>opt(s.id,s.name+' · '+s.title,entry.who)).join('')}</select></label>
      <label>Question<select data-fit id="fc-type">${scopes.map(k=>opt(k,F.names[k],entry.kind)).join('')}</select></label>
      <label>Source<select data-fit id="fc-question">
        <optgroup label="Recorded model tests">${recorded.map(r=>opt(r.id,named(r)+' · '+(r.split==='next'?'new':'first'),entry.id)).join('')}</optgroup>
        <optgroup label="More records">${entries.map(r=>opt(r.id,named(r),entry.id)).join('')}</optgroup>
      </select></label></section>`
  }
  function fit(){
    const b=builds.get(entry.who);
    if(snapshot?.b!==b||snapshot?.item!==entry)snapshot={...F.tune(c,entry,b),b};
    return snapshot
  }
  const packet=x=>C.pack(c,{...fit().b,mode:x.mode,budget:x.budget},entry.q);
  function apply(x){
    const s=fit(),b=C.validate(c,{...s.b,mode:x.mode,budget:x.budget});
    builds.set(b.who,b);
    prompts.set(b.who,entry.q);
    jump('#forge/'+b.who,'Testing '+C.labels[x.mode]+' at '+fmt(x.budget)+'. See the task under “What reaches the Avatar?”')
  }
  function source(ref,s){
    const note={
      project:'One count comes from Calder’s words. The other counts exchanges where the project appears only in a reply. Neither is a count of completed work.',
      skill:'An input can carry several tags. Several inputs can come from one conversation. These counts describe the record, not proficiency.',
      activity:'Requests ask someone to do something. Demonstrations show the person doing it. Reports are a separate category.'
    }[entry.kind];
    return `<aside class="fc-source" style="--tone:${s.color}">
      <div class="fc-hero">${portrait(s.id,'fc-face')}<div class="fc-id">${glyph(s)}<div>${kicker(s.name+' · '+s.title)}
      <h2>${e(ref.name)}</h2></div></div></div>
      <div class="fc-proof"><p class="ar-quote">${e(entry.q)}</p>
        <div class="fc-values">${ref.expected.map((k,i)=>`<div><strong>${num(k)}</strong><span>${ref.labels[i]}</span></div>`).join('')}</div>
        <p>${note}</p>
        <div class="fg-between">${btn('item','Read the source '+icon('exit'),'fg-link',`data-id="${e(ref.id)}" data-member="${s.id}" data-context="fit"`)}
        <small>Through ${e(c.edition.through)}</small></div></div></aside>`
  }
  function rowButton(x){
    const ok=x.pass;
    return `<button class="fg-btn fc-measure" type="button" data-fg="fit-mode:${x.mode}" aria-pressed="${x.mode===mode}">
      <b>${e(C.labels[x.mode])}</b><span>${x.used===null?'Held':fmt(x.used)}</span>
      <span class="ar-line" aria-hidden="true"><i style="width:${100*(x.used||0)/x.budget}%"></i></span>
      <span class="${ok?'fc-yes':'fc-miss'}">${ok?icon('check'):icon('find')}${F.reason[x.status]}</span>
    </button>`
  }
  function inspect(x){
    const p=packet(x);
    const tip={conflict:'Reopen the source before choosing an answer.',absent:'The role fits, but the evidence for this question did not make it in.',
      budget:'This packet needs at least '+fmt(x.required||0)+' for the task, identity and pinned records.',
      description:'The name survived. The two counts live in the project details and this packet only carries the description.',
      supported:'The serialized words match the two original values and their attribution.'}[x.status];
    return `<div class="fc-snippet">
      <div class="fg-between">${kicker('Inside '+C.labels[x.mode])}${p.wire?btn('fit-view','Read packet '+icon('find'),'fg-link'):''}</div>
      ${x.line?`<blockquote>${e(x.line)}</blockquote>`:''}<p>${tip}</p>
      </div>`
  }
  function render(){
    const {ref,best,b,rows}=fit(),selected=rows.filter(x=>x.budget===cap);
    if(!selected.some(x=>x.mode===mode))mode='fold';
    const choice=selected.find(r=>r.mode===mode);
    const caps=rows.filter(r=>r.mode==='fold').map(x=>x.budget);
    return `<section class="ar-page fc-page">
      <div class="ar-heading"><div>${kicker('Context &nbsp; / &nbsp; '+num(catalog.length)+' source records')}
        <h1>What survives compression?</h1>
        <p>Compare the original record with the shorter text an Avatar receives for the same question.</p></div>
        <div class="fg-row"><a class="fg-link" href="#forge/context?memory=all">Search history ${icon('arrow')}</a>
          <a class="fg-link" href="#forge/context?attribution=all">Who named it? ${icon('arrow')}</a>
        <a class="fg-link" href="#forge/${entry.who}">Back to Craft ${icon('arrow')}</a></div></div>
        ${choices()}
        <div class="fc-board">${source(ref,get(entry.who))}
          <section class="fg-surface fc-fit">
            <div class="fg-between"><div>${kicker('Live · Evidence check')}
              <h2>What the Avatar gets</h2></div>
            <label>Limit in bytes<select data-fit id="fc-limit">${caps.map(v=>opt(v,num(v),cap)).join('')}</select></label></div>
            <p class="fg-muted">${e(b.name)} · ${b.skills.length} skills · ${b.pins.length} pinned records. Select a row to see the exact extract.</p>
            <div class="fc-totals">${selected.map(rowButton).join('')}</div>
            ${inspect(choice)}
            <div class="fc-best">${best?`<div>${kicker('Smallest complete packet tested')}
              <b>${e(C.labels[best.mode])} · ${fmt(best.used)} used</b>
              <small>${fmt(best.budget)} limit · for this question</small></div>
              ${btn('fit-adopt','Use in Craft '+icon('arrow'),'fg-solid')}`:
              `<p>None of these limits held the answer. Open the source or free up a slot in Craft.</p>`}</div>
            <details><summary>Compare all ${caps.length} limits</summary>
              <p>These checks use your current skills, pins and assignment. The measured size includes that setup, the question, the citation IDs and the instructions for finding more evidence. It does not include the model’s response.</p>
              <div class="fc-all">${caps.map(v=>`<div><b>${fmt(v)}</b><span>${rows.filter(r=>r.budget===v&&r.pass).map(r=>e(C.labels[r.mode])+' '+fmt(r.used)).join(' · ')||'No complete packet'}</span></div>`).join('')}</div>
              ${btn('fit-out','Export this comparison '+icon('open'),'fg-link')}</details>
          </section>
        </div>
        ${models()}
      </section>`
  }

  function models(){
    if(!gradeAvailable())return `<p class="fg-muted">This edition has no matching model results. The evidence comparison above uses the current source.</p>`;
    const {free,numbers}=observations[grade],menu=entry.split===grade;
    const compact=numbers.totals.find(t=>t.name==='facts'),full=numbers.totals.find(t=>t.name==='large');
    const raw=free.totals.find(t=>t.name==='facts');
    const t=observations.inventory,typed=t.totals.find(x=>x.name==='facts'),plain=t.totals.find(x=>x.name==='fold');
    const status={correct:'Correct with source',citation:'Different source',values:'Wrong counts',format:'Invalid format',
      withheld:'No answer',unsupported:'Missing support'};
    const measured=run=>`<section class="fc-run">
      ${kicker(run===free?'Model writes the entire answer':'Model selects a source and types the numbers')}
      <div class="fc-grid fc-legend"><small>Setting</small><small>Both facts</small><small>Correct</small><small>Input tokens</small></div>
      ${run.totals.map(r=>{
        const z=run.rows.find(z=>z.id===entry.id&&z.name===r.name),cfg=F.treatments.find(v=>v.name===r.name);
        return `<div class="fc-grid">
          <div><b>${e(C.labels[cfg.mode])}</b><small>${fmt(cfg.limit)} cap</small></div>
          <span>${r.source}/${r.n}</span><strong class="${r.correct===r.n?'fc-yes':''}">${r.correct}/${r.n}</strong><span>${num(r.input)}</span>
          ${z?`<small class="fc-remark">Here · ${e(status[z.status])} · ${num(z.input)} in / ${num(z.output)} out</small>`:''}
        </div>`
      }).join('')}</section>`;
    return `<section class="fc-observed">
      <div class="ar-heading"><div>${kicker('Recorded model answers &nbsp; / &nbsp; Qwen4 35B A3B')}
        <h2>Could the model use the numbers?</h2>
        <p>We asked each specialist about a project, a skill and an activity. An answer needs the exact source ID and both numbers in order. Both readers saw the same words without extra skills or pins.</p></div>
        <label>Question set<select data-fit id="fc-set">${opt('initial','First 21 questions',grade)}${opt('next','21 new records',grade)}</select></label>
      </div>
      <div class="fc-finding">
        <strong>${compact.correct}/${compact.n}</strong>
        <p>With a source menu and Keep counts, the model used <b>${(100*(1-compact.input/full.input)).toFixed(1)}% fewer input tokens</b> than Keep details at 4,096 bytes, which scored ${full.correct}/${full.n}. The same compact packets scored ${raw.correct}/${raw.n} when the model wrote the whole reply. ${raw.format} replies broke the required format.</p>
      </div>
      <p>${menu?'Under each setting, “Here” shows what happened for '+e(fit().ref.name)+'.':'This source is outside the selected model set. The live comparison above still works.'}</p>
      <div class="ar-columns">${measured(free)}${measured(numbers)}</div>
      <p class="fg-muted">Both readers must return just a source ID and two numbers, or decline to answer. The second keeps the format fixed and limits IDs to the ones in view. It allows any number up to 12 digits. An empty answer counts as a miss even if the evidence was missing.</p>
      <details><summary>How well did compression cover the whole record?</summary>
        <p>We checked one question for each of ${num(t.unique)} projects, skills and activity groups. At 1,536 bytes Distill carried the two requested values in ${num(plain.pass)} cases. Keep counts carried them in ${num(typed.pass)}. These were checks on exact text, separate from the model study. They use the name of each record and cannot measure general understanding.</p>
        <p>“Both facts” means the packet contained the source with both values. “Correct” requires a supported model answer. The tokens include instructions. Neither study uses personal transcripts.</p></details>
      <div class="fg-between">${btn('fit-data',icon('open')+' Download measurements','fg-link')}
      <a class="fg-link" href="#forge/lab">Compare tool selection ${icon('arrow')}</a></div>
    </section>`
  }
  function command(k,arg){
    const study=fit();
    switch(k){
      case 'fit-adopt':if(study.best){voice(entry.who);apply(study.best)}break;
      case 'fit-mode':
        mode=arg;paint('[data-fg="fit-mode:'+arg+'"]');voice(entry.who);break;
      case 'fit-view':{
        const x=packet(study.rows.find(x=>x.mode===mode&&x.budget===cap));
        pop('What the model receives',`<p>${fmt(x.bytes)} including the source IDs and instructions. This view is the whole packet.</p>
          <pre>${e(JSON.stringify(JSON.parse(x.wire),null,2))}${x.followup?'\n'+e(JSON.stringify(JSON.parse(x.followup),null,2)):''}</pre>`);
        break
      }
      case 'fit-out':return download('Hapa-context-comparison.json',study);
      case 'fit-data':return download('Hapa-recorded-counts.json',observations)
    }
  }
  return {render,open,change,command}
}
