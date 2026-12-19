// The source library is inert. Only the reviewed, pinned résumé runs in its own opaque frame.
const originsReader=(()=>{
  const idx=field.origins, O='#origins', root=idx.source, A='hapa-architecture-timeline.json',
    P='index.html#calder-profile-data', C='hapa-skill-codex.json', T='hapa-app-turn-skill-layer.json',
    M='public-media-catalog.json', K='knowledge-dashboard.json', L='recent-work.json', G='github-portfolio.json',
    Q='claims.json', J='hapa-node-timeline.json', F='profile.json', Y='hapa-productivity-metrics.json',
    hash=root.revision.slice(0,10);
  const owns=route=>route===O||route.startsWith(O+'?')||route.startsWith(O+'/');
  let sourceText, pending, packet, data, sheet, timeline, catalog, appSkills, codex, sequence=0, mounted=false;
  const e=esc, number=n=>n==null?'Unreported':Number(n).toLocaleString('en-US'), date=s=>e(String(s||'Undated').split('T')[0]),
    path=(doc,ptr='')=>O+'/record/'+encodeURIComponent(doc)+(ptr?'/'+encodeURIComponent(ptr):''),
    href=(url,label,cls='')=>`<a href="${e(url)}" class="${cls}">${e(label)}</a>`,
    item=(key,ptr,label)=>href(path(key,ptr),label,'or-source'),
    tag=label=>`<span class="or-eyebrow">${e(label)}</span>`,
    chip=(url,label)=>href(url,label,'or-chip'),
    ext=(url,label)=>/^https?:\/\//i.test(url||'')?`<a href="${e(url)}" target="_blank" rel="noopener noreferrer" class="or-ext">${e(label)} <span aria-hidden="true">↗</span></a>`:e(label),
    heading=s=>String(s).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[-_]/g,' ').replace(/^\w/,z=>z.toUpperCase()),
    short=(s,l=170)=>String(s).length>l?String(s).slice(0,l).trimEnd()+'…':s,
    figure=n=>number(idx.counts[n]),
    starLink=sid=>{const n=starById.get(sid);return n?chip(n.href,n.name+(n.staged?' · inventory':'')+' ↗'):''},
    project=sid=>O+'/project/'+sid, chapter=n=>O+'/builds/'+n,
    doc=(key,label)=>item(key,'',label||pretty(key)), strip=s=>s.normalize('NFKD').replace(/[\u0300-\u036f’']/g,'').toLowerCase(),
    parts=s=>strip(s.trim()).split(/\s+/).filter(Boolean),
    eq=(text,words)=>{const s=strip(text);return words.every(x=>s.includes(x))},
    pointer=t=>String(t).replaceAll('~','~0').replaceAll('/','~1'),
    prop=(obj,ptr)=>!ptr?obj:ptr.split('/').slice(1).reduce((a,k)=>{
      k=k.replaceAll('~1','/').replaceAll('~0','~');
      if(a==null||!Object.hasOwn(a,k))throw Error('Invalid source location');
      return a[k]
    },obj),
    read=(key,ptr='')=>{if(!Object.hasOwn(data,key)||ptr&&!ptr.startsWith('/'))throw Error('Missing source');return prop(data[key],ptr)},
    rows=sid=>idx.byStar[sid]||[],
    refAt=(s)=>read(s.document,s.pointer), numAt=r=>Number(r.pointer.split('/').at(-1)),
    namesAt=(key,ptr)=>sources.get(key+'|'+ptr)||[],
    start=(label,title,intro,more='')=>`<div class="or-heading"><div>${tag(label)}<h1 tabindex="-1">${e(title)}</h1><p>${e(intro)}</p></div>${more}</div>`,
    section=(title,more='')=>`<div class="or-section"><h2>${e(title)}</h2>${more}</div>`,
    clearId=s=>String(s).replace(/[^a-z0-9.-]/gi,'-'),
    begin=(target,title,desc,meta,attributes='')=>`<a class="or-entry"${attributes} href="${e(target)}"><span>${tag(meta)}<b>${e(title)}</b>${desc?`<span class="or-text">${e(desc)}</span>`:''}</span><i aria-hidden="true">↗</i></a>`;
  const pages=[['','Living Résumé'],['tree','Skill tree'],['nodes','Nodes'],['guide','Reading paths'],['builds','Design stories'],['proof','Proof Map'],['projects','Projects'],['skills','Skills'],['learning','Learning'],['work','Career'],['library','Sources'],['agents','For agents']];
  /* PROFILE_READER */
  function shell(key,html){
    const sheetOnly=html.includes('class="or-presentation"');
    const records=sheetOnly?pages.filter(([k])=>['tree','guide','nodes','proof','builds','library','agents'].includes(k)):pages;
    return `<article class="or-doc" data-book="${e(key)}" aria-label="Calder Wong’s Living Résumé"><div class="or-top"><div class="or-width">
      ${sheetOnly?'<span class="h-related"><i aria-hidden="true">✧</i> Related views</span>':'<a class="or-back" href="#sky"><span aria-hidden="true">✧</span> Star map</a>'}
      <div role="navigation" aria-label="Living Résumé" class="or-tabs">${records.map(([id,label])=>`<a href="${id?O+'/'+id:O}"${id===key?' aria-current="page"':''}>${sheetOnly&&id==='nodes'?'Node activity':label}</a>`).join('')}</div>
      </div></div><div class="or-width or-page">${html}</div>
      <footer class="or-width"><div>${tag('Source editions')}<p>Map · ${e(field.asOf)} &nbsp; / &nbsp; Original résumé · ${date(root.committed)} &nbsp; / &nbsp; ${ext(root.repository+'/commit/'+root.revision,hash)}</p>
        <p>Each record keeps its own date. Historical entries describe earlier work.</p></div>
        <div>${href(O+'/agents','Get the data')}${ext(root.site,'Original website')}${href('#star/living-resume','Living Résumé star')}</div></footer></article>`
  }
  // These joins belong to the map and require no source documents.
  const sources=new Map();
  for(const [sid,recs] of Object.entries(idx.byStar))for(const r of recs){
    let key=r.document+'|'+r.pointer;
    if(!sources.has(key))sources.set(key,[]);
    sources.get(key).push(sid)
  }
  async function currentSheet(){
    const view=await atlasDelivery.profile(sheetBlocks.sheet);
    if(view.schema!=='hapa.constellations.sheet/1'||view.profileDigest!==idx.profileDigest||
       view.revision!==root.revision)throw Error('Sheet and map editions differ');
    skillsModel??=atlasTalents.model(field,view.records);
    return view
  }
  const load=async()=>{
    if(!pending)pending=(async()=>{
      const s=document.getElementById('hapa-records').textContent;
      const bytes=await atlasDelivery.bytes(s.startsWith('{')?JSON.parse(s):s);
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      const buf=await new Response(stream).arrayBuffer();
      if(crypto.subtle){
        const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',buf))].map(b=>b.toString(16).padStart(2,'0')).join('');
        if(digest!==idx.digest)throw Error('The embedded edition does not match the map');
      }
      sourceText=new TextDecoder().decode(buf);
      const doc=JSON.parse(sourceText);
      if(doc.schema!=='hapa.origins.sources/1'||doc.source.revision!==root.revision)throw Error('The edition changed');
      packet=doc;data=packet.records;sheet=data[P];timeline=data[A].entries;catalog=data[M].items;
      appSkills=data[T].entries;codex=data[C].skills;
      const tree=talentModel();
      if(tree.activity){
        const current=integrateActivity(data,tree);
        const associations=new Map(current[T].entries.map(r=>[r.projectKey,r]));
        appSkills=appSkills.map(r=>{
          const now=associations.get(r.projectKey);
          if(!now)throw Error('No matching source project.');
          return {...r,...now}
        })
      }
      return doc
    })().catch(err=>{pending=null;packet=null;throw err});
    return pending
  };
  const proof=sid=>{
    const n=starById.get(sid);
    if(!n)throw Error('Unknown map record');
    const readings=Object.fromEntries(idx.chapters.filter(c=>c.stars.includes(sid)).flatMap(c=>c.links).map(k=>[k,data[k]]));
    return {star:n,activity:currentActivity(sid)||null,source:root,rules:idx.rules,readings,connections:field.edges.filter(r=>r.source===sid||r.target===sid),
      records:rows(sid).map(r=>({...r,record:refAt(r)})),claims:data[Q].claims}
  };
  let skillsModel;
  const talentModel=()=>skillsModel??=atlasTalents.model(field,data);
  const all=()=>({schema:'hapa.origins.context/1',map:JSON.parse(document.getElementById('atlas-data').textContent),
    protocol:JSON.parse(document.getElementById('hapa-primer').textContent),work:packet,
    ...(talentModel().activity?{activity:talentModel().activity,activityRules:talentModel().rules}:{})});
  window.hapaOrigins=Object.freeze({
    index:()=>structuredClone(idx),
    async directory(key='tools'){
      const projects=key==='projects'?(await currentSheet()).records[G].projects:undefined;
      return atlasDirectory.catalog(key,projects)
    },
    trail:ids=>atlasPaths.pack(ids),
    readingPage:ids=>atlasPaths.human(ids),
    learningLoop:key=>atlasLearning.read(key),
    cardExamples:()=>atlasPlates.records(),
    examples:()=>atlasExhibits.examples(),
    async skillTree(){await currentSheet();return structuredClone(talentModel())},
    async turnFilter(key,options){await currentSheet();return atlasTalents.turnFilter(talentModel(),key,options)},
    async compareActivities(left,right){await currentSheet();return structuredClone(atlasTalents.activityPair(talentModel(),left,right))},
    async activity(key){await currentSheet();return structuredClone(atlasTalents.activity(talentModel(),key))},
    async evidence(options){await currentSheet();return structuredClone(atlasTalents.evidence(talentModel(),options))},
    async loadout(ids,role){await currentSheet();return structuredClone(atlasTalents.compare(atlasTalents.filterTree(talentModel(),role),ids))},
    async characterCard(ids,key,role){await currentSheet();return structuredClone(atlasTalents.card(atlasTalents.compare(atlasTalents.filterTree(talentModel(),role),ids),key))},
    async files(){await load();return {source:{...root},documents:Object.keys(data),files:structuredClone(packet.files),...(talentModel().activity?{activity:{document:'Skill-Activity.json',edition:talentModel().activity.edition,through:talentModel().activity.through}}:{})}},
    async read(key,ptr=''){
      if(key==='Skill-Activity.json'){
        await currentSheet();
        if(ptr&&!ptr.startsWith('/'))throw Error('Invalid activity pointer');
        return structuredClone(prop(talentModel().activity,ptr))
      }
      await load();
      return structuredClone(read(key,ptr))
    },
    async star(sid){await load();return structuredClone(proof(sid))},
    async search(query,{limit=20,offset=0}={}){
      await load();
      if(typeof query!=='string'||!query.trim()||!Number.isInteger(limit)||!Number.isInteger(offset)||limit<1||limit>500||offset<0)throw Error('Provide a search term and a valid page');
      const ws=parts(query);
      const found=catalogIndex().filter(r=>eq(searchable(r),ws));
      return {source:{...root},rules:[...idx.rules],query,offset,total:found.length,
        ...(talentModel().activity?{activitySource:(({edition,through,snapshot})=>({edition,through,snapshot}))(talentModel().activity)}:{}),
        records:found.slice(offset,offset+limit).map(r=>({document:r.key,pointer:r.ptr,title:r.title,route:r.url||path(r.key,r.ptr)}))}
    },
    async topic(label){await load();return structuredClone(proofTopic(label))},
    async context(){await load();return structuredClone(all())}
  });
  const face=()=>'<span class="or-face" aria-hidden="true"></span>';
  function door(mode=''){
    return `<a href="#origins" class="or-door ${mode?'or-wide':''}">${face()}<span>${tag('The work behind Hapa')}<b>Calder Wong’s Living Résumé</b>${mode?'<span>See what Calder learned, asked for and built with AI agents.</span>':''}</span><span aria-hidden="true">↗</span></a>`
  }
  function art(){
    return '<span class="plate or-plate" role="img" aria-label="Illustration of Calder Wong holding a Hapa Card"></span>'
  }
  function caseLink(){
    return `<section class="caseStudy">${tag('A build from the journal')}<p>${e(starById.get('living-resume').example.input)}</p><p>${e(starById.get('living-resume').example.output)}</p>${href(chapter(idx.chapters.find(c=>c.name==='CardAppPrototype').order),'Read the case study ↗','jump')}</section>`
  }
  function links(n){
    if(n.id==='living-resume')return door()+`<div class="or-shortcuts">${chip(O+'/builds','Build history')}${chip(O+'/agents','For agents')}</div>`;
    let count=rows(n.id).length;
    if(!count&&n.layer!=='capability')return '';
    return `<a class="or-connection" href="${project(n.id)}"><span>${tag((count||currentActivity(n.id))?'Calder’s Living Résumé':'Project evidence')}<b>${(count||currentActivity(n.id))?'See the work behind '+e(n.name):'Sources and connections'}</b></span><span aria-hidden="true">↗</span></a>`
  }
  function principle(id){
    const a=idx.principles[id];
    if(!a)return '';
    return `<div class="or-practice">${tag('In Calder’s build journal')}<strong>${e(a.title)}</strong><p>${e(a.text)}</p><div>${a.steps.map(name=>{
      const i=idx.chapters.find(c=>c.name===name);
      return i?href(chapter(i.order),name+' ↗'):''
    }).join('')}</div></div>`
  }


  const topicURL=key=>O+'/proof?topic='+encodeURIComponent(key);
  const labelOfSkill=x=>x.label.includes(': ')?x.label.slice(x.label.indexOf(': ')+2):x.label;
  const mediaFor=label=>catalog.filter(x=>x.skills.some(v=>v.label===label));
  function proofTopic(label){
    const graph=idx.topics,link=graph.labels[label];
    if(!Object.hasOwn(graph.labels,label))throw Error('Select a published topic');
    return {source:root,topic:label,association:link,method:graph.method,
      skills:link.skills.map(i=>codex[i]),apps:link.apps.map(i=>appSkills[i]),
      builds:link.builds.map(n=>timeline[n-1]),media:mediaFor(label).map(x=>x.id)}
  }
  function subject(options){
    const names=Object.keys(idx.topics.labels);
    let key=options.get('topic')||'Local Runtime / DevOps';
    if(!names.includes(key))key=names.find(k=>idx.topics.labels[k].apps.length)||names[0];
    const graph=idx.topics.labels[key],listed=mediaFor(key);
    const sourceO=graph.apps.map(i=>({app:appSkills[i],step:idx.chapters.find(c=>c.apps.includes(i)),i}));
    const traces=sourceO.map(({app,step,i})=>{
      const sids=namesAt(T,'/entries/'+i);
      const evidence=sids.find(s=>starById.get(s)?.demoCoverage==='action');
      return {app,step,sids,evidence,i}
    });
    const selected=traces.find(x=>x.i===Number(options.get('app'))&&options.has('app'))||traces.find(r=>r.evidence)||traces[0];
    const node=selected&&starById.get(selected.evidence||selected.sids[0]);
    const proofText=graph.apps.length?'Choose a project to read the original design decision and inspect the result.':'No project carries this exact topic in the application index. Other records are still available.';
    const detail=selected?`<div class="or-focus">
      <div>${tag('Project evidence · '+selected.app.app)}
       <h2>${e(selected.step?.title||selected.app.app)}</h2>
       ${selected.step?`<p>${e(selected.step.context||timeline[selected.step.order-1].why)}</p><p class="or-bound">${e(timeline[selected.step.order-1].learned)}</p>`:''}
       <div class="or-inline">${selected.step?href(chapter(selected.step.order),'Open the build record →'):''}${node?href(project(node.id),'See project sources →'):''}</div>
      </div><aside>${selected.evidence?film(selected.evidence,true):node?linkProject(node.id):item(T,'/entries/'+selected.i,'Open application record')}</aside>
    </div>`:'';
    const examples=listed.slice(0,3).map(r=>`<li>${item(M,'/items/'+catalog.indexOf(r),short(r.title||r.id,77))}<small>${e(short(r.creator||r.category,47))}</small></li>`).join('');
    return `<div class="or-crumb">${href(O,'← Character sheet')}${href(O+'/library','Evidence library ↗')}</div>
      <div class="or-proof-header">${tag('Proof Map · exact topic connections')}<h1 tabindex="-1">Learning, practice and projects</h1>
      <p>The same topic can appear in the media Calder collected, the requests he worked through with AI and the projects he built. These links let you inspect the underlying records. A shared label alone can’t tell us what inspired a decision.</p></div>
      <div class="or-topicbar"><label><span>Choose a topic</span><select data-or-move aria-label="Choose a topic">${names.map(n=>`<option value="${topicURL(n)}"${n===key?' selected':''}>${e(n)}</option>`).join('')}</select></label>
        <button class="or-outline" data-or-save="topic" data-topic="${e(key)}">Save topic evidence ↓</button></div>
      <div class="or-proof">
        <article>${tag('Learning library')}<h2>${number(listed.length)} ${listed.length===1?'entry':'entries'}</h2>
          <p>Catalog items associated with this topic. A saved title doesn’t prove completion.</p>
          ${examples?`<ul>${examples}</ul>${href(O+'/learning?skill='+encodeURIComponent(key),'See all linked media →')}`:doc(M,'Read the catalog boundary')}
        </article>
        <article>${tag('Skill Codex')}<h2>${number(graph.skills.length)} ${graph.skills.length===1?'pattern':'patterns'}</h2>
          <p>Actions grouped from Calder’s work with AI. Open a pattern to see dates and counts.</p>
          <ul>${graph.skills.map(i=>`<li>${href(O+'/skills/'+(i+1),codex[i].action+' ↗')}<small>${number(talentModel().skills[i].exchanges)} personal · ${number(codex[i].turns)} archive turns</small></li>`).join('')}</ul>
          ${graph.skills.length?href(O+'/skills?topic='+encodeURIComponent(key),'Explore patterns →'):doc(C,'Read the skill boundary')}
        </article>
        <article>${tag('Application index')}<h2>${number(graph.apps.length)} ${graph.apps.length===1?'project':'projects'}</h2><p>${e(proofText)}</p>
         <ul>${traces.map(x=>`<li><a class="or-dot" href="${topicURL(key)}&amp;app=${x.i}"${x===selected?' aria-current="true"':''}>${e(x.app.app)}</a><small>${x.evidence?'Recorded action available':'Source record'}</small></li>`).join('')}</ul>
         ${doc(T,'Read the matching method ↗')}
        </article>
      </div>${detail}
      ${section('How to check a link')}<p>${e(idx.topics.method)}</p>
      <p>The application index reflects its publication date. A project may have other skills that this index hasn’t recorded.</p>
      <div class="or-inline">${doc(K,'Knowledge totals')}${doc(C,'All skill records')}${doc(T,'All application records')}</div>`
  }

  const theme=(s)=>chip(Object.hasOwn(idx.topics.labels,s)?topicURL(s):O+'/skills?q='+encodeURIComponent(s),s);
  const relSkills=x=>`<div class="or-tags">${x.map(theme).join('')}</div>`;
  function sourceButtons(urls){
    return (urls||[]).map(x=>`<div class="or-cite">${ext(x.url,x.label||x.url)}${x.scope?`<span>${e(x.scope)}</span>`:''}</div>`).join('')
  }
  function recordDate(x){
    return x?.updated||x?.asOf||x?.generatedAt||x?.readAt||x?.published||x?.profile?.lastUpdated||x?.sourceWindow?.asOf
  }
  const fields=s=>`<dl class="or-fields">${s.map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const claim=(x,i)=>`<article class="or-claim">${tag(heading(x.class))}<p>${e(x.statement)}</p>

    ${sourceButtons(x.sources)}${item(Q,'/claims/'+i,'Claim record ↗')}</article>`;
  const claimBy=id=>{const i=data[Q].claims.findIndex(r=>r.id===id);return i<0?'':claim(data[Q].claims[i],i)};
  function heroChart(){
    return `<div class="or-emblem">
      <svg viewBox="0 0 460 480" aria-hidden="true" fill="none"><g transform="translate(230,234)" stroke="currentColor" stroke-width=".7">
      ${[223,196,162].map(r=>`<circle r="${r}" stroke-dasharray="${r===223?'1 5':'none'}"/>`).join('')}
      ${Array.from({length:12},(_,i)=>`<ellipse rx="209" ry="128" transform="rotate(${i*15})" opacity=".44"/>`).join('')}
      ${Array.from({length:24},(_,i)=>`<g transform="rotate(${i*15})"><path d="M0 -196V-218"/><path fill="currentColor" d="M-3 -210L0 -216L3 -210L0 -204Z"/></g>`).join('')}
      </g></svg>
      <button type="button" data-or-art class="or-tarot" aria-label="Enlarge Calder’s illustrated character sheet">
      <span class="or-tarot-head">✦ &nbsp; Character sheet &nbsp; ✦</span>
      <span class="or-front"></span><span class="or-tarot-fold"><b>C. J. Wong</b><span>See all three views &nbsp; ⤢</span></span></button>
      <dialog class="or-dialog"><form method="dialog"><button aria-label="Close illustration">Close ×</button></form>
        <figure><div class="or-complete" role="img" aria-label="Calder’s illustrated operator, seen from the front, side and back"></div><figcaption>${e(idx.portrait.caption)} ${ext(packet.files[idx.portrait.path].url,'Source art')}</figcaption></figure></dialog></div>`
  }
  function home(){
    const profile=data[F],practice=profile.practice.examples;
    const shelves=distinct(practice.map(x=>x.shelf));
    return `<div class="or-hero"><div class="or-about">${tag('The work behind Hapa   /   Living Résumé')}
     <h1 tabindex="-1">Calder <i>Wong</i></h1>
     <p class="or-deck">How did a request turn into a working tool?</p>
     <p>Calder asked for separate counts of what people supplied and what AI returned. Follow that decision to see how Second Brain handles a pasted document, a question and several replies.</p>
     <div class="or-actions">${href(jumpProfile('practice-2026-05-26'),'See the decision','or-fill')}${href(O+'/skills','Browse skills →','or-outline')}</div>
     <div class="or-inline">${href(O+'/proof','Proof Map ↗')}${href(O+'/site','Original résumé (separate edition) ↗')}${href(O+'/agents','Read as an agent ↗')}</div>
     </div>${heroChart()}</div>
     <form class="or-universal" role="search" aria-label="Search Hapa">
      <label for="or-everywhere">Search the whole ecosystem</label><div><input id="or-everywhere" type="search" placeholder="Find a project, skill, interface or claim"><button class="or-outline">Search →</button></div></form>
     ${section('Reading and decisions',href(jumpProfile('reading-paths'),'Browse the books →'))}
     <p class="or-intro">Select a book to open a decision on the same subject. These pairings are a way to explore the work.</p>
     <div class="or-paths or-reading">${shelves.map(shelf=>
       `<section>${tag(shelf)}<ol>${practice.filter(x=>x.shelf===shelf).map(x=>
          `<li>${href(jumpProfile('practice-'+x.date),x.book.short)}<small>${e(x.skill)} · ${date(x.date)}</small></li>`).join('')}</ol></section>`).join('')}</div>
     <div class="or-inline">${href(O+'/builds','Design stories')}${href(O+'/projects','Project records')}${href(O+'/nodes','Mapped nodes')}${href(O+'/library','All sources')}</div>
     <details class="or-note"><summary>Where similar problems appeared in earlier jobs</summary>
     <p class="or-intro">These comparisons connect work history to design choices in Hapa.</p>
     <div class="or-paths">${idx.paths.map(([id,title,prompt,name,sid,action])=>{
       const n=starById.get(sid),r=sheet.experience.find(r=>r.id===id);
       const target=idx.chapters.find(c=>c.name===name).order;
       return `<section>${tag(title)}<h3>${e(prompt)}</h3><ol>
         <li>${href(O+'/work/'+id,r.company)}<small>${e(r.dates)}</small></li>
         <li>${href(chapter(target),idx.chapters[target-1].title)}<small>${e(timeline[target-1].when)}</small></li>
         <li>${href(project(sid),action+' ↗')}<small>${e(n.name)}</small></li></ol></section>`
     }).join('')}</div>
     </details>
     ${begin(O+'/proof','Explore the Proof Map','Choose a topic to see the catalog entries, recurring skills and projects that share it.','Learning · Practice · Evidence')}
     <details class="or-note"><summary>Earlier project notes · ${date(data[L].updated)}</summary>
     <div class="or-feed">${data[L].entries.map((r,i)=>`<section>${tag(r.title)}<h3>${e(r.skill)}</h3><p>${e(r.statement)}</p><p class="or-bound">${e(r.boundary)}</p>
         <div class="or-inline">${item(L,'/entries/'+i,'Open evidence ↗')}${namesAt(L,'/entries/'+i).map(s=>href(project(s),'Project record →')).join('')}</div></section>`).join('')}</div>
     </details>
     <details class="or-note"><summary>Sources, dates and contact</summary>
     <p>Personal skill patterns appear in Calder’s requests. The full archive also includes agent work. The directory includes work at every stage, from a local design to a released app. The map counts distinct tools and services.</p>
     <div class="or-inline">${doc(recordKey,'Counts and scope')}${doc('character-sheet.json','Character Sheet')}${doc(Y,'Historical measurements')}${doc(L,'Project notes')}${href(O+'/work','Career history')}</div>
     <p>${e(profile.identity.location)}</p>${fields(Object.entries(profile.identity.contact).map(([k,v])=>[heading(k),ext(v,v)]))}</details>
     <div class="or-inline">${starLink('living-resume')}${starLink('character-sheet')}${chip('#protocol','How Hapa works')}${chip(O+'/library?doc=claims.json','Statements and sources')}</div>`
  }

  function jumpMenu(items,index,label){
    return `<div class="or-pick" role="navigation" aria-label="${e(label)}">${items.map(([name,url],i)=>
      `<a href="${e(url)}"${index===i?' aria-current="page"':''}>${e(name)}</a>`).join('')}</div>`
  }
  function career(id,options){
    const lens=sheet.roleClusters.find(r=>r.id===options.get('lens'))||sheet.roleClusters[0];
    const work=sheet.experience;
    const one=work.find(r=>r.id===id);
    const ed=sheet.profile.education;
    const chosen=rs=>rs.filter(r=>lens.id==='all'||r.lenses.includes(lens.id));
    const blocks=(one?[one]:chosen(work)).map(r=>{
      const link=idx.profiles[r.id], q=link&&idx.chapters.find(c=>c.name===link[2]);
      const ask={amazon:'amazon-cost-savings',becu:'becu-open-banking',paramation:'trenzi-startup'}[r.id];
      return `<article class="or-job">
       <aside>${tag(r.dates)}<h2>${href(O+'/work/'+r.id,r.company)}</h2>
        <p>${e(r.title)}</p><small>${e([r.location,r.companyNote].filter(Boolean).join(' · '))}</small>
        <div>${item(P,'/experience/'+work.indexOf(r),'Original entry ↗')}</div></aside>
       <div>

        <ul class="or-bullets">${r.bullets.map(b=>`<li>${e(b)}</li>`).join('')}</ul>
        ${ask?`<details class="or-note"><summary>Source · ${r.id==='becu'?'Calder Wong, August 6, 2026':'Calder Wong’s account'}</summary>${claimBy(ask)}</details>`:''}
        ${link?`<div class="or-bridge">${tag('Related Hapa work · editorial comparison')}<h3>${e(link[0])}</h3><p>${e(link[1])}</p>
          <div class="or-inline">${href(chapter(q.order),q.title+' →')}${q.stars.map(starLink).join('')}</div></div>`:''}
       </div></article>`
    }).join('');
    return start('Calder Wong · Professional record','Work history','These are Calder’s accounts of his roles. The links to Hapa compare design problems across projects.')+
     jumpMenu([['All positions',O+'/work'],...work.map(x=>[x.company,O+'/work/'+x.id])],one?work.indexOf(one)+1:0,'Employers')+
     (one?'':`<p>${e(sheet.profile.earlyWork)}</p><details class="or-note or-lenses"${lens.id!=='all'?' open':''}><summary>Work by topic · ${e(lens.label)}</summary>
      ${jumpMenu(sheet.roleClusters.map(r=>[r.label,O+'/work?lens='+r.id]),sheet.roleClusters.indexOf(lens),'Professional interests')}
      <h3>${e(lens.headline)}</h3><p>${e(lens.summary)}</p><p>${e(lens.examples)}</p>
      ${fields([['Topics',e(lens.keywords.join(' · '))],['Related skills',chosen(sheet.skills).map(r=>item(P,'/skills/'+sheet.skills.indexOf(r),r.family)).join(' · ')],['Portfolio',chosen(sheet.portfolio).map(r=>item(P,'/portfolio/'+sheet.portfolio.indexOf(r),r.name)).join(' · ')]])}</details>`)+
     (blocks||'<p>No positions carry that role label in this version. Open All positions for the full record.</p>')+
     (one?`<div class="or-inline">${href(O+'/work','← All positions')}${href(O+'/projects','Explore his projects →')}</div>`:
      `<div class="or-pair"><section>${tag('Education')}<h3>${e(ed.school)}</h3><p>${e(ed.degree)} · ${e(ed.year)}</p>${item(P,'/profile/education','Education record')}</section>
      <section>${tag('Recognition')}<ul class="or-bullets">${sheet.profile.recognition.map(x=>`<li>${e(x)}</li>`).join('')}</ul>${item(P,'/profile/recognition','Recognition record')}</section></div>`)+
      `<div class="or-inline">${doc('opportunity-lenses.json','Additional perspectives')}${doc('briefing-packets.json','Briefings')}${doc(Q,'All claims')}</div>`
  }
  function lesson(x){
    const c=idx.chapters[x.order-1];
    return (c?.context?`<p class="or-ground">${e(c.context)}</p>`:'')+tag('From the architecture timeline')+fields([['Why build it?',e(x.why)],['What did the work reveal?',e(x.learned)],['What can others reuse?',e(x.reusable)],['What remains open?',e(x.improve)]])
  }
  function association(i){
    const r=appSkills[i];

    return `<article class="or-linkage">${tag('How this work was indexed · '+(talentModel().activity?.through||data[T].updated))}<h3>${e(r.app)}</h3>
     <p>${number(r.requests)} ${r.requests===1?'request mentions':'requests mention'} this project. ${number(r.replyOnly)} ${r.replyOnly===1?'exchange names':'exchanges name'} it only in replies.${r.titleOnly?' '+number(r.titleOnly)+' more match a conversation title.':''}</p>
     ${r.minedSkills.length?`<p>Open a topic to explore the skills, media and projects that share it.</p>${relSkills(r.minedSkills.map(k=>labelOfSkill({label:k})))}`:''}
     <div class="or-inline">${talentModel().work.find(p=>p.key===r.projectKey)?.star?href(O+'/tree?node='+talentModel().work.find(p=>p.key===r.projectKey).star,'See skills & work →'):''}${item(T,'/entries/'+i,'Aliases and source coverage ↗')}${item(T,'/method','Counting method ↗')}</div></article>`
  }
  function film(sid,play=false){
    const node=starById.get(sid), key=filmKey(node), clip=deckData[key];
    if(!key||!clip)return '';
    const visual=play?picture(key,clip.description):`<img loading="lazy" alt="" src="${posterURL(key)}">`;
    return `<figure class="or-demo ${play?'pr-live':''}"><button type="button" class="or-screen" data-show="${e(key)}" data-for="${e(sid)}" aria-label="Watch ${e(node.name)}">
       ${visual}<span aria-hidden="true">▶ &nbsp; ${node.demoCoverage==='action'?'Watch demo':'View recording'}</span></button>
       <figcaption>${tag(node.name+' · '+(node.demoCoverage==='action'?'Recorded action':'Visual reference'))}<p>${e(clip.description||clip.name)}</p></figcaption></figure>`
  }
  function linkProject(sid){
    const n=starById.get(sid);
    return `<div class="or-mini">${tag(n.staged?'Directory inventory':n.layer==='role'?'Map annotation':'On the star map')}
     <h3>${href(project(sid),n.name+' ↗')}</h3><p>${e(n.summary)}</p><div class="or-inline">${href(project(sid),'Project evidence →')}${starLink(sid)}</div></div>`
  }
  const routeList=x=>`<div class="or-inline">${x.map(key=>doc(key)).join('')}</div>`;
  function builds(token){
    const activeStep=idx.chapters.find(x=>String(x.order)===token);
    const header=start('Calder’s build journal','How Hapa took shape','Each entry records the problem, what the work taught Calder, what another project can reuse and what still needs work. The order comes from the résumé. Some dates were reconstructed.',doc(A,'Source timeline ↗'));
    const index=(n,i)=>`<a href="${chapter(n.order)}"${n===activeStep?' aria-current="page"':''}>
      <span class="or-order">${String(n.order).padStart(2,'0')}</span>
      <span><small>${e(timeline[i].when)}</small><b>${e(n.title)}</b><span>${e(n.name)}</span></span>
      <i aria-hidden="true">↗</i></a>`;
    if(!activeStep)return header+
      `<div class="or-inline">${chip(chapter(1),'Start with the first build →')}${chip(O+'/projects','Browse all projects')}${chip(path(J),'Historical registry')}</div>
       <div class="or-sequence">${idx.chapters.map(index).join('')}</div>`;
    const c=activeStep,x=timeline[c.order-1],i=c.order-1,first=c.stars.find(id=>filmKey(starById.get(id)));
    const related=Object.entries(idx.profiles).filter(([,a])=>a[2]===x.name);
    const protocols=Object.entries(idx.principles).filter(([,a])=>a.steps.includes(x.name));
    return `<div class="or-crumb">${href(O+'/builds','← All builds')}<span>${number(c.order)} / ${figure('builds')}</span>
        <select aria-label="Jump to build" data-or-move>${idx.chapters.map(n=>`<option value="${chapter(n.order)}"${n===c?' selected':''}>${n.order} · ${e(n.name)}</option>`).join('')}</select></div>
     <div class="or-build">
      <div>${tag(x.when+'   /   '+x.claimClass)}<h1 tabindex="-1">${e(c.title)}</h1><p class="or-deck">${e(x.name)}</p>
       ${lesson(x)}${sourceButtons(x.sourceLinks)}
       <div class="or-inline">${item(A,'/entries/'+i,'Source entry ↗')}${c.links.map(key=>doc(key)).join('')}</div>
       ${related.map(([id,link])=>`<aside class="or-bridge">${tag('Career comparison · '+sheet.experience.find(b=>b.id===id).company)}<h3>${e(link[0])}</h3><p>${e(link[1])}</p>${href(O+'/work/'+id,'See the career record →')}</aside>`).join('')}
       ${protocols.map(([id,a])=>`<aside class="or-bridge">${tag('Related Hapa principle')}<h3>${e(a.title)}</h3><p>${e(a.text)}</p>${href(id==='cards'?'#cards':'#protocol/'+id,'Read the principle →')}</aside>`).join('')}
      </div><aside>${first?film(first,true):''}${c.stars.map(linkProject).join('')}
       ${c.apps.map(association).join('')}</aside></div>
     <div class="or-next">${i?href(chapter(i),'← '+idx.chapters[i-1].title):href(O+'/builds','All builds')}${c.order<timeline.length?href(chapter(c.order+1),idx.chapters[c.order].title+' →'):href(O+'/projects','Explore all projects →')}</div>`
  }
  function projectPage(sid){
    const p=proof(sid),n=p.star,records=rows(sid),entry=projectFor(sid),
      same=records.filter(r=>r.document===P||(!currentActivity(sid)&&r.document===G)),
      builds=records.filter(r=>r.document===A),recent=records.filter(r=>r.document===L),ties=records.filter(r=>r.document===T);
    const summary=builds.map(r=>{
      const i=numAt(r),c=idx.chapters[i],v=timeline[i];
      return `<article class="or-event">${tag(v.when+' / '+v.claimClass)}<h2>${href(chapter(c.order),c.title+' ↗')}</h2>
        ${lesson(v)}${sourceButtons(v.sourceLinks)}${routeList(c.links)}
        <div class="or-inline">${href(chapter(c.order),'Open build and design context →')}${item(A,r.pointer,'Timeline source')}</div></article>`
    }).join('');
    const other=p.connections.map(edge=>{
      const id=edge.source===sid?edge.target:edge.source;
      return `<li>${href(project(id),(edge.source===sid?'→ ':'← ')+starById.get(id).name)}<p>${e(edge.what)}</p><small>${e(heading(edge.status))} · ${e(edge.reference)}</small></li>`
    }).join('');
    return `<div class="or-crumb">${href(O+'/projects','← All projects')}${starLink(sid)}</div>
      <div class="or-build"><div>${tag(n.staged?'Map inventory':n.layer==='role'?'Role annotation':'From the star map')}<h1 tabindex="-1">${e(n.name)}</h1>
        <p class="or-deck">${e(n.summary)}</p>

        <div class="or-inline">${n.demo?ext(n.demo,'Open demo'):''}${n.repoLink?ext(n.repoLink,(n.visibility==='private'?'Private ':'')+'GitHub repository'):''}${starLink(sid)}</div>
        ${entry&&!currentActivity(sid)?href(jumpProfile('record-'+entry.projectKey),'Open this project’s history ↗','or-outline'):''}
        ${recordView(sid)}
        ${summary}
        ${recent.map(r=>{const x=refAt(r);return `<article class="or-event">${tag('Recent work · '+data[L].updated)}<h3>${e(x.skill)}</h3><p>${e(x.statement)}</p><p class="or-bound">${e(x.boundary)}</p>${sourceButtons(x.links)}${item(L,r.pointer,'Read the entry ↗')}</article>`}).join('')}
        ${same.map(r=>{const x=refAt(r);return `<div class="or-mini">${tag(r.basis+' · '+recordDate(data[r.document]))}<h3>${e(x.name)}</h3><p>${e(x.desc)}</p>
         <p class="or-bound">${e(x.stage)}</p>${x.proof && r.document!==G?`<p>${e(x.proof)}</p>`:''}${item(r.document,r.pointer,'View portfolio entry ↗')}</div>`}).join('')}
        ${!n.staged&&!summary?`<div class="or-mini">${tag('Map description')}<h3>${e(n.question)}</h3><p>${e(n.why)}</p><p>${e(n.example.input)} ${e(n.example.output)}</p></div>`:''}
       </div><aside>${film(sid,true)}${ties.filter(r=>!currentActivity(sid)||refAt(r).projectKey!==entry?.projectKey).map(r=>association(numAt(r))).join('')}
       ${other?`<div class="or-mini">${tag('Related work · map connections')}<ul class="or-related">${other}</ul>${href(n.href,'See connection evidence ↗')}</div>`:''}
       ${field.redirects[sid]?linkProject(field.redirects[sid]):''}
       <div class="or-mini">${tag('Source trail')}<p>Map · ${date(field.asOf)}<br>Original résumé · ${date(root.committed)}</p>
        ${records.map(r=>`<p>${item(r.document,r.pointer,pretty(r.document))}<small>${e(r.basis)}</small></p>`).join('')}
        ${atlasPaths.item(starById.get(sid))}<button data-or-save="star" data-sid="${e(sid)}" class="or-outline">Save this project as JSON ↓</button></div>
      </aside></div>`
  }

  // One list controller per reading surface. Keep the query and position in the link.
  let listing=null, searchJob=0;
  function grid(options,config){
    listing={pageSize:12,facets:[],...config,opts:options};
    const q=options.get('q')||'';
    return `<div class="or-browser"><div class="or-controls">
      <label><span>${e(config.label||'Search')}</span><input id="or-query" autocomplete="off" type="search" placeholder="${e(config.hint)}" value="${e(q)}"></label>
      ${listing.facets.map(([k,label,choices])=>`<label><span>${e(label)}</span><select data-or-filter="${e(k)}"><option value="">${e(config.allLabels?.[k]||'All')}</option>${choices.map(value=>{
        const [v,text]=Array.isArray(value)?value:[value,value];
        return `<option value="${e(v)}"${options.get(k)===v?' selected':''}>${e(text)}</option>`
      }).join('')}</select></label>`).join('')}
      <button class="or-reset" type="button" data-or-clear>Clear</button></div>
     <div class="or-status" role="status"></div><div class="or-results"></div><div class="or-pages"></div></div>`
  }
  function refresh(update=false,toTop=false){
    const b=app.querySelector('.or-browser');
    if(!b||!listing)return;
    const {items,facets,match,render,pageSize,opts,search}=listing;
    const text=b.querySelector('input').value,words=parts(text);
    if(listing.population==='projects')atlasDirectory.update(app,'tools',text);
    const filters={};
    for(const [k] of facets)filters[k]=b.querySelector('[data-or-filter="'+k+'"]').value;
    let indexes=[];
    for(let i=0;i<items.length;i++){
      const x=items[i];
      if(match&&!match(x,filters,i))continue;
      if(words.length&&!eq(search?search(x,i):JSON.stringify(x),words))continue;
      indexes.push(i)
    }
    const total=indexes.length,count=Math.max(1,Math.ceil(total/pageSize));
    const page=Math.max(1,Math.min(count,parseInt(opts.get('page')||'1',10)||1));
    const lo=(page-1)*pageSize, hi=Math.min(lo+pageSize,total);
    const state={q:text,...filters,page:page>1?String(page):''};
    for(const [k,v] of Object.entries(state))v?opts.set(k,v):opts.delete(k);
    if(update){
      const url=location.hash.split('?')[0]+(opts.toString()?'?'+opts:'');
      try{history.replaceState(history.state,'',url);entryPage=url}catch{}
    }
    b.querySelector('.or-status').textContent=total?number(lo+1)+'–'+number(hi)+' of '+number(total)+' '+listing.unit:'No matching records. Try a different term or clear the filters.';
    b.querySelector('.or-results').innerHTML=indexes.slice(lo,hi).map(i=>render(items[i],i)).join('');
    atlasJournal.mark(b);
    b.querySelector('.or-pages').innerHTML=count<=1?'':`<button type="button" data-or-page="${page-1}" ${page<=1?'disabled':''}>← Previous</button>
      <label>Page <input type="number" aria-label="Page number" min="1" max="${count}" value="${page}"> of ${number(count)}</label>
      <button type="button" data-or-page="${page+1}" ${page===count?'disabled':''}>Next →</button>`;
    if(toTop){b.scrollIntoView({block:'start'});b.querySelector('input').focus({preventScroll:true})}
  }
  function bindGrid(){
    const b=app.querySelector('.or-browser');
    if(!b||!listing)return;
    const go=n=>{clearTimeout(searchJob);listing.opts.set('page',n);refresh(true,true)};
    const changed=()=>{listing.opts.delete('page');refresh(true)};
    b.addEventListener('input',event=>{
      if(event.target.id!=='or-query')return;
      if(listing.population==='projects')atlasDirectory.update(app,'tools',event.target.value);
      clearTimeout(searchJob);searchJob=setTimeout(changed,listing.items.length>500?155:55)
    });
    b.addEventListener('change',event=>{
      if(event.target.matches('select'))changed();
      if(event.target.matches('input[type=number]'))go(event.target.value);
    });
    b.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.type==='number')go(event.target.value)});
    b.addEventListener('click',event=>{
      const el=event.target.closest('button');if(!el)return;
      if(el.dataset.orPage)go(el.dataset.orPage);
      if(el.hasAttribute('data-or-clear')){
        for(const ctrl of b.querySelectorAll('input,select'))ctrl.value='';
        changed();b.querySelector('input').focus()
      }
    });
    refresh()
  }
  const distinct=a=>[...new Set(a.filter(Boolean))].sort((x,y)=>x.localeCompare(y));
  function projects(options,data){
    const coverage=data[G].coverage, scope=coverage.byScope;
    const access={public:'Public source',private:'Private source',local:'Local project'};
    const traces=new Map(data[T].entries.map(x=>[x.projectKey,x]));
    const counts={...coverage.byAccess};
    const host=starById.get('ecosystem-flowcraft');
    const all=data[G].projects.map((p,i)=>{
      const sid=mappedProject(i),n=starById.get(sid),trace=traces.get(p.projectKey);
      const isAtlas=String(p.repoId)==='1477367327' && String(host?.githubId)===String(p.repoId);
      // Only our own published edition supersedes the résumé snapshot's access label.
      // Do not modify the imported project, its evidence, or any other owner's access.
      if(atlasDirectory.history(p).access==='public' && p.access==='private'){
        p={...p,access:'public'};
        counts.private--;counts.public++
      }
      return {p,sid,n,trace,route:isAtlas?project(host.id):sid?project(sid):jumpProfile('record-'+p.projectKey)}
    }).sort((x,y)=>y.trace.requests-x.trace.requests||x.p.name.localeCompare(y.p.name));
    return start('Living résumé · '+number(all.length)+' projects','Project history',
      'Trace '+number(scope.hapa)+' Hapa projects and '+number(scope.other)+' others, including experiments and earlier versions beyond the '+number(field.nodes.length)+' tools on the map.',
      atlasDirectory.bridge('tools'))+
      `<details class="hd-more"><summary>Other ways to explore the record</summary><div class="or-inline">${href(O+'/nodes','Activity by node →')}${href(jumpProfile('directory'),'One-page index ↗')}${href(jumpProfile('builds'),'Search history and skills →')}${doc(G,'Directory data')}${doc(J,'Historical registry')}</div></details>`+
      grid(options,{population:'projects',label:'Find a project',hint:'Name, purpose or skill',items:all,unit:'projects',
        facets:[['access','Source',Object.entries(access).map(([v,label])=>[v,label+' · '+number(counts[v])])],
          ['group','Work',[['hapa','Hapa'],['connected','On the map'],['node','Mapped node'],['build','Design story'],['film','Action demo'],['other','Other work']]],
          ['area','Chakra',field.centers.map(c=>[String(c.id),c.name])]],
        match:({p,n,sid},v)=>(!v.area||field.centers.some(c=>String(c.id)===v.area&&c.name===p.area))&&
          (!v.access||v.access===p.access)&&(!v.group||({hapa:p.scope==='hapa',node:n?.layer==='capability',
          connected:!!sid,build:p.chapters.length,film:n?.demoCoverage==='action',other:p.scope==='other'})[v.group]),
        search:({p,n,trace})=>[p.projectKey,p.id,p.name,p.desc,p.basis,p.area,p.type,p.classification,p.scope,n?.name,n?.id,
            ...trace.aliases,...trace.minedSkills,...p.chapters.map(k=>idx.chapters[k-1]?.title)].join(' ').replaceAll('’',"'"),
        render:({p,route,n})=>begin(route,p.name,p.desc,
          [p.area==='Other'?'':p.area,p.classification,atlasDirectory.history(p).label,n?.demoCoverage==='action'?'Action demo':''].filter(Boolean).join(' · '),
          ' data-history="'+e(p.projectKey)+'" data-access="'+e(p.access)+'"')})
  }
  function activityRecords(token,options,tree){
    const role=token&&['q','d','r'].includes(options.get('role'))?options.get('role'):'all';
    const tail=role==='all'?'':'&role='+role;
    if(tail)tree=atlasTalents.filterTree(tree,role);
    const a=tree.activity, parts=tree.subjects;
    const subject=x=>parts.find(s=>s.id===x.subject);
    const actions=Object.keys(a.actions);
    const title=word=>word[0].toUpperCase()+word.slice(1);
    const human=x=>number(x.inputs)+' human '+(x.inputs===1?'input':'inputs');
    const roleText=d=>Object.entries(d.roles).map(([k,n])=>number(n)+' '+a.roles[k]).join('  ·  ');
    const specific=token&&(tree.skills.find(s=>s.id===token)||(/^\d+$/.test(token)&&tree.skills[Number(token)-1]?.pointer&&tree.skills[Number(token)-1]));
    if(specific){
      const x=specific,t=subject(x),d=x.evidence,b=a.actions[x.action];
      const old=x.pointer?item(C,x.pointer,'Original archive record ↗'):'';
      const all=href(O+'/tree?activity='+x.action+tail,'All '+title(x.action)+' · '+number(tail?b.roles[role]:b.inputs)+' ↗','or-outline');
      const trail=`<div class="or-crumb">${href(O+'/skills','← Skill index')}${old}</div>`;
      if(!d)return trail+start('Archive  /  '+x.chakra,x.name,
        'This pairing appears in the earlier archive. The current reading has no human input tagged with both this action and subject. Explore the action across subjects or open the earlier record.',all);
      const evidence=tree.work.filter(w=>w.leading.some(s=>s.id===x.id)).map(w=>({
        w,n:w.leading.find(s=>s.id===x.id).requests
      })).sort((l,r)=>r.n-l.n||l.w.name.localeCompare(r.w.name,'en'));
      const ranks=Object.entries(d.kinds).sort((l,r)=>r[1]-l[1]);
      const when=value=>value?date(value):'Undated';
      return trail+start(x.chakra+'  /  '+a.through,x.name,t.purpose,all)+
        `<div class="or-build"><div>
        ${tail?`<p><b>${number(d.roles[role])} ${a.roles[role]} inputs</b> · Project links use this role. Dates and totals below cover all roles.</p>`:''}<p>${human(d)} on this subject, out of ${number(b.inputs)} for ${e(title(x.action))} across all subjects. ${number(d.conversations)} ${d.conversations===1?'conversation':'conversations'}.</p>
        ${fields([['Asked for help',number(d.roles.q)],['Demonstrated in the input',number(d.roles.d)],['Reported by Calder',number(d.roles.r)],
          ['First dated input',when(d.first)],['Latest dated input',when(d.last)],['Undated inputs',number(d.undated)]])}
        <div class="or-inline">${href(x.inspect,'Open in skill tree →','or-fill')}
        ${href(O+'/skills?topic='+encodeURIComponent(t.topic),'More on this subject →')}
        ${t.reading?href(O+'/learning?skill='+encodeURIComponent(t.topic),'Related reading →'):''}</div>
        <h2>What the inputs involved</h2>
        ${fields(ranks.map(([code,n])=>[a.codes[code][1],number(n)]))}
        <h2>Connections to the record</h2>
        <p>The two passes read each input from different angles. One uses the human messages. The second also considers the available replies, earlier readings and conversation context.</p>
        ${fields([['Activity found by both passes',number(d.bothReads)],['With earlier analysis',number(d.readings)],['With a linked reply',number(d.paired)],['With a Turn Card',number(d.cards)]])}
        <p>These counts can overlap. A request shows what Calder asked for. A demonstration shows an action in his own words. A report describes work he says he did.</p>
        <details class="or-note"><summary>For agents</summary>
          <p>Activity key <code>${e(x.id)}</code> · aggregate record <code>Skill-Activity.json#${e(x.path)}</code>.</p>
          <p>With access to the owner’s Turn finder, combine activity <code>${e(x.action)}</code> and subject <code>${e(x.subject)}</code>. Use the resulting IDs to retrieve the original exchange. This page contains counts only.</p>
        </details></div>
        <aside class="or-mini">${tag('Project mentions  /  '+(tail?a.roles[role]+' · ':'')+number(evidence.length))}
        <p>Each count is a human input that names the project and contains this activity on this subject.</p>
        ${evidence.length?evidence.map(({w,n})=>begin(O+'/tree?'+(w.star?'node='+w.star:'project='+w.key)+tail,w.name,'',number(n)+(n===1?' input':' inputs'))).join(''):
          tail?'<p>No matches for this role in the available project links.</p>':'<p>No project was named on the same input. Explore the other subjects linked to this activity.</p>'}
        </aside></div>`
    }
    const topic=options.get('topic');
    const topics=parts.filter(s=>s.personal).map(s=>s.topic).sort();
    if(topic&&!topics.includes(topic)){options.delete('topic');options.set('q',topic)}
    const list=tree.skills.filter(x=>x.evidence).sort((l,r)=>r.inputs-l.inputs||l.name.localeCompare(r.name,'en'));
    return start('Skill index · '+a.through,'Activity by subject',
      number(tree.totals.personal)+' combinations of activity and subject appear in '+number(a.measurements.textInputs)+' human inputs. Narrow the list by what Calder asked for, demonstrated or reported.',
      href(O+'/tree?activity=research','Compare activities →','or-outline'))+
      `<div class="or-inline">${href(O+'/tree','Open the skill tree →')}${href(jumpProfile('practice'),'Decisions and reading →')}${doc(C,'Original archive')}</div>`+
      grid(options,{items:list,hint:'Search subjects and activities',unit:'skills',
        facets:[['role','Role',[['q','Asked'],['d','Demonstrated'],['r','Reported']]],['area','Chakra',tree.areas.map(t=>t.name)],
          ['action','Activity',actions.map(k=>[k,title(k)])],['topic','Subject',topics]],
        search:x=>[x.name,x.label,x.id,subject(x).topic,x.chakra,...Object.keys(x.evidence.kinds).map(k=>a.codes[k][1])].join(' '),
        match:(x,v)=>(!v.role||x.evidence.roles[v.role])&&(!v.topic||subject(x).topic===v.topic)&&(!v.area||x.chakra===v.area)&&(!v.action||x.action===v.action),
        render:x=>begin(x.route,x.name,roleText(x.evidence),x.chakra+' · '+human(x))})
  }
  function skills(token,options){
    const current=talentModel();
    if(current.activity)return activityRecords(token,options,current);
    const n=Number(token)-1,x=codex[n];
    if(x){
      const label=labelOfSkill(x);
      const apps=appSkills.map((a,i)=>[a,i]).filter(([a])=>a.minedSkills.some(v=>labelOfSkill({label:v})===label));
      return `<div class="or-crumb">${href(O+'/skills','← Skill Codex')}${item(C,'/skills/'+n,'Original record ↗')}</div>
        <div class="or-build"><div>${tag(x.family+' · '+x.action)}<h1 tabindex="-1">${e(x.label)}</h1>
         ${fields([['Personal turns',number(x.personal)],['Conversations',number(x.personalThreads)],['First dated request',date(x.firstPersonal)],['Last dated request',date(x.lastPersonal)],['Archive turns',number(x.turns)],['Archive examples',number(x.examples)]])}
         ${data[F].practice.examples.filter(c=>c.pattern===x.label).map(c=>begin(jumpProfile('practice-'+c.date),c.title,c.book.short,'Decision · '+c.date)).join('')}
         <details class="or-note"><summary>Archive context</summary><p>${e(x.evidenceStory)}</p><p>${e(x.evidenceClass)}</p></details>
         <div class="or-inline">${x.personal?href(O+'/tree?skill='+talentModel().skills[n].id,'Open in skill tree →','or-fill'):''}${href(topicURL(label),'See all related records →')}${href(O+'/skills?topic='+encodeURIComponent(label),'Related actions →')}</div></div>
         <aside class="or-mini">${tag('Related project topics')}<p>The application index uses the topic “${e(label)}”. A topic link can cover several actions. It cannot establish that this particular action produced a result.</p>
          ${apps.length?apps.map(([r,i])=>{
             const step=idx.chapters.find(a=>a.apps.includes(i));
             return begin(step?chapter(step.order):path(T,'/entries/'+i),r.app,'',step?'Build record':'Application entry')
          }).join(''):'<p>No exact topic in the application index for this edition.</p>'}${doc(T,'How projects were associated')}</aside></div>`
    }
    const topic=options.get('topic');
    const topics=distinct(codex.map(labelOfSkill));
    if(topic&&!topics.includes(topic)){options.delete('topic');options.set('q',topic)}
    const totals=data[recordKey].skills;
    return start('Skill index · '+data[recordKey].asOf,'What Calder practiced',
      number(totals.personal)+' patterns appear in his own exchanges. '+number(totals.crossConversation)+' span more than one conversation. Open a pattern for dates and project links.',href(jumpProfile('practice'),'See decisions and reading →','or-outline'))+
      `<details class="or-note"><summary>Earlier Character Sheet rankings</summary>
       <p>${e(sheet.profile.truthBoundary.derived)}</p><div class="or-family">${sheet.skills.map((s,i)=>begin(path(P,'/skills/'+i),s.family,s.desc,s.rank+' · '+s.top)).join('')}</div>${doc(Q,'Read the claim rules')}</details>
       <div class="or-inline">${href(O+'/proof','Explore the Proof Map →')}${doc(T,'Project associations')}${doc(Y,'How the work was measured')}${doc('sharpening-loop.json','How skills are refined')}</div>`+
       grid(options,{items:codex,hint:'Search skills and topics',unit:'skill patterns',allLabels:{scope:'Calder’s turns'},
        facets:[['scope','Coverage',[['multi','Multiple conversations'],['archive','Full archive · '+number(totals.archive)]]],['topic','Topic',topics],['action','Action',distinct(codex.map(x=>x.action))],['family','Family',distinct(codex.map(x=>x.family))]],
        match:(s,v)=>(v.scope==='archive'||(v.scope==='multi'?s.personalThreads>1:s.personal>0))&&(!v.family||s.family===v.family)&&(!v.action||s.action===v.action)&&(!v.topic||labelOfSkill(s)===v.topic),
        render:(x,i)=>begin(O+'/skills/'+(i+1),x.label,number(x.personal)+' personal turns  ·  '+number(x.personalThreads)+' conversations',x.family+' · '+(x.lastPersonal?date(x.lastPersonal):'Archive only'))})
  }
  function learning(options,k,s){
    const catalog=s.items,skills=distinct(catalog.flatMap(x=>(x.skills||[]).map(v=>v.label)));
    if(options.get('skill')&&!skills.includes(options.get('skill'))){
      options.set('q',options.get('skill'));options.delete('skill')
    }
    const live=metricValue||{...offlineDaily,snapshot:true}, y=live.youtube;
    return start('Learning library · '+date(recordDate(s)),'Reading and media',
      'Search the August catalog, which includes saved titles. The activity history measures reading, listening and viewing separately.',href(jumpProfile('reading-paths'),'Books and decisions →','or-outline'))+
      `<div class="or-inline">${href(jumpProfile('contribution/learning'),'Activity by source and date')}${doc(K,'Learning data')}</div>
       <section class="or-note" aria-label="YouTube coverage">
        <h2>YouTube watch history</h2>
        <p><strong>${number(y.watched)}</strong> unique videos watched. <strong>${number(y.transcribed)}</strong> have transcript text in Second Brain.</p>
        <p>${number(y.watchEvents)} watch events including re-watches · ${number(y.transcriptWords)} transcript words, not words consumed.</p>
        <p>${live.snapshot?'Pinned edition':Date.now()-Date.parse(live.asOf)>2*86400000?'Last successful sync (stale)':'Aggregate synced'}: ${date(live.asOf)} UTC · Watch history imported through ${date(y.historyImportedThrough)}.</p>
       </section>
       <details class="or-note"><summary>How the library was measured · ${number(k.totals.uniqueItems)} distinct titles in the activity history</summary>
        <p>${e(k.wordCountMethod)}</p>
        ${fields(k.catalogEdition.media.map(m=>[m.label,number(m.items)+' August catalog entries · '+number(m.words)+' modeled words<br>'+e(m.note||'')]))}
        ${item(K,'/totals','Measured and modeled totals')} ${doc(M,'Complete catalog')}</details>
       <details class="or-note"><summary>Topics and associated skills</summary><p>${e(k.skillLinkMethod)} Topic counts can overlap. A topic total in the dashboard can differ from the catalog’s primary-topic filter.</p>
         ${fields(k.topics.map(x=>[x.label,number(x.items)+' topic associations'+relSkills(x.skills.map(s=>s.label))]))}</details>`+
      grid(options,{items:catalog,unit:'catalog entries',label:'Search the catalog',hint:'Title, creator, topic or ID',facets:[
        ['kind','Source',distinct(catalog.map(x=>x.category)).map(x=>[x,heading(x)])],
        ['topic','Topic',distinct(catalog.map(x=>x.topic))],['skill','Associated skill',skills]],
        match:(x,v)=>(!v.kind||x.category===v.kind)&&(!v.topic||x.topic===v.topic)&&(!v.skill||x.skills?.some(k=>k.label===v.skill)),
        search:x=>[x.title,x.creator,x.id,x.topic,x.source,x.category,...(x.skills||[]).map(s=>s.label)].join(' '),
        render:(x,i)=>begin(path(M,'/items/'+i),x.title||x.id,x.creator||x.source,[heading(x.category),x.topic].filter(Boolean).join(' · '))})
  }

  const titles={
    'ecosystem.json':'Star map and directory','atlas-data':'Interfaces and flowcharts','hapa-primer':'Hapa Protocol',
    [F]:'Current profile',[P]:'Character sheet, career and portfolio',[Q]:'Statements and sources',
    [T]:'Application and skill associations',[M]:'Public media catalog',[C]:'Skill Codex',[K]:'Knowledge dashboard',
    [A]:'Architecture timeline',[L]:'Recent work',[G]:'Project history',[J]:'Historical node records',
    [Y]:'Productivity measurements','index.html':'Living Résumé · site text',
    'journal-hapa-verseus.json':'Versus build journal','journal-cardapp-prototype.json':'CardApp build journal',
    'case-studies/cardapp-prototype/index.html':'CardApp · full case study','llms.txt':'Guide for language models',
    'index.html#application/ld+json':'Structured page metadata','index.html#mcp-resource-catalog':'MCP resource catalog',
    'index.html#a2a-agent-card-template':'A2A agent card template','index.html#llms-txt':'Embedded guide for agents',
    'index.html#discovery-data':'Embedded discovery index','hapa-explainer.md':'How Hapa works',
    'hapa-ecosystem-architect-projection.json':'Project design accounts','hapa-ecosystem-inventory.json':'Earlier ecosystem inventory',
    'hapa-node-map.json':'The résumé’s node map','hapa-node.json':'Living Résumé manifest',
    'living-resume-update-loop.json':'How the résumé is updated'
  };
  const pretty=k=>titles[k]||heading(k.replace(/\.(json|md)$/i,'').split('/').at(-1));
  const category=k=>[P,F,Q,'character-sheet.json','opportunity-lenses.json','briefing-packets.json'].includes(k)?'Professional record':
    [M,K,C,T,Y,'sharpening-loop.json'].includes(k)?'Learning and skills':
    [G,A,L,J,'build-journal.json'].includes(k)||/^(journal|case-|hapa-ecosystem|hapa-node-map)/.test(k)?'Projects and builds':
    k.includes('#')||/^(agent-|retrieval-|llms|living-resume-|robots|sitemap)/.test(k)?'Agent discovery':'Site and documentation';
  const labelOf=x=>typeof x==='string'?short(x,90):x?.name||x?.title||x?.label||x?.company||x?.app||x?.statement||x?.id||x?.family||'Record';
  const fieldLabel=key=>key==='id'?'ID':heading(key);
  function scalar(x){
    if(x==null)return '<span class="or-null">No value in the source</span>';
    if(typeof x==='boolean')return x?'Yes':'No';
    if(typeof x==='number')return e(String(x));
    if(typeof x==='string'&&/^https?:\/\/\S+$/.test(x))return ext(x,x);
    return `<span class="or-value">${e(String(x))}</span>`
  }
  function tree(x,key,ptr='',depth=0){
    if(!x||typeof x!=='object')return scalar(x);
    if(Array.isArray(x)){
      if(x.length>12||depth>2&&x.length>1)return chip(path(key,ptr),number(x.length)+' records →');
      if(!x.length)return '<span class="or-null">Empty list</span>';
      return `<ol class="or-array">${x.map((v,i)=>`<li>${typeof v==='object'&&v!==null?`<details><summary>${e(labelOf(v))}</summary>${tree(v,key,ptr+'/'+i,depth+1)}${item(key,ptr+'/'+i,'Direct link ↗')}</details>`:scalar(v)}</li>`).join('')}</ol>`
    }
    if(depth>3)return href(path(key,ptr),'Open fields ↗');
    if(!Object.keys(x).length)return '<span class="or-null">Empty record</span>';
    return fields(Object.entries(x).map(([k,v])=>[fieldLabel(k),tree(v,key,ptr+'/'+pointer(k),depth+1)]))
  }
  function excerpt(x,words){
    const s=(typeof x==='string'?x:JSON.stringify(x)).replace(/[{}\[\]"]/g,' ').replace(/\s+/g,' ').trim();
    let i=words.length?strip(s).indexOf(words[0]):-1;
    return i>70?'…'+short(s.slice(i-44),204):short(s,204)
  }
  let libraryIndex;
  function catalogIndex(){
    if(libraryIndex)return libraryIndex;
    const rows=[];
    const meta=JSON.parse(document.getElementById('atlas-data').textContent),primer=JSON.parse(document.getElementById('hapa-primer').textContent);
    const add=(key,ptr,group,title,url,value)=>rows.push({key,ptr,group,title,url,value});
    for(const [k,g] of [['nodes','Current nodes'],['annotations','Roles'],['inventory','Directory inventory']])field[k].forEach((n,i)=>add('ecosystem.json','/'+k+'/'+i,g,n.name,n.href,n));
    primer.chapters.forEach((x,i)=>add('hapa-primer','/chapters/'+i,'Principles',x.title,x.route,x));
    meta.contracts.forEach((x,i)=>add('atlas-data','/contracts/'+i,'Interfaces',x.title,'#io/'+x.id,x));
    meta.charts.forEach((x,i)=>add('atlas-data','/charts/'+i,'Flowcharts',x.d.title,'#flow/'+x.i+'/0',x.d));
    field.edges.forEach((x,i)=>add('ecosystem.json','/edges/'+i,'Map connections',x.label,'#star/'+x.source,x));
    Object.entries(field.clips).forEach(([k,x])=>add('ecosystem.json','/clips/'+k,'Recorded examples',x.name,'#star/'+x.appId,x));
    const tree=talentModel(),a=tree.activity;
    if(a){
      for(const k of Object.keys(a.actions).sort())
        add(tree.documents.activity,'/actions/'+k,'Activities',k[0].toUpperCase()+k.slice(1)+' · '+a.labels[k],O+'/tree?activity='+k,a.actions[k]);
      const byID=new Map(tree.skills.map(x=>[x.id,x]));
      for(const k of Object.keys(a.skills).sort())
        add(tree.documents.activity,'/skills/'+k,'Skills',byID.get(k).name,O+'/skills/'+k,a.skills[k])
    }
    for(const [key,value] of Object.entries(data)){
      const text=packet.readings[key]?.text||value;
      const group=category(key);
      const base={key,group,ptr:'',title:pretty(key),value:text};
      if(!text||typeof text!=='object'){rows.push(base);continue}
      const header={};
      for(const [prop,child] of Object.entries(text)){
        if(Array.isArray(child)&&child.length&&child.some(r=>r&&typeof r==='object')){
          child.forEach((v,i)=>rows.push({key,group,ptr:'/'+pointer(prop)+'/'+i,title:labelOf(v),value:v}))
        }else header[prop]=child
      }
      rows.push({...base,value:header})
    }
    libraryIndex=rows;
    return rows
  }
  const searchable=r=>r.key+' '+r.title+' '+(r.text??=JSON.stringify(r.value));
  function showResult(r,opt){
    const x=r.value,words=parts(opt.get('q')||'');
    let line=x?.summary||x?.statement||x?.desc||x?.lead||x?.description||x?.purpose||x?.what||x?.why||
      x?.positioning?.summary||x?.bullets?.[0]||[x?.creator,x?.topic].filter(Boolean).join(' · ');
    if(r.group==='Directory inventory')line=x.disposition;
    if(r.key==='Skill-Activity.json')line=number(x.inputs)+' human inputs in '+number(x.conversations)+' conversations. '+
      number(x.roles.q)+' asked · '+number(x.roles.d)+' demonstrated · '+number(x.roles.r)+' reported.';
    if(x?.statement===r.title)line=x.sources?.[0]?.scope||heading(x.class);
    if(!line)line=typeof x==='string'?excerpt(x,words):x?.boundary||x?.name||x?.evidenceStory||'Open the complete record and its source.';
    if(typeof line!=='string')line='Open the complete record and its source.';
    return begin(r.url||path(r.key,r.ptr),short(r.title,119),short(line,185),r.url?r.group:pretty(r.key)+(r.ptr?' · '+r.ptr:''))
  }
  function library(options){
    const keys=Object.keys(data).sort((a,b)=>pretty(a).localeCompare(pretty(b)));
    const show=options.get('tab')||'search';
    const links=jumpMenu([['Search all records',O+'/library'],['Source documents · '+keys.length,O+'/library?tab=documents'],
      ['Claims · '+figure('claims'),O+'/library?tab=claims'],['File history',O+'/library?tab=files']],['search','documents','claims','files'].indexOf(show),'Evidence library');
    const intro=start('Source library','Follow the evidence','Search across the map, principles, demos and résumé. Open the original record to see its date, check a claim or follow a connection.');
    if(show==='claims')return intro+links+`<p class="or-bound">${e(data[Q].purpose)}</p><div class="or-feed">${data[Q].claims.map(claim).join('')}</div>`;
    if(show==='files')return intro+links+`<p>${ext(root.repository+'/tree/'+root.revision,'Open the exact Git tree')} · ${e(hash)}</p>
      <p>The file list identifies this revision. The map contains all published text and data, plus a preview of the character art. Original media and utility files stay at the source.</p>`+
      grid(options,{items:Object.entries(packet.files),hint:'Path or Git blob',unit:'files',facets:[['kind','Type',distinct(Object.values(packet.files).map(r=>r.kind))]],match:([,r],f)=>!f.kind||r.kind===f.kind,
        render:([name,v])=>`<div class="or-mini">${tag(v.kind+' · '+number(v.bytes)+' bytes')}<h3>${ext(v.url,name)}</h3>
         <code>${e(v.blob)}</code>${v.sha256?`<div>${doc(name,'Read in map →')}</div>`:''}</div>`});
    if(show==='documents')return intro+links+`<div class="or-books">${distinct(keys.map(category)).map(cat=>`<section><h2>${e(cat)}</h2>${keys.filter(k=>category(k)===cat).map(k=>`<a href="${e(path(k))}"><b>${e(pretty(k))}</b><small>${e(k)}</small></a>`).join('')}</section>`).join('')}</div>`;
    const search=grid(options,{label:'Search the whole map and résumé',hint:'Project, interface, skill, decision or claim',items:catalogIndex(),
      unit:'records',facets:[['doc','Source',[...(talentModel().activity?[['Skill-Activity.json','Current activity']]:[]),...['ecosystem.json','atlas-data','hapa-primer'].map(k=>[k,pretty(k)]),...keys.map(k=>[k,pretty(k)])]],['group','Collection',distinct(catalogIndex().map(r=>r.group))]],
      match:({key,group},f)=>(!f.doc||f.doc===key)&&(!f.group||group===f.group),
      search:searchable,render:r=>showResult(r,options)});
    return intro+links+`<div class="or-inline">${doc(P)}${doc(A)}${doc('build-journal.json')}${doc('agent-discovery.json')}</div>`+search
  }
  function article(key,ptr,opts){
    const x=read(key,ptr),file=packet.files[key.split('#')[0]],ht=packet.readings[key],orig=ptr.split('/').slice(0,-1).join('/');
    const dt=recordDate(data[key]);
    const title=ptr?(Array.isArray(x)?heading(decodeURIComponent(ptr.split('/').at(-1))):labelOf(x)):pretty(key);
    const sub=ptr?`<div class="or-inline">${item(key,orig,'← '+(orig?heading(orig.split('/').at(-1)):pretty(key)))}${orig?doc(key):''}</div>`:'';
    const pre=`<div class="or-crumb">${href(O+'/library?tab=documents','← Source documents')}${ext(file.url,'GitHub · '+hash)}</div>
      ${sub}<div class="or-reading">${tag(category(key)+(dt?'   /   '+dt:''))}<h1 tabindex="-1">${e(title)}</h1>
      <div class="or-pointer"><code>${e(key+' '+ptr)}</code><button type="button" class="or-outline" data-or-save="item">Save record ↓</button></div>`;
    let links=namesAt(key,ptr).map(id=>chip(project(id),starById.get(id).name+' · project ↗'));
    if(key===A&&x?.order)links.push(chip(chapter(x.order),'Read the build →'));
    if(key===C&&/^\/skills\/\d+$/.test(ptr))links.push(chip(O+'/skills/'+(Number(ptr.split('/')[2])+1),'Read skill pattern →'));
    if(key===P&&/^\/experience\/\d+$/.test(ptr))links.push(chip(O+'/work/'+x.id,'See career entry →'));
    if(key===T&&x?.app){
      const step=idx.chapters.find(v=>v.apps.includes(appSkills.indexOf(x)));
      if(step)links.push(chip(chapter(step.order),'Related build →'))
    }
    const parallel=links.length?`<div class="or-tags">${links.join('')}</div>`:'';
    const contextNote=
      key===M?`<p class="or-bound">${e(data[M].completionBoundary)}</p>${Array.isArray(x?.skills)?relSkills(x.skills.map(s=>s.label)):''}`:
      key===P?`<p class="or-bound">This is Calder’s published account. ${href(O+'/library?tab=claims','See statements and sources ↗')}</p>`:'';
    let body;
    if(Array.isArray(x)){
      body=grid(opts,{items:x,hint:'Search this collection',unit:'records',render:(v,i)=>begin(path(key,ptr+'/'+i),labelOf(v),excerpt(v,parts(opts.get('q')||'')),'Record '+(i+1))})
    }else if(ht&&!ptr){
      body=`<div class="or-inline">${ext(root.site+(key==='index.html'?'':key),'Open original page')}${Object.keys(data).filter(k=>k.startsWith(key+'#')).map(k=>doc(k)).join('')}</div>
        <div class="or-transcript">${ht.text.split('\n\n').map(s=>/^#+ /.test(s)?`<h3>${e(s.replace(/^#+ /,''))}</h3>`:`<p>${e(s)}</p>`).join('')}</div>
        <details class="or-note"><summary>Page links</summary>${ht.links.map(v=>`<p>${ext(new URL(v,root.site+key).href,v)}</p>`).join('')}</details>
        <details class="or-note"><summary>Original HTML as text</summary><pre>${e(x)}</pre></details>`
    }else body=typeof x==='string'?`<pre>${e(x)}</pre>`:tree(x,key,ptr);
    return pre+parallel+contextNote+body+`<div class="or-inline">${href(O+'/library?doc='+encodeURIComponent(key),'Search this document →')}${ext(file.url,'Source file')}${href(O+'/agents','Agent access →')}</div></div>`
  }

  let completeBytes;
  const indexExport=()=>({index:idx,files:packet.files,documents:Object.keys(data)});
  const byteSize=value=>number(new Blob([typeof value==='string'?value:JSON.stringify(value)]).size)+' bytes';
  function agents(opts){
    completeBytes??=byteSize(all());
    const tree=talentModel(),starter=tree.builds[0]?.ids||tree.skills.filter(s=>s.exchanges).slice(0,1).map(s=>s.id);
    const chosen=atlasTalents.compare(tree,starter),feature=chosen.matches.find(v=>v.all)?.key||'none';
    const intro=start('For people and their agents','What do you want to do?',
      'Choose a goal to see which tools could help, what connects them and what to check. Take the brief to an agent that knows your project.');
    const alternatives='<div class="hb-all"><button data-or-save="full" class="or-outline">Full context ↓ <small>JSON · '+completeBytes+'</small></button> <a href="agent-data.html" target="_blank" rel="noopener">Public data without JavaScript ↗</a></div>';
    const guides=[recordKey,'docs/COUNTS.md','agent-discovery.json','retrieval-taxonomy.json','briefing-packets.json','agent-economics.json','opportunity-lenses.json','living-resume-update-loop.json','llms.txt','index.html#mcp-resource-catalog','index.html#a2a-agent-card-template','index.html#application/ld+json'];
    return intro+atlasPaths.open(opts)+alternatives+`<section class="or-activity or-node-lens">${tag('Start with the human contribution')}<h2>Follow a decision through the records</h2>
      <p>Match the date and repository ID in <code>profile.json → practice.examples</code> to the decision in <code>contributions.json</code>. Look up the project revision by that same ID. Use the exact pattern label for personal turn counts and the book ID for related reading.</p>
      <div class="or-inline">${item(F,'/practice/examples','Worked examples')}${doc(recordKey,'Contribution data')}${doc('docs/COUNTS.md','Counts and dates')}${doc(G,'Project records')}</div></section>
      <section>${tag('One JSON file')}<h2>Complete context</h2>
      <p>Download the map of ${number(field.nodes.length)} nodes with its roles, project records, connections, flowcharts and I/O contracts. The file also includes the principles and the complete résumé reading edition. Media stays linked.</p>
      <p class="or-bound">This export covers the published map. Some projects still require access to open their source.</p></section>
      <section>${tag('Smaller context window')}<h2>Start with one question</h2>
       <p>Each project page offers a smaller file with the current star, connections, linked sources and claim rules. Use stable IDs to pick up where a previous agent left off.</p>
       <div class="or-inline">${href(O+'/projects','Find a project →')}${href(O+'/library?tab=claims','Check claims →')}</div>
       <button data-or-save="index" class="or-outline">Save source index ↓ · ${byteSize(indexExport())}</button></section></div>
       ${section('Which edition is this?',href(O+'/library?tab=files','All source files →'))}
       ${fields([['Map record date',e(field.asOf)],['Résumé commit',ext(root.repository+'/commit/'+root.revision,root.revision)],
        ['Source tree',e(root.tree)],['Portfolio updated',date(data[G].asOf)],['Profile updated',date(data[F].updated)],['Career sheet updated',date(sheet.profile.lastUpdated)],
        ['Skill Codex',date(data[C].updated)],['Learning catalog',date(data[M].generatedAt)],['Résumé file SHA-256',`<code>${e(idx.digest)}</code>`]])}
       <p>The revision identifies the copy in this map. New work on GitHub can appear in the original résumé before the next import. Check the source before treating a dated record as current.</p>
       <div class="or-inline">${ext(root.repository+'/commits/main/','Check source history')}${href(O+'/site','Open original résumé (separate edition) →')}${doc('living-resume-update-loop.json','How to revisit sources')}</div>
       ${section('Read from a browser or a checkout')}
       <div class="or-pair"><section><h3>From the open map</h3>
        <p>The browser reads this edition’s files as needed. The same calls work from a downloaded checkout.</p>
        <pre>await hapaOrigins.directory('tools')
await hapaOrigins.directory('projects')
hapaOrigins.readingPage(['second-brain-node','dreamer'])
hapaOrigins.trail(["second-brain-node", "dreamer"])
hapaOrigins.cardExamples()
hapaOrigins.examples()
hapaOrigins.index()
await hapaOrigins.files()
await hapaOrigins.search("second brain")
await hapaOrigins.star("verseus-prototype")
await hapaOrigins.topic("Knowledge Graph Modeling")
${tree.activity?'await hapaOrigins.activity("research")\nawait hapaOrigins.compareActivities("research","build")':'await hapaOrigins.read("contributions.json", "/conversations/totals")'}
await hapaOrigins.star('second-brain-node')
await hapaOrigins.read("claims.json", "/claims/0")
await hapaOrigins.context()</pre></section><section><h3>From the repository</h3>
        <p>Use the command line or read the source files directly. Each project link has a document key and a JSON pointer into its record.</p>
        <p>Choose up to three skills to find projects where those patterns appear together. Each result links to the source of the match.</p>
        <div class="or-inline">${href(O+'/tree','Open the skill tree →')}${href(O+'/tree?set='+starter.join(','),'Compare a recorded skill combination →')}</div>
        ${tree.activity?'<p>Start with Skill-Activity.json for human inputs and skill counts. Each activity can span several subjects. Older files in Living-Resume.json preserve the original exchange-based counts. Each has a separate scope and date.</p>':''}
        <pre>await hapaOrigins.skillTree()
await hapaOrigins.loadout(${e(JSON.stringify(starter))})
await hapaOrigins.characterCard(${e(JSON.stringify(starter))},'${e(feature)}')
${tree.activity?'node tools/skill-tree.cjs --activity research\nnode tools/skill-tree.cjs --compare research build\n':''}node tools/skill-tree.cjs --card ${e(feature+' '+starter.join(' '))}
node tools/skill-tree.cjs --all
node tools/skill-tree.cjs --loadout ${e(starter.join(' '))}</pre>
        <pre>python3 -B tools/atlas.py origins
python3 -B tools/atlas.py origins --trail second-brain-node dreamer
python3 -B tools/atlas.py origins --card-examples
python3 -B tools/atlas.py origins --query 'catalog'
python3 -B tools/atlas.py origins --star catalog-node
python3 -B tools/atlas.py origins --document hapa-skill-codex.json --pointer /skills --limit 10
python3 -B tools/atlas.py origins --full</pre></section></div>
        <div class="or-inline">${tree.activity?'<button class="or-outline" data-or-save="activity">Save Skill-Activity.json ↓ · '+byteSize(tree.activity)+'</button>':''}<button class="or-outline" data-or-save="packet">Save Living-Resume.json ↓ · ${byteSize(sourceText)}</button>${href('ecosystem.json','ecosystem.json ↗')}${href('Directory.md','Directory.md ↗')}</div>
       ${section('What each source can establish')}
       <ul class="or-bullets">${idx.rules.map(s=>`<li>${e(s)}</li>`).join('')}</ul>
       ${section('Discovery and handoff documents')}
       <div class="or-books">${guides.filter(k=>Object.hasOwn(data,k)).map(k=>`<a href="${path(k)}"><b>${e(pretty(k))}</b><small>${e(k)}</small></a>`).join('')}</div>`
  }
  function site(){
    return start('Original design · GitHub Pages','Living Résumé','The original website includes the complete interactive character sheet, portfolio, Proof Map and media. Loading it here contacts the separate original GitHub Pages site. It may show the earlier baseline and has its own publication cadence. Use the Constellations activity edition for current counts.',ext(root.site,'Open in a new tab'))+
      `<div class="or-inline"><button data-or-site class="or-fill">Load the original (separate edition) ↗</button>${href(O,'Read offline instead')}</div><div id="or-host"></div>`
  }
  function bind(rootEl,key,id,ptr){
    rootEl.querySelector('.or-universal')?.addEventListener('submit',ev=>{
      ev.preventDefault();location.hash=O+'/library?q='+encodeURIComponent(rootEl.querySelector('#or-everywhere').value.trim())
    });
    const dialog=rootEl.querySelector('.or-dialog');
    rootEl.querySelector('[data-or-art]')?.addEventListener('click',()=>dialog.showModal());
    rootEl.querySelector('[data-or-site]')?.addEventListener('click',event=>{
      const f=document.createElement('iframe');
      f.title='Calder Wong · Original Living Résumé';
      f.referrerPolicy='no-referrer';
      f.setAttribute('sandbox','allow-scripts allow-popups allow-downloads');
      f.src=root.site;
      rootEl.querySelector('#or-host').replaceChildren(f);
      event.currentTarget.hidden=true;
      f.scrollIntoView({block:'start'})
    });
    rootEl.querySelector('[data-or-move]')?.addEventListener('change',ev=>{location.hash=ev.target.value});
    rootEl.querySelectorAll('[data-or-save]').forEach(btn=>btn.addEventListener('click',()=>{
      let name,value;
      switch(btn.dataset.orSave){
        case 'topic': name='Hapa-Topic';value=proofTopic(btn.dataset.topic);break;
        case 'index': name='Hapa-source-index';value=indexExport();break;
        case 'item': name=clearId(id+ptr);value={source:root,document:id,pointer:ptr,record:read(id,ptr),rules:idx.rules};break;
        case 'star': name='Hapa-'+btn.dataset.sid;value=proof(btn.dataset.sid);break;
        case 'activity': name='Skill-Activity';value=talentModel().activity;if(!value)return;break;
        case 'packet': name='Living-Resume';value=packet;break;
        case 'full': name='Hapa-Complete-Context';value=all();break;
        default:return
      }
      const link=document.createElement('a'),url=URL.createObjectURL(new Blob([btn.dataset.orSave==='packet'?sourceText:JSON.stringify(value)],{type:'application/json'}));
      link.href=url;link.download=name+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),3500)
    }));
    bindGrid()
  }
  function display(route,view,titles){
    const [uri,query='']=route.split('?'),opts=new URLSearchParams(query);
    const [,part='',id='',ptr='']=uri.split('/').map(decodeURIComponent);
    let content,tab=part;
    switch(part){
      case '':content=profileView();break;
      case 'tree':content=profileView();break;
      case 'resume':case 'contribution':tab='';content=profileView();break;
      case 'nodes':content=activityIndex(opts,view.records[recordKey]);break;
      case 'guide':content=home();break;
      case 'proof':tab='proof';content=subject(opts);break;
      case 'work':content=career(id,opts);break;
      case 'builds':content=builds(id);break;
      case 'project':tab='projects';content=projectPage(id);break;
      case 'projects':content=projects(opts,view.records);break;
      case 'skills':content=skills(id,opts);break;
      case 'learning':content=learning(opts,view.records[K],titles);break;
      case 'library':content=library(opts);break;
      case 'record':tab='library';content=article(id,ptr,opts);break;
      case 'agents':content=agents(opts);break;
      case 'site':tab='';content=site();break;
      default:throw Error('Unknown reading route')
    }
    app.innerHTML=shell(tab,content);
    if(app.querySelector('.or-presentation')){
      const key=part==='contribution'?'contribution/'+id:[id,ptr].filter(Boolean).join('/');
      openPresentation(part==='tree'?'he-history':key,part==='tree'?opts:null)
    }
    bind(app.querySelector('.or-doc'),part,id,ptr);
    atlasJournal.show(part,id);
    const activeTab=app.querySelector('.or-tabs [aria-current]');
    const bar=activeTab?.parentElement;
    if(bar&&bar.scrollWidth>bar.clientWidth)bar.scrollLeft=Math.max(0,activeTab.offsetLeft-bar.offsetLeft-24);
    const heading=app.querySelector('h1');
    document.title='Hapa · '+heading.textContent;
    $('#notice').textContent=document.title;
    const selected=part==='proof'&&opts.has('app')?app.querySelector('.or-focus'):null;
    if(selected){
      selected.setAttribute('tabindex','-1');
      selected.focus({preventScroll:true});
      selected.scrollIntoView({block:'start',behavior:'instant'})
    }else heading.focus({preventScroll:true});
    filmWake()
  }
  function draw(route){
    if(retirePresentation){retirePresentation();retirePresentation=null}
    clearTimeout(searchJob);
    const token=++sequence;listing=null;
    if(!owns(route)){
      if(mounted){mounted=false;window.scrollTo(0,0)}
      return false
    }
    active=13;mounted=true;
    const headers=document.querySelectorAll('header nav a');
    headers.forEach(a=>{const on=a.hash==='#origins';a.classList.toggle('on',on);a.removeAttribute('aria-current');if(on)a.setAttribute('aria-current','location')});
    window.scrollTo(0,0);
    const fail=err=>{
      if(sequence!==token)return;
      console.error(err);
      app.innerHTML=shell('library',`<h1>We couldn’t open that record</h1><p>${e(err.message)}. Retry, open the original website or read the paired JSON file.</p>
        <div class="or-inline"><button class="or-outline" data-retry>Try again</button>${ext(root.site,'Original website')}${href(idx.file,'Living-Resume.json ↗')}</div>`);
      app.querySelector('[data-retry]').onclick=()=>draw(route)
    };
    // Only a request for source material should open the preserved packet.
    // A prior visit to Sources must not change what the current sheet reads.
    try{
      const part=decodeURIComponent(route.split('?')[0].split('/')[1]||'');
      if(['','resume','contribution','tree','site'].includes(part)){
        display(route)
      }else if(['nodes','projects','skills','learning'].includes(part)){
        app.innerHTML=shell(part,'<p role="status">Opening the published figures…</p>');
        Promise.all([currentSheet(),part==='learning'&&atlasDelivery.profile(sheetBlocks.catalog),
          part==='learning'&&resumeMetrics()]).then(([view,titles])=>{
          if(sequence===token)display(route,view,titles)
        }).catch(fail)
      }else if(['guide','proof','work','builds','project','library','record','agents'].includes(part)){
        if(packet)display(route);
        else{
          app.innerHTML=shell('','<p role="status">Opening Calder’s published records…</p>');
          load().then(()=>{if(sequence===token)display(route)}).catch(fail)
        }
      }else throw Error('Unknown reading route')
    }catch(error){fail(error)}
    return true
  }
  async function forForge(){
    await load();
    return ChakraSource.collect({
      sky:JSON.parse(document.getElementById('atlas-data').textContent).sky,packet,
      tree:talentModel(),primer:JSON.parse(document.getElementById('hapa-primer').textContent),
      turnFilter:atlasTalents.turnFilter
    })
  }
  return Object.freeze({owns,draw,links,door,art,caseLink,principle,forForge})
})();
