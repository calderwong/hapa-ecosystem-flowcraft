// Visiting a brief highlights existing marks, never creates more stars. Numbers
// are reading order. Only one explicit, directed atlas edge is drawn at a time.
const atlasSelection=(()=>{
  'use strict';
  let release;
  const make=(tag,classes,body)=>{
    const element=document.createElement(tag);
    element.className=classes;element.innerHTML=body;return element
  };
  const policies={
    documented:['Documented','This exchange appears in the project documentation.'],
    observed:['Observed in a snapshot','The snapshot records this exchange at the time of capture.'],
    bounded:['Limited test','A test covered part of this exchange.'],
    configured:['Configured','The source records a configuration for this exchange.'],
    offline:['Offline only','The example uses local data.'],
    proposed:['Proposed','The line shows an idea for how these two tools could work together.'],
    planned:['Planned','The source describes this exchange as future work.']
  };
  const resolve=(route)=>{
    const params=new URLSearchParams(route.split('?')[1]||'');
    const ids=params.get('stars')?.split(',');
    if(params.getAll('stars').length!==1)return null;
    return atlasPaths.locate(ids)
  };
  function off(){
    if(release)release();
    release=null
  }
  function show(route){
    if(!route.startsWith('#sky/brief?'))return;
    const map=app.querySelector('.orrery'),notes=app.querySelector('.welcome');
    if(!map||!notes)return;
    const heading=app.querySelector('.observatory .headline');
    const digest=resolve(route);
    if(!digest){
      heading.querySelector('p').innerHTML='This selection could not be opened. <a class="h-quick" href="#origins/agents">Review your brief ↗</a>';
      return
    }
    const {members,connections}=digest;
    const rows=members.map((m,i)=>{
      const point=map.querySelector(`.speck[data-star="${m.id}"],.speck[data-role="${m.id}"]`);
      const node=starById.get(m.id);
      return {m,point,node,i:i+1,color:tone(node.center),x:parseFloat(point.style.left)/100,y:parseFloat(point.style.top)/100}
    });
    const from=new Map(rows.map(r=>[r.m.id,r]));
    const title=digest.readingPath||'Your reading map';
    const n=connections.length;
    const groups=new Set(rows.map(r=>r.node.center)).size;
    const facts=`${members.length} selected &nbsp; / &nbsp; ${groups} ${groups===1?'Chakra':'Chakras'}`;
    const pair=r=>`<b style="--color:${r.color}"><i>${r.i}</i>${esc(r.node.name)}</b>`;
    const arrows=`<button type="button" data-step="-1" aria-label="Previous connection">←</button>
      <button type="button" data-step="1" aria-label="Next connection">→</button>`;
    const status=n?`${n} mapped ${n===1?'connection':'connections'}`:'No mapped connection';
    const empty=n===0;
    const state=`<div class="hc-top"><a href="#sky">← Entire map</a>
       <a href="${esc(digest.route)}">Edit brief ↗</a></div>`;
    document.title=title+' · Hapa Constellations';
    heading.innerHTML=`<div class="eyebrow">${facts}</div><h1>${esc(title)}</h1>
        <p>Numbers show reading order. ${n?'Follow one recorded connection at a time.':'Select a numbered star to explore it.'}</p>`;
    app.querySelector('.universe').classList.add('hc-view');
    notes.className='stories hc-notes';
    notes.innerHTML=`${state}
      <div class="hc-article" aria-live="polite" aria-atomic="true"></div>
      <div class="hc-shelf">
        <div class="hc-row"><h2>In your brief</h2><button type="button" data-sky-save>Save JSON ↓</button></div>
        <ol>${rows.map(r=>`<li style="--color:${r.color}" data-shelf-id="${esc(r.node.id)}">
          <a href="${r.node.href}"><em>${r.i}</em>${lotus(r.node.center,r.color)}
          <span><small>${esc(r.m.chakra)} · ${r.m.layer==='role'?'Role':'Node'}</small>${esc(r.node.name)}</span>
          <i aria-hidden="true">↗</i></a></li>`).join('')}</ol>
      </div>
      ${atlasPaths.sources(digest)}
      <p class="hc-credit">${esc(status)} within this selection. Source dates and references travel with the brief.</p>`;
    notes.querySelector('[data-sky-save]').onclick=()=>download('Hapa-reading-brief.json',digest);
    const trace=make('div','hc-course','');
    trace.setAttribute('aria-hidden','true');
    map.append(trace);
    for(const r of rows){
      r.point.classList.add('hc-target');
      r.point.setAttribute('aria-label',r.i+' of '+members.length+' · '+r.point.getAttribute('aria-label'));
      r.point.dataset.order=String(r.i);
      const label=make('em','hc-label',`<i>${r.i}</i><b>${esc(r.node.name)}</b>`);
      label.setAttribute('aria-hidden','true');
      label.style.setProperty('--color',r.color);
      label.style.setProperty('--lag',(r.i-1)*65+'ms');
      label.style.left='50%';label.style.top='50%';
      r.label=label;
      r.point.append(label);
      const shelf=notes.querySelector('[data-shelf-id="'+r.m.id+'"]');
      r.shelf=shelf;
      for(const el of [r.point,shelf]){
        for(const event of ['focusin','pointerenter','pointerleave','focusout']){
          el.addEventListener(event,()=>{
            const yes=event==='focusin'||event==='pointerenter';
            for(const item of [label,r.point,shelf])item.classList.toggle('hc-highlight',yes)
          })
        }
      }
    }
    const panel=make('div','hc-controls',`<div class="hc-summary"></div>
          ${n>1?`<div class="hc-arrows">${arrows}</div>`:''}`);
    map.after(panel);
    panel.insertAdjacentHTML('afterend',state.replace('hc-top','hc-top hc-mobile'));
    const view=notes.querySelector('.hc-article');
    const compact=matchMedia('(max-width:920px)');
    // One live explanation. Keep it with the arrows on a stacked screen.
    const position=()=>{
      if(compact.matches)panel.after(view);
      else notes.querySelector('.hc-top').after(view)
    };
    compact.addEventListener('change',position);
    const summary=panel.querySelector('.hc-summary');
    let current=0;
    const links=make('div','hc-routes',''),rulers=make('div','hc-leaders','');
    trace.prepend(rulers,links);
    function draw(manual=false,dir=1){
      if(empty){
        summary.innerHTML='<strong>Reading order only</strong> <span> · '+esc(status)+'</span>';
        view.innerHTML=`<div class="hc-tag">Selected reading</div>
          <h2>${members.length===1?'One starting point':'Read these tools together'}</h2>
          <p>${members.length===1?'Open the star to see what this tool does. Add another tool to look for a connection.':
          'The atlas has no direct connections between your choices. Open a star to explore its known neighbors, or save the sources together for your agent.'}</p>`;
        return
      }
      const item=connections[current],a=from.get(item.source),b=from.get(item.target);
      const [label,meaning]=policies[item.status]||['Unclassified','Check the original reference.'];
      const draft=['planned','proposed'].includes(item.status)||!Object.hasOwn(policies,item.status);
      const dims=[a.x*1180,a.y*800,b.x*1180,b.y*800];
      const [x,y,u,v]=dims;
      const bow=Math.min(120,Math.hypot(u-x,v-y)*.24);
      const rad=Math.atan2(v-y,u-x)+Math.PI/2;
      const m=Math.max(25,Math.min(1155,(x+u)/2+Math.cos(rad)*bow));
      const k=Math.max(16,Math.min(784,(y+v)/2+Math.sin(rad)*bow));
      const path=`M${x} ${y} Q${m} ${k} ${u} ${v}`;
      const angle=Math.atan2(v-y,u-x)*180/Math.PI;
      const middle=`translate(${(x+2*m+u)/4} ${(y+2*k+v)/4}) rotate(${angle})`;
      const center=Math.hypot(u-x,v-y)>102?`<path transform="${middle}" d="M-9 -9L4 0L-9 9" stroke="#071524" stroke-width="8" fill="none"/>
        <path transform="${middle}" d="M-9 -9L4 0L-9 9" stroke="#ffefce" stroke-width="3" fill="none"/>`:'';
      links.innerHTML=`<svg viewBox="0 0 1180 800" preserveAspectRatio="none" class="${draft?'hc-draft':'hc-mapped'}">
        <defs><linearGradient id="hc-gold" gradientUnits="userSpaceOnUse" x1="${x}" x2="${u}" y1="${y}" y2="${v}">
          <stop stop-color="${a.color}"/><stop offset=".52" stop-color="#fff4cf"/><stop offset="1" stop-color="${b.color}"/>
        </linearGradient></defs>
        <g fill="none" stroke-linecap="round" ${draft?'stroke-dasharray="9 10"':''}>
          <path d="${path}" stroke="#02091e" opacity=".75" stroke-width="7"/>
          <path d="${path}" stroke="url(#hc-gold)" stroke-width="3.5"/>
        </g>
        ${draft?'':`<path d="${path}" class="hc-flare" pathLength="100" fill="none" stroke="white" stroke-width="4.4" stroke-linecap="round"/>`}
        ${center}</svg>`;
      for(const row of rows){
        const chosen=row===a||row===b;
        for(const tag of [row.point,row.label,row.shelf])tag.classList.toggle('hc-linked',chosen)
      }
      const pos=(current+1)+' / '+n;
      const pairLabel=pair(a)+' <span aria-hidden="true">→</span><span class="hc-sr"> to </span> '+pair(b);
      summary.innerHTML=`<small>${esc(label)} &nbsp; · &nbsp; ${pos}</small><div>${pairLabel}</div>`;
      view.innerHTML=`<div class="hc-tag">${esc(label)} &nbsp; / &nbsp; ${pos}</div>
        <h2>${esc(item.label||'Connection')}</h2>
        <div class="hc-between">${pairLabel}</div><p>${esc(digest.connectionNotes[current].meaning||item.what)}</p>
        <div class="hc-proof">${esc(meaning)}<br><span>${esc(item.reference)}</span></div>${atlasPaths.original(item)}`;
      if(manual)mapSounds.read(b.node.center+2,dir)
    }
    const step=dir=>{
      current=(current+dir+n)%n;
      draw(true,dir);
      if(compact.matches){
        const start=panel.getBoundingClientRect(),end=view.querySelector('p')?.getBoundingClientRect();
        if(end&&end.bottom>innerHeight-12&&start.top>12)
          window.scrollBy({top:Math.min(start.top-12,end.bottom-innerHeight+12),behavior:'instant'})
      }
    };
    if(n>1){
      const more=make('div','hc-steps',`<span>Trace connections</span><div class="hc-arrows">${arrows}</div>`);
      view.after(more);
      for(const target of [panel,more])for(const button of target.querySelectorAll('button[data-step]')){
        button.onclick=()=>step(Number(button.dataset.step))
      }
    }
    position();draw();
    // Put each label inside the original link. A pointer on the text opens the
    // same target, with a single tab stop. Never cover another selected point.
    function layout(){
      const w=map.clientWidth,h=map.clientHeight;
      if(!w||!h)return;
      const names=w>670;
      const pad=Math.max(10,w*.013);
      const occupied=rows.map(r=>[r.x*w-pad,r.y*h-pad,r.x*w+pad,r.y*h+pad]);
      const bounds=map.getBoundingClientRect();
      for(const plate of map.querySelectorAll('.nameplate,.skyHeart')){
        const box=plate.getBoundingClientRect();
        occupied.push([(box.left-bounds.left)*w/bounds.width,(box.top-bounds.top)*h/bounds.height,
          (box.right-bounds.left)*w/bounds.width,(box.bottom-bounds.top)*h/bounds.height])
      }
      // A compact group may have all seven choices against the same edge.
      // Try the nearest unoccupied rectangle, including along the edges of
      // earlier labels. Never drop a badge back on top of a selected star.
      const leaders=[];
      function place(x,y,width,height){
        const gap=3, right=w-width-gap, bottom=h-height-gap;
        if(right<gap||bottom<gap)return;
        const xs=new Set([gap,right,Math.min(right,Math.max(gap,x-width/2))]);
        const ys=new Set([gap,bottom,Math.min(bottom,Math.max(gap,y-height/2))]);
        for(const [a,b,c,d] of occupied){
          if(a-width-gap>=gap)xs.add(a-width-gap);
          if(c+gap<=right)xs.add(c+gap);
          if(b-height-gap>=gap)ys.add(b-height-gap);
          if(d+gap<=bottom)ys.add(d+gap)
        }
        let distance=Infinity,spot;
        for(const l of xs)for(const t of ys){
          const cost=(l+width/2-x)**2+(t+height/2-y)**2;
          if(cost>=distance||occupied.some(([a,b,c,d])=>
            a<l+width+gap-.01&&c>l-gap+.01&&b<t+height+gap-.01&&d>t-gap+.01))continue;
          distance=cost;spot={l,t,width,height}
        }
        return spot
      }
      for(const r of rows){
        r.label.hidden=false;
        const name=r.label.querySelector('b');
        const x=w*r.x,y=h*r.y;
        let spot;
        for(const detailed of names?[true,false]:[false]){
          name.hidden=!detailed;
          spot=place(x,y,r.label.offsetWidth,r.label.offsetHeight);
          if(spot)break
        }
        r.label.hidden=!spot;
        if(!spot)continue; // The numbered list remains usable even below the supported viewport.
        const {l,t,width,height}=spot;
        const dx=l+width/2-x,dy=t+height/2-y;
        r.label.style.setProperty('--left',(l-x)+'px');r.label.style.setProperty('--up',(t-y)+'px');
        occupied.push([l,t,l+width,t+height]);
        leaders.push(`<line x1="${x}" y1="${y}" x2="${x+dx}" y2="${y+dy}" stroke="${r.color}"/>`)
      }
      rulers.innerHTML=`<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${leaders.join('')}</svg>`
    }
    layout();
    const size=new ResizeObserver(layout);
    size.observe(map);
    release=()=>{size.disconnect();compact.removeEventListener('change',position)}
  }
  return {show,off}
})();
