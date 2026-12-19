  // Delivery compiles these two independent, hash-checked resources from
  // the build-approved layout. The original packet stays with the reader.
  const sheetBlocks=null;
  const offlineDaily=/* OFFLINE_DAILY */null;
  const presentation=/* PREVIEW_INDEX */null;
  const labContext=/* LAB_CONTEXT */null;
  const skillPosters=/* SKILL_POSTERS */null;
  const recordKey='contributions.json';
  let retirePresentation=null, frontPending;
  function readCurrentFront(){
    if(frontPending)return frontPending;
    frontPending=(async()=>{
      if(!/^https?:$/.test(location.protocol))return null;
      try{
        const r=await fetch(new URL('agent-data.html',location.href),{cache:'no-cache',signal:AbortSignal.timeout(4000)});
        if(!r.ok)return null;
        const dom=new DOMParser().parseFromString(await r.text(),'text/html');
        const x=JSON.parse(dom.getElementById('hapa-public-state')?.textContent ?? 'null');
        const count=n=>Number.isSafeInteger(n)&&n>=0;
        const day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v));
        const a=x?.activity,m=x?.daily,y=m?.youtube,k=x?.map;
        if(x?.schema!=='hapa.constellations.public-state/1'||!/^[a-f0-9]{64}$/.test(a?.edition??'')||
           !day(a?.through)||!day(m?.asOf)||!day(y?.historyImportedThrough)||!day(k?.asOf)||
           ![a.humanInputs,a.conversations,a.inputWords,a.linkedReplyWords,a.inputsWithReply,a.skills,a.recurring,
             k.capabilities,m.registrations,m.cards?.wiki,m.cards?.indexed,y.watched,y.transcribed,y.transcriptWords,y.watchEvents].every(count)||
           y.transcribed>y.watched||y.watchEvents<y.watched||a.inputsWithReply>a.humanInputs)return null;
        return x
      }catch{return null}
    })().finally(()=>{frontPending=null});
    return frontPending
  }
  function currentSummary(frontState){
    const {activity:a,daily:m,map:k}=frontState;
    const cell=(n,label)=>'<div><strong>'+number(n)+'</strong><span>'+label+'</span></div>';
    return '<section class="or-current-summary" aria-label="Current published résumé counts"><h2>Conversations with AI</h2>'+
      '<p>Reviewed human activity through '+a.through+' UTC</p><div class="or-current-counts">'+
      cell(a.humanInputs,'Human inputs')+cell(a.inputWords,'Human input words')+cell(a.linkedReplyWords,'Linked assistant reply words')+
      '</div><div class="or-current-counts or-current-secondary">'+cell(m.youtube.watched,'Distinct YouTube videos watched')+
      cell(m.cards.wiki,'Wiki Markdown cards')+cell(a.skills,'Skill patterns')+cell(k.capabilities,'Mapped capabilities')+
      '</div><p>Media and cards: '+m.asOf+' UTC · Map: '+k.asOf+' · <a href="agent-data.html">Read the published figures</a></p></section>'
  }
  function profileView(){
    return '<h1 tabindex="-1" class="or-hidden-name">Calder Wong’s Living Résumé</h1>'+
      '<div class="or-presentation"><p role="status">Opening the character sheet…</p>'+
      '<iframe title="Calder Wong · Hapa founding record and complete Living Résumé" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals" referrerpolicy="no-referrer" allow="autoplay"></iframe></div>';
  }
  let metricFetch, metricValue, metricChecked;
  function resumeMetrics(){
    if(metricFetch && (metricChecked===undefined || Date.now()-metricChecked<60000))return metricFetch;
    metricChecked=undefined;
    return metricFetch=(async()=>{
      if(!/^https?:$/.test(location.protocol))return null;
      try{
        const r=await fetch(new URL('Resume-Metrics.json',location.href),{cache:'no-cache',signal:AbortSignal.timeout(4000)});
        if(!r.ok)return null;
        const x=await r.json();
        const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v));
        const count=v=>Number.isSafeInteger(v)&&v>=0;
        const pick=(o,keys)=>Object.fromEntries(keys.map(k=>{
          if(!count(o?.[k]))throw Error('Invalid count');
          return [k,o[k]]
        }));
        if(x.schema!=='hapa.constellations.resume-metrics/1'||!date(x.asOf)||!date(x.youtube?.historyImportedThrough))return null;
        const youtube=pick(x.youtube,['watched','watchEvents','transcribed','transcriptWords']);
        if(!youtube.watched||youtube.transcribed>youtube.watched||youtube.watchEvents<youtube.watched)return null;
        return {asOf:x.asOf,youtube:{...youtube,historyImportedThrough:x.youtube.historyImportedThrough},
          conversations:pick(x.conversations,['exchanges','threads','sentWords','replyWords','withoutReply']),
          skills:pick(x.skills,['personal','crossConversation']),cards:pick(x.cards,['wiki','indexed']),
          registrations:pick(x,['registrations']).registrations};
      }catch{return null}
    })().then(value=>{metricChecked=Date.now();if(value)metricValue=value;return value||(metricValue?{...metricValue,retained:true}:null)})
  }
  // This function is embedded inside the sandbox. It has no access to map state.
  function client(anchor,knownDocuments,knownProjects,sky,wheel,record,mount,compare,card,integrate,activityPair,turnFilter,filterTree){
    'use strict';
    const {metrics}=sky;
    window.inputSummary=sky.tree.activity;
    const counts=sky.tree.activity.measurements;
    window.currentSnapshot={asOf:sky.tree.activity.through,aiTurns:counts.textInputs,sentWords:counts.inputWords,
      replyWords:counts.textReplyWords,minedSkills:sky.tree.totals.personal,nodes:sky.capabilities,
      wikiCards:metrics.cards.wiki,cardsAsOf:metrics.asOf,mapAsOf:sky.mapAsOf};
    window.readActivity=()=>{
      const records=integrate(sky.records,sky.tree);
      const profile=records['contributions.json'];
      Object.assign(profile.cards,{wikiCards:metrics.cards.wiki,indexed:metrics.cards.indexed,asOf:metrics.asOf});
      return records
    };
    window.hapaAtlasAvailable=true;
    window.hapaAtlasProjects=knownProjects;
    const setMotion=val=>{
      document.documentElement.toggleAttribute('data-still',val);
      if(val)document.querySelectorAll('video:not([controls])').forEach(video=>video.pause());
    };
    setMotion(sky.still);
    window.addEventListener('message',e=>{
      if(e.source===parent&&e.data?.type==='atlas-motion'&&typeof e.data.still==='boolean')setMotion(e.data.still)
    });
    document.addEventListener('visibilitychange',()=>document.documentElement.toggleAttribute('data-sleep',document.hidden));
    // One decorative clip from the parent; the pinned profile cannot fetch.
    function heroMotion(){
      const hero=document.querySelector('.cr-head');
      if(!hero)return;
      const video=document.createElement('video');
      video.className='cr-muse-loop';video.muted=true;video.loop=true;video.playsInline=true;
      video.preload='none';video.setAttribute('aria-hidden','true');
      hero.prepend(video);
      const reduce=matchMedia('(prefers-reduced-motion: reduce)');
      let visible=false,asked=false,url;
      const allowed=()=>visible&&!document.hidden&&!reduce.matches&&!document.documentElement.hasAttribute('data-still');
      const sync=()=>{
        if(!allowed()){video.pause();video.removeAttribute('data-loop-active');return}
        if(url){if(!video.hasAttribute('src'))video.src=url;video.play().catch(()=>video.removeAttribute('data-loop-active'))}
        else if(!asked){asked=true;send('hero-loop')}
      };
      new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(hero);
      new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['data-still']});
      reduce.addEventListener('change',sync);
      document.addEventListener('visibilitychange',sync);
      video.addEventListener('playing',()=>{if(allowed())video.setAttribute('data-loop-active','')});
      for(const name of ['pause','error','emptied'])video.addEventListener(name,()=>video.removeAttribute('data-loop-active'));
      window.addEventListener('message',e=>{
        const blob=e.data?.payload;
        if(e.source!==parent||e.data?.type!=='atlas-hero-loop'||url||!(blob instanceof Blob)||
           blob.type!=='video/mp4'||blob.size>512*1024)return;
        url=URL.createObjectURL(blob);sync()
      });
      window.addEventListener('pagehide',()=>{if(url)URL.revokeObjectURL(url)},{once:true});
    }
    function illuminate(){
      const $=selector=>document.querySelector(selector);
      record(wheel,sky,send,mount,compare,navigate,card,activityPair,turnFilter,filterTree);
      const pose=$('.cr-portrait');
      pose?.insertAdjacentHTML('afterbegin',sky.ring);
      const brand=$('.brand-sigil');if(brand)brand.innerHTML=sky.mark;
      for(const icon of document.querySelectorAll('.topbar button.icon-btn')){
        const name=icon.querySelector('.label-hide')?.textContent.trim();
        if(name&&!icon.hasAttribute('aria-label'))icon.setAttribute('aria-label',name)
      }
      const rail=$('#rail-nav');if(rail)rail.setAttribute('aria-label','Sections in the character sheet');
      // The same source decisions link back to map records only on a unique repo match.
      function passage(text,go){
        const el=document.createElement('button');
        el.className='h-passage';el.type='button';el.textContent=text+' ↗';
        el.addEventListener('click',go);return el
      }
      function relate(){
        const project=$('#practice .cr-left [data-project]'),key=project?.dataset.project;
        const row=key&&sky.exact[key];
        if(!row||project.parentElement.querySelector('.h-passage'))return;
        const b=passage('Explore in the atlas',()=>send('repo',{projectKey:row}));
        project.parentElement.append(b);
        b.style.setProperty('--tone',sky.links[row].tone);
        b.insertAdjacentHTML('afterbegin',sky.glyphs[sky.links[row].center])
      }
      const decision=$('#practice');
      if(decision){
        relate();
        new MutationObserver(relate).observe(decision,{childList:true,subtree:true})
      }
      for(const [id,label,dest] of [
        ['skills','Connect skills to projects','proof'],
        ['knowledge','Explore the reading paths','guide'],
        ['agent-interface','Build a project brief','agents'],
        ['proof','Follow the sources','library'],
        ['archive','Explore node activity','nodes']
      ]){
        const title=$('#'+id+' .section-title');
        if(title)title.append(passage(label,()=>send('chapter',{dest})))
      }
      // The original percentage intersection margins drift on short or wide frames.
      // Use the heading at the reading line and keep a selected rail link in view.
      if(rail){
        const entries=[...rail.querySelectorAll('a[href^="#"]')].map(a=>[a,document.getElementById(a.hash.slice(1))]).filter(([,el])=>el);
        let last,job=0;
        function mark(){
          job=0;
          const line=Math.min(185,Math.max(100,innerHeight*.2));
          const shown=entries.filter(([,el])=>el.getClientRects().length);
          const next=shown.filter(([,el])=>el.getBoundingClientRect().top<=line).at(-1)||shown[0];
          if(!next||last===next)return;
          for(const [anchor] of entries){
            const on=anchor===next[0];
            anchor.classList.toggle('active',on);
            if(on)anchor.setAttribute('aria-current','location');else anchor.removeAttribute('aria-current')
          }
          const a=next[0].getBoundingClientRect(),b=rail.getBoundingClientRect();
          if(a.right>b.right-8||a.left<b.left+8)rail.scrollLeft+=a.left-b.left-10;
          last=next
        }
        const more=()=>{if(!job)job=requestAnimationFrame(mark)};
        window.addEventListener('scroll',more,{passive:true});
        window.addEventListener('resize',more,{passive:true});
        document.addEventListener('toggle',more,true);
        if(window.ResizeObserver)new ResizeObserver(more).observe($('#main-content'));
        more()
      }
      const tracks={learning:6,cards:7,skills:4,nodes:2};
      for(const b of document.querySelectorAll('.cr-track button')){
        const art=sky.glyphs[tracks[b.dataset.insight]];
        if(art)b.insertAdjacentHTML('afterbegin',art)
      }
      function annotate(row){
        const item=sky.links[row.id.slice(7)];
        if(!item||row.querySelector('.h-identity'))return;
        const name=row.querySelector('summary>div');
        if(!name)return;
        const tag=document.createElement('span');
        tag.className='h-identity';
        tag.style.setProperty('--tone',item.tone);
        tag.innerHTML=sky.glyphs[item.center];
        tag.append(document.createTextNode(item.term+' · '+item.kind));
        name.append(tag)
      }
      const anchors=[...document.querySelectorAll('details[id^="record-"]')];
      anchors.forEach(annotate);
      const records=anchors[0]?.parentElement||$('#cr-results');
      if(records)new MutationObserver(edits=>{
        for(const edit of edits)for(const part of edit.addedNodes){
          if(part.nodeType!==1)continue;
          if(part.matches('details[id^="record-"]'))annotate(part);
          else part.querySelectorAll('details[id^="record-"]').forEach(annotate)
        }
      }).observe(records,{childList:true,subtree:true});
      document.addEventListener('keydown',e=>{
        if(e.defaultPrevented||e.repeat||e.isComposing||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
        if(e.isTrusted&&(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'))){
          e.preventDefault();send('explore')
        }
      },true)
    }
    const send=(type,extra={})=>parent.postMessage({source:'living-resume',type,...extra},'*');
    let pending=null;
    window.profileHostSource=key=>{
      if(key!=='public-media-catalog.json')return Promise.reject(new Error('Unbundled resource'));
      if(!pending)pending=new Promise(resolve=>{
        const receive=event=>{
          if(event.source!==parent||event.data?.type!=='atlas-catalog')return;
          window.removeEventListener('message',receive);
          resolve({ok:!!event.data.payload,json:async()=>event.data.payload})
        };
        window.addEventListener('message',receive);
        send('catalog')
      });
      return pending
    };
    function navigate(target){
      if(!target)return;
      const el=document.getElementById(target);
      if(target==='counting'||target==='portfolio'||target==='directory'||/^(?:practice-\d{4}-\d\d-\d\d|record-[a-z0-9-]+|contribution\/[a-z]+|project-[\w-]+)$/.test(target)){
        if(typeof window.profileRoute==='function'){
          window.profileRoute(target)
          return
        }
        if(location.hash==='#'+target)window.dispatchEvent(new HashChangeEvent('hashchange'));
        else location.hash=target
        return
      }
      if(!el)return
      window.revealSection?.(el)
      const destination=el.closest('.project-card')||el;
      destination.scrollIntoView({block:'start',behavior:'instant'});
      if( !destination.matches('a,button,input') )destination.tabIndex=-1;
      destination.focus({preventScroll:true})
    }
    function presentCounts(){
      const el=(selector,value)=>{const a=document.querySelector(selector);if(a)a.textContent=value};
      const n=x=>x.toLocaleString('en-US');
      const y=metrics.youtube;
      el('.cr-track [data-insight=learning] strong',n(y.watched));
      el('.cr-track [data-insight=learning] b','Unique YouTube videos watched');
      el('.cr-track [data-insight=learning] small',n(y.transcribed)+' with transcripts in Second Brain · '+n(y.transcriptWords)+' transcript words');
      if(metrics.cards){
        el('.cr-track [data-insight=cards] strong',n(metrics.cards.wiki));
        el('.cr-track [data-insight=cards] small',n(metrics.cards.indexed)+' Second Brain indexed card records · '+metrics.asOf+' (separate scope)');
      }
      const activity=sky.tree.activity;
      if(activity){
        const t=activity.measurements;
        el('.cr-eyebrow span',new Date(activity.through+'T12:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}));
        el('.cr-totals button:not([data-measure]) strong',n(t.textInputs));
        el('.cr-totals button:not([data-measure]) span',n(t.textConversations)+' conversations');
        el('.cr-totals [data-measure=sentWords] strong',n(t.inputWords));
        el('.cr-totals [data-measure=replyWords] strong',n(t.textReplyWords));
        el('.cr-totals [data-measure=replyWords] span',n(t.textPairs)+' inputs with a reply');
        el('.cr-track [data-insight=skills] strong',n(sky.tree.totals.personal));
        el('.cr-track [data-insight=skills] b','Activity and subject pairs');
        el('.cr-track [data-insight=skills] small',n(sky.tree.totals.recurring)+' recur across conversations');
        document.querySelectorAll('[data-current=exchanges]').forEach(x=>x.textContent=n(t.textInputs));
        document.querySelectorAll('[data-current=crossConversation]').forEach(x=>x.textContent=n(sky.tree.totals.recurring));
        el('.proof-stage--turns p','A human input keeps the link to each recorded reply.');
      }
      if(!activity){
        for(const selector of ['.cr-totals button:not([data-measure]) strong','.cr-totals [data-measure=sentWords] strong','.cr-totals [data-measure=replyWords] strong','.cr-track [data-insight=skills] strong'])el(selector,'—');
        el('.cr-totals button:not([data-measure]) span','Activity edition unavailable');
        el('.cr-track [data-insight=skills] small','Activity edition unavailable');
      }
      const sentLabel=document.querySelector('.cr-totals [data-measure=sentWords]');
      for(const child of (sentLabel?.childNodes || []))if(child.nodeType===3 && child.textContent.trim()){child.textContent='Human input words';break;}
      el('.cr-track [data-insight=cards] b','Wiki Markdown cards');
      if(sky.capabilities!=null){
        el('.cr-track [data-insight=nodes] strong',n(sky.capabilities));
        document.querySelectorAll('[data-current=nodes]').forEach(x=>x.textContent=n(sky.capabilities))
      }
      el('.cr-track [data-insight=nodes] b',sky.mapAsOf?'Mapped capabilities · '+sky.mapAsOf:'Mapped capabilities');
      el('.cr-track [data-insight=nodes] small',metrics.registrations===undefined?'Pinned map edition':n(metrics.registrations)+' registered node IDs in Second Brain · '+metrics.asOf+' (separate scope)');
      el('.cr-ledger [data-insight=method]','Counting method ↘');
      const note=document.createElement('p');
      note.className='cr-code';
      const stale=metrics.retained||Date.now()-Date.parse(metrics.asOf)>2*86400000;
      note.textContent=(metrics.snapshot?'Pinned offline figures':stale?'Last synced figures (not current)':'Second Brain and wiki counts synced')+
        ' · '+metrics.asOf+' UTC. YouTube history imported through '+y.historyImportedThrough+
        '. Charts, project directory, and detailed records remain the reviewed edition.';
      if(activity)note.textContent='Human inputs through '+activity.through+' UTC  ·  '+(metrics.snapshot?'Pinned offline reading and Card figures from ':stale?'Last synced reading and Card figures from ':'Reading and Card counts from ')+metrics.asOf+'  ·  YouTube history through '+y.historyImportedThrough;
      if(!activity)note.textContent='Current activity edition unavailable. Historical counts are separate. '+note.textContent;
      const evidence=document.createElement('section');
      evidence.className='cr-lab-context';
      evidence.setAttribute('aria-label','How to read this evidence');
      evidence.setAttribute('data-hapa-lab-context','');
      const details=document.createElement('details'),show=document.createElement('summary');
      show.textContent='What counts as an input, a tool or a Card?';
      details.append(show);
      evidence.append(details);
      if(activity){
        const marker=document.createElement('span');
        marker.className='cr-cutoff';
        marker.textContent='Human inputs through '+activity.through+' UTC';
        document.querySelector('.cr-ledger .cr-totals')?.before(marker);
      }
      for(const text of sky.labContext?.paragraphs || []){
        const paragraph=document.createElement('p');
        paragraph.textContent=text;
        details.append(paragraph);
      }
      const role=sky.labContext?.editionRole;
      if(role){
        const paragraph=document.createElement('p'),label=document.createElement('strong'),archive=document.createElement('a');
        label.textContent=role.label;
        archive.textContent=role.archiveLabel;
        archive.href=role.archiveUrl;
        archive.target='_blank';
        archive.rel='noopener';
        paragraph.className='cr-edition';
        paragraph.append(label,archive);
        evidence.append(paragraph);
        const scope=document.createElement('p');
        scope.textContent=role.description;
        details.append(scope);
      }
      if(sky.labContext?.countingNotes?.length){
        const heading=document.createElement('h3');
        heading.textContent='What these figures count';
        const list=document.createElement('dl');
        for(const [label,text] of sky.labContext.countingNotes){
          const term=document.createElement('dt'),definition=document.createElement('dd');
          term.textContent=label;
          definition.textContent=text;
          list.append(term,definition);
        }
        details.append(heading,list);
      }
      if(sky.labContextURL){
        const link=document.createElement('a');
        link.href=sky.labContextURL;
        link.target='_blank';
        link.rel='noopener';
        link.textContent='Read the evidence and what you can verify';
        details.append(link);
      }
      details.append(note);
      document.querySelector('.cr-track')?.before(evidence);
    }
    window.addEventListener('DOMContentLoaded',()=>{
      presentCounts();
      illuminate();
      heroMotion();
      // Ignore base-URL inheritance from the parent file when jumping to a section.
      document.addEventListener('click',ev=>{
        const a=ev.target.closest('a[href]');
        if(!a||ev.defaultPrevented||a.hasAttribute('download'))return;
        const link=a.getAttribute('href');
        if(link.startsWith('#')){
          ev.preventDefault();navigate(decodeURIComponent(link.slice(1)));return
        }
        if(/^https?:\/\//i.test(link)){
          a.target='_blank';a.rel='noopener noreferrer';return
        }
        const clean=link.split('#')[0].replace(/^\.\//,'');
        const doc=knownDocuments.includes(clean)?clean:knownDocuments.includes(clean+'index.html')?clean+'index.html':null;
        if(doc){ev.preventDefault();send('document',{doc})}
      });
      if(anchor)requestAnimationFrame(()=>navigate(anchor));
      send('ready')
    },{once:true})
  }
  let heroLoop;
  function resumeHeroLoop(){
    if(!/^https?:$/.test(location.protocol))return Promise.resolve(null);
    return heroLoop??=(async()=>{
      try{
        const r=await fetch(new URL('Loops/valley-loop-web.mp4',location.href),{redirect:'error',signal:AbortSignal.timeout(6000)});
        if(!r.ok||!/^video\/mp4(?:;|$)/i.test(r.headers.get('content-type')||''))return null;
        const blob=await r.blob();return blob.size===233230?blob:null;
      }catch{return null}
    })().then(blob=>{if(!blob)heroLoop=null;return blob})
  }
  async function openPresentation(anchor,options=null){
    const stage=app.querySelector('.or-presentation'),frame=stage.querySelector('iframe');
    let live=true,resize,supplied=false,heroRequested=false,readyTimer;
    const cleanup=()=>{live=false;clearTimeout(readyTimer);window.removeEventListener('message',receive);window.removeEventListener('resize',resize);};
    retirePresentation=cleanup;
    let view;
    const unavailable=(message='The character sheet could not finish loading.')=>{
      if(!live||!frame.isConnected)return;
      cleanup();frame.remove();
      stage.querySelector('[role=status]').textContent=message;
      stage.insertAdjacentHTML('beforeend','<div class="or-inline"><button class="or-outline" data-retry>Try again</button>'+
        href('agent-data.html','Read the published counts')+href(O+'/library','Browse the original sources')+'</div>');
      stage.querySelector('[data-retry]').onclick=()=>draw(location.hash)
    };
    const receive=event=>{
      if(!live||!frame.isConnected||event.source!==frame.contentWindow||event.origin!=='null')return;
      const m=event.data;
      if(!m||m.source!=='living-resume')return;
      if(m.type==='catalog'&&!supplied){
        supplied=true;
        atlasDelivery.profile(sheetBlocks.catalog).catch(()=>null).then(payload=>{
          if(live&&frame.isConnected)frame.contentWindow.postMessage({type:'atlas-catalog',payload},'*')
        });
      }else if(m.type==='hero-loop'&&!heroRequested){
        heroRequested=true;
        resumeHeroLoop().then(payload=>{
          if(payload&&live&&frame.isConnected)frame.contentWindow.postMessage({type:'atlas-hero-loop',payload},'*')
        });
      }else if(m.type==='ready'){
        clearTimeout(readyTimer);
        stage.classList.add('or-presented');stage.querySelector('[role=status]')?.remove();
        frame.contentWindow.postMessage({type:'atlas-motion',still:document.documentElement.hasAttribute('data-still')},'*');
      }else if(m.type==='document'&&typeof m.doc==='string'&&view.documents.includes(m.doc)){
        location.hash=path(m.doc);
      }else if(['star','history','watch','picked'].includes(m.type)){
        const node=starById.get(m.id);
        if(!node||node.layer!=='capability'||node.staged)return;
        if(m.type==='star')location.hash=node.href;
        else if(m.type==='history')location.hash=project(node.id);
        else if(m.type==='picked'){
          if(navigator.userActivation?.isActive)mapSounds.read(node.center+2)
        }else{
          const k=filmKey(node);
          if(node.demoCoverage==='action'&&deckData[k]?.classification==='verified'&&!cinema.open&&!studio.open&&
             !document.querySelector('dialog[open]'))theater(k,node.id,frame)
        }
      }else if(m.type==='skillView'){
        // Never accept a URL from the frame. Reconstruct the address from known IDs.
        const valid=id=>talentModel().skills.some(s=>s.id===id&&s.exchanges>0);
        if(!Array.isArray(m.set)||m.set.length>3||new Set(m.set).size!==m.set.length||!m.set.every(valid))return;
        const params=[];
        if(m.view==='skills'&&valid(m.skill)){
          params.push('skill='+m.skill);
          if(m.via||m.pair){
            const project=talentModel().work.find(w=>w.key===m.via);
            if(m.skill===m.pair||!valid(m.pair)||![m.skill,m.pair].every(id=>project?.leading?.some(l=>l.id===id)))return;
            params.push('via='+encodeURIComponent(m.via),'pair='+m.pair)
          }
        }
        else if(m.view==='activity'&&typeof m.activity==='string'&&Object.hasOwn(talentModel().activity?.actions||{},m.activity)){
          params.push('activity='+m.activity);
          if(['q','d','r'].includes(m.role))params.push('role='+m.role);
          if(talentModel().areas.some(a=>a.name===m.area))params.push('area='+m.area)
        }
        else if(m.view==='work'&&talentModel().work.some(w=>!w.star&&w.key===m.project))params.push('project='+encodeURIComponent(m.project));
        else if(m.view==='work'&&talentModel().work.some(w=>w.star&&w.star===m.node))params.push('node='+encodeURIComponent(m.node));
        else if(m.view==='growth'&&talentModel().growth.months.some(t=>t.month===m.month)&&talentModel().areas.some(a=>a.name===m.area))
          params.push('month='+m.month,'area='+m.area);
        else if(m.view==='loadout'){if(!m.set.length)params.push('view=loadout')}
        else return;
        if(m.view==='growth'){
          if(m.scope==='chakra')params.push('scope=chakra');
          if(['through','undated'].includes(m.period))params.push('period='+m.period)
        }
        if(m.view!=='activity'&&['q','d','r'].includes(m.role))params.push('role='+m.role);
        if(m.set.length)params.push('set='+m.set.join(','));
        if(m.card&&m.view==='loadout'&&m.set.length){
          const canFeature=w=>m.set.every(id=>w.leading?.some(x=>x.id===id));
          const matches=atlasTalents.filterTree(talentModel(),['q','d','r'].includes(m.role)?m.role:'all').work.filter(canFeature);
          if(matches.length?!matches.some(w=>w.key===m.card):m.card!=='none')return;
          params.push('card='+encodeURIComponent(m.card));
          if(m.face==='work')params.push('face=work')
        }
        const link=O+'/tree?'+params.join('&');
        try{history.replaceState(history.state,'',link)}catch{}
        app.querySelectorAll('.or-tabs a').forEach(a=>{
          if(a.hash===O+'/tree')a.setAttribute('aria-current','page');
          else a.removeAttribute('aria-current')
        })
      }else if(m.type==='skillGo'){
        const x=talentModel().skills.find(x=>x.id===m.skill);
        if(m.target==='record'&&x)location.hash=x.route+(['q','d','r'].includes(m.role)?'?role='+m.role:'');
        if(m.target==='forge'&&x?.evidence)location.hash='#forge/'+x.chakra.toLowerCase()+'?focus='+encodeURIComponent('skill:'+x.id);
        if(m.target==='reading'&&x){
          const subject=talentModel().subjects.find(t=>t.id===x.subject);
          if(subject?.reading)location.hash=O+'/learning?skill='+encodeURIComponent(subject.topic)
        }
        if(m.target==='archive')location.hash=O+'/skills?scope=archive';
      }else if(m.type==='workPoster'){
        const node=starById.get(m.id);
        if(!node||node.staged||node.layer!=='capability'||node.demoCoverage!=='action')return;
        const k=filmKey(node);
        if(deckData[k]?.classification!=='verified'||!mediaReels.poster[k])return;
        const thumb=skillPosters[deckData[k].posterDigest];
        const img=thumb?'data:image/webp;base64,'+thumb:posterURL(k);
        if(/^data:image\/(jpeg|webp);base64,/.test(img))frame.contentWindow.postMessage({type:'atlas-poster',id:node.id,img},'*')
      }else if(m.type==='explore'){
        atlasCompass.open()
      }else if(m.type==='chapter'&&['proof','guide','agents','library','nodes'].includes(m.dest)){
        location.hash=O+'/'+m.dest
      }else if(m.type==='nodes'){
        location.hash=O+'/nodes'
      }else if(m.type==='repo'&&typeof m.projectKey==='string'){
        const p=view.records[G].projects.findIndex(x=>x.projectKey===m.projectKey);
        if(p<0)return;
        const sid=mappedProject(p);
        if(sid)location.hash=project(sid);
      }
    };
    resize=()=>{frame.style.height=Math.max(330,Math.floor(innerHeight-stage.getBoundingClientRect().top))+'px'};
    window.addEventListener('resize',resize,{passive:true});
    resize();
    try{
      const front=await readCurrentFront();
      if(!live||!frame.isConnected)return;
      if(front)stage.insertAdjacentHTML('afterbegin',currentSummary(front));
      const [display,previews,figures]=await Promise.all([currentSheet(),atlasDelivery.profile(presentation),
        front?.daily??resumeMetrics().then(m=>m||{...offlineDaily,snapshot:true})]);
      if(!live||!frame.isConnected)return;
      view=display;
      const tree=talentModel(),a=tree.activity,t=a.measurements;
      if(front){
        const x=front.activity;
        if(x.edition!==a.edition||x.through!==a.through||x.humanInputs!==t.textInputs||
           x.inputWords!==t.inputWords||x.linkedReplyWords!==t.textReplyWords||
           x.conversations!==t.textConversations||x.inputsWithReply!==t.textPairs||
           x.skills!==tree.totals.personal||x.recurring!==tree.totals.recurring||
           front.map.asOf!==field.asOf||front.map.capabilities!==field.nodes.length){
          unavailable('The published figures and the detailed sheet are on different editions.');return
        }
      }
      const raw=view.layout;
      const css=getComputedStyle(document.documentElement).getPropertyValue('--cj-sheet');
      const portrait=css.match(/data:image\/jpeg;base64,[a-zA-Z0-9+/=]+/);
      if(!portrait)throw Error('No portrait');
      const media={'assets/avatar-cast/cj-operator.png':portrait[0]};
      for(const [key,member] of Object.entries(previews.members)){
        if(view.media[key]!==member.source)throw Error('New source media');
        media[key]='data:'+(key.endsWith('.mp4')?'video/mp4':'image/jpeg')+';base64,'+member.payload
      }
      const links=Object.create(null);
      view.records[G].projects.forEach((p,i)=>{
        const node=starById.get(mappedProject(i));
        if(node)links[p.projectKey]={center:node.center,term:centers.find(x=>x.id===node.center).term,tone:tone(node.center),kind:node.layer==='role'?'Role':'Map node'}
      });
      const exact=Object.create(null);
      view.records[G].projects.forEach(({repoId,projectKey},i)=>{
        if(!/^[1-9][0-9]*$/.test(String(repoId)))return;
        const matches=new Set(namesAt(G,'/projects/'+i).filter(id=>['capability','role'].includes(starById.get(id)?.layer)));
        exact[repoId]=Object.hasOwn(exact,repoId)||matches.size!==1?null:Object.hasOwn(links,projectKey)?projectKey:null
      });
      const selected={activity:options?.get('activity'),role:options?.get('role'),face:options?.get('face'),card:options?.get('card'),via:options?.get('via'),pair:options?.get('pair'),scope:options?.get('scope'),period:options?.get('period'),month:options?.get('month'),area:options?.get('area'),view:options?.get('view'),set:options?.get('set')?.split(','),skill:options?.get('skill'),node:options?.get('node'),project:options?.get('project'),
        original:!options&&anchor==='he-history'};
      const captions=Object.fromEntries(atlasExhibits.groups.flatMap(c=>c.rows.filter(n=>n.action).map(n=>[n.id,deckData[n.action].description])));
      const details=Object.fromEntries(tree.work.map(p=>[p.key,p.months]));
      // The topic counts feed the tree only. Supplying them as a catalog
      // would shadow the profile's lazy title lookup and book links.
      const records={...view.records};
      delete records[M];
      const sky={records,capabilities:field.nodes.length,metrics:figures,labContext,mapAsOf:field.asOf,labContextURL:new URL("agent-data.html",location.href).href,exact,captions,details,tree,selected,portrait:portrait[0],ring:atlasDesign.ring(true),mark:lotus(8),glyphs:atlasDesign.glyphs(),links,examples:atlasExhibits.groups,
        still:document.documentElement.hasAttribute('data-still')};
      const program='('+client.toString()+')('+JSON.stringify(/^[a-zA-Z0-9_-]+(?:\/[a-z]+)?$/.test(anchor)?anchor:'')+','+
        JSON.stringify(view.documents.filter(name=>/^[a-zA-Z0-9._ /-]+$/.test(name)))+','+
        JSON.stringify(view.records[G].projects.filter(p=>Object.hasOwn(links,p.projectKey)).map(p=>p.projectKey))+','+JSON.stringify(sky).replace(/</g,'\\u003c')+','+
        atlasExhibits.wheel.toString()+','+atlasExhibits.record.toString()+','+mountSkillSheet.toString()+','+atlasTalents.compare.toString()+','+atlasTalents.card.toString()+','+integrateActivity.toString()+','+atlasTalents.activityPair.toString()+','+atlasTalents.turnFilter.toString()+','+atlasTalents.filterTree.toString()+')';
      const head='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:; connect-src \'none\'; form-action \'none\'; base-uri \'none\'">'+
        '<style>.cr-lab-context{max-width:79ch;margin:3px 0 6px;font-size:.88rem;line-height:1.37;color:#e9f3ff}.cr-lab-context p{margin:0 0 3px;color:inherit;text-shadow:0 1px 3px #060c18}.cr-lab-context a{color:#a9f0ed}.record{padding-top:clamp(15px,1.6vw,28px)!important}.record .cr-head{margin-bottom:18px}.record .cr-portrait{max-width:193px}.record .cr-ledger{padding-block:17px}.record .cr-chart{height:56px}.record .cr-track{margin-block:11px 12px}.record .cr-track button{padding-block:13px}@media(max-width:820px){.record .cr-chart{height:40px}.record .cr-ledger{padding-block:12px}.record .cr-track button{padding-block:10px}}@media(max-width:570px){.record{padding-top:10px!important}.record .cr-head{margin-bottom:10px}.record .cr-ledger{padding-block:9px}.record .cr-chart{height:34px}.record .cr-totals{margin-top:10px}.record .cr-chart-footer{margin-top:22px}.record .cr-track{margin-block:9px}.record .cr-track button{padding:8px 9px}.record .cr-track strong{margin:4px 0 2px}.record .cr-nav{margin-top:8px}}<'+'/style>'+
        '<style>.cr-head{position:relative;isolation:isolate}.cr-muse-loop{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 66%;pointer-events:none;z-index:-1;opacity:0;mask-image:linear-gradient(90deg,transparent 5%,#000 55%,#000 85%,transparent),linear-gradient(0deg,transparent,#000 24%,#000 80%,transparent);mask-composite:intersect}.cr-muse-loop[data-loop-active]{opacity:.27}</style>'+
        '<script>'+program+'<'+'/script>';
      // Use a single bounded, versioned set of local previews. No fallback to a network asset.
      const palette=getComputedStyle(document.documentElement);
      const picture=':root{'+['observatory','archive','study','valley'].map(key=>{
        const value=palette.getPropertyValue('--plate-'+key).match(/data:image\/webp;base64,[a-zA-Z0-9+/=]+/);
        return value?'--plate-'+key+':url("'+value[0]+'")':''
      }).join(';')+'}';
      const styles=/* CHARACTER_STYLE */null;
      const sheet=await new Response(new Blob([Uint8Array.from(atob(styles),c=>c.charCodeAt(0))])
        .stream().pipeThrough(new DecompressionStream('gzip'))).text();
      if(!live||!frame.isConnected)return;
      const skin='<style>'+picture+sheet+'<'+'/style>';
      const doc=refreshSkillView(raw).replace(/\.\/(assets\/[a-zA-Z0-9./_-]+\.(?:mp4|png|jpg))/g,(_,k)=>media[k]||'')
        .replace('sections.forEach(s=>io.observe(s));','')
        // Stop the pinned background canvas when the reader chooses stillness.
        .replace('resize();if(!reduced)draw();',()=>`resize();
          const canvasSync=()=>{
            const stop=reduced||document.hidden||document.documentElement.hasAttribute('data-still');
            if(stop&&raf){cancelAnimationFrame(raf);raf=0}
            else if(!stop&&!raf)draw()
          };
          new MutationObserver(canvasSync).observe(document.documentElement,{attributes:true,attributeFilter:['data-still']});
          document.addEventListener('visibilitychange',canvasSync);canvasSync();`)
        .replace('<head>',()=>'<head>'+head)
        .replace('</head>',()=>skin+'</head>');
      if(!doc.includes(program))throw Error('Missing presentation entry point');
      window.addEventListener('message',receive);
      readyTimer=setTimeout(unavailable,20000);
      frame.srcdoc=doc
    }catch(err){
      if(!live||!frame.isConnected)return;
      console.error(err);unavailable()
    }
  }
  function refreshSkillView(html){
    // Only the separately hash-verified profile reaches this point. The adapter
    // replaces fixed presentation seams and passes all counts as data.
    function between(first,end,body){
      const i=html.indexOf(first),j=html.indexOf(end,i+1);
      if(i<0||j<i||html.indexOf(first,i+1)!==-1)throw Error('Profile activity seam');
      html=html.slice(0,i)+body+'\n'+html.slice(j)
    }
    function swap(before,after){
      if(html.split(before).length!==2)throw Error('Profile activity binding');
      html=html.replace(before,()=>after)
    }
    swap("n(cards.personalTurnCards)+' of these belong to the personal count.'",
      "'This is the historical collection from '+z.evidence.baseAsOf+'.'");
    swap('current Hapa Cards in the wiki. The index also includes ', "Hapa Cards in the wiki as of '+cards.asOf+'. The earlier breakdown includes ");
    swap("retained earlier paths. Together that makes ", "retained earlier paths. The published index has ");
    swap("What went into the work?', 'Second Brain", "What went into the work?', 'Reading breakdown from '+z.evidence.baseAsOf+'. Second Brain");
    swap("What did the work produce?', 'A node", "What did the work produce?', 'Directory breakdown from '+z.evidence.baseAsOf+'. A node");
    swap("n(t.dated)+' dated turns · '","n(t.dated)+' dated inputs · '");
    swap('>Personal turns<span>', '>Human inputs<span>');
    swap('>Words AI returned<span>', '>Linked assistant reply words<span>');

    between('    const scope = z.withinHapa,',"+'<div class=\"cr-controls\"><label>Year",
      `    const a=window.inputSummary,m=a.measurements
    return heading('What counts as one input?', 'A human text message counts once. '+n(m.textPairs)+' of the '+n(t.exchanges)+' messages have a linked text reply. '+n(t.withoutReply)+' have no visible reply text. The '+n(m.nontext)+' additional attachment-only or empty records are outside these totals.')`);
    between("      +'<div class=\"cr-margin\">'+heading('How much of this work involved Hapa?",
      '  function updateYears() {',
      `      +heading('Where do the projects appear?', 'Each input appears once below. A project name can appear in the human text, only in a response, or nowhere in the exchange. Indirect work can be missed when a project goes unnamed.')
      +table('Project mentions',['First mention','Inputs','Words sent','Reply words'],[['inputs','In human text'],['responses','Only in replies'],['other','No direct match']].map(([k,name])=>{
        const v=a.mentions[k];return [name,n(v.inputs),n(v.inputWords),n(v.replyWords)]}))
      +pair('<h4>What do the word counts cover?</h4><p>'+e(z.definitions.words)+'</p>',
        '<h4>What might be missing?</h4><p>'+n(a.responses.partial)+' linked replies have a partial source. '+n(a.responses.nonterminal)+' have no recorded closing event. '+(m.textIntervals==null?'':n(m.textIntervals)+' messages use the start of a recorded time interval. ')+'Another '+n(a.allText.undated)+' have no reliable date and stay outside the dated chart.</p>')
      +links(link('#builds','Follow the work ↓'),'<button data-insight="method">See the counting rules →</button>')
  }`);
    between('  function practice() {','  function nodes() {',
      `  function practice(){
    const a=window.inputSummary
    return heading('What does a skill mean here?',e(z.definitions.skill))
      +pair(large(skills.personal,'activity and subject combinations. '+n(skills.crossConversation)+' appear in multiple conversations.'),
        large(a.active.inputs,'human inputs describe an activity. '+n(a.context.inputs)+' provide context or have no clear action.'))
      +note('Asked, demonstrated and reported describe the human role. An AI answer does not prove that Calder carried out the task.')
      +table('Activity by human role',['Activity','Asked','Demonstrated','Reported','Inputs'],Object.entries(a.actions).sort(([,x],[,y])=>y.inputs-x.inputs).map(([k,x])=>[e(a.labels[k]),n(x.roles.q),n(x.roles.d),n(x.roles.r),n(x.inputs)]))
      +links(link('#he-history','Explore the skill tree ↓'),link('#practice','Follow a decision ↓'),link('#complete-skill-codex','Search skills ↓'))
  }`);
    swap("const archive='<p>Whole archive", "const archive=x.origin!=='linked'?'':'<p>Whole archive");
    swap("'<details><summary>Archive counts</summary>'+archive+'</details></div></details>'",
      `(x.details?'<p>'+n(x.details.roles.q)+' asked · '+n(x.details.roles.d)+' demonstrated · '+n(x.details.roles.r)+' reported</p>':'')+
        (x.origin==='linked'?'<details><summary>Earlier archive counts</summary>'+archive+'</details>':'')+'</div></details>'`);
    swap("n(linked.turns)+' project requests match </span>",
      "(linked?n(linked.turns)+(linked.turns===1?' named input for ':' named inputs for '):'Curated example of ')+'</span>");
    swap("link('./contributions.json','Contribution data')","link('./contributions.json','Original archived counts')");
    return html
  }
  let byActiveStar;
  const currentActivity=sid=>{
    const original=idx.contributions?.byStar[sid];
    if(!original)return original;
    if(!skillsModel)return atlasTalents.snapshot(field,sid);
    const tree=talentModel();
    if(!tree.activity)return original;
    if(!byActiveStar){
      byActiveStar=new Map();
      const lookup=new Map(tree.skills.map(s=>[s.id,s]));
      for(const w of tree.work){
        if(!w.star)continue;
        const current=tree.activity.projects[w.key];
        byActiveStar.set(w.star,{requests:w.requests,replyOnly:w.replies,threads:current.conversations,titleOnly:null,
          firstRequest:current.first,lastRequest:current.last,firstReplyOnly:w.responseFirst,lastReplyOnly:w.responseLast,
          patterns:w.patterns,months:current.months,leading:w.leading.map(h=>({label:lookup.get(h.id).name,
            id:h.id,turns:h.requests})),through:tree.activity.through,document:tree.documents.activity,
          pointer:'/projects/'+w.key,edition:tree.activity.edition})
      }
    }
    const entry=byActiveStar.get(sid);
    return entry?{...original,...entry}:undefined
  };
  const jumpProfile=anchor=>O+'/resume/'+anchor;
  // Named projects can be local. Inventory-only rows retain their original source
  // pointers but cannot become map stars just by receiving a project entry.
  const mappedProject=i=>namesAt(G,'/projects/'+i).find(sid=>
     ['capability','role'].includes(starById.get(sid)?.layer));
  const projectFor=sid=>{const r=rows(sid).find(x=>x.document===G);return r&&refAt(r)};
  const activation=m=>m?.requests?'input':m?.replyOnly?'reply':m?'source':'later';
  const outcomes={input:'Named in a request',reply:'Named in replies only',source:'Source evidence',later:'Added after measurement'};
  const decisionLinks=repoId=>data[recordKey].decisionTrail.map((d,i)=>[d,i]).filter(([d])=>String(d.repoId)===String(repoId));
  const summaries=m=>{
    if(!m)return outcomes.later;
    return [m.requests?number(m.requests)+' request'+(m.requests===1?'':'s'):outcomes[activation(m)],m.firstRequest?'First named '+date(m.firstRequest):m.firstReplyOnly?'First reply '+date(m.firstReplyOnly):m.repoCreated?'Repository created '+date(m.repoCreated):m.registered?.first?'Registered '+date(m.registered.first):m.lastChange?'Source updated '+date(m.lastChange):'',m.patterns?number(m.patterns)+' skill pattern'+(m.patterns===1?'':'s'):''].filter(Boolean).join(' · ')
  };
  function recordView(sid){
    const m=currentActivity(sid);
    if(!m)return '';
    const repo=m.repository,first=m.firstRequest,latest=m.lastRequest;
    const evidence=repo?decisionLinks(repo):[];
    const links=m.leading.map(x=>{
      if(x.id)return chip(O+'/skills/'+x.id,x.label+' · '+number(x.turns));
      const i=codex.findIndex(s=>s.label===x.label);
      return i>=0?chip(O+'/skills/'+(i+1),x.label+' · '+number(x.turns)):tag(x.label)
    });
    const sequence=[
      [first,'First dated request naming this tool'],
      [first!==latest?latest:null,'Most recent dated request'],
      [m.firstReplyOnly,'First dated match in a reply alone'],
      [m.repoCreated,'GitHub repository created'],
      [m.registered?.first,'First registration in this source'],
      [m.lastChange,m.revision?'Source revision '+m.revision.slice(0,9):'Recorded source change']
    ].filter(c=>c[0]).sort((x,y)=>x[0].localeCompare(y[0]));
    const statement=m.requests?
      `Calder named this tool in <strong>${number(m.requests)} ${m.requests===1?'request':'requests'}</strong>. ${m.replyOnly?number(m.replyOnly)+' more exchanges name it only in replies.':''}`:
      m.replyOnly?`AI replies name this project in <strong>${number(m.replyOnly)} ${m.replyOnly===1?'exchange':'exchanges'}</strong>. The wording of Calder’s requests does not name it directly.`:
      'The evidence for this tool comes from its project record. The exchange index has no direct name match.';
    const entry=projectFor(sid);
    return `<section class="or-activity">
      ${tag('Second Brain · '+date(m.through||idx.contributions.date))}<h2>How the work took shape</h2>
      <p>${statement}${m.titleOnly?' The title alone matches in '+number(m.titleOnly)+' more.':''}</p>
      ${evidence.map(([d,i])=>`<div class="or-request">${tag(date(d.date)+' · Recorded direction')}<h3>${e(d.title)}</h3><p>${e(d.detail)}</p>${item(recordKey,'/decisionTrail/'+i,'Decision record ↗')} ${href(jumpProfile('practice-'+d.date),'Skill and related book →')}</div>`).join('')}
      ${sequence.length?`<ol class="or-dates">${sequence.map(([d,x])=>`<li><time>${date(d)}</time><span>${e(x)}</span></li>`).join('')}</ol>`:''}
      ${links.length?`<p>The human inputs cover ${number(m.patterns)} ${m.patterns===1?'pattern':'patterns'} of work. Open a skill to see how it recurs.</p><div class="or-tags">${links.join('')}</div>`:''}
      <div class="or-inline">${entry?href(jumpProfile('record-'+entry.projectKey),'Open this project’s history ↗')+(entry.proof?ext(entry.proof,'Source at the time of review'):''):''}
       ${href(O+'/nodes','Compare all nodes →')}${href(jumpProfile('contribution/method'),'How names and dates are counted')}</div>
      </section>`
  }
  function activityIndex(options,z){
    const a=z.ecosystem,all=field.nodes.map(n=>({n,m:currentActivity(n.id)}));
    const title='The work behind '+number(all.length)+' Hapa nodes';
    const when=m=>m?.firstRequest||m?.firstReplyOnly||m?.repoCreated||m?.registered?.first||m?.lastChange||'9999';
    all.sort((x,y)=>when(x.m).localeCompare(when(y.m))||x.n.name.localeCompare(y.n.name));
    const dated=all.filter(({m})=>m).length;
    const subtotal=key=>all.filter(({m})=>activation(m)===key).length;
    return start('Calder Wong · Development record',title,
      'Start with an app or service. See what it does, when it appears in Calder’s conversations and which source or demo shows the result.',href(O,'View the full résumé ↗','or-outline'))+
      `<div class="or-tally or-activity-tally">${[
        ['input',subtotal('input'),'Named by Calder'],['reply',subtotal('reply'),'In replies only'],['source',subtotal('source'),'Project evidence only']
      ].map(([value,total,text])=>`<a href="${O}/nodes?trace=${value}"><strong>${number(total)}</strong>${text}</a>`).join('')}
      <a href="${jumpProfile('builds')}"><strong>${number(a.knownProjects)}</strong>All projects</a>
      <a href="${O}/builds"><strong>${number(a.chapters)}</strong>Design stories</a></div>
      <p class="or-bound">${number(dated)} nodes have an activity record as of ${date(talentModel().activity?.through||z.asOf)}. The first three counts group these nodes by where their names occur. The project directory covers these nodes, related editions, workflows and designs. Dates below show the earliest available request, or a reply or source date when no dated request matched.</p>
      <div class="or-inline">${href(O+'/proof','How topics connect →')}${href(O+'/guide','Follow a career decision →')}${doc(recordKey,'Counts and source notes')}</div>`+
      grid(options,{items:all,unit:'nodes',label:'Find a node',hint:'Tool, action, skill or year',
        facets:[['trace','Where it appears',Object.entries(outcomes).filter(([key])=>all.some(o=>activation(o.m)===key))],
          ['area','Chakra',field.centers.map(c=>[String(c.id),c.name])],
          ['footage','Demonstration',[['demo','Action demo'],['other','Other evidence']]]],
        match:({n,m},v)=>(!v.area||v.area===String(n.center))&&(!v.trace||v.trace===activation(m))&&(!v.footage||(n.demoCoverage==='action')===(v.footage==='demo')),
        search:({n,m})=>[n.id,n.name,n.summary,n.why,n.question,m?.firstRequest,m?.lastRequest,m?.firstReplyOnly,m?.repoCreated,m?.lastChange,...(m?.leading||[]).map(x=>x.label)].join(' '),
        render:({n,m})=>begin(project(n.id),n.name,n.summary,summaries(m))})
  }
