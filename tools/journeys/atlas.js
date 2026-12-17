// Positions, names, filters and targets come from the published graph.
const atlasDesign=(()=>{
  'use strict';
  const root=document.documentElement;
  const make=(tag,style,body='')=>{
    const el=document.createElement(tag);
    el.className=style;el.innerHTML=body;return el
  };
  const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*360/n,i)).join('');
  const star='M0 -7Q.8 -1 6 0Q.8 1 0 7Q-.8 1 -6 0Q-.8 -1 0 -7Z';
  // Decorative sight ring, engraved with the same divisions in both views.
  function ring(detail=false){
    const jewel=radius=>`<path transform="translate(0,-${radius})" d="${star}" fill="currentColor" stroke="none"/>`;
    return `<svg class="h-ring" viewBox="-202 -202 404 404" fill="none" aria-hidden="true" focusable="false" stroke-width=".85" stroke="currentColor">
      <g opacity=".57"><circle r="180"/><circle r="170" opacity=".5"/>
      <circle r="149" stroke-dasharray="1.5 4.35"/>
      ${series(12,a=>`<path transform="rotate(${a})" d="M0 -170L5 -180L0 -191L-5 -180Z M-8 -170L0 -162L8 -170"/>`)}</g>
      <g class="h-spinner">${series(detail?96:48,(a,i)=>`<path transform="rotate(${a})" d="M0 -180v${i%4?4:9}" opacity="${i%4?.46:.8}"/>`)}
      ${series(4,a=>`<g transform="rotate(${a})">${jewel(181)}<circle cy="-181" r="10" stroke-dasharray="12 3.7" opacity=".58"/></g>`)}</g>
      <g class="h-lotus" opacity=".42">${series(12,a=>`<path transform="rotate(${a})" d="M0 -162 Q48 -137 0 -87 Q-48 -137 0 -162 Z"/>`)}</g>
      <circle r="136" opacity=".5"/><circle r="132"/>
      ${detail?series(4,a=>`<g transform="rotate(${a})">${jewel(157)}<path d="M-34 -153 Q-16 -153 -8 -157 M34 -153 Q16 -153 8 -157"/></g>`):''}
    </svg>`
  }
  function glyphs(){
    return Object.fromEntries(centers.map(c=>[c.id,lotus(c.id,c.color)]))
  }
  let changed=true;
  let directoryEvents;
  function enter(route){
    if(!chakraForge.owns(route))chakraForge.leave();
    directoryEvents?.abort();directoryEvents=null;
    skyPicker.clear();
    atlasSelection.off();
    const [,page,part]=String(route||'').match(/^#([\w-]+)\/?([\w.-]*)/)||[];
    changed=root.dataset.atlas!==(page||'sky');
    root.dataset.atlas=page||'sky';root.dataset.leaf=part||'';
    atlasCompass.reflect()
  }
  function arrive(route){
    const view=root.dataset.atlas;
    mapSounds.arrived();
    if(view==='index')directory();
    if(view==='sound'&&mutedVisual!==calm)app.querySelector('#motion')?.click();
    if(view==='guide')guide(route);
    if(['flow','map','trace','io','sound'].includes(view))diagram(view);
    if(view==='sky'||view==='loop'||view==='intro')light();
    if(view==='sky'){
      atlasSelection.show(route||'');
      // Cancel even a still-running scroll to an illustration on the prior page.
      // Browser back and the journey director can restore their saved position.
      if(changed&&!toRestore&&root.dataset.leaf==='brief'){
        const opening=app.querySelector('.hc-view');
        if(opening)requestAnimationFrame(()=>{
          if(opening.isConnected&&location.hash===route&&scrollY)window.scrollTo({top:0,behavior:'instant'})
        })
      }
    }
    if(view==='star'){
      const last=app.querySelector('.backsky a:last-child');
      const node=getStar(root.dataset.leaf);
      const links=app.querySelector('.starData .repoLinks');
      links?.insertAdjacentHTML('afterend',atlasPaths.item(node));
      if(node&&!node.staged&&links&&!links.querySelector('.fg-use')){
        const area=C(node.center).term,craft=document.createElement('a');
        craft.className='fg-use';craft.textContent='Use in '+area+' Avatar ↗';
        craft.href='#forge/'+area.toLowerCase()+'?focus='+encodeURIComponent((node.layer==='capability'?'node:':'role:')+node.id);
        links.append(craft)
      }
      if(last){last.href='#index';last.innerHTML='Directory <span aria-hidden="true">↗</span>'}
    }
    if(changed&&!['loop','sound','intro','origins','cluster','sky','star'].includes(view)){
      const content=app.firstElementChild;
      const cover=content?.matches('.pr-doc')?content.querySelector('.pr-hero'):content;
      cover?.classList.add('h-reveal')
    }
    const menu=atlasCompass.nav,current=menu.querySelector('[aria-current]');
    if(current&&menu.scrollWidth>menu.clientWidth){
      const a=current.getBoundingClientRect(),b=menu.getBoundingClientRect();
      if(a.right>b.right-12||a.left<b.left+12)menu.scrollLeft+=a.left-b.left-28
    }
  }
  function light(){
    const room=app.querySelector('.orrery');
    if(!room||room.querySelector('.h-sphere'))return;
    room.insertBefore(make('div','h-sphere',ring(true)),room.querySelector('.seer'));
    if(root.dataset.atlas==='loop')return;
    const sub=app.querySelector('.observatory .headline p');
    if(root.dataset.atlas==='sky'&&sub){
      sub.textContent='People and AI agents use Hapa to build games, tell stories and remember what they learn together. Choose a star to see how a tool works.';
      if(!root.dataset.leaf){
        sub.after(make('div','hs-doors','<a href="#cluster/7">✧ &nbsp; Trace a memory</a><a href="#index">Find a tool &nbsp; ↗</a>'));
        const search=app.querySelector('.horizon a[href="#index"]');
        if(search)search.replaceWith(make('button','hs-picker','✧ &nbsp; Stars by Chakra'));
        const picker=app.querySelector('.hs-picker');
        if(picker){picker.dataset.stars='';picker.type='button';picker.setAttribute('aria-haspopup','dialog')}
        skyPicker.init(room);
      }
    }
    const rows=new Map();
    const groups=[...room.querySelectorAll('.threads>g:not([id])')];
    room.querySelectorAll('.nameplate,.skyHeart,.speck').forEach(el=>{
      const k=el.dataset.star||el.dataset.role;
      const c=k?starById.get(k)?.center:Number(el.hash.split('/')[1]);
      if(!c)return;
      if(!rows.has(c))rows.set(c,[]);
      rows.get(c).push(el);el.dataset.center=c
    });
    groups.forEach((g,i)=>rows.get(centers[i].id)?.push(g));
    let last=null;
    function hover(el){
      const c=Number(el?.closest?.('[data-center]')?.dataset.center)||null;
      if(last===c)return;
      if(last)rows.get(last)?.forEach(x=>x.classList.remove('h-chosen'));
      if(c){
        rows.get(c)?.forEach(x=>x.classList.add('h-chosen'));
        room.style.setProperty('--h-pulse',tone(c))
      }
      room.classList.toggle('h-focusing',Boolean(c));last=c
    }
    room.addEventListener('pointerover',e=>{if(e.pointerType!=='touch')hover(e.target)});
    room.addEventListener('pointerleave',()=>hover(null));
    room.addEventListener('focusin',e=>hover(e.target));
    room.addEventListener('focusout',e=>hover(e.relatedTarget))
  }
  function guide(route){
    const head=app.querySelector('.guide .headline');
    if(!head)return;
    head.classList.add('h-cover');
    head.querySelector('p').textContent='Hapa is a collection of tools for people and AI agents. Use the map to find a tool, a flowchart to see what it sends, or the project history to see what people built.';
    head.insertAdjacentHTML('beforeend',`<div class="h-paths"><a href="#intro">Watch the introduction ↗</a>
       <a href="#index">Find a tool ↗</a><a href="#origins/agents">For agents ↗</a></div>`);
    const topics=[...app.querySelectorAll('.guide>h2')];
    const buttons=make('div','h-topics','<span>In this guide</span>');
    topics.forEach(topic=>{
      const b=make('button','',esc(topic.textContent));
      b.type='button';
      b.onclick=()=>{
        topic.tabIndex=-1;topic.scrollIntoView({block:'start',behavior:calm?'instant':'smooth'});
        topic.focus({preventScroll:true})
      };
      buttons.append(b)
    });
    if(topics.length)head.after(buttons);
    const lead=topics[0]?.nextElementSibling;
    if(lead){
      const intro=document.createElement('p');
      intro.textContent='Select one of the seven groups of tools, called Chakras, to watch a short recording. Each example shows a different app at work.';
      const caption=document.createElement('h2');
      caption.textContent='Seven tools in action';
      caption.tabIndex=-1;
      const jump=make('button','','Tools in action');jump.type='button';
      jump.onclick=()=>{
        caption.scrollIntoView({block:'start',behavior:calm?'instant':'smooth'});
        caption.focus({preventScroll:true})
      };
      buttons.firstChild.after(jump);
      buttons.after(caption,intro);
      const focus=String(route).match(/^#guide\/examples\/([1-7])$/);
      const stage=atlasExhibits.guide(intro,focus?Number(focus[1]):6);
      if(focus){
        const land=()=>{
          if(!stage.isConnected)return;
          const near=matchMedia('(max-width:780px)').matches;
          const where=near?stage:caption;
          where.tabIndex=-1;where.focus({preventScroll:true});
          where.scrollIntoView({block:'start',behavior:'instant'})
        };
        requestAnimationFrame(land)
      }
    }
  }
  function diagram(view){
    if(view==='trace'){
      const current=app.querySelector('.exchangeRow.sel');
      current?.setAttribute('aria-current','step');
      const track=current?.querySelector('.travel');
      if(track)track.insertAdjacentHTML('afterbegin','<span class="h-trace-light" aria-hidden="true"></span>');
      return
    }
    if(view==='io'){
      const current=app.querySelector('.pair.on');
      current?.setAttribute('aria-current','page');
      app.querySelectorAll('.exchange a').forEach(a=>{
        const c=Number(a.hash.split('/')[1]);
        a.insertAdjacentHTML('afterbegin',lotus(C(c)?c:8,tone(c)))
      });
      const choice=K(app.querySelector('#rows').dataset.key);
      const group=routes.flatMap(([name,,,,items],r)=>Array.isArray(items)?items.map((row,i)=>row[2]===choice?.id?[name,r,i]:null).filter(Boolean):[]);
      const next=app.querySelector('.exchange');
      if(group.length)next?.insertAdjacentHTML('afterend',`<div class="h-paths">${group.map(([name,r,i])=>`<a href="#trace/${r}/${i}">${esc(name)} · View handoff ↗</a>`).join('')}</div>`);
      return
    }
    if(view==='map'){
      const active=app.querySelector('.art .focus.active');
      app.querySelector('.art')?.insertAdjacentHTML('afterbegin','<div class="h-sphere">'+ring(true)+'</div>');
      active?.setAttribute('aria-current','true');
      return
    }
    const svg=app.querySelector('svg.diagram');
    if(!svg)return;
    const current=svg.querySelector('.sel');
    current?.setAttribute('aria-current','step');
    const caption=app.querySelector('.flowTools button[data-json]');
    if(caption){
      const row=make('div','h-diagram-tools','<a href="#trace/0/0">Handoffs ↗</a><a href="#io/recall">I/O library ↗</a>');
      caption.before(row);row.append(caption)
    }
    const ns='http://www.w3.org/2000/svg';
    for(const a of svg.querySelectorAll('a.shape')){
      const p=document.createElementNS(ns,'path');
      p.setAttribute('d','M9 24V9H24 M198 107H213V92 M205 12l5 5 -5 5 -5 -5Z');
      p.setAttribute('aria-hidden','true');p.setAttribute('class','h-etch');a.append(p)
    }
    svg.querySelectorAll(':scope>g[stroke]>path:first-child').forEach(path=>{
      if(path.closest('defs')||path.getAttribute('stroke-dasharray')||path.parentNode.getAttribute('opacity')!=='1')return;
      const trace=path.cloneNode(false);
      for(const key of ['id','marker-end','marker-start','style','tabindex'])trace.removeAttribute(key);
      trace.setAttribute('aria-hidden','true');trace.setAttribute('pathLength','100');
      trace.setAttribute('class','h-tracer');path.after(trace)
    })
  }
  function directory(){
    directoryEvents=new AbortController();
    const box=app.querySelector('.directory'),head=box.querySelector('.headline'),
      guide=box.querySelector('.tourGuides'),door=box.querySelector('.or-door'),
      form=box.querySelector('.tools'),legend=guide.querySelector('.skyLegend');
    head.classList.add('h-cover');
    head.querySelector('h1').innerHTML='Explore <i>tools</i>';
    head.querySelector('p').textContent=field.nodes.length+' apps and services on the map. Watch a recording or open a star to see how the tool works, even when its source is private.';
    head.insertAdjacentHTML('beforeend',atlasDirectory.bridge('projects'));
    atlasDirectory.update(head,'projects',$('#query').value);
    document.title='Explore tools · Hapa';
    const tour=make('details','h-routes','<summary>Reading paths &amp; demo queue</summary>');
    const filterNotes=guide.querySelector('h2').previousElementSibling;
    const use=make('div','h-filters');
    use.append(legend,tour);
    guide.before(use);tour.append(guide);if(door)guide.append(door);
    const nav=make('div','h-chakras');
    nav.setAttribute('role','group');nav.setAttribute('aria-label','Choose a Chakra');
    nav.innerHTML=centers.map(c=>`<button type="button" data-pick="${c.id}" style="--tone:${tone(c.id)}">
      ${lotus(c.id,tone(c.id))}<span>${esc(c.term)}</span></button>`).join('');
    nav.addEventListener('click',ev=>{
      const b=ev.target.closest('button[data-pick]');if(!b)return;
      $('#centerSelect').value=b.getAttribute('aria-pressed')==='true'?'all':b.dataset.pick;filterSky()
    });
    form.after(nav);
    const others=make('div','h-films');
    [...filterNotes.querySelectorAll('a')].forEach(a=>others.append(a));
    const extra=make('p','h-film-key','The player includes nine tours and three related clips as extras. Only action demos show a tool producing a result.');
    filterNotes.replaceWith(extra);
    box.querySelector('#resultList').before(others);
    const fold=make('details','hd-fold','<summary>Roles, inventory and demo lists</summary>');
    const file=box.querySelector('#graphFile'),anchor=document.createComment('agent-map');
    file.before(anchor);use.before(fold);
    const compact=matchMedia('(max-width:740px)');
    const organize=()=>{
      if(!box.isConnected)return;
      fold.hidden=!compact.matches;
      if(compact.matches)fold.append(use,others,file);
      else{fold.after(use);box.querySelector('#resultList').before(others);anchor.after(file)}
    };
    organize();
    compact.addEventListener('change',organize,{signal:directoryEvents.signal});
    reflectFilter()
  }
  function reflectFilter(){
    const center=directoryState.center,f=directoryState.filter;
    app.querySelectorAll('[data-pick]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.pick===center)));
    app.querySelectorAll('.h-filters .skyLegend a,.h-films a').forEach(el=>{
      if(el.hash==='#index/'+(f==='all'?'nodes':f))el.setAttribute('aria-current','true');
      else el.removeAttribute('aria-current')
    })
  }
  function list(result){
    reflectFilter();atlasDirectory.sync();
    const el=$('#resultList');
    const defs=centers.map(c=>`<symbol id="h-petal-${c.id}" viewBox="-41 -41 82 82">${lotus(c.id,c.color).split(/<svg[^>]+>|<\/svg>/)[1]}</symbol>`).join('');
    el.innerHTML=`<svg class="h-symbols" width="0" height="0" aria-hidden="true"><defs>${defs}</defs></svg>`+
      (result.map(n=>{
        const k=filmKey(n),still=k&&deckData[k]&&mediaReels.poster[k]?posterURL(k):null;
        const image=still?`<img loading="lazy" decoding="async" alt="" src="${esc(still)}"><i aria-hidden="true">▶</i>`:
          `<svg viewBox="0 0 82 82" aria-hidden="true"><use width="82" height="82" href="#h-petal-${n.center}"/></svg>`;
        return `<article data-id="${esc(n.id)}" data-access="${atlasDirectory.item(n).access}" data-uid="${esc(n.stable)}" style="--tone:${tone(n.center)}">
          <a class="sname" href="${n.href}"><span class="h-mini" aria-hidden="true">${image}</span><span><b>${esc(n.name)} ↗</b>
          <small>${C(n.center).term} · ${esc(n.layer==='capability'?(n.demoCoverage==='action'?'Recorded action':n.demo?'Linked demo':'Tool'):nameTag(n))}</small></span></a>
          <a class="about" href="${n.href}">${esc(n.summary)}<small>${esc(n.question)} →</small></a>
          <div>${atlasDirectory.actions(n)}</div></article>`
      }).join('')||'<p>No matches. Reset filters or try a different name.</p>')
  }
  return {enter,arrive,list,ring,glyphs}
})();
