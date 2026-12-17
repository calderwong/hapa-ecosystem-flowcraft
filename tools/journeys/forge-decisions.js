// Read the exact, synthetic evidence shown to the model. Never collect visitor data.
function makeDecisionStudy(dependencies){
  'use strict';
  const {c,e,num,fmt,icon,btn,kicker,portrait,opt,paint,get,voice,pop,decisions}=dependencies;
  const first=decisions.first,again=decisions.repeat,next=decisions.transfer;
  const names={
    excerpt:'One excerpt',cues:'Keep warnings',tail:'Read the end',term:'Find the format',full:'Whole log',
    explicit:'Offer “Pending”',line:'Last matching line',names:'Name before ID',
    history:'All versions',current:'Current records',direct:'Apply the rule'};
  const info={
    excerpt:'Pick the sentence with the most words in common with the question.',
    cues:'Also keep sentences containing words such as “only” or “correction”. A change can happen without those words.',
    tail:'Add the final 480 characters to the warning sentences. A correction in the middle can still disappear.',
    term:'Look up the last mention of the requested format. This can include a change to a different format too.',
    full:'Give the reader the whole sheet. It can choose a preset or return an empty list.',
    explicit:'Use the same full log. Add an explicit Pending option and tell the model when to use it.',
    line:'Take the last line that names this format. Offer Pending. This assumes the entries are in order.',
    names:'Use that same line and choices. Ask the model to generate the name before its numeric ID.',
    history:'Supply the complete set of versioned records. The model must find the effective revision and apply any conditions.',
    current:'Select only the latest matching records at the requested time. The model must still apply the rule or decline.',
    direct:'Apply a version and range check to the supplied fields. A conflict, withdrawal, missing range or expired rule stops selection. No model runs.'};
  const groups={complete:'Confirmed',open:'Undecided',correction:'Correction',pending:'Cancelled choice',
    quiet:'Unmarked change',retained:'Unmarked confirmation',condition:'Width condition',exception:'Reversed condition',
    middle:'Change in the middle',restored:'Confirmation in the middle',reorder:'Out of order',expired:'Expired',
    future:'Reported later',withdrawn:'Withdrawn','wrong-mode':'Different mode',conflict:'Conflicting revisions','range-gap':'Missing range'};
  const result=v=>v??'No choice',baseline=Object.fromEntries(first.totals.map(x=>[x.policy,x]));
  let active=null,typed=false,method='excerpt';
  const data=()=>typed?next:first,extra=r=>again.rows.find(x=>x.id===r.id);
  const methods=()=>typed?next.totals:{...baseline,...again.totals};
  const other=r=>typed?null:({correction:'pending',pending:'correction',quiet:'retained',retained:'quiet',condition:'exception',
    exception:'condition',middle:'restored',restored:'middle',complete:'open',open:'complete'})[r.kind];
  function open(params){
    const id=params.get('decision');
    typed=params.get('test')==='fields';
    active=data().rows.find(r=>r.id===id);
    const mode=params.get('read');
    method=Object.hasOwn(methods(),mode)?mode:typed?'current':'excerpt'
  }
  function lookup(r,key){
    if(typed)return key==='direct'?r.direct:r.reads[key];
    const a=r.attempts[key];
    if(!a)return extra(r).reads[key];
    const out=first.calls[a.call];
    return {...out,value:out.answer,extra:a.extra}
  }
  const sheet=r=>r.lines.map(n=>first.lines[n]);
  function spans(r){
    const words=sheet(r),text=words.join('\n'),a=lookup(r,method);
    if(a.spans)return a.spans;
    if(method==='explicit')return [[0,text.length]];
    const line=extra(r).focus;
    return [[words.slice(0,line).join('\n').length+(line?1:0),words[line].length]]
  }
  const stateLine=r=>
    (r.state==='set'?r.values.map(v=>v.from===0&&v.until===null?v.value:
      (v.from?'From '+v.from:'Below '+v.until)+' → '+v.value).join(' · '):r.state)+
    (r.until?' · Ends '+r.until.slice(0,10):'');
  function sources(r){
    if(typed)return r.source.map(x=>({
      title:'v'+x.version+' · '+x.scope,hot:method==='history'||r.current.includes(x.id),
      line:stateLine(x),more:'Known '+x.known.slice(0,10)+' · Applies '+x.effective.slice(0,10)
    }));
    const a=spans(r),logs=[];
    let start=0;
    for(const text of sheet(r)){
      if(text.startsWith('Entry')){
        const lt=text.trimEnd(),value=lt.replace(/^Entry \d[,.] /,'');
        const offset=start+lt.indexOf(value);
        const hot=a.some(([x,y])=>x<=offset&&x+y>=start+lt.length);
        logs.push({title:'Entry '+text[6],line:value,hot})
      }
      start+=text.length+1
    }
    return logs
  }
  function explanation(r,a){
    const visible=sources(r);
    if(typed){
      const state=r.direct.state,reason={expired:'The latest rule expired. The earlier value stays superseded.',
        withdrawn:'The latest entry withdrew the previous choice.',conflict:'Two source IDs claim the same latest version.',
        gap:'The input falls outside the available range.'};
      return reason[state]||'The applicable record is '+r.current.join(', ')+'. Only a matching mode, time and input range can supply a value.'
    }
    if(visible.length===1)return r.truth?'This is the complete source. There is one applicable assignment.':'The only entry is pending. No preset can be selected.';
    if(!visible[2].hot)return 'The reader missed entry 3. The same visible text can require two different answers. Compare the paired case.';
    if(!r.truth)return 'The later update cancels the first choice. The other format has its own setting.';
    return 'Entry 3 contains the applicable rule. '+(a.value===r.truth?'The reader used the right preset.':'The evidence arrived, but the model still missed the answer.')
  }

  function evidence(r){
    if(typed){
      const v=method==='history'?r.source:r.source.filter(x=>r.current.includes(x.id));
      return '<pre>'+e(JSON.stringify({query:r.query,log:v},null,2))+'</pre>'
    }
    const txt=sheet(r).join('\n');
    return spans(r).map(([start,n],i)=>`<div>${kicker('Passage '+(i+1)+' · '+num(n)+' characters')}
      <pre>${e(txt.slice(start,start+n))}</pre></div>`).join('')
  }
  function table(){
    return `<section class="dc-cost">
      <div class="fg-key">All ${data().rows.length} cases · Select a method</div>
      <div class="dc-row dc-cols"><span>Method</span><span>Right</span><span>Held</span><span>Tokens</span></div>
      ${Object.entries(methods()).map(([k,m])=>`<button data-fg="dc-use:${k}" aria-pressed="${k===method}" type="button" class="dc-row" style="--score:${m.right/data().rows.length*100}%">
        <span>${names[k]}</span><b>${m.right}/${data().rows.length}</b><span>${m.held}/${m.holdCases}</span><span>${k==='direct'?'No model':num(m.input)}</span></button>`).join('')}
      <p class="fg-muted">Right includes correct holds. Held counts cases where the reader correctly made no choice. Tokens include the question and instructions every time.</p>
      ${btn('dc-out',icon('open')+' Download study','fg-link')}</section>`
  }
  function story(r){
    const s=get(r.who),a=lookup(r,method),ok=a.value===r.truth,visible=sources(r);
    const tone=ok?'dc-good':'dc-miss',d=methods()[method],direct=method==='direct';
    return `<section class="dc-record" style="--dawn:${s.color}">
      <div class="dc-task">${portrait(s.id)}<div>${kicker(e(s.name+' / '+s.title))}<h2>${e(r.task)}</h2>
      ${typed?`<small>At ${r.query.at.slice(0,10)} · Information known on ${r.query.asOf.slice(0,10)}</small>`:''}</div></div>
      <div class="dc-trace">${visible.map(v=>`<div class="dc-bit ${v.hot?'dc-lit':''}">
        <span>${e(v.title)}<small>${direct?(v.hot?'Governing':'Set aside'):(v.hot?'Included':'Omitted')}</small></span><p>${e(v.line)}${v.more?`<small>${e(v.more)}</small>`:''}</p></div>`).join('')}</div>
      <div class="dc-bottom"><div class="dc-score ${tone}">
        <div>${kicker('Expected')}<b>${e(result(r.truth))}</b></div>
        <div>${kicker(direct?'Rule':'Model chose')}<b>${e(result(a.value))}</b></div>
        <div>${kicker(direct?'Packet':'Input tokens')}<b>${direct?fmt(r.packetBytes):num(a.input)}</b></div>
        <strong>${ok?'✓ Correct':'× Miss'}</strong></div>
        <p>${e(explanation(r,a))}</p>
        <div class="fg-row">${btn('dc-view',icon('book')+(direct?' Inspect the rule':' What did the model see?'),'fg-link')}
          ${typed?btn('dc-export',icon('open')+' Get setting','fg-link'):btn('dc-twin','Compare paired case '+icon('flip'),'fg-link')}</div>
      </div>
    </section>`
  }
  function render(){
    if(!active)return '';
    const r=active,rows=data().rows,d=methods()[method];
    const title=typed?'Which version applies?':'Did the correction survive?';
    return `<section class="dc-page ar-page"><div class="dc-trail">
      <a class="fg-link" href="#forge/lab">← Model lab</a>
      <div><a href="#forge/lab?decision=soul.middle" ${!typed?'aria-current="page"':''}>Written logs · 70</a>
      <a href="#forge/lab?decision=soul.expired&test=fields" ${typed?'aria-current="page"':''}>Versioned fields · 56</a></div></div>
      <div class="ar-heading"><div>${kicker('Memory decisions &nbsp; / &nbsp; Synthetic test')}
        <h1>${title}</h1><p>${typed?'A route can change, expire or be withdrawn. Compare the reader with a rule that checks individual fields.':
        'A later entry can change the preset for a preview. Switch methods to see what reached the reader and whether it followed the change.'}</p></div>
        <label>Case<select id="dc-case" data-arena="decide">${rows.map(x=>opt(x.id,get(x.who).name+' · '+groups[x.kind||x.id.split('.')[1]],r.id)).join('')}</select></label>
      </div>
      ${[first,again,next].every(x=>x.edition===c.revision)?'':'<p class="fg-refusal">Recorded against an earlier edition.</p>'}
      <div class="dc-layout">
      <div class="dc-ranking">${table()}</div><div>
        <div class="dc-control"><label>Read with<select id="dc-method" data-arena="dc-method">${Object.keys(methods()).map(k=>opt(k,names[k],method)).join('')}</select></label>
        <p>${e(info[method])}</p></div>
        ${story(r)}</div></div>
      <details class="dc-more"><summary>Reading the results</summary>
        <p>${typed?'These 56 new cases use structured fields. The current-record method checks the version, scope and dates before the model sees evidence. Apply the rule performs the remaining range, conflict and status checks in code. It requires structured records. It cannot interpret an arbitrary conversation.':
        'Each pair begins the same way. The long sheets include background notes between entries. We show the numbered entries here. Open the passages to inspect the exact wording sent. The three methods below Whole log are follow-ups on the same cases. The last line shortcut assumes the entries are in order.'}</p>
        <p>${e(names[method])} made ${d.excess} choices when none was supported, skipped ${d.missed} supported answers and chose a different value ${d.wrong} times.
        ${d.ceiling?`With this method, identical prompts limit a deterministic reader to at most ${d.ceiling} correct answers out of ${d.cases}.`:''}
        ${d.lookups?`${d.lookups} extra reads used ${fmt(d.lookupBytes)} including their source references.`:''}</p>
        <p>Every model result here uses local Qwen4 and a fixed menu. Scores price each case once. Exact repeated prompts share one response. These are synthetic settings. An answer cannot authorize access to a private source.</p>
      </details></section>`
  }
  function show(focus){
    const params=new URLSearchParams({decision:active.id,read:method});
    if(typed)params.set('test','fields');
    try{history.replaceState(history.state,'','#forge/lab?'+params)}catch{}
    paint(focus);
    const a=lookup(active,method);
    const notice=document.querySelector('.dc-announce');
    if(notice)notice.textContent=names[method]+'. '+result(a.value)+'. '+(a.value===active.truth?'Correct.':'Miss.')
  }
  function pick(id){
    active=data().rows.find(x=>x.id===id)||active;
    show('#dc-case');voice(active.who)
  }
  function action(key,arg){
    if(key==='dc-use'&&Object.hasOwn(methods(),arg)){
      method=arg;return show('[data-fg="dc-use:'+arg+'"]')
    }
    if(key==='dc-select'&&Object.hasOwn(methods(),arg)){method=arg;return show('#dc-method')}
    if(key==='dc-twin'){
      active=first.rows.find(x=>x.who===active.who&&x.kind===other(active));
      return show('[data-fg="dc-twin"]')
    }
    if(key==='dc-out')return download('Hapa-decision-study.json',decisions);
    if(key==='dc-export'&&typed)return download('Hapa-setting.json',{rows:active.source,query:active.query,cap:2048});
    if(key==='dc-view'){
      const reading=lookup(active,method);
      return pop(names[method],`<p>${e(active.task)}</p><p>${e(info[method])}</p>
        <p>${method==='direct'?`${fmt(active.packetBytes)} with source pointers. The code checked all ${active.source.length} input rows.`:
          `${num(reading.input)} input tokens · ${num(reading.output)} output tokens. ${reading.extra?'The extra read used '+fmt(reading.extra)+' including its source.':''}`}</p>${evidence(active)}`)
    }
  }
  return {open,render,pick,action}
}
