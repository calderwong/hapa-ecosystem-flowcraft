function makeForgeAttribution({c,e,num,icon,kicker,btn,$q,paint,voice,say}){
  const A=ChakraAttribution;
  const local=location.protocol==='file:'||!!privateDesk.badge;
  const names={full:'Full pair',prefix:'First 128 B',directory:'Name index',find:'Find in source'};
  const notes={
    full:'Both sides of an exchange after handling paths and links. Every tested spelling must survive that preparation.',
    prefix:'The first 128 bytes of each side. A later name can disappear.',
    directory:'Each registered spelling found in this exchange, once per speaker. The list was built before choosing which name to ask about.',
    find:'Search the original pair for the exact phrase. If present, keep a short passage around it. If absent, take the start. Up to 128 bytes per side.'
  };
  const values=['Neither','Human','Reply','Both'];
  const state={active:false,init,render,read,command,result};
  let data=null,arm='directory',serial=0,warning='';
  function result(area){return data?A.compare(data,area):null}
  async function init(){
    if(!privateDesk.badge||!window.forgeOperator?.attribution)return;
    try{data=await A.verify(c,window.forgeOperator.attribution)}catch{warning='Check the edition of the project study.'}
  }
  function intro(){
    return `<div class="mg-grid"><section class="fg-surface mg-intro">
      ${kicker('Attribution &nbsp; / &nbsp; Human and AI')}
      <h2>Whose words made it into memory?</h2>
      <p>A project in a reply can be a suggestion. Counting the suggestion as the person’s request can give an Avatar the wrong idea about what to continue.</p>
      <p>Check who used the exact name in each exchange. Repeat the same question with a shorter context. Did a phrase disappear, or did the model assign a visible phrase to the wrong speaker?</p>
      <h3>Four ways to carry a conversation</h3>
      ${A.arms.map(k=>`<p><b>${names[k]}.</b> ${e(notes[k])}</p>`).join('')}
      </section><section class="fg-surface mg-intro">
      ${kicker('Owner session')}<h2>Study your own history</h2>
      <p>Generate a local comparison with the Second Brain operator and the installed model. A static map cannot read conversations or start that job.</p>
      <p>${local?'Open the report from the private reader.':'Use the downloaded map or the owner’s offline launcher to open a report.'} The comparison uses counts. Keep the original conversations with their owner.</p>
      <a class="fg-link" href="#forge/context?memory=all">How the memory search works ${icon('arrow')}</a>
      </section></div>`
  }
  const ratio=(a,b)=>b?num(a)+' / '+num(b):'No cases';
  function render(area,portraits){
    const study=result(area);
    return `<section class="ar-page mg-page sp-page"><div class="ar-heading">
      <div>${kicker('Second Brain &nbsp; / &nbsp; '+(study?'Local Qwen4 study':'Source attribution'))}
      <h1>Who named the project?</h1>
      <p>Did the name appear in the human input, the reply, both or neither? Compare what each reader saw with what it reported.</p></div>
      <div class="fg-row">${local?btn('sp-import',icon('open')+(data?' Open another report':' Open local report'),'fg-line'):''}
      <a class="fg-link" href="#forge/context?memory=${area}">Find earlier turns ${icon('arrow')}</a></div></div>
      <input type="file" id="mg-input" hidden accept=".json,application/json" aria-label="Open a local attribution study">
      <span class="fg-alert" role="alert">${e(warning)}</span>${portraits()}
      ${study?results(study):intro()}<details class="mg-how"><summary>How this is measured</summary>
      <p>Each question uses a different human input with its recorded reply. The exact reference checks a registered phrase on both sides. Spelling must match apart from case. Some questions use a different registered name, absent from both sides.</p>
      <p>One offline model chooses among four labels. No free text is generated. A mention shows that a phrase occurred. It cannot prove intent, authorship of quoted text, skill or completion.</p>
      <p>Use <code>forge_attribution.py</code> with an approved local profile and runtime. Compare the four readings with <code>forge-attribution.cjs</code>. Checksums detect changes. They cannot identify who made the report.</p>
      ${!privateDesk.badge?'<a class="fg-link" href="https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/design/constellations-illuminated/docs/CHAKRA_OWNER.md#who-mentioned-a-project" rel="noopener noreferrer" target="_blank">Read the operator guide ↗</a>':''}</details></section>`
  }
  function results(a){
    const n=a.cases,p=a.results[arm],base=a.results.full;
    if(!n)return '<section class="fg-surface mg-intro"><h2>No eligible cases in this area</h2><p>Choose a different Chakra. No score is available for this group.</p></section>';
    const change=100*(1-p.input/base.input),absent=a.labels[0]+a.labels[2];
    const rows=A.arms.map(k=>{
      const r=a.results[k];
      return btn('sp-arm:'+k,`<b>${names[k]}</b>
        <span class="sp-scale" aria-hidden="true"><i style="width:${100*r.visible/n}%"></i><i style="width:${100*r.correct/n}%"></i></span>
        <span><small>Evidence</small>${r.visible} / ${n}</span>
        <span><small>Correct</small>${r.correct} / ${n}</span>
        <span><small>Input tokens</small>${num(r.input)}</span>`,'sp-arm','aria-pressed="'+(arm===k)+'"')
    }).join('');
    return `<div class="mg-grid">
      <section class="fg-surface mg-chart">${kicker('Matched cases &nbsp; / &nbsp; Select a reading')}
      <h2>How much survives?</h2>
      <p>The teal bar counts cases where the visible evidence still supports the original label. Gold counts correct model choices.</p>
      <div class="sp-choices">${rows}</div>
      <p class="mg-outcome"><b>${names[arm]}</b> · ${notes[arm]}</p>
      <p>${arm==='full'?'Reference run':Math.abs(change).toFixed(1)+'% '+(change<0?'more':'fewer')+' input tokens than the full pair'} · ${p.won} gains and ${p.lost} losses on the same questions. The model matched the visible evidence in ${p.readVisible} of ${n} cases.</p>
      </section>
      <aside class="fg-surface mg-anchor">${kicker('Speaker check &nbsp; / &nbsp; '+names[arm])}
      <h2>Did it credit the human?</h2>
      <div class="mg-value"><b>${ratio(p.falseHuman,absent)}</b>${absent?'Claimed a human mention that wasn’t there':'No absent human mentions to test'}</div>
      <div class="mg-value"><b>${ratio(p.missedHuman,n-absent)}</b>${n>absent?'Missed a real human mention':'No human mentions to test'}</div>
      <div class="mg-value"><b>${a.cheapest?names[a.cheapest]:'Check the original'}</b>${a.cheapest?'Lowest input cost here with all evidence preserved, no false human credit and no losses against the full pair. Check misses separately.':'No format kept all evidence and every baseline success without a false human claim.'}</div>
      </aside></div>
      <div class="mg-grid sp-readout"><section class="fg-surface mg-chart">
      ${kicker('Original × reported &nbsp; / &nbsp; '+names[arm])}
      <h2>Where did the answer change?</h2><p>Read across each row. The highlighted counts are correct.</p>
      <table><caption>Actual source at left, model answer above</caption><thead><tr><th scope="col">Source</th>${values.map(k=>`<th scope="col">${k}</th>`).join('')}</tr></thead>
      <tbody>${p.matrix.map((r,i)=>`<tr><th scope="row">${values[i]}</th>${r.map((x,j)=>`<td class="${i===j?'sp-good':x?'sp-miss':''}">${a.labels[i]?x:'—'}</td>`).join('')}</tr>`).join('')}</tbody></table>
      </section>
      <aside class="fg-surface mg-intro">${kicker('Limits')}<h2>${n} of ${a.selected} pairs</h2>
      <p>${a.sizeOrFormat} excluded for length or format. ${a.noLiteral} lacked the required spelling. ${a.overQuota} exceeded the sample limit. ${a.masked} included pairs had paths, IDs or links masked. Matching sides stayed the same.</p>
      <p>${num(p.input)} input and ${num(p.output)} output tokens. ${(p.ms/1000).toFixed(1)} seconds across calls, excluding setup and retrieval. This task tests literal attribution only.</p>
      </aside></div>`
  }
  function command(key,arg){
    if(key==='sp-import'&&local)return $q('#mg-input').click();
    if(key==='sp-arm'&&A.arms.includes(arg)){
      arm=arg;paint('[data-fg="sp-arm:'+arg+'"]');say(names[arm]+' selected.')
    }
  }
  async function read(input){
    const file=input.files?.[0],n=++serial;
    input.value='';
    if(!file||!local)return;
    try{
      if(file.size>A.limit)throw Error();
      const value=await A.verify(c,JSON.parse(await file.text()));
      if(!input.isConnected||n!==serial)return;
      data=value;warning='';arm='directory';paint('[data-fg="sp-arm:directory"]');voice()
    }catch{
      if(input.isConnected&&n===serial){
        warning='Choose a complete attribution report for this edition. The current view is unchanged.';
        $q('.mg-page .fg-alert').textContent=warning
      }
    }
  }
  return state
}
