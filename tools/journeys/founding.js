  // Only the previously reviewed HTML hash can run. Everything else in the
  // source library is inert data. The isolated frame cannot read the atlas.
  const presentation=/* PREVIEW_INDEX */null;
  const recordKey='contributions.json';
  let retirePresentation=null;
  function profileView(){
    return '<h1 tabindex="-1" class="or-hidden-name">Calder Wong’s Living Résumé</h1>'+
      '<div class="or-presentation"><p role="status">Opening the character sheet…</p>'+
      '<iframe title="Calder Wong · Hapa founding record and complete Living Résumé" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals" referrerpolicy="no-referrer" allow="autoplay"></iframe></div>';
  }
  let metricFetch, metricValue;
  function resumeMetrics(){
    return metricFetch??=(async()=>{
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
    })().then(value=>{metricValue=value;return value})
  }
  const frozenMetrics=()=>{
    const d=data[recordKey], y=d.learning.channels.youtube;
    return {asOf:d.asOf,youtube:{watched:y.items,watchEvents:y.events,transcribed:y.transcriptItems,
      transcriptWords:y.transcriptWords,historyImportedThrough:y.importThrough},snapshot:true}
  };
  // This function is embedded inside the sandbox. It has no access to map state.
  function client(anchor,knownDocuments,knownProjects,metrics){
    'use strict';
    window.hapaAtlasAvailable=true;
    window.hapaAtlasProjects=knownProjects;
    const send=(type,extra={})=>parent.postMessage({source:'living-resume',type,...extra},'*');
    let pending=null;
    window.profileHostSource=key=>{
      if(key!=='public-media-catalog.json')return Promise.reject(new Error('Unbundled resource'));
      if(!pending)pending=new Promise(resolve=>{
        const receive=event=>{
          if(event.source!==parent||event.data?.type!=='atlas-catalog')return;
          window.removeEventListener('message',receive);
          resolve({ok:true,json:async()=>event.data.payload})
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
      if(metrics.conversations){
        const c=metrics.conversations;
        el('.cr-totals button:not([data-measure]) strong',n(c.exchanges));
        el('.cr-totals button:not([data-measure]) span',n(c.threads)+' conversations');
        el('.cr-totals [data-measure=sentWords] strong',n(c.sentWords));
        el('.cr-totals [data-measure=replyWords] strong',n(c.replyWords));
        el('.cr-track [data-insight=cards] strong',n(metrics.cards.wiki));
        el('.cr-track [data-insight=cards] small',n(metrics.cards.indexed)+' cards indexed in Second Brain (separate scope)');
        el('.cr-track [data-insight=skills] strong',n(metrics.skills.personal));
        el('.cr-track [data-insight=skills] small',n(metrics.skills.crossConversation)+' recur across conversations');
      }
      el('.cr-track [data-insight=nodes] b','Entries on this map');
      el('.cr-track [data-insight=nodes] small',metrics.registrations===undefined?'Pinned map edition':n(metrics.registrations)+' Second Brain registrations (separate scope)');
      const note=document.createElement('p');
      note.className='cr-code';
      const stale=Date.now()-Date.parse(metrics.asOf)>2*86400000;
      note.textContent=(metrics.snapshot?'Pinned offline figures':stale?'Last synced figures (not current)':'Second Brain and wiki counts synced')+
        ' · '+metrics.asOf+' UTC. YouTube history imported through '+y.historyImportedThrough+
        '. Charts, project directory, and detailed records remain the reviewed edition.';
      document.querySelector('.cr-ledger')?.before(note);
    }
    window.addEventListener('DOMContentLoaded',()=>{
      presentCounts();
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
  async function openPresentation(anchor){
    const stage=app.querySelector('.or-presentation'),frame=stage.querySelector('iframe');
    let live=true,resize,supplied=false;
    const cleanup=()=>{live=false;window.removeEventListener('message',receive);window.removeEventListener('resize',resize);};
    retirePresentation=cleanup;
    const receive=event=>{
      if(!live||!frame.isConnected||event.source!==frame.contentWindow||event.origin!=='null')return;
      const m=event.data;
      if(!m||m.source!=='living-resume')return;
      if(m.type==='catalog'&&!supplied){
        supplied=true;
        frame.contentWindow.postMessage({type:'atlas-catalog',payload:data[M]},'*');
      }else if(m.type==='ready'){
        stage.classList.add('or-presented');stage.querySelector('[role=status]')?.remove();
      }else if(m.type==='document'&&typeof m.doc==='string'&&Object.hasOwn(data,m.doc)){
        location.hash=path(m.doc);
      }else if(m.type==='nodes'){
        location.hash=O+'/nodes'
      }else if(m.type==='repo'&&typeof m.projectKey==='string'){
        const p=data[G].projects.findIndex(x=>x.projectKey===m.projectKey);
        if(p<0)return;
        const sid=mappedProject(p);
        if(sid)location.hash=project(sid);
      }
    };
    resize=()=>{frame.style.height=Math.max(330,Math.floor(innerHeight-stage.getBoundingClientRect().top))+'px'};
    window.addEventListener('resize',resize,{passive:true});
    resize();
    const raw=data['index.html'];
    try{
      if(!crypto.subtle||packet.files['index.html'].sha256!==idx.profileDigest)throw Error('Unreviewed edition');
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
      if([...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('')!==idx.profileDigest)throw Error('Edition mismatch');
      if(!live||!frame.isConnected)return;
      const css=getComputedStyle(document.documentElement).getPropertyValue('--cj-sheet');
      const portrait=css.match(/data:image\/jpeg;base64,[a-zA-Z0-9+/=]+/);
      if(!portrait)throw Error('No portrait');
      const media={'assets/avatar-cast/cj-operator.png':portrait[0]};
      for(const [key,member] of Object.entries(presentation.members)){
        if(packet.files[key]?.blob!==member.source)throw Error('New source media');
        media[key]='data:'+(key.endsWith('.mp4')?'video/mp4':'image/jpeg')+';base64,'+member.payload
      }
      const figures=await resumeMetrics() || frozenMetrics();
      if(!live||!frame.isConnected)return;
      const program='('+client.toString()+')('+JSON.stringify(/^[a-zA-Z0-9_-]+(?:\/[a-z]+)?$/.test(anchor)?anchor:'')+','+
        JSON.stringify(Object.keys(data).filter(name=>/^[a-zA-Z0-9._ /-]+$/.test(name)))+','+
        JSON.stringify(data[G].projects.filter((p,i)=>mappedProject(i)).map(p=>p.projectKey))+','+JSON.stringify(figures)+')';
      const head='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:; connect-src \'none\'; form-action \'none\'; base-uri \'none\'">'+
        '<style>.record{padding-top:clamp(15px,1.6vw,28px)!important}.record .cr-head{margin-bottom:18px}.record .cr-portrait{max-width:193px}.record .cr-ledger{padding-block:17px}.record .cr-chart{height:56px}.record .cr-track{margin-block:11px 12px}.record .cr-track button{padding-block:13px}@media(max-width:820px){.record .cr-chart{height:40px}.record .cr-ledger{padding-block:12px}.record .cr-track button{padding-block:10px}}@media(max-width:570px){.record{padding-top:10px!important}.record .cr-head{margin-bottom:10px}.record .cr-ledger{padding-block:9px}.record .cr-chart{height:34px}.record .cr-totals{margin-top:10px}.record .cr-chart-footer{margin-top:22px}.record .cr-track{margin-block:9px}.record .cr-track button{padding:8px 9px}.record .cr-track strong{margin:4px 0 2px}.record .cr-nav{margin-top:8px}}<'+'/style>'+
        '<script>'+program+'<'+'/script>';
      // Use a single bounded, versioned set of local previews. No fallback to a network asset.
      const doc=raw.replace(/\.\/(assets\/[a-zA-Z0-9./_-]+\.(?:mp4|png|jpg))/g,(_,k)=>media[k]||'')
        .replace('<head>',()=>'<head>'+head);
      if(!doc.includes(program))throw Error('Missing presentation entry point');
      window.addEventListener('message',receive);
      frame.srcdoc=doc
    }catch(err){
      if(!live||!frame.isConnected)return;
      cleanup();stage.innerHTML='<div class="or-width"><p>The original layout needs a verified local copy. The complete records remain available here.</p><div class="or-inline">'+href(O+'/guide','Open the reading guide')+href(O+'/nodes','Browse node records')+ext(root.site,'Open the published résumé')+'</div></div>'
    }
  }
  const currentActivity=sid=>idx.contributions?.byStar[sid];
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
      ${tag('Second Brain · '+date(idx.contributions.date))}<h2>How the work took shape</h2>
      <p>${statement}${m.titleOnly?' The title alone matches in '+number(m.titleOnly)+' more.':''}</p>
      ${evidence.map(([d,i])=>`<div class="or-request">${tag(date(d.date)+' · Recorded direction')}<h3>${e(d.title)}</h3><p>${e(d.detail)}</p>${item(recordKey,'/decisionTrail/'+i,'Decision record ↗')} ${href(jumpProfile('practice-'+d.date),'Skill and related book →')}</div>`).join('')}
      ${sequence.length?`<ol class="or-dates">${sequence.map(([d,x])=>`<li><time>${date(d)}</time><span>${e(x)}</span></li>`).join('')}</ol>`:''}
      ${links.length?`<p>The requests touch ${number(m.patterns)} ${m.patterns===1?'pattern':'patterns'} of work. Open a skill to see how it recurs.</p><div class="or-tags">${links.join('')}</div>`:''}
      <div class="or-inline">${entry?href(jumpProfile('record-'+entry.projectKey),'Open this project’s history ↗')+(entry.proof?ext(entry.proof,'Source at the time of review'):''):''}
       ${href(O+'/nodes','Compare all nodes →')}${href(jumpProfile('contribution/method'),'How names and dates are counted')}</div>
      </section>`
  }
  function activityIndex(options){
    const z=data[recordKey],a=z.ecosystem,all=field.nodes.map(n=>({n,m:currentActivity(n.id)}));
    const title='The work behind '+number(all.length)+' Hapa nodes';
    const when=m=>m?.firstRequest||m?.firstReplyOnly||m?.repoCreated||m?.registered?.first||m?.lastChange||'9999';
    all.sort((x,y)=>when(x.m).localeCompare(when(y.m))||x.n.name.localeCompare(y.n.name));
    const dated=all.filter(({m})=>m).length;
    return start('Calder Wong · Development record',title,
      'Start with an app or service. See what it does, when it appears in Calder’s conversations and which source or demo shows the result.',href(O,'View the full résumé ↗','or-outline'))+
      `<div class="or-tally or-activity-tally">${[
        ['input',a.nodeNames.asked,'Named by Calder'],['reply',a.nodeNames.replyOnly,'In replies only'],['source',a.nodeNames.noText,'Project evidence only']
      ].map(([value,total,text])=>`<a href="${O}/nodes?trace=${value}"><strong>${number(total)}</strong>${text}</a>`).join('')}
      <a href="${jumpProfile('builds')}"><strong>${number(a.knownProjects)}</strong>All projects</a>
      <a href="${O}/builds"><strong>${number(a.chapters)}</strong>Design stories</a></div>
      <p class="or-bound">${number(dated)} nodes have an activity record as of ${date(z.asOf)}. The first three counts group these nodes by where their names occur. The project directory covers these nodes, related editions, workflows and designs. Dates below show the earliest available request, or a reply or source date when no dated request matched.</p>
      <div class="or-inline">${href(O+'/proof','How topics connect →')}${href(O+'/guide','Follow a career decision →')}${doc(recordKey,'Counts and source notes')}</div>`+
      grid(options,{items:all,unit:'nodes',label:'Find a node',hint:'Tool, action, skill or year',
        facets:[['trace','Where it appears',Object.entries(outcomes).filter(([key])=>all.some(o=>activation(o.m)===key))],
          ['area','Chakra',field.centers.map(c=>[String(c.id),c.name])],
          ['footage','Demonstration',[['demo','Action demo'],['other','Other evidence']]]],
        match:({n,m},v)=>(!v.area||v.area===String(n.center))&&(!v.trace||v.trace===activation(m))&&(!v.footage||(n.demoCoverage==='action')===(v.footage==='demo')),
        search:({n,m})=>[n.id,n.name,n.summary,n.why,n.question,m?.firstRequest,m?.lastRequest,m?.firstReplyOnly,m?.repoCreated,m?.lastChange,...(m?.leading||[]).map(x=>x.label)].join(' '),
        render:({n,m})=>begin(project(n.id),n.name,n.summary,summaries(m))})
  }
