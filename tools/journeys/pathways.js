// A reading selection belongs to the visitor's tab. The atlas receives no project,
// account, prompt or chat history. Only mapped IDs can enter a link or a download.
const atlasPaths=(()=>{
  'use strict';
  const guide=/* BRIEF_GUIDE */null;
  const glosses=/* EDGE_NOTES */null;
  const sig=row=>JSON.stringify([row.source,row.target,row.status,row.reference,row.layer,row.label,row.what]);
  const explained=new Map();
  for(const row of glosses){
    const key=sig(row);
    explained.set(key,explained.has(key)?null:row.meaning)
  }
  const explain=row=>explained.get(sig(row))||null;
  const original=row=>explain(row)?`<details class="hc-original">
      <summary>Source wording</summary><p>${esc(row.what)}</p><small>${esc(row.reference)}</small></details>`:'';
  const limit=7, book=JSON.parse(document.getElementById('hapa-primer').textContent);
  const base='#origins/agents', byId=new Map([...field.nodes,...field.annotations].map(n=>[n.id,n]));
  const choices=[...byId.values()].sort((a,b)=>a.name.localeCompare(b.name));
  // A route can include a handbook or a shared specification. It belongs
  // in the reading list but never on the map or in the selection count.
  const reference=new Map(field.inventory.filter(r=>r.layer==='reference').map(r=>[r.id,r]));
  const extras=new Map();
  const sets=field.readingPaths.flatMap(([title,...rows])=>{
    if(new Set(rows.map(row=>row[0])).size!==rows.length||
      rows.some(([id])=>!byId.has(id)&&!reference.has(id)))return [];
    const stars=rows.filter(([id])=>byId.has(id));
    if(!stars.length||stars.length>limit)return [];
    const links=[];
    rows.forEach(([id],i)=>{
      if(byId.has(id))return;
      const r=reference.get(id);
      links.push({id,title:r.name,layer:r.layer,summary:r.summary,position:i+1,route:r.href,
        pointer:'/inventory/'+field.inventory.indexOf(r),stable:r.stable})
    });
    extras.set(title,links);
    return [[title,...stars]]
  });
  let picks=[];
  const resolve=ids=>{
    if(!Array.isArray(ids)||!ids.length||ids.length>limit||new Set(ids).size!==ids.length||
       Array.from(ids).some(id=>typeof id!=='string'||!byId.has(id))){
      throw new TypeError('Choose one to seven different node or role IDs from this map.')
    }
    return ids.map(id=>byId.get(id))
  };
  const few=ids=>ids.length?base+'?stars='+ids.map(encodeURIComponent).join(','):base;
  const linkFor=({document,pointer})=>'#origins/record/'+encodeURIComponent(document)+(pointer?'/'+encodeURIComponent(pointer):'');
  const titleOf=n=>n.layer==='role'?'Role':'Node';
  const limited=(items,limit)=>({total:items.length,items:items.slice(0,limit)});
  const presetFor=ids=>sets.find(([, ...rows])=>rows.length===ids.length&&rows.every(([id],i)=>id===ids[i]));
  function pack(ids){
    const selected=resolve(ids),index=field.origins,keys=new Set(ids);
    const references=n=>(index.byStar[n.id]||[]).map(r=>({
      document:r.document,pointer:r.pointer,title:r.title,basis:r.basis,route:linkFor(r)
    }));
    const here=presetFor(ids);
    const connections=field.edges.filter(e=>keys.has(e.source)&&keys.has(e.target));
    const counts=Object.create(null);
    for(const {status} of connections)counts[status]=(counts[status]||0)+1;
    const goal=(here&&guide.goals[ids.join(',')])||guide.custom;
    const handoff={...goal,counts,meaning:Object.fromEntries(Object.keys(counts).map(k=>[k,Object.hasOwn(guide.status,k)?guide.status[k]:'Check this status in the source edition.']))};
    const members=selected.map((n,i)=>{
      const c=field.centers.find(c=>c.id===n.center);
      const m=atlasTalents.snapshot(field,n.id);
      const refs=references(n),place=refs.findIndex(r=>r.document==='github-portfolio.json');
      if(place>0)refs.unshift(...refs.splice(place,1));
      const type=n.layer==='capability'?'nodes':'annotations';
      // The map routes an action recorded for a role to its owning app.
      // Preserve both identities and count the recording only once.
      const clips=(n.clips||[]).filter(k=>{
        const rid=deckData[k]?.appId;
        return rid===n.id||(rid&&n.primaryAction===k&&n.actionFrom===rid&&byId.get(rid)?.actionOwner===n.id)
      });
      return {id:n.id,layer:n.layer,name:n.name,route:n.href,chakra:c.name,question:n.question,
        summary:n.summary,why:n.why,readingNote:here?.[i+1][1]||null,
        example:{kind:n.exampleKind,...n.example},demo:{coverage:n.demoCoverage||null,
          actionOwner:n.actionOwner||null,earlierTour:n.priorTour||null,
          recordings:clips.map(k=>({id:k,title:deckData[k].name,recordedFor:deckData[k].appId,classification:deckData[k].classification||null,
            kind:deckData[k].kind||null,sha256:deckData[k].digest||null}))},
        source:{file:'ecosystem.json',pointer:'/'+type+'/'+field[type].indexOf(n),stable:n.stable,
          githubId:n.githubId||null,repository:n.visibility==='public'?n.repoLink||null:null},
        activity:m?{requestsNamingProject:m.requests??null,replyOnly:m.replyOnly??null,
          firstNamedInRequest:m.firstRequest||null,lastNamedInRequest:m.lastRequest||null,
          sourceRevision:m.revision||null,route:'#origins/project/'+n.id,
          ...(m.edition?{edition:m.edition,through:m.through,document:m.document,pointer:m.pointer}:{})}:null,
        evidence:limited(refs,3),
        otherConnections:limited(field.edges.filter(e=>(e.source===n.id&&!keys.has(e.target))||(e.target===n.id&&!keys.has(e.source)))
          .map(e=>({source:e.source,target:e.target,status:e.status,label:e.label,reference:e.reference})),2)}
    });
    return structuredClone({
      schema:guide.schema,route:few(ids),readingPath:here?.[0]||null,purpose:guide.purpose,
      edition:{mapDate:field.asOf,contributionDate:index.contributions.date,
        resumeRevision:index.source.revision,resumeSHA256:index.digest},
      members,readingReferences:extras.get(here?.[0])||[],handoff,connections,
      connectionNotes:field.edges.flatMap((e,i)=>keys.has(e.source)&&keys.has(e.target)?
        [{pointer:'/edges/'+i,meaning:explain(e)}]:[]),
      principles:book.chapters.map(c=>({id:c.id,route:c.route,principle:c.title,meaning:c.lead})),
      ...(ids.length===atlasLearning.group.length&&atlasLearning.group.every(id=>keys.has(id))?{illustration:atlasLearning.read()}:{}),
      interpretation:index.rules,followUp:guide.followUp
    })
  }
  const bytes=value=>new TextEncoder().encode(JSON.stringify(value,null,2)+'\n').length;
  const human=ids=>readingPage(pack(ids));
  function locate(ids){
    try{
      const digest=pack(ids);
      picks=[...ids];return digest
    }catch{return null}
  }
  function item(n){
    if(!n||!byId.has(n.id))return '';
    return `<div class="h-pin" data-key="${esc(n.id)}">${pin(n.id)}</div>`
  }
  function pin(id){
    const set=picks.includes(id),full=!set&&picks.length>=limit;
    return `<button type="button" data-save-star aria-pressed="${set}" ${full?'disabled':''}>${set?'✓ In brief':full?'Brief full':'＋ Add to brief'}</button>
      <a href="${few(picks)}">${picks.length?'View brief ('+picks.length+')':'For agents'} ↗</a>`
  }
  const summary=()=>`<div class="h-collection" id="h-collection">${selection()}</div>`;
  function members(ids){
    return resolve(ids).map((n,i)=>`<li style="--tone:${tone(n.center)}">
      <a href="${n.href}">${lotus(n.center,tone(n.center))}<span><small>${centers.find(x=>x.id===n.center).term} · ${titleOf(n)}</small>
      <b>${esc(n.name)}</b><span>${esc(presetFor(ids)?.[i+1][1]||n.summary)}</span></span></a>
      <button type="button" data-unpin="${n.id}" aria-label="Remove ${esc(n.name)} from brief">×</button></li>`).join('')
  }
  function sources(digest){
    if(!digest.readingReferences.length)return '';
    return `<div class="hc-footnote"><b>Read alongside the stars</b>${digest.readingReferences.map(row=>
      `<a href="${esc(row.route)}">${esc(row.title)} <span>Reference ↗</span></a>
      <p>${esc(row.summary)}</p>`).join('')}</div>`
  }
  const labelOf=status=>status==='proposed'?'Proposed':Object.hasOwn(dataLabel,status)?dataLabel[status]:status;
  const name=id=>byId.get(id)?.name||id;
  const titleOfPack=p=>p.readingPath||(p.members.length===1?p.members[0].name:'Selected tools and roles');
  const countOf=p=>p.members.length+' selected · '+p.connections.length+' direct '+(p.connections.length===1?'connection':'connections');
  function statusBar(p){
    return Object.entries(p.handoff.counts).map(([key,n])=>
      `<b data-proof="${esc(key)}">${n} ${esc(labelOf(key).toLowerCase())}</b>`).join('')
  }
  function shortNotes(p){
    return Object.entries(p.handoff.meaning).map(([key,text])=>
      `<div><strong>${esc(labelOf(key))}</strong> ${esc(text)}</div>`).join('')
  }
  function titleFor(p){
    const owner=p.members.find(x=>x.id===p.handoff.owner);
    return owner?`<a href="${owner.route}">Record owner · ${esc(owner.name)} ↗</a>`:''
  }
  // The printable document has no script, storage or remote dependencies.
  // Escape the nested document's body and closing tags in source so atlas maintenance
  // can still locate the single outer body when adding a practice badge.
  function readingPage(p){
    const h=p.handoff,lead=byId.get(h.lead||p.members[0].id);
    const summary=p.members.map(m=>{
      const c=byId.get(m.id).center;
      return `<li style="--ink:${tone(c)}">
        <small>${esc(m.chakra)} · ${m.layer==='role'?'Role':'Tool'}</small>
        <h3>${esc(m.name)}</h3>
        ${m.readingNote?`<strong>${esc(m.readingNote)}</strong>`:''}
        <p>${esc(m.summary)}</p><code>${esc(m.source.file+m.source.pointer)} · ${esc(m.route)}</code>
        ${m.evidence.items.length?`<code>${esc(m.evidence.items[0].document+' '+m.evidence.items[0].pointer)}</code>`:''}
        </li>`
    }).join('');
    const links=p.connections.map((edge,i)=>`<li>
      <small>${esc(labelOf(edge.status))}</small>
      <h3>${esc(name(edge.source))} → ${esc(name(edge.target))}</h3>
      <p>${esc(p.connectionNotes[i].meaning||edge.what)}</p>
      <code>${esc(edge.reference)} · ecosystem.json${esc(p.connectionNotes[i].pointer)}</code>
    </li>`).join('');
    const citations=p.readingReferences.map(x=>`<p><strong>${esc(x.title)}</strong> · ${esc(x.summary)}</p><code>ecosystem.json${esc(x.pointer)}</code>`).join('');
    return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${esc(titleOfPack(p))} · Hapa reading brief</title>
<style>
*{box-sizing:border-box}
body{--muted:#b9cce2;--gold:#ffda98;--line:#a9cdff42;--ink:${tone(lead.center)};margin:0 auto;max-width:920px;background:#071122;color:#f9f4e8;font:16px/1.55 system-ui,sans-serif;padding:clamp(18px,5vw,55px);overflow-wrap:anywhere}
header{background:radial-gradient(circle at 88% 18%,#3d3f684f,transparent 46%),linear-gradient(130deg,#111f35,#091429);border:1px solid var(--line);padding:clamp(18px,4vw,38px);border-left:3px solid var(--ink)}
header svg{float:right;width:clamp(60px,14vw,110px);margin:0 0 16px 16px}
h1,h2,h3{font-family:Georgia,serif;font-weight:400;line-height:1.1;letter-spacing:-.025em;text-wrap:balance}
h1{font-size:clamp(34px,6vw,64px);margin:.34em 0}
h2{font-size:30px;margin-top:1.4em}
h3{font-size:23px;margin:.32em 0}
p{margin:.52em 0}
small,code{color:var(--muted);font:13px/1.6 ui-monospace,monospace}
small{letter-spacing:.07em;text-transform:uppercase;color:var(--gold)}
code{display:block;margin-top:6px}
strong,b,a{color:var(--gold)}
b{display:inline-block;border:1px solid var(--line);margin:5px 8px 0 0;padding:4px 9px;font-size:14px}
ol,ul{list-style:none;padding:0}
li{border-top:1px solid var(--line);padding:16px 0;break-inside:avoid}
ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:12px}
ol li{border-left:2px solid var(--ink);background:#0e1b31;padding:16px}
ol small{color:var(--ink)}
aside{margin:20px 0;padding:0 18px;border-left:2px solid var(--gold)}
footer{border-top:1px solid var(--line);padding-top:20px;margin-top:30px}
@media print{body,header,ol li{color:#142437;background:white;--line:#9aaab8;--muted:#314051;--gold:#744514}ol li{--ink:#244a63!important}body{padding:0;font-size:11pt}h1{font-size:28pt}h2,h3{break-after:avoid}h2{font-size:19pt}header svg{color:#51428f!important}}
<\/style><\/head>\x3cbody>
<header>${lotus(lead.center,tone(lead.center))}<small>Hapa · Reading brief</small>
<h1>${esc(titleOfPack(p))}</h1><p>${esc(h.takeaway)}</p>
${h.owner?`<strong>Record owner · ${esc(name(h.owner))}</strong>`:''}
<p>${countOf(p)}</p>${statusBar(p)}</header>
<main><aside><small>For your project</small><p>${esc(h.question)}</p><p>${esc(h.check)}</p></aside>
<h2>What each one does</h2><ol>${summary}</ol>
${citations?'<h2>Related reference</h2>'+citations:''}
<h2>What connects them</h2>
${links?shortNotes(p)+'<ul>'+links+'</ul>':'<p>No direct exchange is recorded between these selections. Read them as separate capabilities.</p>'}
<h2>What to ask your agent for</h2><p>${esc(p.followUp.forAgent)}</p>
</main><footer><small>Source edition · ${esc(p.edition.mapDate)}</small>
<p>Use the paths above in the same edition of Hapa Constellations. The map lives in ecosystem.json. Other document pointers refer to records in Living-Resume.json. Open index.html with this fragment to inspect the selection.</p>
<code>${esc(p.route)}</code>
<code>Résumé revision · ${esc(p.edition.resumeRevision)}</code>
<code>Résumé SHA-256 · ${esc(p.edition.resumeSHA256)}</code>
</footer><\/body><\/html>\n`
  }
  function savePage(){
    const file=new Blob([human(picks)],{type:'text/html;charset=utf-8'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(file);
    a.download='Hapa-reading-brief.html';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3500)
  }
  function preview(p){
    const bytesText=n=>n.toLocaleString('en-US')+' bytes';
    const humanSize=bytesText(new Blob([readingPage(p)]).size);
    const who=titleFor(p);
    const links=p.connections.map((c,i)=>`<li><b>${esc(name(c.source))} → ${esc(name(c.target))}</b>
      <span>${esc(labelOf(c.status))}</span><p>${esc(p.connectionNotes[i].meaning||c.what)}</p>
      <small>${esc(c.reference)} · ecosystem.json${esc(p.connectionNotes[i].pointer)}</small>${original(c)}</li>`).join('');
    return `<div class="hb-packet" tabindex="-1">
      <div class="hb-copy">
        <div class="h-brief-head"><small class="or-eyebrow">${countOf(p)}</small><button type="button" data-empty>Clear selection</button></div>
        <h2>${esc(titleOfPack(p))}</h2>
        <p>${esc(p.handoff.takeaway)}</p>
        <div class="hb-flags">${who}${statusBar(p)}</div>
        <div class="hb-next"><strong>For your project</strong><p>${esc(p.handoff.question)}</p>
          <p>${esc(p.handoff.check)}</p></div>
      </div>
      <div class="hb-save">
        <div class="h-send">
          <button type="button" data-human>Save reading brief ↓<small>HTML · ${humanSize}</small></button>
          <button type="button" data-pack>Save agent brief ↓<span>JSON · ${bytesText(bytes(p))}</span></button>
          <button type="button" data-read-pack aria-expanded="false" aria-controls="h-packed">View JSON</button>
          <a href="${few(picks)}">Link to this selection ↗</a>
        </div>
        <div class="hc-cta"><a href="${few(picks).replace(base,'#sky/brief')}">Map this selection <span>↗</span></a></div>
      </div></div>
      <div id="h-packed" class="h-payload" hidden><pre tabindex="0">${esc(JSON.stringify(p,null,2))}</pre></div>
      ${links?`<details class="h-evidence"><summary>Inspect ${p.connections.length} ${p.connections.length===1?'exchange':'exchanges'} and sources</summary>
          <div class="hb-legend">${shortNotes(p)}</div><ul>${links}</ul></details>`:
        '<p class="h-small">No direct exchange is recorded between these selections. Read them as separate capabilities.</p>'}
      <ol class="h-gather">${members(picks)}</ol>${sources(p)}`
  }
  function selection(){
    const current=picks.length?pack(picks):null;
    const options=sets.map(([title,...members],i)=>{
      const ids=members.map(([id])=>id);
      const lead=guide.goals[ids.join(',')]?.lead||ids[0];
      const c=byId.get(lead).center;
      return `<button type="button" data-path="${i}" aria-pressed="${current?.readingPath===title}" style="--path-tone:${tone(c)}">
        ${lotus(c,tone(c))}<span>${esc(title)}</span></button>`
    }).join('');
    return `<div class="h-racks" role="group" aria-label="Replace selection with a reading path">${options}</div>
      ${current?preview(current):''}
      <div class="h-choose">
        <label for="h-choose">${current?'Add a star':'Or choose your own tools'}</label>
        <select id="h-choose" ${picks.length>=limit?'disabled':''}>
          <option value="">${picks.length>=limit?'Remove a selection to add another':'Choose a node or role…'}</option>
          ${choices.filter(n=>!picks.includes(n.id)).map(n=>`<option value="${n.id}">${esc(n.name)} · ${titleOf(n)}</option>`).join('')}</select>
        <small>${picks.length} of ${limit} selected</small><a href="#index">Explore tools ↗</a>
      </div>
      <p class="h-small">${current?'Open the HTML to read or print. Give the JSON to your agent along with your goal.':'Each goal groups a few tools and shows what evidence connects them.'} The link carries only your chosen IDs. Your own project details stay with you.</p>`
  }
  function open(params){
    let invalid=false;
    if(params.has('stars')){
      const ids=params.get('stars').split(',');
      try{if(params.getAll('stars').length!==1)throw Error();resolve(ids);picks=ids}catch{invalid=true}
    }
    return `<section class="h-office" aria-label="Prepare an agent brief">
      <p class="h-status" role="status">${invalid?'This link contains an invalid selection. Your current brief is unchanged.':''}</p>
      ${summary()}</section>`
  }
  function update(message,focus){
    const stage=app.querySelector('.h-office');
    if(stage){
      stage.querySelector('#h-collection').innerHTML=selection();
      stage.querySelector('.h-status').textContent=message;
      try{const url=few(picks);history.replaceState(history.state,'',url);entryPage=url}catch{}
      const next=stage.querySelector(focus||'#h-choose');
      (next?.disabled?stage.querySelector('[data-unpin]'):next)?.focus({preventScroll:true})
    }
    app.querySelectorAll('.h-pin[data-key]').forEach(el=>{
      const focus=el.contains(document.activeElement);
      el.innerHTML=pin(el.dataset.key);
      if(focus)el.querySelector('button')?.focus({preventScroll:true})
    });
    document.querySelectorAll('[data-brief-link]').forEach(el=>{
      el.setAttribute('href',few(picks));el.textContent=picks.length?'Your brief ('+picks.length+') ↗':'For your agent ↗'
    })
  }
  document.addEventListener('change',ev=>{
    const el=ev.target;if(el.id!=='h-choose'||!byId.has(el.value)||picks.length>=limit||picks.includes(el.value))return;
    picks.push(el.value);update(byId.get(el.value).name+' added.')
  });
  document.addEventListener('click',ev=>{
    const b=ev.target.closest?.('button');
    if(!b||!app.contains(b))return;
    if(b.hasAttribute('data-save-star')){
      const id=b.closest('.h-pin')?.dataset.key;
      if(!byId.has(id))return;
      if(picks.includes(id))picks=picks.filter(x=>x!==id);
      else if(picks.length<limit)picks.push(id);
      update('');if(ev.isTrusted)mapSounds.read(byId.get(id).center+2)
    }
    if(!b.closest('.h-office'))return;
    if(b.hasAttribute('data-path')){
      const i=Number(b.dataset.path);if(!sets[i])return;
      picks=sets[i].slice(1).map(r=>r[0]);
      update(sets[i][0]+' selected.','[data-path="'+i+'"]');
      const panel=app.querySelector('.hb-packet');
      if(panel&&panel.getBoundingClientRect().bottom>innerHeight){
        panel.scrollIntoView({block:'start',behavior:'instant'});panel.focus({preventScroll:true})
      }
      if(ev.isTrusted)mapSounds.read(i+3,1)
    }
    if(b.hasAttribute('data-unpin')){
      picks=picks.filter(x=>x!==b.dataset.unpin);update('Removed. '+picks.length+' selected.')
    }
    if(b.hasAttribute('data-empty')){picks=[];update('Selection cleared.')}
    if(b.hasAttribute('data-human')&&picks.length)savePage();
    if(b.hasAttribute('data-pack')&&picks.length)download('Hapa-reading-brief.json',pack(picks));
    if(b.hasAttribute('data-read-pack')){
      const el=app.querySelector('.h-payload');el.hidden=!el.hidden;
      b.textContent=el.hidden?'View JSON':'Hide JSON';
      b.setAttribute('aria-expanded',String(!el.hidden))
    }
  });
  return {pack,human,open,item,locate,sources,explain,original,few:()=>few(picks),label:()=>picks.length?'Your brief ('+picks.length+') ↗':'For your agent ↗'}
})();
