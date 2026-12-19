// A single keyboard and touch route finder, using the same anchors as the atlas.
const atlasCompass=(()=>{
  'use strict';
  const root=document.documentElement, header=document.querySelector('body>header'),
    nav=header.querySelector('nav'), tools=header.querySelector('.j-head-tools'),
    eye=matchMedia('(prefers-reduced-motion:reduce)');
  const searchMark='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6"><circle cx="10.3" cy="10.3" r="7"/><path d="m15.4 15.4 5.8 5.8M10.4 6.4v7.8M6.4 10.3h8" stroke-linecap="round"/></svg>';
  const launcher=document.createElement('button');
  launcher.type='button';launcher.id='atlas-find';launcher.title='Find a page or star (/)';
  launcher.setAttribute('aria-label','Find a page or star');
  launcher.setAttribute('aria-haspopup','dialog');launcher.setAttribute('aria-keyshortcuts','/ Meta+k Control+k');
  launcher.innerHTML=searchMark+'<span>Explore</span>';
  tools.prepend(launcher);
  const motion=document.createElement('button');
  motion.id='atlas-motion';motion.type='button';motion.setAttribute('aria-label','Page motion');
  tools.querySelector('.j-sound').after(motion);
  const setStill=()=>{
    root.toggleAttribute('data-still',calm||eye.matches);
    app?.querySelector('.pr-doc')?.classList.toggle('pr-still',calm||eye.matches);
    motion.title=calm?'Motion off · enable page motion':'Motion on · pause page motion';
    motion.setAttribute('aria-pressed',String(!calm));
    motion.innerHTML=`<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.45">
    <circle cx="12" cy="12" r="9" stroke-dasharray="36 2 12 2"/>
    ${calm?'<path d="m10 8 6 4-6 4Z" fill="currentColor"/>':'<path d="M10 8v8m4-8v8" stroke-width="2"/>'}</svg>`;
    document.querySelector('.or-presented iframe')?.contentWindow?.postMessage({type:'atlas-motion',still:calm||eye.matches},'*')
  };
  setStill();
  const reflect=()=>queueMicrotask(setStill);
  // Journey controls own the canvas. Never start a duplicate clock.
  motion.addEventListener('click',()=>{
    const native=app.querySelector('#quiet,[data-j="motion"]');
    if(native)native.click();
    else if(app.querySelector('#motion'))app.querySelector('#motion').click();
    else{calm=!calm;setStill();filmWake()}
  });
  document.addEventListener('click',e=>{
    const owner=e.target.closest?.('#quiet,#motion,[data-j="motion"]');if(!owner)return;
    // Read the route control after its handler has updated the renderer.
    if(owner.id==='motion')calm=mutedVisual;
    setStill()
  });
  eye.addEventListener('change',e=>{if(e.matches&&!calm)motion.click();reflect()});
  document.addEventListener('visibilitychange',()=>root.toggleAttribute('data-sleep',document.hidden));
  const dlg=document.createElement('dialog');
  dlg.className='h-find';dlg.setAttribute('aria-labelledby','h-find-title');
  dlg.innerHTML=`<div class="h-find-head"><h2 id="h-find-title">Explore <i>Hapa</i></h2>
    <button type="button" data-close aria-label="Close search">Esc ×</button></div>
    <label class="h-lookup">${searchMark}<input type="search" autocomplete="off" autofocus placeholder="Find an app, idea or page" aria-label="Find an app, idea or page"><kbd>/</kbd></label>
    <div class="h-index" aria-label="Browse pages"></div>
    <div class="h-sky-links" aria-label="Chakra journeys"></div>
    <p class="h-found" aria-live="polite"></p><div class="h-results"></div>
    <a class="h-deeper" href="#origins/library">Search records, projects and skills <span>→</span></a>`;
  document.body.append(dlg);
  const input=dlg.querySelector('input'), results=dlg.querySelector('.h-results'),
    caption=dlg.querySelector('.h-found'), list=dlg.querySelector('.h-index'),
    groups=dlg.querySelector('.h-sky-links'), more=dlg.querySelector('.h-deeper');
  const pages=[
    ['#sky','Star map','Seven groups of tools'],['#index','Directory','Browse tools and demos'],
    ['#intro','Introduction','A guided tour of seven Chakras'],['#loop/avatar/0','Learning loop','Follow a turn through Hapa'],
    ['#protocol','Hapa Protocol','Seven working principles'],['#cards','Hapa Cards','What moves between apps'],
    ['#map/4','Chakras','Who owns each step'],['#flow/13/0','Flowcharts','Walk through a process'],
    ['#guide','Field guide','How to read the map'],['#origins','Living résumé','Calder’s work and decisions'],
    ['#origins/projects','Project history','Local and published projects'],['#origins/agents','For agents','Source data and context'],
    ['#forge','Avatar Forge','Create a Chakra Self and equip it with evidence'],
    ['#forge/team','Parties','Assemble a team of Avatars'],['#forge/trials','Trials','Compare how teams find evidence'],
    ['#forge/lab','Model lab','Measured answers and context costs'],
    ['#io/recall','I/O library','Inputs and boundaries'],['#trace/0/0','Handoffs','Follow who sends what'],
    ['#sound/0','Music and memory','Resonance story study'],['#origins/nodes','Node history','Where each app appears in the work'],
    ['#origins/proof','Proof Map','Learning, practice and projects'],['#origins/library','Sources','Search the records']
  ];
  const fold=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f’']/g,'').toLowerCase();
  const links=[...pages,['#guide/examples/6','Seven tools in action','One demo from each Chakra'],...centers.map(c=>['#cluster/'+c.id,c.term,c.chakra+' · '+house(c.id)[0],c.id]),
    ...[...field.nodes,...field.annotations].map(n=>[n.href,n.name,C(n.center).term+' · '+(n.layer==='role'?'Role · ':'')+n.summary,n.center])];
  const index=links.map(([href,name,line,c])=>({href,name,line,c,label:fold(name),text:fold(name+' '+line+' '+href)}));
  list.innerHTML=pages.slice(0,12).map(([href,name,info],i)=>`<a href="${href}"><span>${pill(i+1)}</span><b>${name}</b><small>${info}</small></a>`).join('');
  groups.innerHTML=centers.map(c=>`<a href="#cluster/${c.id}" style="--tone:${tone(c.id)}">${lotus(c.id,tone(c.id))}<span>${esc(c.term)}</span></a>`).join('');
  function search(){
    const raw=input.value.trim(),q=fold(raw),words=q.split(/\s+/);
    list.hidden=groups.hidden=Boolean(q);caption.hidden=results.hidden=!q;
    more.href='#origins/library'+(q?'?q='+encodeURIComponent(raw):'');
    more.firstChild.textContent=q?'Continue in projects, skills and source records ':'Search records, projects and skills ';
    if(!q){results.replaceChildren();return}
    const weight=n=>n.label===q?0:n.label.startsWith(q)?1:n.label.includes(q)?2:3;
    const rows=index.filter(n=>words.every(w=>n.text.includes(w))).sort((a,b)=>weight(a)-weight(b));
    caption.textContent=rows.length?rows.length+' '+(rows.length===1?'match':'matches'):'No matching pages or stars. Try a shorter term or search the records.';
    results.innerHTML=rows.map(n=>`<a href="${esc(n.href)}" style="--tone:${tone(n.c)}"><b>${esc(n.name)}</b><span>${esc(n.line)}</span><i>↗</i></a>`).join('');
    results.scrollTop=0
  }
  function open(){
    if(dlg.open||document.querySelector('dialog[open]'))return;
    hidePeek(); input.value='';search();dlg.showModal();dlg.scrollTop=0;input.focus()
  }
  launcher.addEventListener('click',open);
  const all=document.createElement('button');
  all.type='button';all.id='h-all-pages';all.setAttribute('aria-haspopup','dialog');
  all.innerHTML='All pages <span aria-hidden="true">⌄</span>';
  nav.append(all);
  all.addEventListener('click',()=>{
    // Browse without invoking the screen keyboard on a phone.
    const autofocus=input.autofocus;
    input.autofocus=false;
    if(!document.querySelector('dialog[open]')){
      hidePeek();input.value='';search();dlg.showModal();
      (list.querySelector('a')||input).focus({preventScroll:true});dlg.scrollTop=0
    }
    input.autofocus=autofocus
  });
  window.addEventListener('hashchange',()=>{if(dlg.open)dlg.close()});
  dlg.addEventListener('click',e=>{
    if(e.target!==dlg)return;
    const box=dlg.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dlg.close()
  });
  input.addEventListener('input',search);
  dlg.addEventListener('click',ev=>{if(ev.target.closest('[data-close],a'))dlg.close()});
  document.addEventListener('keydown',ev=>{
    if(ev.defaultPrevented||ev.isComposing)return;
    if(dlg.open){
      if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();dlg.close();return}
      const links=[...dlg.querySelectorAll('a')].filter(a=>a.getClientRects().length);
      if(ev.key==='Enter'&&ev.target===input&&input.value.trim()){ev.preventDefault();links[0]?.click()}
      if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){
        ev.preventDefault();ev.stopPropagation();
        const to=links.indexOf(ev.target)+(ev.key==='ArrowDown'?1:-1);
        (to<0?input:links[to]||links[0])?.focus()
      }
      return
    }
    if(!ev.target.closest?.('input,textarea,select,[contenteditable]')&&((ev.key==='/'&&!ev.metaKey&&!ev.ctrlKey&&!ev.altKey)||
       (ev.key.toLowerCase()==='k'&&(ev.metaKey||ev.ctrlKey)))){
      ev.preventDefault();open()
    }
  },true);
  return {open,nav,reflect}
})();

// Muse's web loops are optional; keep original art until a visible clip plays.
const hapaLoop=(()=>{
  const preferred=matchMedia('(prefers-reduced-motion:reduce)'), watched=new Set();
  const allowed=v=>v.isConnected&&v.dataset.loopSeen==='1'&&!v.error&&!document.hidden&&
    !preferred.matches&&!document.documentElement.hasAttribute('data-still')&&!v.closest('.pr-still');
  const markup=(slug,cl)=>`<video class="h-loop ${cl}" aria-hidden="true" muted loop playsinline
    preload="none" data-loop-src="Loops/${slug}-loop-web.mp4"></video>`;
  const sync=v=>{
    if(!allowed(v)){v.pause();v.removeAttribute('data-loop-active');return}
    if(!v.hasAttribute('src'))v.src=v.dataset.loopSrc;
    v.play().catch(()=>{v.removeAttribute('data-loop-active')});
  };
  const observer=new IntersectionObserver(entries=>{for(const {target,isIntersecting,intersectionRatio} of entries){
    target.dataset.loopSeen=isIntersecting&&intersectionRatio>0?'1':'0';sync(target);
  }});
  const scan=()=>{
    for(const v of watched)if(!v.isConnected){observer.unobserve(v);watched.delete(v);sync(v)}
    for(const v of document.querySelectorAll('video.h-loop'))if(!watched.has(v)){
      watched.add(v);observer.observe(v);
      v.addEventListener('playing',()=>{if(allowed(v))v.setAttribute('data-loop-active','')});
      for(const event of ['pause','error','emptied'])v.addEventListener(event,()=>v.removeAttribute('data-loop-active'));
    }
  };
  new MutationObserver(scan).observe(document.body,{subtree:true,childList:true});
  const refresh=()=>watched.forEach(sync);
  new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-still']});
  document.addEventListener('visibilitychange',refresh);
  preferred.addEventListener('change',refresh);
  scan();
  return {markup};
})();
