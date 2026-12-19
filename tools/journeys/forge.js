// One reader for the map, the workshop and the local agent contract.
// No database access. The optional private host alone can run the model.
const chakraForge=(()=>{
  'use strict';
  const S=ChakraSource,C=ChakraContext,T=ChakraTrials,W=ChakraWorkshop;
  let fieldSamples,fieldRuns,measured,decisions,observations,scouting,answerStudy,council,sweeps,studies;
  // Load evidence only with the Forge, preserving the complete source reports.
  async function loadForgeStudies(){
    const {body,digest,size}=/* FORGE_STUDIES */null;
    const data=await atlasDelivery.bytes(body);
    const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
    const bytes=await new Response(stream).arrayBuffer();
    const hash=await crypto.subtle.digest('SHA-256',bytes);
    if(bytes.byteLength!==size||[...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')!==digest)
      throw Error('Check the Forge study edition.');
    const reports=JSON.parse(new TextDecoder().decode(bytes));
    fieldSamples=/* FIELD_EXAMPLES */null;
    fieldRuns={initial:/* FIELD_INITIAL */null,short:/* FIELD_SHORT */null,cited:fieldSamples,relay:[.../* FIELD_RELAY */null,.../* FIELD_ROUNDS */null]};
    measured=/* CHAKRA_MEASURED */null;
    decisions={first:/* DECISION_FIRST */null,repeat:/* DECISION_REPEAT */null,transfer:/* DECISION_TRANSFER */null};
    observations=/* CHAKRA_FACT_RESULTS */null;
    scouting={tasks:/* PARTY_REQUESTS */null,report:/* PARTY_REPORT */null};
    answerStudy={questions:/* TOOL_TASKS */null,report:/* TOOL_STUDY */null};
    council={questions:/* COUNCIL_CASES */null,report:/* COUNCIL_STUDY */null};
    sweeps=/* CHAKRA_SWEEPS */null;
    studies={known:/* CHAKRA_HANDOFF */null,fresh:/* CHAKRA_HELD */null,
    pairInitial:/* CHAKRA_PAIR_INITIAL */null,pairFresh:/* CHAKRA_PAIR_FRESH */null};
  }
  const e=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  const num=n=>Number.isFinite(n)?n.toLocaleString('en-US'):'Unknown',fmt=n=>num(n)+' B';
  const money=n=>n==null?'Unknown':n>=1048576?(n/1048576).toFixed(2)+' MiB':n>=1024?(n/1024).toFixed(1)+' KiB':fmt(n);
  const caps=[1024,1536,2048,3072,4096,8192,16384,32768,65536];
  const kinds={node:'Tool',skill:'Skill',activity:'Activity',practice:'Skill in use',project:'Project',principle:'Protocol',
    exchange:'Connection',media:'Clip',decision:'Decision',milestone:'Milestone',reading:'Reading',archive:'Earlier catalog',
    group:'Group',role:'Role',subject:'Subject',chakra:'Chakra'};
  const tips={fold:'Keep short extracts, source IDs and the limits on this role.',
    facts:'Keep the counts, roles and source ID for a named project, skill or activity. Other tasks use Distill.',
    rank:'Fit whole records in order of relevance, including their source links.',
    full:'Include every indexed record this Self can see. The entire index must fit.',
    recent:'Place records with recent dates first. Undated items come last.',
    retrieve:'Start small and use the remaining space for a second read of selected sources.',
    bare:'Use only the role and task as a control. Remove equipped items first.'};
  const roles={soul:'Memory',mind:'Identity',voice:'Communication',execution:'Orchestration',
    self:'Point of view',creation:'Making things',world:'Simulation'};
  const art=['soul','mind','voice','execution','self','creation','world','court'];
  const tabs=[['craft','Craft'],['context','Context'],['team','Party'],['ask','Ask'],['trials','Trials'],['lab','Model lab']];
  const shapes={
    ask:'M21 4H3V18H7V22L12 18H21ZM7 9H17M7 13H13',book:'M2 5Q7 3 12 7Q17 3 22 5V20Q17 18 12 21Q7 18 2 20ZM12 7V21',
    plus:'M5 12H19M12 5V19', root:'M12 2L21 12L12 22L3 12ZM12 2L16 12L12 22L8 12ZM3 12H21',
    context:'M3 3H21V21H3ZM6 8H18M6 12H12M6 16H15M17 12V17M15 15L17 17L20 14',
    tune:'M3 7H9M15 7H21M3 17H4M10 17H21M9 7a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M4 17a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
    craft:'M2 17L7 12L5 10L14 2L22 10L13 18L11 16L6 21ZM8 11L13 6M12 15L17 10',
    team:'M2 16V14L6 11L10 14M14 14L18 11L22 14V16M6 20V17L12 13L18 17V20ZM9 7a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M2 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M18 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
    trials:'M3 3L7 4L18 16L16 18L4 7ZM14 20L20 14M18 18L21 21M14 7L17 4L21 3L20 7L17 10M4 14L10 20M3 21L10 14',
    lab:'M3 19H21M6 15V10H9V15M14 15V5H17V15M3 6L9 3',
    save:'M5 3H19V22L12 17L5 22ZM9 9H15M12 6V12',flip:'M3 11Q3 5 10 5H19L16 2M21 13Q21 19 14 19H5L8 22M16 8L19 5M5 19L8 16',
    arrow:'M3 12H20M14 6L20 12L14 18',exit:'M6 18L18 6M7 6H18V17',
    open:'M12 3V16M6 10L12 16L18 10M3 17V21H21V17',
    close:'M5 5L19 19M19 5L5 19',check:'M3 13L9 19L21 5',
    edit:'M4 15L16 3L21 8L9 20L3 21ZM13 6L18 11',down:'M5 9L12 16L19 9',
    find:'M3 10A7 7 0 1 0 17 10A7 7 0 1 0 3 10M15 15L21 21'};
  const icon=k=>`<svg class="fg-i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65"><path d="${shapes[k]}"/></svg>`;
  const btn=(key,what,cl='',extra='')=>`<button type="button" data-fg="${e(key)}" class="fg-btn ${cl}" ${extra}>${what}</button>`;
  const opt=(key,name,current)=>`<option value="${e(key)}"${String(current)===String(key)?' selected':''}>${e(name)}</option>`;
  const glyph=s=>`<span class="fg-glyph" aria-hidden="true">${lotus(s.center,s.color)}</span>`;
  const loopSlug={soul:'soul-witness',mind:'mind-architect',voice:'voice-envoy',execution:'execution-conductor',
    self:'self-wayfarer',creation:'creation-artisan',world:'world-navigator',court:'lotus-altar'};
  const tabLoop={craft:'valley',ask:'valley',context:'observatory',team:'observatory',trials:'archive',lab:'archive'};
  const portrait=(id,cl='')=>`<span aria-hidden="true" class="fg-portrait ${cl}" style="--fg-plate:var(--plate-court-${art.indexOf(id)<4?'upper':'lower'});--fg-x:${(art.indexOf(id)%4)*100/3}%">${loopSlug[id]?hapaLoop.markup(loopSlug[id],'fg-loop'):''}</span>`;
  const kicker=t=>`<div class="fg-key">${t}</div>`;
  const scene=(id,fallback)=>art.slice(0,-1).includes(id)?id:fallback;
  const owns=r=>/^#forge(?:[/?]|$)/.test(r);
  let c,memory,pending,cache,root,dialog,live,who='soul',tab='craft',panel=null,serial=0,openedBy,lastMessage='';
  const builds=new Map(),prompts=new Map(),back=new Set();
  const get=id=>S.choose(c,id), rows=id=>c.view(id),record=(id,key)=>rows(id).find(r=>r.id===key);
  const current=()=>builds.get(who);
  const head=(element,s)=>{element.style.setProperty('--fc',s.color);element.dataset.self=s.id};
  const role=id=>get(id).title,voice=k=>mapSounds.read(get(k||who).center+1,1);
  const init=()=>pending??=(async()=>{
    const [source]=await Promise.all([originsReader.forForge(),loadForgeStudies()]);
    c=source;
    if(privateDesk.badge){
      const brand=document.querySelector('body>header .brand');
      if(brand){brand.href='#forge';brand.querySelector('span:last-child').textContent='Avatar Forge'}
    }
    memory=makeMemoryStudy({c,num,e,btn,icon,kicker,paint,$q,say,portrait,voice});
    await memory.init();
    let storage;try{storage=window.localStorage}catch{}
    cache=W.shelf(c,storage);
    for(const s of c.selves)builds.set(s.id,C.build(c,s.id));
    return c
  })().catch(err=>{pending=null;throw err});
  const list=()=>T.all(c);
  const service=Object.freeze({
    async catalog(){await init();return structuredClone(S.summary(c))},
    async build(id,options={}){await init();return C.build(c,id,options)},
    async pack(b,q){await init();return C.pack(c,b,q)},
    async filters(who){await init();return W.filters(c,who)},
    async lookup(who,id){await init();return W.lookup(c,who,id)},
    async search(b,q,k,n=12){await init();return C.lookup(c,b,q,k,n)},
    async resolve(id,key,revision){await init();return c.resolve({who:id,id:key,atRevision:revision})},
    async open(b,key,revision,max){await init();return C.expand(c,b,key,revision,max)},
    async team(members,budget){await init();return W.party(c,T.party(c,members,budget))},
    async cases(){await init();return list()},
    async draft(goal,budget,entries){await init();return ChakraDraft.run(c,ChakraDraft.request(c,'draft',goal,budget,entries))},
    async league(tasks,budget,entries){await init();return ChakraDraft.run(c,ChakraDraft.request(c,'league',tasks,budget,entries))},
    async compare(input,ids){await init();return ChakraDraft.trial(c,input,ids)},
    async run(spec){await init();return W.run(c,spec)},
    async diagnose(spec,n=0){await init();return W.run(c,spec).sides.map(side=>W.diagnose(c,side,n))},
    async sweep(spec,limits=caps){await init();return W.sweep(c,spec,limits)},
    async history(report,area,period){await init();return ChakraHistory.compare(await ChakraHistory.verify(c,report),area,period)},
    async sourceStudy(team,task,reports){await init();return ChakraFormation.study(c,team,task,reports)},
    async readStudy(report){await init();return ChakraFormation.verify(c,report)},
    async attribution(report,area){await init();return ChakraAttribution.compare(await ChakraAttribution.verify(c,report),area)},
    async memoryPlan(question,options){await init();return ChakraConsult.plan(ChakraConsult.prepare(c,question,options))},
    async checkRecall(build,receipt){await init();return W.ownerProof(c,build,receipt)},
    async recallFit(build,receipt,goal='links'){
      await init();return W.smallest(await W.ownerProof(c,build,receipt),goal)
    },
    async council(){
      await init();
      return {current:council.report.edition===c.revision,questions:structuredClone([...council.questions,...answerStudy.questions]),report:structuredClone(council.report)}
    },
    async question(task,teams,criteria){await init();return ChakraField.design(c,task,teams,criteria)},
    async answers(spec,raw){await init();return ChakraField.verify(c,spec,raw)},
    async masked(spec,raw,bit){await init();return ChakraField.blind(c,spec,raw,bit)},
    async assess(spec,raw,bit,marks){await init();return ChakraField.assess(c,spec,raw,bit,marks)},
    async confirm(spec,raw,choice){await init();return ChakraField.checkVote(c,spec,raw,choice)},
    async reviews(files){await init();return ChakraReviews.compare(c,files)},
    async fieldSample(id,version='cited'){
      await init();
      const v=Object.hasOwn(fieldRuns,version)&&fieldRuns[version].find(x=>x.id===id);
      S.insist(v,'Choose a recorded question for this version.');
      return structuredClone(v)
    },
    async toolStudy(){await init();return {current:answerStudy.report.edition===c.revision,...structuredClone(answerStudy)}},
    async series(spec,receipt){await init();return ChakraSweep.verify(c,spec,receipt)},
    async seriesPlan(spec,limits,decoder,focus){
      await init();const p=await ChakraSweep.prepare(c,spec,limits,decoder,focus);
      return {trial:p.trial,limits:p.caps,anchor:p.anchor,refused:p.cells.filter(x=>x.reason),
        requests:p.batch.requests.length,calls:p.batch.requests.reduce((n,r)=>n+r.parts.length,0)}
    },
    async recording(id){
      await init();const v=sweeps.find(t=>t.id===id);
      S.insist(v,'Choose limits-solo or limits-pair.');
      return structuredClone(v)
    },
    async modelReport(spec,result){await init();return ChakraRun.verify(c,spec,result)},
    async modelPlan(spec,decoder,focus){
      await init();const x=await ChakraRun.prepare(c,spec,decoder,focus);
      return {trial:x.trial,requests:x.batch.requests.length,calls:x.batch.requests.reduce((n,r)=>n+r.parts.length,0)}
    },
    async countQuestions(split){await init();return ChakraFit.cases(c,split)},
    async tune(questionId,b,limits){
      await init();
      const q=['initial','next','all'].flatMap(key=>ChakraFit.cases(c,key)).find(x=>x.id===questionId);
      S.insist(q,'Unknown question.');
      return ChakraFit.tune(c,q,b||C.build(c,q.who),limits)
    },
    async countStudy(){await init();return {current:observations.edition===c.revision,data:structuredClone(observations)}},
    async partyStudy(){await init();return {current:scouting.report.edition===c.revision,...structuredClone(scouting)}},
    async handoffs(){await init();return {current:Object.values(studies).every(s=>s.edition===c.revision),data:structuredClone(studies)}},
    async decisions(){await init();return {current:Object.values(decisions).every(v=>v.edition===c.revision),data:structuredClone(decisions)}},
    setting:ChakraState.settings,settingSource:ChakraState.reopen,
    async measurements(){await init();return {current:measured.edition===c.revision,data:structuredClone(measured)}}
  });
  Object.defineProperty(window,'hapaForge',{value:service});
  function say(msg){
    lastMessage=live?'':msg;
    if(live){
      const old=live;
      live=old.cloneNode(false);old.replaceWith(live);live.textContent=msg
    }
  }
  function guard(fn){
    try{return fn()}catch(err){const warning=err.message||'Check this selection.';say(warning);
      const notice=dialog?.querySelector('.fg-alert');
      if(dialog?.open&&notice)notice.textContent=warning;
      return false
    }
  }
  function save(entry){
    const result=cache.save(entry),info=cache.info();
    const message=info.local?(result.existing?'Already saved':'Saved on this device'):'Kept in this tab';
    say(message+' · '+entry.name+' · #'+result.id+'. '+info.reason);
    root.querySelector('.fg-count').textContent=info.count;
    voice();return result
  }
  function pop(title,html,focus='',cl=''){
    dialog.dispatchEvent(new Event('forge-reset'));
    if(!dialog.open)openedBy=document.activeElement;
    dialog.className='fg-window '+cl;
    dialog.innerHTML=`<div class="fg-windowbar"><h2 id="fg-dialog-title">${e(title)}</h2>${btn('close',icon('close'),'fg-square','aria-label="Close panel"')}</div>
      <div class="fg-dialog-body">${html}<p role="alert" class="fg-alert"></p></div>`;
    if(!dialog.open)dialog.showModal();
    dialog.querySelector('.fg-dialog-body').scrollTop=0;
    (dialog.querySelector(focus||'.fg-square')||dialog.querySelector('button'))?.focus({preventScroll:true})
  }
  function close(){
    if(dialog?.open){dialog.dispatchEvent(new Event('forge-reset'));dialog.close()}
    const target=openedBy?.isConnected?openedBy:root?.querySelector('[data-fg="library"]');
    if(target?.isConnected)target.focus({preventScroll:true});
    openedBy=null
  }
  function exportItem(entry){
    download('Hapa-'+(entry.kind==='build'?entry.value.who:'party')+'-'+c.revision.slice(0,8)+'.json',entry.kind==='build'?entry.value:entry);
    say('Settings exported. Source text and owner credentials stay out of this file.')
  }
  function library(){
    const info=cache.info();
    pop('Saved builds & parties',`<p>Save a new version whenever your setup changes. A saved party keeps its members’ settings even if you change an individual build.</p>
      <div class="fg-row">${btn('import','Import a recipe','fg-small')}<span>${info.local?'This browser':'This tab'} · ${info.count} of 80</span></div>
      <input type="file" accept="application/json,.json" aria-label="Import a recipe" id="fg-file" hidden>
      ${info.reason?`<p>${e(info.reason)}</p>`:''}
      <div class="fg-list">${cache.items().map(({id,entry:t})=>`<div class="fg-saved">
      ${portrait(t.kind==='build'?t.value.who:'court','fg-mini')}<div><small>${t.kind==='build'?'Build':'Party'} · #${id}</small><b>${e(t.name)}</b>
      <span>${t.kind==='build'?e(C.labels[t.value.mode]):t.value.members.map(m=>role(m.who)).join(' + ')} · ${fmt(t.value.budget)}</span>
      <div class="fg-row">${btn('recall:'+id,'Open','fg-link')}${btn('out:'+id,'Export','fg-link')}${btn('remove:'+id,'Remove','fg-link')}</div></div></div>`).join('')||
      `<div class="fg-empty">${icon('save')}<b>No builds saved yet</b><span>Choose a specialist and save the first version. You can try the workshop before saving.</span></div>`}</div>
      <p class="fg-muted">These settings include the tasks you write. Keep sensitive text out of shared files. The source edition starts with ${e(c.revision.slice(0,12))}.</p>`)
  }
  function restore(entry){
    close();
    if(entry.kind==='team')return arena().restore(entry);
    const b=entry.value;builds.set(b.who,b);prompts.delete(b.who);back.delete(b.who);
    jump('#forge/'+b.who,'Opened '+entry.name+'. Saved versions stay intact.')
  }
  const modeOptions=b=>C.modes.map(key=>opt(key,C.labels[key],b.mode)).join('');
  const budgetOptions=(amount,full)=>[...new Set([...caps,amount,...(full?[full]:[])])].sort((a,b)=>a-b)
    .map(n=>opt(n,(n===full?'Full · ':'')+fmt(n),amount)).join('');
  function edit(){
    const b=current();
    pop('Shape this build',`<label>Build name<input id="fg-name" maxlength="64" required value="${e(b.name)}"></label>
      <label>Assignment<textarea id="fg-mission" maxlength="600" rows="4">${e(b.mission)}</textarea></label>
      <label>How to answer<select id="fg-style">${Object.keys(C.styles).map((k,i)=>opt(k,['Trace the evidence','Plan the work','Compare options'][i],b.style)).join('')}</select></label>
      <p>${e(get(who).limit)}</p>
      <p class="fg-muted">The assignment guides retrieval and travels with your build. It cannot change the Avatar’s memory access.</p>
      <div class="fg-row">${btn('apply',icon('check')+' Apply changes','fg-solid')}${btn('close','Cancel')}</div>`,'#fg-name')
  }
  function update(patch,focus,notice){
    builds.set(who,C.build(c,who,{...current(),...patch}));
    closeIfOpen();
    if(patch.mission)prompts.delete(who);
    paint(focus);if(notice)say(notice)
  }
  const closeIfOpen=()=>{if(dialog?.open)dialog.close()};
  const slotName=k=>k==='skills'?'skill':'source';
  function slotList(k){
    const items=current()[k],skill=k==='skills';
    return `<div class="fg-field"><div class="fg-between"><h3>${skill?'Skills':'Sources'} <small>${items.length}/3</small></h3>
      ${btn('equip:'+k,items.length===3?'Manage':icon('plus')+(skill?' Equip skill':' Pin source'),'fg-link')}</div>
      <div class="fg-slots">${items.map(id=>`<button type="button" class="fg-token" data-fg="item" data-id="${e(id)}">${icon('root')}${e(record(who,id).name)}</button>`).join('')||
      `<span>${skill?'Add a practice record to guide search.':'Keep a specific record in every answer packet.'}</span>`}</div></div>`
  }
  function equipment(k){
    const skill=k==='skills',b=current(),all=rows(who).filter(r=>skill?r.kind==='skill':r.kind!=='skill');
    const labels=[...new Set(all.map(r=>r.kind))];
    pop(skill?'Equip a skill':'Pin a source',`<p>${skill?'These skills come from Calder’s tagged conversations. The Avatar reads a record of how that skill was used. It guides search without changing model weights.':'A pin reserves space for one source in every trial. Choose a tool, a project, a decision or another record in this Chakra.'}</p>
      <div class="fg-row">${skill?'':`<select id="fg-kind" aria-label="Filter by source type">${opt('','All types','')}${labels.map(id=>opt(id,kinds[id]||id,'')).join('')}</select>`}
      <input type="search" id="fg-search" aria-label="Search records" placeholder="Search ${num(all.length)} ${skill?'skills':'sources'}"></div>
      <div id="fg-equip-status" class="fg-muted" role="status"></div><div class="fg-list" id="fg-picker"></div>`,'#fg-search');
    const body=dialog.querySelector('#fg-picker'),q=dialog.querySelector('#fg-search'),filter=dialog.querySelector('#fg-kind');
    const priority=v=>b[k].includes(v.id)?-1:({node:0,activity:1,principle:2,project:3}[v.kind]??4);
    const order=all.slice().sort((x,y)=>priority(x)-priority(y)||(skill?parseInt(y.line)-parseInt(x.line):0)||x.name.localeCompare(y.name));
    let size=30;function show(){
      const term=q.value.trim(),type=filter?.value;
      let found=term?C.search(all,term,all.length,{kind:type}).map(x=>x.row):order.filter(r=>!type||r.kind===type);
      const exact=term&&order.filter(r=>(!type||type===r.kind)&&(r.name+' '+r.id).toLowerCase().includes(term.toLowerCase()));
      if(exact?.length)found=[...new Set([...exact,...found])];
      dialog.querySelector('#fg-equip-status').textContent=num(found.length)+' matches · '+b[k].length+'/3 equipped';
      body.innerHTML=found.slice(0,size).map(r=>`<div class="fg-pick"><div><small>${e(kinds[r.kind]||r.kind)}</small><b>${e(r.name)}</b>
        <p>${e(r.line)}</p>${btn('item','Inspect source','fg-link',`data-id="${e(r.id)}"`)}</div>
        ${btn('toggle:'+k,b[k].includes(r.id)?'Remove':skill?'Equip':'Pin','fg-small',`data-id="${e(r.id)}" ${!b[k].includes(r.id)&&b[k].length>=3?'disabled':''}`)}</div>`).join('')||
        `<p>No matching ${slotName(k)}. Try a shorter phrase or the record ID.</p>`;
      if(size<found.length)body.insertAdjacentHTML('beforeend',btn('more','Show more','fg-small'))
    }
    q.oninput=()=>{size=30;show()};if(filter)filter.onchange=q.oninput;
    body.onclick=ev=>{if(ev.target.closest('[data-fg="more"]')){size+=30;show();body.children[size-30]?.querySelector('button')?.focus()}};
    show()
  }
  function inspect(id,person=who,context='craft'){
    const b=builds.get(person),r=record(person,id);S.insist(r,'Unavailable in this Self.');
    const lookupPerson=r.kind==='project'?r.primary:r.turn?person:null;
    const slots=r.kind==='skill'?'skills':'pins',present=b[slots].includes(id),item=C.expand(c,b,id,c.revision);
    const route=r.route&&/^#[a-z]/.test(r.route)?`<a class="fg-link" href="${e(r.route)}">Open on the map ${icon('exit')}</a>`:'';
    pop(r.name,`${kicker(get(person).name+' · '+e(kinds[r.kind]||r.kind))}<p>${e(r.line)}</p>${r.detail?`<p>${e(r.detail)}</p>`:''}
      <div class="fg-row">${context==='craft'&&tab==='craft'&&person===who?
        btn('toggle:'+slots,present?'Remove from build':(slots==='skills'?'Equip skill':'Pin source'),'fg-solid',`data-id="${e(id)}" ${!present&&b[slots].length===3?'disabled':''}`):''}${route}</div>
      <section class="fg-inset">${kicker('Trace this record')}<code>${e(r.id)}</code>
      <p>${num(r.refs.length)} source ${r.refs.length===1?'pointer':'pointers'} in edition ${e(c.revision.slice(0,12))}</p>
      <details><summary>Original references</summary>${r.refs.map(x=>`<code>${e(x.doc+'#'+x.pointer)}</code>`).join('')}</details>
      ${item.status==='resolved'?`<details><summary>Read source data · ${fmt(item.bytes)}</summary><pre>${e(JSON.stringify(item.value.records,null,2))}</pre></details>`:
        `<p>Full record · ${fmt(item.required)}. Larger than this preview.</p>${btn('expand','Export source record','fg-link',`data-id="${e(id)}" data-member="${e(person)}"`)}`}
      ${lookupPerson?`<details class="fg-originals"><summary>Find original turns with ${e(get(lookupPerson).name)}</summary>
        <p>${r.kind==='project'?'This project belongs to '+e(get(lookupPerson).name)+'. The reader separates text inputs that named it, mentions only in a reply and non-text records.':'Find the original human inputs counted for this activity in Second Brain.'}</p>
        <p>Save the filter as <b>lookup.json</b> in the operator folder. It contains no conversation text. The owner’s local reader checks current access before returning counts.</p>
        ${btn('filter',icon('open')+' Export lookup','fg-small',`data-id="${e(id)}" data-member="${e(lookupPerson)}"`)}
        <pre>./forge-owner --self ${e(lookupPerson)} --lookup &lt; lookup.json</pre>
        ${r.kind==='project'?`<h3>Who mentioned this project?</h3>
        <p>Confirm the first result against the original input and the linked reply. The pipe sends one reference straight to the local checker. A mention can be a suggestion or a quotation. It does not establish who built the project.</p>
        <pre>./forge-owner --self ${e(lookupPerson)} --lookup --limit 1 --locate 1 --private-output &lt; lookup.json |
  ./forge-credit --self ${e(lookupPerson)} --project ${e(id.slice(8))}</pre>
        <a class="fg-link" href="#forge/context?attribution=${e(lookupPerson)}">Compare speaker accuracy ${icon('arrow')}</a>`:''}
        ${r.turn?`<code>${e(r.turn)}</code>`:''}</details>`:''}</section>`)
  }
  function contextItem(r,m=who,flag=''){
    return btn('item',`<span class="fg-mark">${e(kinds[r.kind]||r.kind)}</span><span><b>${e(r.name)}</b>
      <span>${e(r.line)}</span></span>${icon('arrow')}`,'fg-record',`data-member="${e(m)}" data-id="${e(r.id)}" data-context="${e(flag)}"`)
  }
  const chunk=()=>C.pack(c,current(),prompts.get(who)||current().mission);
  function packet(){
    const p=chunk();
    if(p.status!=='packed')return;
    const brief=p.wire+(p.followup?'\n'+p.followup:'');
    pop('Context packet',`<div class="fg-inset"><b>${fmt(p.bytes)} used · ${fmt(p.budget)} allowed</b>
      <p>${fmt(p.initialBytes)} at entry${p.expansionBytes?' + '+fmt(p.expansionBytes)+' for a second read':''}. ${num(p.ids.length)} of ${num(p.pool)} records included. Open any entry to read its source.</p>
      <div class="fg-row">${btn('export-packet',icon('open')+' Export packet','fg-small')}${btn('settings','Export build','fg-link')}</div>
      <details><summary>Read the exact context</summary>${brief.length<=65536?`<pre>${e(brief)}</pre>`:'<p>Export this packet to inspect the entire text. The inline viewer caps text at 64 KiB.</p>'}</details></div>
      <div class="fg-list">${p.ids.slice(0,60).map(id=>contextItem(record(who,id))).join('')||'<p>Role and instructions only.</p>'}</div>
      ${p.ids.length>60?`<p>Showing 60 of ${num(p.ids.length)}. The export includes all selected records.</p>`:''}`)
  }
  function rowsOf(p){
    if(p.status!=='packed')return `<div class="fg-refusal" role="status">${e(p.reason)}
      ${p.required>p.budget?btn('fit','Set limit to '+fmt(p.required),'fg-link'):btn('distill','Use Distill','fg-link')}</div>`;
    const pct=Math.round(100*p.bytes/p.budget),saving=(100*p.saving).toFixed(1);
    return `<div class="fg-budgetline"><span>${num(p.ids.length)} of ${num(p.pool)} records</span><b>${fmt(p.bytes)} used</b></div>
      <div class="fg-meter" role="meter" aria-label="Context used in bytes" aria-valuemin="0" aria-valuenow="${p.bytes}" aria-valuemax="${p.budget}">
        <i style="width:${p.initialBytes*100/p.budget}%"></i><i style="width:${p.expansionBytes*100/p.budget}%"></i></div>
      <div class="fg-budgetline"><small>${p.expansionBytes?fmt(p.expansionBytes)+' second read · ':''}${pct}% of budget</small>
        ${btn('packet','Inspect packet '+icon('arrow'),'fg-link')}</div>
      <div class="fg-compare">${p.saving>.0001?e(saving)+'% smaller than the '+money(p.fullBytes)+' index.':'Full record cost '+money(p.fullBytes)+'.'} <a class="fg-link" href="#forge/context">Check the details ${icon('arrow')}</a></div>`
  }
  function engraving(){
    const corner=`<path d="M-157 -151V-227L-138 -246H-75M-151 -174V-222L-132 -240H-91 M-157 -170Q-120 -228 -100 -246M-152 -234L-144 -240L-138 -234L-144 -226ZM-139 -216Q-141 -235 -117 -230Q-132 -228 -139 -216Z" />
      <path d="M-157 -185l4 -6l-4 -6l-4 6Z" fill="currentColor"/><circle cx="-121" cy="-246" r="2.6" fill="currentColor"/>`;
    return `<svg class="fg-engraving" aria-hidden="true" viewBox="-168 -254 336 508" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="1.1">
      <path d="M-161 -230L-140 -250H140L161 -230V230L140 250H-140L-161 230Z" opacity=".55"/>
      ${['1 1','-1 1','1 -1','-1 -1'].map(t=>`<g transform="scale(${t})">${corner}</g>`).join('')}
      <path d="M-98 232H-18L0 222L18 232H98M-16 232L0 242L16 232M-5 232L0 227L5 232L0 237Z"/>
      <g fill="currentColor"><path d="M0 225L3 232L0 239L-3 232Z"/><circle cx="72" cy="232" r="2"/><circle cx="-72" cy="232" r="2"/></g></svg>`
  }
  function aura(id){
    const i=get(id).center;
    const lines=Array.from({length:14},(_,n)=>`<ellipse ry="280" rx="165" transform="rotate(${n*180/14})"/>`).join('');
    const stars=Array.from({length:38},(_,n)=>`<i style="--px:${(n*157+31*i)%100}%;--py:${(n*41+11*i)%100}%;--delay:-${n%13}s;--pace:${6+n%8}s"></i>`).join('');
    return `<div aria-hidden="true" class="fg-aura"><svg viewBox="-310 -310 620 620" fill="none" stroke="currentColor">
    <g opacity=".42">${lines}</g><circle r="298" stroke-dasharray="36 5 6 5"/>
    <circle r="293" stroke-dasharray="1 5" stroke-width="4"/><circle r="264"/>
    ${Array.from({length:12},(_,j)=>`<path transform="rotate(${j*30})" d="M0 -280L7 -292L0 -305L-7 -292Z M-22 -298L0 -280L22 -298" fill="#0d1428"/>`).join('')}</svg>${stars}</div>`
  }
  const numerals=['','I','II','III','IV','V','VI','VII'];
  function card(s){
    const isBack=back.has(s.id);
    return `<div class="fg-stage">${aura(s.id)}
      <button type="button" data-fg="flip" class="fg-tarot" aria-pressed="${isBack}" aria-label="Turn over the ${s.title} card">
        <span class="fg-turn"><span class="fg-side fg-front" aria-hidden="${isBack}">${portrait(s.id,'fg-art')}
          <span class="fg-wash"></span><span class="fg-no">${numerals[s.center]}</span><span class="fg-sheen"></span>
          <span class="fg-rank">${glyph(s)}<small>${s.name} · ${roles[s.id]}</small><strong>The ${s.title}</strong></span>${engraving()}</span>
        <span class="fg-side fg-back" aria-hidden="${!isBack}">${glyph(s)}<small>${s.name} · ${roles[s.id]}</small>
          <strong>The ${s.title}</strong><span>${e(s.remit)}</span><span class="fg-boundary">${e(s.limit)}</span>
          <span class="fg-owner">${e(s.namespace)}</span>${engraving()}</span></span></button>
      ${btn('flip',icon('flip')+' Turn card over','fg-flip','aria-label="Read the other side"')}
    </div>`
  }
  function rail(){
    return `<div class="fg-rail"><div class="fg-lead">${kicker('I &nbsp; / &nbsp; Choose a Chakra')}<h1>Avatar Forge</h1>
      <p>An Avatar is an AI role with a task and a set of sources. Pick a specialty, then decide what the AI should read.</p></div>
      <div class="fg-stack" role="group" aria-label="Choose a Chakra">${c.selves.map(s=>`<a class="fg-choice" href="#forge/${s.id}" style="--tone:${s.color}"
        aria-label="${s.name} · The ${s.title}" ${s.id===who?'aria-current="true"':''}>${glyph(s)}<span><b>${s.name}</b>
        <small>${roles[s.id]}</small></span><i aria-hidden="true">✧</i></a>`).join('')}</div>
      <a class="fg-skyback" href="#cluster/${get(who).center}">View ${get(who).name} on the map ${icon('exit')}</a></div>`
  }
  function settings(){
    const b=current(),p=chunk();
    return `<div class="fg-controls">
      <div class="fg-between">${kicker('II &nbsp; / &nbsp; Shape the build')}${btn('edit',icon('edit')+' Edit','fg-link')}</div>
      <h2>${e(b.name)}</h2><p class="fg-mission">${e(b.mission)}</p>
      <div class="fg-equip">${slotList('skills')}${slotList('pins')}</div>
      <div class="fg-config"><label>Memory strategy<select id="fg-mode">${modeOptions(b)}</select></label>
        <label>Context limit<select id="fg-budget">${budgetOptions(b.budget,p.fullBytes)}</select></label></div>
      <p class="fg-tip">${e(tips[b.mode])}</p>
      <div class="fg-stats">${rowsOf(p)}</div>
      <div class="fg-actions">${btn('save',icon('save')+' Save build','fg-solid')}${btn('test','Try in Trials '+icon('arrow'),'fg-line',p.status==='packed'?'':'disabled')}</div>
      ${privateDesk.canCompare?btn('owner-live',icon('book')+' Check with Second Brain','fg-small dg-compare'):''}
      <div class="fg-row fg-foot-actions">${btn('join',icon('team')+' Add to party','fg-link')}${btn('qa-solo',icon('ask')+' Ask','fg-link')}${btn('settings',icon('open')+' Export','fg-link')}${btn('reset','Reset','fg-link')}</div>
    </div>`
  }
  const ownerReports=new Map();
  function retainOwner(b,value){
    const key=S.json(b);
    ownerReports.delete(key);
    if(ownerReports.size>=24)ownerReports.delete(ownerReports.keys().next().value);
    ownerReports.set(key,value)
  }
  function liveOwner(){
    if(!privateDesk.canCompare)return;
    const b=current();
    try{W.ownerPlan(c,b)}catch(err){
      return pop('Choose a different limit',`<p>${e(err.message)} Try 8,192 B in Craft.</p>`)
    }
    pop(get(b.who).name+' · Check the source',privateDesk.hint);
    const d=dialog,host=d.querySelector('.dg-host');
    privateDesk.recall({c,W,S,$q,e,fmt,num,kicker},current,async (report,label)=>{
      const value=await W.ownerProof(c,b,report);
      if(dialog!==d||!d.open||!host.isConnected||S.json(b)!==S.json(current()))return;
      retainOwner(b,value);paint();compareOwner();say(label);voice()
    })
  }
  function recallSummary(v){
    const rows=v.trials.filter(t=>t.budget===v.budget);
    return `<div class="fg-return" role="status"><b>${v.verified} original inputs · ${num(v.trials.length)} comparisons</b>
      <p>${W.legacy(v)?'Earlier search · saved measurements. ':''}At ${fmt(v.budget)}, how much wording survived?</p>
      ${rows.map(r=>`<div class="fg-proof-line"><span>${e(W.policyNames[r.strategy])}</span><span>${
        r.status==='packed'?num(r.retainedCues)+'/'+num(v.cueSentences)+' cue sentences':'Didn’t fit'}</span></div>`).join('')}
      <p>Words such as “unless” and “only” mark possible constraints. A match can miss the real point. Check originals before acting.</p>
      <small>Local comparison · ${e(v.at.slice(0,16).replace('T',' '))} UTC. Settings match. The browser cannot authenticate the operator.</small>
      <div class="fg-row">${btn('owner-table','Compare limits','fg-small')+btn('forget-owner','Remove from tab','fg-link')}</div></div>`
  }
  function compareOwner(){
    const b=current(),v=ownerReports.get(S.json(b));
    S.insist(W.isSweep(v),'Open a comparison for this build.');
    const captions={links:'Include all selected inputs',cues:'Also retain all cue sentences',whole:'Keep all human inputs whole'};
    const base=v.trials.find(r=>r.budget===v.budget&&r.strategy==='standard');
    const display=(name,t)=>`<div class="fg-proof-goal"><h3>${e(name)}</h3>${t?
      `<p>${fmt(t.budget)} · ${e(W.policyNames[t.strategy])}</p>${btn('fit-owner:'+v.trials.indexOf(t),W.legacy(v)?'Use in a new comparison':'Get settings','fg-link')}`:
      `<p>${base.status==='packed'?'No tested limit fits. Reopen the original.':'No standard packet to compare.'}</p>`}</div>`;
    pop('Which memory limit fits?',`<div class="fg-proof-fit">
      ${kicker('Smallest tested limits &nbsp; / &nbsp; '+get(b.who).name)}
      <p>${v.verified} selected human inputs contained ${fmt(v.fullInputBytes)}. Each goal keeps at least the standard run’s reply and interpretation counts at ${fmt(v.budget)}. The actual excerpts can differ.</p>
      <div>${Object.entries(captions).map(([key,name])=>display(name,W.smallest(v,key))).join('')}</div>
      <p>A cue is a sentence that may contain a condition or a correction. Standard fits selected inputs before replies and notes. Balanced uses the remaining space for verbatim sentences and whole inputs. Originals first uses that space before adding replies or notes.</p>
      <label>Show strategy<select id="fg-proof-policy">${Object.entries(W.policyNames).map(([k,label])=>opt(k,label,'balance')).join('')}</select></label>
      <div id="fg-proof-list"></div>
      <div class="fg-row">${btn('owner-export','Save count report','fg-small')}${btn('settings','Save matching build','fg-link')}</div>
      <p class="fg-muted">A sentence containing a possible constraint counts once and only if every character survives. This English word check can miss other ways of setting a condition. Only the owner can recheck a source or decide what it means.</p></div>`,
      '#fg-proof-policy','fg-proof-window');
    const selection=$q('#fg-proof-policy');
    function refresh(){
      const table=v.trials.filter(r=>r.strategy===selection.value);
      $q('#fg-proof-list').innerHTML=`<table><caption>Verified at the time of the owner read</caption>
        <thead><tr>${['Limit','Used','Inputs','Whole','Cues','Replies','Notes'].map(k=>'<th scope="col">'+k+'</th>').join('')}</tr></thead><tbody>
        ${table.map(r=>`<tr ${r.budget===v.budget?'class="is-build"':''}><th scope="row">${fmt(r.budget)}</th>${r.status==='packed'?
          [fmt(r.bytes),r.returned+'/'+v.verified,r.wholeInputs,num(r.retainedCues)+'/'+num(v.cueSentences),
          v.replies?r.responsesIncluded:'Off',v.notes?r.notesIncluded:'Off'].map((x,i)=>'<td data-field="'+['Used','Inputs','Whole','Cues','Replies','Notes'][i]+'">'+x+'</td>').join(''):
          '<td colspan="6">No input fits</td>'}</tr>`).join('')}</tbody></table>`
    }
    selection.onchange=refresh;refresh()
  }
  function getOwnerBuild(n){
    const b=current(),v=ownerReports.get(S.json(b)),item=v?.trials?.[n];
    S.insist(item?.status==='packed','Choose a successful setting.');
    const name='Hapa-'+b.who+'-'+item.strategy+'-'+item.budget+'.json';
    const args=[item.strategy==='standard'?'':'--'+item.strategy,v.notes?'--notes':'',v.replies?'--replies':''].filter(Boolean);
    download(name,C.build(c,b.who,{...b,budget:item.budget}));
    pop('Reopen this setting',`${W.legacy(v)?'<p>This report used the earlier search. The new search can choose different records at this limit. Keep both reports.</p>':''}<p>Only the build settings were exported. Place the file in the owner’s configured working directory. Use a new name for each result.</p>
      <pre>./forge-owner --self ${b.who} --build ${name} --limit ${v.limit} ${args.join(' ')} --prove --report &gt; check.json</pre>
      <p>Import the exported build in Saved to compare it with the new report. The active copy is unchanged.</p>
      ${btn('owner-table','Return to comparison','fg-line')}`)
  }
  function ownerBox(b){
    const key=S.json(b),proof=ownerReports.get(key);
    return `<div class="fg-owner-card">
      ${kicker('Second Brain · Private lookup')}
      <h3>Check the original conversation</h3>
      <p>The map can show the pattern. The person who owns the memory can also check the exact wording, who replied and what an earlier summary left out.</p>
      ${W.directProject(c,b.who,b.mission)&&!W.legacy(proof)?'<p>Exact project lookup. This search returns only linked inputs. Enable replies to include exchanges where only the reply names it.</p>':''}
      ${W.isSweep(proof)?recallSummary(proof):proof?`<div class="fg-return" role="status"><b>${num(proof.returned)} inputs reopened · ${fmt(proof.bytes)} total</b>
        <p>${proof.wholeInputs} whole · ${proof.returned-proof.wholeInputs} excerpts · ${proof.responsesIncluded} reply excerpts · ${proof.notesIncluded} earlier interpretations</p>
        ${proof.strategy?`<p>${W.policyNames[proof.strategy]} · ${num(proof.retainedCues)} of ${num(proof.cueSentences)} possible constraint sentences. Reopen originals before deciding.</p>`:''}
        <p>${proof.equippedFilters?'Skills or activities represented · '+proof.selectedFilters+' of '+proof.equippedFilters+'. ':''}${proof.equippedProjects?'Pinned projects mentioned in inputs · '+proof.selectedInputProjects+' of '+proof.equippedProjects+'. In replies only · '+proof.selectedReplyOnlyProjects+'.':''}</p>
        <small>${W.legacy(proof)?'Earlier search · ':''}Imported from a local run · ${e(proof.at.slice(0,16).replace('T',' '))} UTC. The report matches this build. Its operator is not authenticated by this page.</small>
        ${btn('forget-owner','Remove from tab','fg-link')}</div>`:''}
      <div class="fg-row">${btn('owner-help',icon('book')+' How to look up originals','fg-link')}
        ${btn('owner-choose',icon('plus')+' Read a report','fg-link')}
        <a href="#forge/context?memory=${who}" class="fg-link">Search study ${icon('arrow')}</a></div>
      <input hidden type="file" accept=".json,application/json" id="fg-proof" aria-label="Open an owner lookup report">
      <p class="fg-alert" role="alert" id="fg-proof-error"></p></div>`
  }
  function ownerGuide(){
    const b=current();
    let advice='';
    try{W.request(c,b)}catch(err){advice=err.message}
    pop('From a skill to an original',`<p>On a machine with a Second Brain owner profile, a separate reader can retrieve real examples for this assignment. It checks the source edition and current access on each run.</p>
      ${advice?`<p class="fg-refusal">${e(advice)}</p>`:`<p>1. Save this build. Export its settings as <b>build.json</b>.</p>
      <div class="fg-row">${btn('settings','Export this build','fg-small')}</div>
      <p>2. Run the local helper from its configured directory with a private file creation mask (umask 077). The report contains counts, dates and checksums. Choose a fresh file name.</p>
      <pre>./forge-owner --self ${who} --build build.json \\
  --replies --notes --prove --report &gt; report.json</pre>
      <p>Add <b>--sweep</b> to compare memory limits on the same source inputs. For one lookup use <b>--balance</b> to add human wording in spare space, or <b>--protect</b> to prioritize it over replies and notes.</p>
      <p>3. Return to this build and choose <b>Read a report</b>. The report stays in this tab. The browser checks the settings and source version. No transcript is needed.</p>`}
      <p>The local reader fits the published evidence and private excerpts within one budget. It uses your build’s assignment, not the preview question.</p>
      <p>For a specific project, use its complete title as the assignment in its primary Chakra. A longer question searches across the area. Recent first orders results by date.</p>
      <p>Long input? The local reader can open the next part by source ID and revision. Use <b>--locator --window 0 --prove</b> to verify the whole input in parts. Keep the locator on the owner’s machine.</p>
      <p>Without access, use <b>Inspect packet</b> to follow the public sources instead.</p>`)
  }
  function loadOwner(input){
    const b=current(),file=input.files[0],place=root;
    input.value='';
    if(!file)return;
    const active=()=>place===root&&tab==='craft'&&b===current();
    const fail=message=>{if(active())$q('#fg-proof-error').textContent=message};
    if(file.size>24576)return fail('Choose a lookup summary under 24 KiB. The workshop does not need the source text.');
    file.text().then(async txt=>{
      const value=await W.ownerProof(c,b,JSON.parse(txt));
      if(!active())return;
      retainOwner(b,value);paint('[data-fg="owner-choose"]');voice()
    }).catch(err=>fail(err instanceof SyntaxError?'Choose a JSON summary from the local reader.':err.message))
  }
  function evidence(){
    const s=get(who),p=chunk(),b=current();
    return `<div class="fg-bottom" id="fg-contents">
      <section class="fg-evidence">
        <div>${kicker('III &nbsp; / &nbsp; Check the evidence')}<h2>What reaches the Avatar?</h2>
          <p>Ask a question to see which records the current strategy selects. The packet is the text an AI model can read. It can follow each ID back to a source.</p></div>
        <form id="fg-query"><label for="fg-ask">Preview a task</label>
          <div class="fg-row"><input id="fg-ask" maxlength="600" value="${e(prompts.get(who)||b.mission)}" required>
          <button type="submit" class="fg-btn fg-small">Find records</button></div></form>
        <p class="fg-muted">${prompts.has(who)?'Preview only · '+btn('clear-preview','Use the assignment','fg-link'):''}</p>
        <div class="fg-list">${p.status==='packed'?p.ids.slice(0,5).map(id=>contextItem(record(who,id))).join('')||
          '<p>No evidence selected. Choose a broader task or a different strategy.</p>':e(p.reason)}</div>
        ${p.status==='packed'?btn('packet','Inspect packet · '+num(p.ids.length)+' records '+icon('arrow'),'fg-link'):''}
        ${ownerBox(b)}
      </section>
      <aside class="fg-provenance">${kicker(s.name+' · Source coverage')}<h2>${num(s.records)} records</h2>
        <p>${num(s.inputs)} tagged human inputs across ${num(s.conversations)} conversations inform this Chakra. One input can support several skills.</p>
        <div class="fg-facts">${Object.entries(s.counts).map(([k,n])=>`<div>${e(kinds[k]||k)}<b>${num(n)}</b></div>`).join('')}</div>
        <p>${e(s.limit)}</p>
        <p class="fg-muted">The workshop reads Hapa’s published evidence through ${e(c.edition.through)}. Use a record’s lookup filter with the local Second Brain reader to follow it to original turns.</p>
        <a class="fg-link" href="#origins/tree">Explore the skill tree ${icon('exit')}</a>
      </aside></div>`
  }
  function renderCraft(){
    return `<section class="fg-craft">${rail()}${card(get(who))}${settings()}</section>${evidence()}`
  }
  const $q=selector=>root.querySelector(selector);
  const getId=target=>target.getAttribute('data-id');
  const val=selector=>($q(selector)?.value||'').trim();
  function flip(){
    const item=$q('.fg-tarot'),state=!back.has(who);
    item.setAttribute('aria-pressed',String(state));item.querySelector('.fg-front').setAttribute('aria-hidden',String(state));
    item.querySelector('.fg-back').setAttribute('aria-hidden',String(!state));
    state?back.add(who):back.delete(who);voice()
  }
  function jump(to,msg=''){
    lastMessage=msg;
    if(location.hash===to)draw(to);
    else location.hash=to
  }
  function command(target){
    const [key,arg]=target.dataset.fg.split(':'),id=getId(target),b=current(),field=slotName(arg);
    switch(key){
      case 'mg-import':case 'mg-time':case 'sp-arm':case 'sp-import':return memory.command(key,arg);
      case 'close':return close();
      case 'flip':return flip();
      case 'edit':return edit();
      case 'apply':return update({name:val('#fg-name'),mission:val('#fg-mission'),style:val('#fg-style')},'[data-fg=edit]','Assignment updated.');
      case 'save':return save(W.wrap(c,b));
      case 'settings':return exportItem(W.wrap(c,b));
      case 'library':return library();
      case 'out':return exportItem(cache.get(+arg));
      case 'import':return $q('#fg-file').click();
      case 'recall':return restore(cache.get(+arg));
      case 'remove':return pop('Remove saved version?',`<p>Remove ${e(cache.get(+arg).name)} · #${e(arg)} from this browser? Other versions, parties and the original Avatar stay intact.</p><div class="fg-row">${btn('library','Keep version')}${btn('confirm:'+arg,'Remove this version','fg-line')}</div>`);
      case 'confirm':cache.remove(+arg);paint();return library();
      case 'reset':return pop('Reset working copy?',`<p>Return ${get(who).name} to its starting settings? Saved versions and parties stay intact.</p>
        <div class="fg-row">${btn('close','Keep editing')}${btn('restart','Reset working copy','fg-line')}</div>`);
      case 'restart':prompts.delete(who);back.delete(who);return update(C.build(c,who),'[data-fg=reset]','Starting settings restored.');
      case 'owner-live':return liveOwner();
      case 'owner-export':{
        const v=ownerReports.get(S.json(b));S.insist(W.isSweep(v),'Choose a comparison.');
        return download('Hapa-'+b.who+'-counts-'+v.digest.slice(0,8)+'.json',v)
      }
      case 'owner-help':return ownerGuide();
      case 'owner-table':return compareOwner();
      case 'fit-owner':return getOwnerBuild(+arg);
      case 'owner-choose':return $q('#fg-proof').click();
      case 'forget-owner':ownerReports.delete(S.json(b));return paint('[data-fg="owner-choose"]');
      case 'packet':return packet();
      case 'export-packet':return download('Hapa-context-'+who+'.json',chunk());
      case 'item':return inspect(id,target.dataset.member||who,target.dataset.context||'craft');
      case 'expand':case 'filter':{
        const m=target.dataset.member;
        return download('Hapa-'+m+'-'+key+'.json',key==='expand'?c.resolve({who:m,id,atRevision:c.revision}):
          W.lookup(c,m,id))
      }
      case 'fit':return update({budget:chunk().required},'#fg-budget','Limit updated.');
      case 'distill':return update({mode:'fold'},'#fg-mode','Extracts enabled.');
      case 'clear-preview':prompts.delete(who);return paint('#fg-ask');
      case 'equip':return equipment(arg);
      case 'toggle':{
        const old=b[arg],remove=old.includes(id);
        const change={[arg]:remove?old.filter(k=>k!==id):[...old,id]};
        if(!remove&&b.mode==='bare')change.mode='fold';
        voice();
        return update(change,'[data-fg="equip:'+arg+'"]',record(who,id).name+(remove?' removed.':' equipped.')+(change.mode?' Switched from the role-only control to Distill.':''))
      }
      case 'more':return;
      case 'test':return arena().solo(b);
      case 'join':return arena().join(b);
      default:return key.startsWith('fit-')?fitting().command(key,arg):arena().command(key,arg,target)
    }
  }
  let fitPage=null;
  function fitting(){
    return fitPage??=makeForgeFit({c,C,S,get,record,builds,prompts,e,num,fmt,icon,portrait,glyph,kicker,btn,opt,paint,jump,say,voice,pop,$q,observations})
  }
  function paint(focus){
    head(root,get(who));
    const panel=$q('.fg-screen');
    panel.innerHTML=tab==='craft'?renderCraft():tab==='context'?(memory.render()||fitting().render()):arena().render(tab);
    const form=$q('#fg-query');
    if(form)form.onsubmit=ev=>{
      ev.preventDefault();
      guard(()=>{
        const q=val('#fg-ask');
        S.insist(q,'Enter a task to preview.');
        C.pack(c,current(),q);prompts.set(who,q);paint('#fg-ask');
        say('Selection updated for this task. Your build still uses the saved assignment.')
      })
    };
    if(focus)$q(focus)?.focus({preventScroll:true});
    $q('.fg-count').textContent=cache.info().count
  }
  function arena(){
    return panel??=makeChakraArena({c,C,S,T,W,scouting,studies,measured,decisions,answerStudy,council,sweeps,fieldSamples,fieldRuns,num,e,fmt,money,icon,btn,kicker,portrait,glyph,opt,cache,caps,
      get,rows,role,record,list,contextItem,builds,modeOptions,budgetOptions,pop,close,voice,say,save,jump,paint,val,
      current,$q,guard,ownerReports,retainOwner})
  }
  function mount(route){
    const part=route.split('?')[0].split('/')[1];
    tab=tabs.some(([k])=>k===part)?part:'craft';
    const params=new URLSearchParams(route.split('?')[1]||'');
    who=tab==='context'?(memory.open(params)?scene(params.get('attribution')||params.get('memory'),who):fitting().open(params,who)):scene(part,who);
    const focus=tab==='craft'&&new URLSearchParams(route.split('?')[1]||'').get('focus');
    const step=tab==='craft'?who:tab;
    if(tab==='ask')arena().field.route(new URLSearchParams(route.split('?')[1]||''));
    if(tab==='lab')arena().openLab(new URLSearchParams(route.split('?')[1]||''));
    app.innerHTML=`<article class="fg" data-tab="${tab}" aria-label="Avatar Forge">${hapaLoop.markup(tabLoop[tab]||'valley','fg-loop-bg')}
      <div class="fg-bar"><div class="fg-width">
        <a class="fg-home" href="#forge">${icon('root')} Avatar Forge</a>
        <div class="fg-tabs" role="navigation" aria-label="Forge">${tabs.map(([id,label])=>
          `<a href="#forge/${id==='craft'?who:id}" ${id===tab?'aria-current="page"':''}>${icon(id)}${label}</a>`).join('')}</div>
        ${btn('library',icon('book')+' Saved <span class="fg-count"></span>','fg-library')}
      </div></div>
      <div class="fg-release">
        <span>Under Development</span>
        <a href="Forge-Quests.html" target="_blank" rel="noopener" aria-label="Quest Keeper board for Avatar Forge (opens in a new tab)">Quest Keeper board ${icon('exit')}</a>
      </div>
      ${privateDesk.badge}<div class="fg-screen fg-width"></div>
      ${tab==='lab'?'<span class="dc-announce" role="status"></span>':''}
      <div class="fg-toast" role="status" aria-live="polite"></div>
      <dialog class="fg-window" aria-labelledby="fg-dialog-title"></dialog></article>`;
    root=app.querySelector('.fg');dialog=$q('dialog');live=$q('.fg-toast');
    root.addEventListener('click',ev=>{
      const target=ev.target.closest('[data-fg]');
      if(target&&root.contains(target))guard(()=>command(target));
      else if(ev.target===dialog){
        const b=dialog.getBoundingClientRect();
        if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)close()
      }
    });
    root.addEventListener('change',ev=>{
      const t=ev.target;
      if(t.id==='mg-input')return memory.read(t);
      if(t.id==='fg-proof')return loadOwner(t);
      if(t.id==='fg-file'&&t.files?.[0]){
        const file=t.files[0],active=root;t.value='';
        if(file.size>131072)return guard(()=>{throw Error('The file exceeds 128 KiB.')});
        file.text().then(text=>{if(active!==root||!dialog?.open)return;
          guard(()=>{const entry=W.parse(c,text),r=save(entry);library();
            $q('.fg-alert').textContent=(r.existing?'Already saved':'Imported')+' · '+entry.name+' · #'+r.id})})
          .catch(()=>say('The file could not be read.'));return
      }
      guard(()=>{
        if(t.hasAttribute('data-fit'))return fitting().change(t);
        if(t.id==='fg-mode')return update({mode:t.value},'#fg-mode');
        if(t.id==='fg-budget')return update({budget:+t.value},'#fg-budget');
        if(t.dataset.ask)return arena().field.change(t);
        if(t.dataset.arena||['rc-trial','rc-result'].includes(t.id))arena().change(t)
      })
    });
    dialog.addEventListener('cancel',ev=>{ev.preventDefault();close()});
    paint();
    const heading=app.querySelector('.fg h1');
    document.title=(tab==='craft'?get(who).name+' · ':heading?.textContent+' · ')+'Avatar Forge · Hapa';
    $('#notice').textContent=document.title;
    for(const a of document.querySelectorAll('body>header nav a')){
      const active=a.hash==='#forge';a.classList.toggle('on',active);
      if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
    }
    if(lastMessage){live.textContent=lastMessage;lastMessage=''}
    if(!cache.info().local)say(cache.info().reason);
    window.scrollTo({top:0,behavior:'instant'});
    const target=tab==='craft'?$q('.fg-choice[aria-current]'):heading;
    if(target&&route!=='#forge'&&document.documentElement.dataset.forgeKeys==='yes'){
      if(target===heading)target.tabIndex=-1;target.focus({preventScroll:true})
    }
    if(tab==='craft'&&step===who&&route.includes('/'))voice();
    if(tab==='ask'){
      const sample=new URLSearchParams(route.split('?')[1]||'').get('question');
      if(sample)arena().field.read(sample,null,new URLSearchParams(route.split('?')[1]).get('format')||'cited')
    }
    if(tab==='trials'){
      const replay=new URLSearchParams(route.split('?')[1]||'').get('replay');
      if(replay)arena().openReplay(replay)
    }
    if(focus){
      if(record(who,focus))inspect(focus);
      else say('That record is unavailable for this Chakra. Your build is unchanged.')
    }
  }
  document.addEventListener('keydown',ev=>{if(['Tab','Enter',' '].includes(ev.key))document.documentElement.dataset.forgeKeys='yes'},true);
  document.addEventListener('pointerdown',()=>delete document.documentElement.dataset.forgeKeys,true);
  function leave(){serial++;closeIfOpen();live=null;dialog=null;root=null;lastMessage=''}
  function draw(route){
    const n=++serial;
    closeIfOpen();live=null;root=null;dialog=null;
    if(!owns(route))return false;
    active=13;window.scrollTo(0,0);
    app.innerHTML='<div class="fg-loading" role="status">Opening the Chakra records…</div>';
    const fail=err=>{
      if(n!==serial)return;
      console.error(err);
      app.innerHTML=`<div class="fg-loading"><h1>Avatar Forge</h1><p>${e(err.message)}</p><a href="#sky">Back to the star map</a></div>`
    };
    if(c){try{mount(route)}catch(err){fail(err)}}
    else init().then(()=>{if(n===serial)mount(route)}).catch(fail);
    return true
  }
  return {owns,draw,leave}
})();
