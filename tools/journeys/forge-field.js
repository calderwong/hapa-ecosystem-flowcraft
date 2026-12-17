// Answer a question which does not have an answer key. Import is data only.
function makeForgeField(tools){
  'use strict';
  const {c,S,C,T,W,num,e,fmt,icon,btn,kicker,portrait,opt,budgetOptions,cache,builds,current,
    get,role,record,pop,close,say,paint,voice,$q,val,fieldSamples,fieldRuns,visible,jump}=tools;
  const F=ChakraField;
  let work=null,opened=null,sequence=0,returning=null;
  const formatNames={[F.original]:'Original',[F.short]:'Short paragraph',[F.schema]:'Citations first',[F.routed]:'One record per partner'};
  const shelf=makeReviewShelf({...tools,format:k=>formatNames[k],
    open:v=>{returning=v;jump('#forge/ask')},
    again:(teams,version)=>{start(teams,'',defaults(),version);jump('#forge/ask')}
  });
  const assessment=()=>({schema:'hapa.chakra-review/1',spec:opened.spec,answer:opened.answer,verdict:opened.verdict});
  const lineup=members=>members.map(x=>role(x.who)).join(' + ');
  const asParty=(item,cap)=>T.party(c,item.kind==='build'?[item.value]:item.value.members,cap);
  const defaults=()=>F.design(c,'What can these tools help me do?', [T.party(c,[current()],8192)]).criteria;
  function start(teams,task='',criteria=defaults(),schema=F.schema){
    sequence++;opened=null;
    work={schema,teams:structuredClone(teams),task,criteria:criteria.join('\n'),budget:teams[0].budget};
  }
  function take(teams,task){
    start(teams,task);
    if(visible())resetFocus();
    else jump('#forge/ask')
  }
  function remember(){
    if(!visible()||opened||!$q('#qa-task'))return;
    work.task=$q('#qa-task').value;work.criteria=$q('#qa-rules').value
  }
  function request(){
    remember();
    return {...F.design(c,work.task.trim(),work.teams,work.criteria.split('\n').map(x=>x.trim()).filter(Boolean)),schema:work.schema}
  }
  function resetFocus(){
    paint('#qa-heading');
    rootTop()
  }
  function rootTop(){
    window.scrollTo({top:0,behavior:'instant'});
    document.title=($q('#qa-heading')?.textContent||'Ask')+' · Avatar Forge · Hapa'
  }
  const label=i=>'Answer '+(i+1);
  function teamUnit(t,i){
    const tone=get(t.members[0].who).color;
    return `<div class="qa-crew" style="--tone:${tone}"><div class="fg-between">
      ${kicker((i?'B':'A')+' · '+(t.members.length===1?'Solo':t.members.length+' members'))}
      <div class="fg-row">${i?btn('qa-remove','Remove','fg-link'):''}${btn('qa-choose:'+i,'Change','fg-link')}</div>
      </div>
      <div class="qa-faces">${t.members.map((m,j)=>`<div style="--tone:${get(m.who).color}">
        ${portrait(m.who,'fg-mini')}<div><b>${e(m.name)}</b><p>${t.members.length>1?(j?'Support · ':'Lead · '):''}${e(C.labels[m.mode])} · ${fmt(m.budget)} max</p></div></div>`).join('')}</div>
    </div>`
  }
  function roster(i){
    const items=cache.items();
    pop('Choose a side',`<p>Use a working Avatar or a saved build or party. Both sides get the same total allowance. Each member keeps its own limit.</p>
      <div class="fg-list">${[...builds.values()].map(b=>`<button class="fg-btn ar-recruit" data-fg="qa-member:${i}" data-id="${b.who}" style="--tone:${get(b.who).color}">${portrait(b.who,'fg-mini')}
        <span><small>Working build</small><b>${e(b.name)}</b><span>${e(C.labels[b.mode])} · ${fmt(b.budget)}</span></span>${icon('arrow')}</button>`).join('')}
        ${items.map(({id,entry})=>{
          const t=asParty(entry,work.budget),s=get(t.members[0].who);
          return `<button class="fg-btn ar-recruit" data-fg="qa-load:${i}" data-id="${id}" style="--tone:${s.color}">${portrait(s.id,'fg-mini')}<span>
            <small>Saved #${id} · ${entry.kind==='build'?'Build':'Party'}</small><b>${e(entry.name)}</b><span>${e(lineup(t.members))}</span></span>${icon('arrow')}</button>`
        }).join('')}</div><a href="#forge/team" class="fg-link">Form a party ${icon('arrow')}</a>`)
  }
  function files(){
    return `<input id="qa-in" aria-label="Saved question, result or assessment" data-ask="file" type="file" accept="application/json,.json" hidden>`
  }
  function choices(){
    return `<section class="qp-choose" aria-label="Starting comparisons">
      <div class="fg-between">${kicker('Set up a comparison')}
        ${work.before?btn('qa-revert','Restore my readers','fg-link'):'<small>Start here or choose your own readers below.</small>'}</div>
      <div class="qp-picks">${[
        ['limits','Does less context work?','Soul with 4 KiB or 16 KiB','soul','tune'],
        ['matched','Does a partner help?','Soul alone or with Execution · six inputs per side','execution','team'],
        ['widen','Do the sources overlap?','One party · two ways to find evidence','voice','find']
      ].map(([key,title,description,tone,sign])=>`<button type="button" data-fg="qa-preset:${key}" aria-pressed="${work.preset===key}"
            class="qp-pick" style="--tone:${get(tone).color}">
            <span class="qp-symbol" aria-hidden="true">${icon(sign)}</span>
            <span><b>${title}</b><small>${description}</small></span></button>`).join('')}</div>
    </section>`
  }
  function setPreset(key){
    if(key==='restore'){
      if(!work.before)return;
      work.teams=work.before;work.before=null;work.preset=''
    }else{
      const soul=n=>C.build(c,'soul',{budget:n*1024});
      const party=(...members)=>T.party(c,members,16384);
      const pair=party(soul(8),C.build(c,'execution',{budget:8192}));
      work.before??=work.teams;
      work.preset=key;
      work.teams=key==='limits'?[party(soul(4)),party(soul(16))]:
        key==='matched'?[party(soul(16)),pair]:[pair]
    }
    work.budget=work.teams[0].budget;
    paint('#qa-task');voice('soul');
    $q('.qa-setup').scrollIntoView({block:'start'});
    say(key==='restore'?'Readers restored.':'Readers set. Edit the question and review the plan before running.')
  }
  function home(){
    if(!work)start([T.party(c,[current()],8192)]);
    const t=work.teams, owner=location.origin==='https://forge.invalid'&&window.forgeOperator?.canConsult;
    const library=`      <div class="qa-samples">${fieldSamples.slice(0,3).map(selection).join('')}</div>
      <details class="qa-more"><summary>Three more comparisons · games, project boards and interviews</summary>
        <div class="qa-samples">${fieldSamples.slice(3).map((x,i)=>selection(x,i+3)).join('')}</div></details>
      <details class="qa-more"><summary>Compare the same builds across three questions</summary>
        <p>Rate the three questions in either set. Add each assessment to <b>Comparisons</b> to see where an extra teammate or a larger context helped. Each supporting Avatar selects one record or declines.</p>
        <div class="qa-rounds">${[['A solo operator or three specialists',['memory','change','portrait']],['Two limits for one operator',['progress','reopen','report']]].map(([title,ids])=>`<section class="fg-surface"><h2>${title}</h2>
          ${ids.map((id,j)=>`<a href="#forge/ask?question=${id}&format=relay" class="fg-link">${j+1} · ${e(fieldRuns.relay.find(x=>x.id===id).title)} ${icon('arrow')}</a>`).join('')}</section>`).join('')}</div>
      </details>
`;
    return `<section class="ar-page qa-page${owner?' qp-owner':''}">
      <div class="ar-heading"><div>${kicker('Field questions &nbsp; / &nbsp; Open response')}
        <h1 id="qa-heading" tabindex="-1">Ask your Avatars</h1>
        <p>${owner?'Ask a private question on this Mac. Read the original words or compare answers before revealing the lineups.':'Give an Avatar or party a question in your own words. Compare two answers before you see who wrote them. Open a recorded task here, or use a local model for your own.'}</p></div>
        <div class="fg-row">${owner?btn('qa-scores',icon('book')+' Memory scores','fg-line'):''}<a href="#forge/ask?reviews=1" class="fg-link">${owner?'Map reviews':'Comparisons'}${shelf.count()?' ('+shelf.count()+')':''} ${icon('arrow')}</a>
          ${btn('qa-import',icon('open')+' Open file','fg-line')}</div></div>
      ${owner?choices():library}
      <div class="qa-setup">
        <section class="fg-surface">
          ${kicker('01 &nbsp; / &nbsp; Your question')}
          <div class="fg-between"><label for="qa-task">What would you like help with?</label>${owner?btn('qa-example','Use example question','fg-link'):''}</div>
          <textarea id="qa-task" data-ask="task" rows="4" maxlength="1500" placeholder="Write a question or describe a goal.">${e(work.task)}</textarea>
          <label for="qa-rules">What makes a useful answer?</label>
          <textarea id="qa-rules" data-ask="criteria" rows="3" maxlength="904">${e(work.criteria)}</textarea>
          <p class="fg-muted">One criterion per line, up to five. These are for the reviewer. The model never sees them.</p>
          <label for="qa-budget">Context budget for each side</label>
          <select id="qa-budget" data-ask="budget">${budgetOptions(work.budget)}</select>
          <label for="qa-format">Answer instructions${owner?' for map evidence':''}</label>
          <select id="qa-format" data-ask="style">${[[F.schema,'Citations first'],[F.routed,'One record per partner'],[F.short,'Short paragraph'],[F.original,'Original · often cuts off']].map(x=>opt(...x,work.schema)).join('')}</select>
        </section>
        <section class="fg-surface">
          ${kicker('02 &nbsp; / &nbsp; Who should answer?')}${t.map(teamUnit).join('')}
          ${t.length===1?btn('qa-choose:1',icon('plus')+' Compare with another side','fg-line'):''}
          <div class="fg-row">${owner?btn('qa-consult',icon('book')+' Use Second Brain','fg-solid')+btn('qa-send','Use map evidence','fg-line'):
            btn('qa-send','Use map evidence '+icon('arrow'),'fg-solid')+btn('qa-consult',icon('book')+' Plan with Second Brain','fg-line')}
            ${btn('qa-import','Open result','fg-link')}</div>
          <p class="fg-muted">${owner?'Second Brain opens a temporary reading. Map evidence uses published material and saves the question and result locally. Review either plan before it runs.':'Map evidence comes from the published directory and records. Second Brain can retrieve original conversations in a private local session. Both options show you the plan before anything runs.'}</p>
        </section>
      </div>${files()}
      ${owner?`<h2 class="qp-recorded">Recorded comparisons</h2>${library}`:''}
    </section>`
  }
  function explain(){
    const input=request(),sides=F.parts(c,input);
    pop('Run an open question',`${privateDesk.hint}${sides.some(side=>side.length>1)?`<p>Each member reads its own records. ${work.schema===F.routed?'Partners can pass one matching original record that fits, or decline.':'The lead gets up to two cited records that fit from each partner with a complete answer.'} The lead writes the final answer.</p>`:''}
      ${sides.map((side,i)=>`<div class="fg-inset">${kicker((i?'B':'A')+' · '+e(lineup(input.teams[i].members)))}
        <p>${side.length} model ${side.length===1?'call':'calls'} · ${fmt(side.reduce((n,p)=>n+p.bytes,0))} in context${side.length>1?' · '+fmt(T.reserve(input.teams[i]))+' reserved for handoffs':''}</p>
        <details><summary>What each member will read</summary>${side.map(p=>`<h3>${role(p.who)}</h3><pre>${e(JSON.stringify(p.body.split('\n').map(t=>JSON.parse(t)),null,2))}</pre>`).join('')}</details></div>`).join('')}
      ${privateDesk.more}<p>Save as <b>question.json</b> in your configured operator directory. Use a new result filename.</p>
      ${btn('qa-out',icon('open')+' Save question','fg-solid')}
      <pre>./forge-run question.json --answer --run --output reply.json</pre>
      <p>Choose <b>Open result</b> in this tab. If you left the page, open the saved question first. Keep personal questions and answers on your own machine.</p>
      ${btn('qa-import','Open result','fg-line')}${privateDesk.end}`);
    privateDesk.mount('ask',tools,request,(data,origin)=>read('',{data,origin,size:0}))
  }
  // The only interactive content we create from an answer is a link to
  // an exact ID present in this member's packet. Never render model HTML.
  function present(v,i){
    if(!v.text.trim())return '<p>No output</p>';
    const keys=new Map(v.support.map((row,k)=>[row[0],k]));
    function inline(line){
      return line.split(/(\[[A-Za-z][A-Za-z0-9_-]{0,29}:[A-Za-z0-9_.:%/@+-]{1,180}\])/g).map((part,n)=>{
        if(!(n%2))return e(part).replace(/\*\*([^*\n]{1,280})\*\*/g,'<strong>$1</strong>');
        const key=part.slice(1,-1),k=keys.get(key);
        if(k==null)return `<span class="qa-unknown" title="No matching record">${e(part)}</span>`;
        const row=v.support[k];
        return btn('qa-ref:'+i,String(k+1),'qa-ref',`data-row="${k}" title="${e(row[1])}" aria-label="Source ${k+1} · ${e(row[1])}"`)
      }).join('')
    }
    // Just the conventions in the captured samples. Unrecognized markup
    // remains text. The exact unformatted answer is available underneath.
    const lines=v.text.trim().split(/\n/),out=[];
    for(let j=0;j<lines.length;j++){
      const l=lines[j].trim();
      if(!l||l==='---')continue;
      if(/^\|.+\|$/.test(l)&&/^\|(?:[| :\-]+)\|$/.test(lines[j+1]||'')){
        const cols=r=>r.slice(1,-1).split('|').map(x=>inline(x.trim()));
        const headers=cols(l),body=[];
        j++;
        while(j+1<lines.length&&/^\|.+\|$/.test(lines[j+1])){
          const vals=cols(lines[++j]);
          body.push('<tr>'+vals.map(x=>'<td>'+x+'</td>').join('')+'</tr>')
        }
        out.push(`<div class="qa-table"><table><thead><tr>${headers.map(x=>'<th scope="col">'+x+'</th>').join('')}</tr></thead><tbody>${body.join('')}</tbody></table></div>`);
      }else if(/^#{1,4} /.test(l))out.push('<h3>'+inline(l.replace(/^#{1,4} /,''))+'</h3>');
      else out.push('<p>'+inline(l)+'</p>')
    }
    return out.join('')
  }
  function showSource(i,k){
    const v=opened.blind.answers[i],row=v.support[k];
    pop('Source '+(k+1)+' · '+row[1],`<div class="fg-inset qa-source"><code>${e(row[0])}</code>
      <p>${e(row[2])}</p></div>
      <p>This is the text the model could read. Check whether it supports what the answer says.</p>
      <details><summary>Read the exact response</summary><p class="qa-plain">${e(v.text)}</p></details>`)
  }
  const captions={initial:'Original',short:'Short paragraph',cited:'Citations first',relay:'Select a record'};
  function seriesLink(sample,version){
    if(version!=='relay')return '';
    const group=[['memory','change','portrait'],['progress','reopen','report']].find(t=>t.includes(sample));
    if(!group)return '';
    return `<p class="qa-continue">Same builds · ${group.filter(x=>x!==sample).map(id=>`<a href="#forge/ask?question=${id}&format=relay" class="fg-link">${e(fieldRuns.relay.find(x=>x.id===id).title)} ${icon('arrow')}</a>`).join('')}</p>`
  }
  function variations(){
    const {sample,version}=opened;
    const runs=Object.entries(fieldRuns).filter(([,items])=>items.some(x=>x.id===sample));
    return !sample||runs.length<2?'':`<section class="qa-versions fg-surface">
      <div>${kicker('Same question, different instructions')}<h2>What fits in one answer?</h2>
      <p>Both lineups kept their original context and token limits. The first three formats change the instructions. Select a record also restricts each partner’s reply. Open another run to judge it separately.</p></div>
      <div class="qa-diffs">${runs.map(([mode,values])=>{
        const {answer}=values.find(x=>x.id===sample);
        const calls=answer.runs.flatMap(r=>r.calls),finished=calls.filter(x=>!x.truncated&&x.text.trim()).length;
        const n=calls.reduce((s,r)=>s+r.output,0);
        return `<a href="#forge/ask?question=${sample}&format=${mode}" ${mode===version?'aria-current="page"':''}>
          <b>${captions[mode]} ${mode===version?' · here':'↗'}</b><span>${finished} of ${calls.length} calls finished</span><small>${num(n)} output tokens</small></a>`
      }).join('')}</div>
    </section>`
  }
  function selection(x,i){
    const t=x.spec.teams[1],lead=get(t.members[0].who),second=get(t.members.at(-1).who);
    return `<a href="#forge/ask?question=${x.id}" style="--tone:${lead.color};--peer:${second.color}">
      <div class="qa-relic" aria-hidden="true">${portrait(lead.id,'qa-cover')}${portrait(second.id,'qa-cover')}</div>
      <div>${kicker('Recorded · 0'+(i+1))}<h2>${e(x.title)}</h2><small>${e(x.desc)}</small></div>${icon('arrow')}</a>`
  }
  function feedback(v){
    return `<div class="qa-notes">${v.status==='references found'?'References present · open a number to check a claim':
      v.status==='unknown citations'?'Some citations were absent from the packet':v.status==='truncated'?'Output cut short':
      v.status==='empty'?'No answer returned':'No matching references'}
      ${v.missing.length?' · '+e(v.missing.join(', ')):''}</div>
      <details><summary>What the cited records say (${v.support.length})</summary>
      ${v.support.map(r=>`<div class="qa-source"><b>${v.support.indexOf(r)+1} · ${e(r[1])}</b> <code>${e(r[0])}</code><p>${e(r[2])}</p></div>`).join('')||
        '<p>A source could not be matched. Read the answer with that limitation in mind.</p>'}</details>
      <details><summary>Exact response</summary><p class="qa-plain">${e(v.text)}</p></details>`
  }
  function view(v,i){
    const {spec,marks,checked,order,verdict}=opened,shown=!!verdict;
    const t=spec.teams[order[i]],r=checked.sides[order[i]],lead=get(t.members[0].who);
    const vote=verdict?.reviews[i];
    return `<section class="fg-surface qa-answer" style="--tone:${shown?lead.color:i?'#f6c886':'#9ecbec'}">
      <div class="qa-byline">${shown?portrait(lead.id,'fg-mini'):`<span class="qa-seal">${i?'II':'I'}</span>`}
        <div>${kicker(shown?label(i)+' &nbsp; / &nbsp; Revealed':'Lineup hidden')}
        <h2>${shown?e(lineup(t.members)):'Answer '+(i+1)}</h2></div></div>
      ${v.status==='truncated'?'<p class="qa-warn">The answer reached the output limit. Read the fragment, or try another setting.</p>':''}
      <div class="qa-prose">${present(v,i)}</div>
      ${feedback(v)}
      <div class="qa-marks">${spec.criteria.map((criterion,j)=>`<label>
        <span>${e(criterion)}</span>
        <select aria-label="${label(i)} · ${e(criterion)}" data-ask="mark" data-v="${i}" data-m="${j}" ${shown?'disabled':''}>
          ${[['','Choose'],['yes','Yes'],['partial','In part'],['no','No'],['unsure','Unsure']].map(x=>opt(...x,marks[i][j])).join('')}
        </select></label>`).join('')}</div>
      ${!shown?'':`<div class="qa-cost">
        <p><b>${vote.points===null?'No grade':vote.points+' / '+2*vote.assessed+' points'}</b> · ${vote.assessed} of ${spec.criteria.length} criteria assessed</p>
        <p>${num(r.input)} input + ${num(r.output)} output tokens · ${num(r.ms)} ms</p>
        <p>${fmt(r.bytes)} of ${fmt(t.budget)} · ${fmt(r.transfer)} in handoffs</p></div>
        ${r.calls.some(x=>x.truncated&&!x.lead)?'<p class="qa-warn">A partner ran out of space and sent no records.</p>':''}
        ${r.calls.map(x=>{
          const profile=t.members.find(b=>b.who===x.who);
          return `<details><summary>${role(x.who)} · ${x.lead?'Final sources':'Partner’s handoff'}</summary>
            <p>${e(profile.name)} · ${e(C.labels[profile.mode])} · ${x.available} records in view</p>
            ${x.truncated?'<p>Reached the output limit.</p>':''}
            ${!x.lead&&spec.schema===F.routed?`<p>${x.text==='No match'?'Declined.':x.sent.length?'Selected one record.':'The selection did not fit.'}</p>`:''}
            ${x.lead?'':`<p class="qa-plain">${e(x.text)}</p>`}
            ${x.citations.map(({record:r,who})=>`<div>${btn('item',e(r[1])+' '+icon('exit'),'fg-link',`data-context="trial" data-member="${who}" data-id="${e(r[0])}"`)}
              <small>${x.lead?'From '+role(who):x.sent.includes(r[0])?'Sent to lead':'Not sent'}</small></div>`).join('')}
            <p>${num(x.input)} in + ${num(x.output)} out</p></details>`
        }).join('')}
        ${btn('qa-try:'+i,'Use this lineup','fg-link')}`}
    </section>`
  }
  function render(){
    if(shelf.visible())return shelf.render();
    if(!opened)return home();
    const {blind:b,verdict:v,sample}=opened;
    const verdictText=v&&(!v.reviews.some(x=>x.assessed)?'Who answered and what it cost':({first:'You favored the first answer',second:'You favored the second answer',tie:'Your scores tied',
      incomplete:'No complete score',reviewed:'Your assessment', 'same input':'Both sides sent the same request'})[v.finding]);
    return `<section class="ar-page qa-page">
      <div class="ar-heading"><div>${kicker((sample?'Recorded locally':opened.origin?'This computer · '+e(opened.origin):'Imported · origin unverified')+' &nbsp; / &nbsp; Qwen4 · 4-bit')}
        <h1 tabindex="-1" id="qa-heading">${v?verdictText:b.answers.length>1?'Which answer helps more?':'Does this answer help?'}</h1></div>
        ${btn('qa-new','← Questions','fg-line')}</div>
      <p class="ar-quote">${e(b.task)}</p>
      <p>${v&&!v.reviews.some(x=>x.assessed)?'You revealed the lineups without scoring. The evidence and cost are below.':v?'Your assessment applies to this question and these exact responses. Scores are personal judgments.':
        'Check every criterion or select Unsure. The lineup and cost stay hidden until you reveal them. The writing may hint at the author.'}</p>
      <div class="qa-answers">${b.answers.map(view).join('')}</div>
      <div class="fg-row">${v?(v.reviews.some(x=>x.assessed)?btn('qa-add','Add to comparisons '+icon('arrow'),'fg-solid'): '')+btn('qa-record',icon('open')+' Save assessment','fg-line')+btn('qa-copy','Edit question and teams','fg-line')+`<a class="fg-link" href="#forge/ask?reviews=1">Comparisons</a>`:
        btn('qa-grade','Review & reveal '+icon('arrow'),'fg-solid')+btn('qa-skip','Reveal without grading','fg-line')}
        ${btn('qa-out','Export question','fg-link')}</div>
      <p class="fg-muted">Yes earns two points, In part earns one and No earns zero. Unsure stays unscored. A missing grade or cut-off answer prevents an overall comparison. A reference confirms a record was available, not that it proves the claim.</p>
      ${v?`${seriesLink(sample,opened.version)}<details><summary>Run and review details</summary>
        <p>${formatNames[opened.spec.schema]} · ${opened.checked.calls} calls · ${opened.checked.requests} distinct requests. The same request can reuse an observation. Time is the sum of individual calls without model start-up.</p>
        <p>Decisions belong to the reviewer. An imported file may have been authored elsewhere. This check cannot authenticate a reviewer or the model operator.</p>
        <code>Question ${v.trial}</code><code>Answer ${v.answer}</code><code>Review ${v.digest}</code></details>${variations()}`:''}
    </section>`
  }
  function active(epoch){return visible()&&epoch===sequence}
  function error(err,epoch){if(active(epoch))say(err instanceof SyntaxError?'Open a valid JSON file.':err.message)}
  async function read(sample,file,version='cited'){
    const epoch=++sequence;
    try{
      let spec,answer,verdict,bit;
      if(sample){
        const pick=Object.hasOwn(fieldRuns,version)&&fieldRuns[version].find(x=>x.id===sample);
        S.insist(pick,'Unknown recorded question.');
        ({spec,answer}=pick)
      }else{
        S.insist(file.size<=260*1024,'Choose a question, answer or review under 260 KiB.');
        const input=file.data||JSON.parse(await file.text());
        if(!active(epoch))return;
        if([F.schema,F.original,F.short,F.routed].includes(input.schema)){
          const x=F.normalize(c,input);close();start(x.teams,x.task,x.criteria,x.schema);
          resetFocus();say('Question restored. Open its answer file next.');return
        }
        if(input.schema==='hapa.chakra-review/1'){
          spec=input.spec;answer=input.answer;
          verdict=await F.checkVote(c,spec,answer,input.verdict);
          bit=verdict.order[0]
        }else{spec=request();answer=input}
      }
      const checked=await F.verify(c,spec,answer);
      if(bit===undefined)bit=crypto.getRandomValues(new Uint8Array(1))[0]%2;
      const blind=await F.blind(c,spec,answer,bit);
      if(!active(epoch))return;
      close();
      const order=F.arrange(blind.answers.length,bit),marks=order.map((_,i)=>verdict?.reviews[i].marks||spec.criteria.map(()=>''));
      opened={sample,version,spec,answer,blind,checked,verdict,bit,marks,order,origin:file?.origin};
      resetFocus()
    }catch(err){error(err,epoch)}
  }
  async function grade(skip){
    const epoch=++sequence;
    try{
      const {spec,answer,bit,marks}=opened;
      const chosen=skip?marks.map(r=>r.map(()=>'unsure')):structuredClone(marks);
      const v=await F.assess(c,spec,answer,bit,chosen);
      if(!active(epoch))return;
      opened.verdict=v;opened.marks=v.reviews.map(k=>k.marks);
      resetFocus();voice()
    }catch(err){error(err,epoch)}
  }
  function action(key,arg,target){
    remember();
    if(key==='qa-ref')return showSource(+arg,+target.dataset.row);
    if(key==='qa-scores')return openMemoryScores(tools);
    if(key==='qa-consult')return openConsult(tools,request(),work.preset);
    if(key==='qa-preset')return setPreset(arg);
    if(key==='qa-revert')return setPreset('restore');
    if(key==='qa-example'){
      const field=$q('#qa-task');
      if(field.value.trim()){field.focus();say('Your question is still here. Clear it first to use the example.');return}
      field.value=work.task='Which requests connected an Avatar to Second Brain memory?';field.focus();return
    }
    if(key==='qa-send')return explain();
    if(key==='qa-out')return download('question.json',opened?.spec||request());
    if(key==='qa-import'){
      if($q('dialog').open)close();
      return $q('#qa-in').click()
    }
    if(key==='qa-choose')return roster(+arg);
    if(key==='qa-member'||key==='qa-load'){
      const t=key==='qa-member'?T.party(c,[builds.get(target.dataset.id)],work.budget):
        asParty(cache.items().find(x=>x.id===+target.dataset.id).entry,work.budget);
      work.preset='';work.teams[+arg]=structuredClone(t);close();voice(t.members[0].who);paint('[data-fg="qa-choose:'+arg+'"]');return
    }
    if(key==='qa-remove'){work.preset='';work.teams.length=1;paint('[data-fg="qa-choose:1"]');return}
    if(key==='qa-grade'||key==='qa-skip')return grade(key==='qa-skip');
    if(key==='qa-record')return download('assessment.json',assessment());
    if(key==='qa-add')return shelf.add(assessment());
    if(shelf.visible())return shelf.action(key,+arg);
    if(key==='qa-copy'||key==='qa-try'){
      const {spec,order}=opened;
      start(key==='qa-copy'?spec.teams:[spec.teams[order[+arg]]],spec.task,spec.criteria)
    }
    if(['qa-copy','qa-try','qa-new'].includes(key)){
      opened=null;sequence++;
      try{history.replaceState(history.state,'','#forge/ask')}catch{}
      return resetFocus()
    }
  }
  function change(t){
    const k=t.dataset.ask;
    if(k==='reviews'){const files=[...t.files];t.value='';return shelf.read(files)}
    if(k==='file'&&t.files[0]){const f=t.files[0];t.value='';return read('',f)}
    if(k==='mark')opened.marks[+t.dataset.v][+t.dataset.m]=t.value;
    if(!opened)remember();
    if(k==='style')work.schema=t.value;
    if(k==='budget'){
      work.preset='';work.budget=+t.value;
      work.teams=work.teams.map(x=>T.party(c,x.members,work.budget));
      paint('#qa-budget')
    }
  }
  function route(params){
    sequence++;
    shelf.route(params);
    if(shelf.visible()||!params.has('question')&&opened?.sample)opened=null;
    if(returning){const data=returning;returning=null;queueMicrotask(()=>read('',{size:0,data}))}
  }
  return {route,render,read,action,take,change}
}
