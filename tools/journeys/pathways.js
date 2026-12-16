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
    const members=selected.map((n,i)=>{
      const c=field.centers.find(c=>c.id===n.center);
      const m=index.contributions.byStar[n.id];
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
          sourceRevision:m.revision||null,route:'#origins/project/'+n.id}:null,
        evidence:limited(refs,3),
        otherConnections:limited(field.edges.filter(e=>(e.source===n.id&&!keys.has(e.target))||(e.target===n.id&&!keys.has(e.source)))
          .map(e=>({source:e.source,target:e.target,status:e.status,label:e.label,reference:e.reference})),2)}
    });
    return structuredClone({
      schema:guide.schema,route:few(ids),readingPath:here?.[0]||null,purpose:guide.purpose,
      edition:{mapDate:field.asOf,contributionDate:index.contributions.date,
        resumeRevision:index.source.revision,resumeSHA256:index.digest},
      members,readingReferences:extras.get(here?.[0])||[],connections:field.edges.filter(e=>keys.has(e.source)&&keys.has(e.target)),
      connectionNotes:field.edges.flatMap((e,i)=>keys.has(e.source)&&keys.has(e.target)?
        [{pointer:'/edges/'+i,meaning:explain(e)}]:[]),
      principles:book.chapters.map(c=>({id:c.id,route:c.route,principle:c.title,meaning:c.lead})),
      ...(ids.length===atlasLearning.group.length&&atlasLearning.group.every(id=>keys.has(id))?{illustration:atlasLearning.read()}:{}),
      interpretation:index.rules,followUp:guide.followUp
    })
  }
  const bytes=value=>new TextEncoder().encode(JSON.stringify(value,null,2)+'\n').length;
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
  function selection(){
    const current=picks.length?pack(picks):null,used=current?bytes(current):null;
    const exact=current?.connections.length;
    const links=current?.connections.map(c=>`<li><b>${esc(byId.get(c.source).name)} → ${esc(byId.get(c.target).name)}</b>
      <span>${esc(dataLabel[c.status]||c.status)}</span><p>${esc(explain(c)||c.what)}</p><small>${esc(c.reference)}</small>${original(c)}</li>`).join('');
    return `<div class="h-brief-head"><div>
        <span class="or-eyebrow">For your agent &nbsp; / &nbsp; ${picks.length} of ${limit} selected</span>
        <h2>${esc(current?.readingPath||'Make a reading brief')}</h2></div>
        ${current?'<button type="button" data-empty>Clear selection</button>':''}</div>
      <p>Choose a reading path or add a few stars. Give the downloaded file to your agent and describe your project there. Your selection stays in this tab and its link.</p>
      <div class="h-racks" role="group" aria-label="Replace selection with a reading path">${sets.map(([title],i)=>
        `<button type="button" data-path="${i}" aria-pressed="${current?.readingPath===title}">${esc(title)}</button>`).join('')}</div>
      <div class="h-choose"><label for="h-choose">Add a star</label><select id="h-choose" ${picks.length>=limit?'disabled':''}>
        <option value="">${picks.length>=limit?'Remove a selection to add another':'Choose a node or role…'}</option>
        ${choices.filter(n=>!picks.includes(n.id)).map(n=>`<option value="${n.id}">${esc(n.name)} · ${titleOf(n)}</option>`).join('')}</select>
        <a href="#index">Browse the directory ↗</a></div>
      ${current?`<div class="hc-cta"><a href="${few(picks).replace(base,'#sky/brief')}">Map this selection <span>↗</span></a>
        <span>${exact?`${exact} direct ${exact===1?'connection':'connections'} to explore`:'See where your choices belong'}</span></div>
        <ol class="h-gather">${members(picks)}</ol>${sources(current)}
        ${exact?`<details class="h-evidence"><summary>${exact} mapped ${exact===1?'connection':'connections'} within this selection</summary>
          <ul>${links}</ul></details>`:'<p class="h-small">No direct connections are mapped within this selection.</p>'}
        <p class="h-small">Reading order does not establish a working integration. The file includes explanations, examples, the seven principles and pointers into the published evidence.</p>
        <div class="h-send"><button class="or-fill" type="button" data-pack>Save brief ↓</button>
          <span>JSON · ${used.toLocaleString('en-US')} bytes</span>
          <button type="button" data-read-pack aria-expanded="false" aria-controls="h-packed">View JSON</button>
          <a href="${few(picks)}">Link to this selection ↗</a></div>
        <div id="h-packed" class="h-payload" hidden><pre tabindex="0">${esc(JSON.stringify(current,null,2))}</pre></div>`:
        '<p class="h-small">A brief contains one to seven selections. For every project and source, use the complete context below.</p>'}`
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
      if(ev.isTrusted)mapSounds.read(i+3,1)
    }
    if(b.hasAttribute('data-unpin')){
      picks=picks.filter(x=>x!==b.dataset.unpin);update('Removed. '+picks.length+' selected.')
    }
    if(b.hasAttribute('data-empty')){picks=[];update('Selection cleared.')}
    if(b.hasAttribute('data-pack')&&picks.length)download('Hapa-reading-brief.json',pack(picks));
    if(b.hasAttribute('data-read-pack')){
      const el=app.querySelector('.h-payload');el.hidden=!el.hidden;
      b.textContent=el.hidden?'View JSON':'Hide JSON';
      b.setAttribute('aria-expanded',String(!el.hidden))
    }
  });
  return {pack,open,item,locate,sources,explain,original,few:()=>few(picks),label:()=>picks.length?'Your brief ('+picks.length+') ↗':'For your agent ↗'}
})();
