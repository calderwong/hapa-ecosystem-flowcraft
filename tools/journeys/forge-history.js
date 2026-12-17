// No prompt or private reference belongs in this view. Its only permitted
// inputs are a verified aggregate bundle and the public Chakra definitions.
function makeMemoryStudy(tools){
  'use strict';
  const {c,num,e,btn,icon,kicker,paint,$q,say,portrait,voice}=tools;
  const H=ChakraHistory,speaker=makeForgeAttribution(tools);
  const local=location.protocol==='file:'||!!privateDesk.badge;
  let data=null,area='all',section='overall',active=false,serial=0,warning='';
  async function init(){
    await speaker.init();
    if(!privateDesk.badge||!window.forgeOperator?.study)return;
    try{data=await H.verify(c,window.forgeOperator.study)}catch{warning='The supplied study could not be matched to this edition.'}
  }
  function open(params){
    active=params.has('memory')||params.has('attribution');
    speaker.active=params.has('attribution');
    const id=params.get(speaker.active?'attribution':'memory');
    if(active)area=c.selves.some(s=>s.id===id)?id:'all';
    return active
  }
  const field=()=>`<input hidden id="mg-input" type="file" accept="application/json,.json" aria-label="Local search study">
    <span class="fg-alert" role="alert">${e(warning)}</span>`;
  const toolbar=()=>`<div class="fg-row">
    ${local?btn('mg-import',icon('open')+(data?' Open another study':' Open a local study'),'fg-line'):''}
    <a href="#forge/context?attribution=${area}" class="fg-link">Who named it? ${icon('arrow')}</a>
    <a href="#forge/context" class="fg-link">Compare records ${icon('arrow')}</a></div>`;
  const heading=()=>`<div class="ar-heading"><div>${kicker('Second Brain &nbsp; / &nbsp; '+(data?'Private results':'Memory retrieval'))}
    <h1>Find the earlier conversation</h1><p>Can a later request find a message from the same conversation? Only human inputs at least a day older can match.</p></div>${toolbar()}</div>${field()}`;
  const report=(who=area)=>data?H.compare(data,who,section):null;
  function portraits(){
    return `<nav aria-label="Study by Chakra" class="mg-people">${[{id:'all',name:'All seven',color:'var(--gilt)'},...c.selves].map(s=>{
      const a=speaker.active?speaker.result(s.id):report(s.id);
      return `<a style="--tone:${s.color}" href="#forge/context?${speaker.active?'attribution':'memory'}=${s.id}" ${area===s.id?'aria-current="true"':''}>
      ${portrait(s.id==='all'?'court':s.id,'mg-face')}<span><b>${e(s.name)}</b>
      <small>${a?num(a.cases)+(speaker.active?' cases':' inputs'):s.id==='all'?'All areas':e(s.title)}</small></span></a>`
    }).join('')}</nav>`
  }
  const label=k=>k==='recent'?'Newest first':k==='full'?'Full wording':k+' B limit';
  const part=(a,b)=>b?num(a)+' / '+num(b):'No cases';
  const guide=()=>`<details class="mg-how" ${data?'':'open'}><summary>How to produce the study</summary>
    <p>Use the owner’s local reader for all seven registered Avatars. It samples earlier and later human activity, checks each original and searches only older human wording. The comparison file contains counts and checksums. Keep it with the owner.</p>
    <p>Run <code>forge-owner --self ${area==='all'?'soul':area} --past</code> for the search and <code>--route-test</code> for exact references. Assemble the seven matching pairs with <code>forge-history.cjs join</code>.</p>
    <p>${local?'Choose Open a local study in this tab.':'Use the downloaded map or the private operator session to view results.'} No original turns, replies or source IDs are required here. A matching checksum checks consistency. It cannot identify who made the report.</p>
    ${!privateDesk.badge?'<a class="fg-link" href="https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/design/constellations-illuminated/docs/CHAKRA_OWNER.md" target="_blank" rel="noopener noreferrer">Owner guide ↗</a>':''}</details>`;
  function intro(){
    const x=c.selves.find(s=>s.id===area);
    return `<section class="mg-grid"><div class="fg-surface mg-intro">${kicker(x?e(x.name)+' · Practice inputs':'What counts as a match')}
      <h2>${x?num(x.inputs)+' tagged inputs':'Two ways back'}</h2>
      <p>${x?e(x.purpose)+' These published counts describe the area. The local study measures a dated sample of that activity.':'A memory search has the words of a new question. An exact lookup also has a source reference that identifies the conversation. Knowing which you have changes what you can rely on.'}</p>
      <h3>When you have the turn ID</h3><p>Look up earlier inputs from that conversation. If it has no eligible history, leave the context empty.</p>
      <h3>When you have only a description</h3><p>Compare recent inputs with a search using the full request or a handful of its words. Check the source before relying on any match.</p>
      <a class="fg-link" href="#forge/${x?.id||'soul'}">Inspect ${e(x?.name||'Soul')} ${icon('arrow')}</a></div>
      <div class="fg-surface mg-intro">${kicker('Owner access')}<h2>Measure it locally</h2>${guide()}</div></section>`
  }
  function method(k,a){
    const r=a.methods[k],b=a.returning;
    return `<div class="mg-read" data-check="${k}"><b>${label(k)}</b>
      <span class="mg-scale"><i style="--width:${b?100*r.top3/b:0}%"></i></span>
      <strong>${part(r.top3,b)}</strong>
      <span>${k==='full'?'Baseline':`${r.lost} lost · ${r.gained} gained`}</span>
      <small>${k==='recent'?'No wording':num(r.bytes)+' B'}</small></div>`
  }
  function results(a){
    const b=a.routes,f=a.methods.full,min=a.preserving;
    const versions=[['overall','Whole sample'],['earlier','Earlier inputs'],['later','Later inputs']];
    const sum=Object.values(a.membership).reduce((a,b)=>a+b,0);
    const order=H.readers.slice().sort((x,y)=>a.methods[y].top3-a.methods[x].top3);
    const best=order.filter(k=>a.methods[k].top3===a.methods[order[0]].top3);
    const empty=H.readers.every(k=>!a.methods[k].quiet);
    const labelCount=area==='all'?'memberships across the seven areas':'linked inputs';
    return `<div class="mg-switch"><div role="group" aria-label="Period">${versions.map(([k,title])=>
      btn('mg-time:'+k,title,'fg-line','aria-pressed="'+(section===k)+'"')).join('')}</div>
      <span>${a.cases?e(a.from)+' → '+e(a.to):'No dated questions in this period'} &nbsp; · &nbsp;
      ${num(a.returning)} returning &nbsp; · &nbsp; ${num(a.controls)} first turns</span></div>
      <div class="mg-grid">
        <section class="fg-surface mg-chart">
          ${kicker('Without a turn ID &nbsp; / &nbsp; Search results')}
          <h2>${!a.returning?'No returning cases':best.length>1?'Several settings tied':best[0]==='recent'?'Recent messages led the search':label(best[0])+' found the most'}</h2>
          <p>How often did the same conversation appear among the first three results?</p>
          <div class="mg-labels"><small>Search</small><small>Found</small><small>vs full wording</small><small>Query bytes</small></div>
          ${H.readers.map(k=>method(k,a)).join('')}
          <p class="mg-outcome">${min?`<b>${min} bytes</b> was the smallest tested cap that kept every top-three hit from full wording without returning candidates on more first turns. It used ${num(a.methods[min].bytes)} of ${num(f.bytes)} search bytes.`:
          f.top3?'Every smaller tested query lost at least one match, used no fewer bytes or returned candidates on more first turns.':'Full wording found no returning cases in the top three. There is no successful baseline to preserve.'}</p>
          <p class="fg-muted">A gain can hide a different miss. The byte counts cover search wording for this sample. Retrieved messages and model instructions would cost extra.</p>
        </section>
        <aside class="fg-surface mg-anchor">
          ${kicker('With a verified turn ID')}
          <h2>Resume the thread</h2>
          <p>The reference supplies the conversation. An owner check limits results to earlier activity in that thread and area.</p>
          <div class="mg-value"><b>${part(b.matched,b.returning)}</b> returning threads found</div>
          <div class="mg-value"><b>${part(b.quiet,b.controls)}</b> first turns left empty</div>
          <p>${!a.controls?'There are no first-turn controls in this selection.':empty?'Every search above offered unrelated results on every first turn. A new thread has no earlier turn to offer.':'See the first-turn counts below for each search.'}</p>
          <p class="fg-muted">These are checks of source links. Only reading the passage can tell you if it helps.</p>
          <a class="fg-link" href="#forge/${area==='all'?'soul':area}">Inspect an Avatar ${icon('arrow')}</a>
        </aside>
      </div>
      <details class="mg-how"><summary>See first, top five and no-match counts</summary>
        <p>For returning conversations, the first two counts credit searches that found an earlier turn. For first turns, an empty result is correct.</p>
        ${H.readers.map(k=>{const m=a.methods[k];return `<p><b>${label(k)}</b> · first ${part(m.first,a.returning)} · top five ${part(m.top5,a.returning)} · empty on first turns ${part(m.quiet,a.controls)}</p>`}).join('')}
      </details>
      <details class="mg-how"><summary>Which inputs could enter the study?</summary>
        <p>The full source edition has ${num(sum)} ${labelCount}. ${area==='all'?'One input may belong to several Chakras. ':''}Each area counts each input once, using its strongest link.</p>
        <p>${num(a.membership.practice)} practice · ${num(a.membership.context)} other tags · ${num(a.membership.inputProject)} input project only · ${num(a.membership.replyProject)} reply project only.</p>
        <p>${num(a.dated)} of ${num(a.available)} practice inputs have exact source times. The rest have estimated or missing times. Each query uses a separate set of earlier inputs. Only the human wording drives search. The area labels come from the current classification.</p>
        <p>Earlier and later split each area’s sample by date. Time spans can overlap across areas. The sample includes up to 16 returning and eight first turns per area. It is too small to establish a general success rate.</p>
      </details>${guide()}`
  }
  function render(){
    if(!active)return '';
    if(speaker.active)return speaker.render(area,portraits);
    return `<section class="ar-page mg-page">${heading()}${portraits()}${data?results(report()):intro()}</section>`
  }
  function command(key,arg){
    if(speaker.active)return speaker.command(key,arg);
    if(key==='mg-import'&&local)return $q('#mg-input').click();
    if(key==='mg-time'){
      section=arg;paint('[data-fg="mg-time:'+arg+'"]');
      say(num(report().cases)+' inputs selected.')
    }
  }
  async function read(input){
    if(speaker.active)return speaker.read(input);
    const file=input.files?.[0],n=++serial;
    input.value='';
    if(!file||!local)return;
    try{
      if(file.size>H.limit)throw Error();
      const next=await H.verify(c,JSON.parse(await file.text()));
      if(!input.isConnected||n!==serial)return;
      data=next;warning='';section='overall';paint('[data-fg="mg-time:overall"]');voice();
      say('The seven result pairs match this source edition.')
    }catch{
      if(input.isConnected&&n===serial){
        warning='Use the aggregate study from all seven areas for this edition. No results changed.';
        $q('.mg-page .fg-alert').textContent=warning
      }
    }
  }
  return {init,render,open,command,read}
}
