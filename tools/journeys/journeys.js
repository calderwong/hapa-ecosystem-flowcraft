// Routing, editorial spread and animation director. No background tour runs
// unless the visitor starts one. A route change owns exactly one active lens.
const chakra = (()=>{
  'use strict';
  const $in=(el,q)=>el?.querySelector(q);
  const all=(el,q)=>[...el.querySelectorAll(q)];
  const mod=(n,l)=>(n%l+l)%l;
  const ease=(a,b,t)=>{const n=Math.max(0,Math.min(1,(t-a)/(b-a)));return n*n*(3-2*n)};
  const outline=(icon)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>`;
  const arrow=outline('<path d="M3 12h18m-7-7 7 7-7 7"/>');
  const replay=outline('<path d="M4 11a8 8 0 1 1 2 6M4 4v7h7"/>');
  const grid=outline('<path d="m12 2 4 4-4 4-4-4zm6 6 4 4-4 4-4-4zM6 8l4 4-4 4-4-4zm6 6 4 4-4 4-4-4z"/>');
  const pause=outline('<path d="M8 5v14M16 5v14" stroke-width="3"/>');
  const play=outline('<path d="M6 4v16l14-8Z" fill="currentColor"/>');
  const orbit = ['','I','II','III','IV','V','VI','VII'];
  const phases = [0,0,3,6,1,0,5,4];
  const shots = Object.freeze({in:4260, out:2020, turn:615, revisit:330, cinematic:5370, hold:10850});
  const selectedByHash=new Map();
  const chapter = hash=>+(hash?.match(/^#cluster\/([1-7])(?:\/\d+)?$/)?.[1]||0);
  const groupIndex=hash=>hash.match(/^#cluster\/[1-7]\/(\d+)$/)?.[1];
  let current=null, nextModel=null, runningShot=null, tour=null, launch=false;
  const starCaption=n=>n.layer==='role'?'Role':n.filmStatus==='verified'?'Action demo':
    n.clips?.length?(n.filmStatus==='illustration_only'?'Guided tour':'Related example'):'Illustration';
  function book(c,b,hash=location.hash) {
    const story=chakraBook[c], x=C(c), stars=region(c), groups=family(c);
    const keys=new Set(stars.map(s=>s.id));
    const focus=story.leads.map(id=>getStar(id)).filter(n=>n&&keys.has(n.id));
    const order=[...new Set([...focus,...stars])];
    const explicit=groupIndex(hash);
    const filter=explicit!=null?groups[+explicit]:null;
    if(filter)order.sort((a,b)=>Number(b.group===filter)-Number(a.group===filter));
    const selected=selectedByHash.get(hash);
    const target=selected;
    const pos=Math.max(0,order.findIndex(n=>n.id===target));
    const roles=field.annotations.filter(n=>n.center===c);
    return {c,x,story,groups,order,roles,pos};
  }
  // A spread keeps the same anchors while a visitor inspects its six stars.
  // Share the last row between two spreads rather than maroon a seventh star.
  function spread(m){
    const size=6, len=m.order.length;
    const page=Math.floor(m.pos/size);
    const orphan=len%size===1&&len>size;
    let start=page*size,end=Math.min(len,start+size);
    if(orphan&&end===len-1)end-=2;
    if(orphan&&start===len-1)start-=2;
    if(orphan&&m.pos>=len-3){start=len-3;end=len}
    return {nodes:m.order.slice(start,end),start};
  }
  function label(n) {
    const key=filmKey(n);
    const mark=key?` · ${Math.round(deckData[key].seconds)}s`:'';
    return `${starCaption(n)}${mark}`;
  }
  function face(n) {
    const tag=starCaption(n);
    const footage=filmKey(n);
    const clip=deckData[footage];
    const word=clip?(calm?'Open':'Enlarge'):'Turn over';
    // Use the atlas card, aperture, native clip loop, full viewer and example
    // sources. The badge is editorial evidence, independent of playback.
    const tmp=document.createElement('template');
    tmp.innerHTML=portrait(n,'j-card');
    const card=tmp.content.firstElementChild;
    const film=card.querySelector('.clipHint');
    if(film)film.remove();
    const footer=card.querySelector('.arcFoot');
    footer.firstElementChild.textContent=label(n);
    footer.lastElementChild.textContent=word+' ↗';
    card.setAttribute('aria-label',word+' · '+n.name+' · '+tag);
    card.dataset.key=n.id;
    card.dataset.length=n.name.length>17?'long':n.name.length>13?'wide':'short';
    return card.outerHTML;
  }
  function flipSide(c){
    const col=tone(c);
    return `<div class="j-reverse" aria-hidden="true">${brass(c)}
      <div class="j-inlay">${lotus(c,col)}</div><span>H A P A</span></div>`;
  }
  function starButtons(m){
    const {start,nodes}=spread(m);
    const half=Math.ceil(nodes.length/2);
    return nodes.map((n,i)=>{
      const left=i<half, count=left?half:nodes.length-half;
      const level=count===1?0:((left?i:i-half)/(count-1)*2-1)*(count===2?.67:1);
      const which=start+i;
      return `<button type="button" class="j-point ${left?'west':'east'}" data-j-select="${which}"
        style="--level:${level};--inset:${Math.abs(level)}" aria-label="Show ${esc(n.name)} · ${starCaption(n)}"
        aria-pressed="${m.pos===which}"><span class="j-star">${dustIcon}</span>
        <span class="j-sname">${esc(n.name)}</span></button>`;
    }).join('');
  }
  function focusDetail(m){
    const n=m.order[m.pos],g=field.groups[n.group],clip=deckData[filmKey(n)];
    return `<div class="j-example" data-key="${n.id}">
      <div class="j-selected"><span class="j-line">${dustIcon} ${esc(g.name)}</span>
      <h3>${esc(n.name)}</h3></div>
      <div class="j-trace"><div><b>Example</b><p>${esc(n.example.input)}</p></div>
      <div><b>What changes</b><p>${esc(n.example.output)}</p></div></div>
      <a href="${n.href}" class="primary j-more">Explore ${esc(n.name)} ${arrow}</a>
      <details><summary>Inputs, results and limits</summary>${port(g)}</details>
    </div>`;
  }
  function companions(m){
    return `<dialog class="j-library" aria-labelledby="j-list-heading">
      <div class="j-cap"><div><div class="j-line">${m.order.length} nodes · ${m.roles.length} roles</div>
      <h2 id="j-list-heading">Stars in ${m.x.term}</h2></div>
      <button type="button" data-j="close" autofocus aria-label="Close star list">✕</button></div>
      ${m.groups.map(k=>{
        const g=field.groups[k];
        const nodes=m.order.filter(n=>n.group===k);
        return `<section><h3>${esc(g.name)} <small>${esc(g.title)}</small></h3>
          <div class="j-choices">${nodes.map(n=>`<button type="button" data-j-select="${m.order.indexOf(n)}"
          aria-pressed="${m.order[m.pos]===n}">${dustIcon}<span>${esc(n.name)}<small>${starCaption(n)}</small></span></button>`).join('')}</div>
          </section>`;
      }).join('')}
      ${m.roles.length?`<section><h3>Roles <small>People, concepts and relationships</small></h3>
       <div class="j-roles">${m.roles.map(n=>`<a href="${n.href}">◇ ${esc(n.name)} ↗</a>`).join('')}</div></section>`:''}
      <a class="jump" href="#index/${m.c}">Open in the directory <span>↗</span></a>
    </dialog>`;
  }
  function view(c,b){
    active=c;
    const m=nextModel=book(c,b),{x,story,order,pos}=m;
    const n=order[pos];
    return `<div class="universe j-universe" data-j-chakra="${c}" style="--tone:${tone(c)};--t:${tone(c)}">
      <section class="j-stage" aria-label="${x.term} constellation">
        <canvas class="j-canvas" aria-hidden="true"></canvas>
        <div class="j-bar">
          <a href="#sky" class="j-away">${arrow} Star map</a>
          <div class="j-line j-numeral">${orbit[c]} <span>✧</span> ${x.chakra}</div>
          <div class="j-controls">
            <button type="button" data-j="replay" title="Replay the ${x.term} journey" aria-label="Replay ${x.term} transition">${replay}<span>Replay</span></button>
            <button type="button" data-j="motion" aria-label="Motion" aria-pressed="${!calm}">${calm?play:pause}<span>Motion ${calm?'off':'on'}</span></button>
          </div>
        </div>
        <div class="j-heading">
          <h1 tabindex="-1"><i aria-hidden="true"></i>${x.term}<i aria-hidden="true"></i></h1>
          <p>${esc(story.purpose)}</p>
        </div>
        <div class="j-wheel">
          <div class="j-beacons">${starButtons(m)}</div>
          <div class="j-deck">
            <div class="j-pivot">
              ${flipSide(c)}
              <div class="j-front">${face(n)}</div>
            </div>
          </div>
          <div class="j-passage" aria-hidden="true"><div class="j-line">${x.term} &nbsp; ✧ &nbsp; ${story.verb}</div><p>${esc(story.cue)}</p></div>
        </div>
        <div class="j-control-row">
          <div class="j-hand">
            <button type="button" class="j-prev" data-j="prev" aria-label="Previous card" aria-keyshortcuts="ArrowLeft">${arrow}</button>
            <button type="button" class="j-browse" data-j="browse" aria-haspopup="dialog">${grid}<span>All ${order.length} stars</span></button>
            <button type="button" class="j-next" data-j="next" aria-label="Next card" aria-keyshortcuts="ArrowRight">${arrow}</button>
          </div>
          <div class="j-index" aria-live="polite" aria-atomic="true"></div>
        </div>
        <div class="houseNav j-rail" role="navigation" aria-label="Seven Chakras">
        ${centers.map(s=>`<a href="#cluster/${s.id}" title="${s.term} · ${chakraBook[s.id].verb}" style="--hue:${s.color}"
          ${s.id===c?'class="current" aria-current="page"':''}>${lotus(s.id,s.color)}<span>${s.term}</span></a>`).join('')}</div>
      </section>
      <aside class="stories j-notes">
        <div class="j-topic"><div class="j-capline"><div class="j-line">${lotus(c,tone(c))} ${x.term} &nbsp;/&nbsp; ${story.verb}</div>
          <a class="j-playall" href="#intro" data-j="tour" aria-label="Play all seven Chakras · 3 minutes 15 seconds">${play} Play all seven</a></div>
          <h2>${esc(story.title)}</h2><p>${esc(story.lesson)}</p>
        </div>
        <div class="j-detail">${focusDetail(m)}</div>
        <div class="j-links">
        <a class="jump" href="#guide/examples/${c}">Watch a ${x.term} example <span>▶</span></a>
        <a class="jump" href="#forge/${x.term.toLowerCase()}">Craft the ${x.term} Avatar <span>↗</span></a>
        <a class="jump" href="#map/${c}">${x.term} responsibilities <span>↗</span></a>
        <a class="jump" href="#flow/${c}/0">${esc(x.flow)} <span>→</span></a>
        <a class="jump" href="#loop/avatar/${phases[c]}">See the learning loop <span>→</span></a>
        </div>
      </aside>
      ${companions(m)}
      <button class="j-skip" type="button" data-j="skip" hidden>Skip <span>›</span></button>
      <div class="j-screenplay" hidden></div>
    </div>`;
  }
  function selectionLabel(rt){
    const {m}=rt, n=m.order[m.pos];
    $in(rt.root,'.j-beacons').dataset.active=n.name;
    $in(rt.root,'.j-index').innerHTML=`<span class="hidden">${esc(n.name)} · Card </span>${pill(m.pos+1)} <small>/</small> ${pill(m.order.length)}`;
  }
  function deal(front,n,direction,animate) {
    const past=$in(front,'.j-card:not(.leaving)');
    const newface=face(n);
    if(!past||!animate){front.innerHTML=newface;return}
    $in(front,'.leaving')?.remove();
    past.classList.add('leaving');past.inert=true;past.setAttribute('aria-hidden','true');
    const out=past.animate([
      {transform:'none',opacity:1},
      {transform:`translate3d(${direction*-28}%,0,-45px) rotateY(${direction*43}deg) rotate(${-direction*7}deg)`,opacity:.95,offset:.44},
      {transform:`translate3d(${-direction*49}%,8%,-124px) rotateY(${direction*81}deg) rotate(${-direction*12}deg)`,opacity:0}
    ],{duration:shots.turn*.82,easing:'cubic-bezier(.18,.66,.3,1)',fill:'forwards'});
    out.oncancel=out.onfinish=()=>past.remove();
    front.insertAdjacentHTML('beforeend',newface);
    const arriving=$in(front,'.j-card:not(.leaving)');
    arriving.animate([
      {transform:`translate3d(${direction*38}%,5%,-90px) rotateY(${-direction*73}deg) rotate(${direction*14}deg)`,opacity:.04},
      {transform:`translate3d(${direction*18}%,0,30px) rotateY(${-direction*31}deg) rotate(${direction*4}deg)`,opacity:1,offset:.42},
      {transform:'none',opacity:1}
    ],{duration:shots.turn,easing:'cubic-bezier(.21,.67,.26,1)'});
  }
  function select(rt,pos,manual=true){
    if(!rt?.root.isConnected || rt.outgoing)return;
    const {m,root}=rt, old=m.pos,prev=spread(m).start;
    ensureArrival();
    const listing=$in(root,'.j-library');
    const listed=listing.open;
    if(listed)listing.close();
    if(listed&&rt.stage.getBoundingClientRect().top<-80)rt.stage.scrollIntoView({block:'start',behavior:'instant'});
    m.pos=mod(pos,m.order.length);
    const n=m.order[m.pos];
    if(manual)selectedByHash.set(location.hash,n.id);
    const front=$in(root,'.j-front');
    if(old===m.pos){
      if(listed)$in(front,'.j-card').focus({preventScroll:true});
      return;
    }
    const changed=spread(m).start!==prev;
    const focus=$in(front,'.j-card')===document.activeElement;
    const markers=$in(root,'.j-beacons');
    if(changed)markers.innerHTML=starButtons(m);
    all(root,'[data-j-select]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.jSelect===m.pos)));
    const oldExample=$in(root,'.j-example');
    oldExample.outerHTML=focusDetail(m);
    selectionLabel(rt);
    const direction=pos===old-1?-1:pos===old+1?1:pos>old?1:-1;
    if(manual)mapSounds.turn(n,direction);
    deal(front,n,direction,!calm&&manual);
    if(!calm&&manual){
      $in(root,'.j-example').animate([{opacity:.14,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:370});
      if(changed)markers.animate([{opacity:0},{opacity:1}],{duration:550});
      rt.flash=rt.elapsed;
    }
    filmWake();rt.dirty=true;
    if(focus||listed)$in(front,'.j-card:not(.leaving)').focus({preventScroll:true});
    rt.paint();
  }
  const loc=(el,rect={left:0,top:0})=>{
    const box=el.getBoundingClientRect();
    return {x:box.x+box.width/2-rect.left,y:box.y+box.height/2-rect.top};
  };
  function freeze(root){
    const r=root.getBoundingClientRect();
    root.classList.add('j-frozen');root.inert=true;root.setAttribute('aria-hidden','true');
    Object.assign(root.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'});
    document.body.append(root);
    return root;
  }
  function parkSky(key,rt) {
    if(!key){
      const prev=active;
      const frame=document.createElement('template');
      frame.innerHTML=skyPageHTML('sky');active=prev;
      key=frame.content.firstElementChild;
      key.inert=true;key.setAttribute('aria-hidden','true');
      key.classList.add('j-frozen');
      const rect=rt.root.getBoundingClientRect();
      Object.assign(key.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px'});
      rt.root.append(key);
      nebula();
    }else rt.root.append(key);
    return key;
  }
  function measure(rt) {
    const {root,stage,key,m,canvas}=rt;
    const header=$('header');
    const y0=Math.max(0,header.getBoundingClientRect().bottom);
    root.style.setProperty('--j-top',y0+'px');
    const bounds=canvas.getBoundingClientRect(),card=$in(root,'.j-deck').getBoundingClientRect();
    const center={x:card.left+card.width/2-bounds.left,y:card.top+card.height/2-bounds.top,
      r:Math.min(stage.offsetWidth*.323,card.height*.59)};
    const orrery=$in(key,'.orrery');
    if(orrery)orrery.style.transform='none';
    const heartEl=$in(key,`.skyHeart[href="#cluster/${m.c}"]`);
    const heart=heartEl?loc(heartEl,bounds):center;
    const stars=key?all(key,'.speck[data-star]').filter(el=>getStar(el.dataset.star)?.center===m.c)
       .map(el=>loc(el,bounds)):[];
    const buttons=all(root,'.j-beacons .j-star').map(el=>loc(el,bounds));
    const w=bounds.width,h=bounds.height;
    const caption=$in(root,'.j-passage');
    const mobile=w<720;
    const y=h*(mobile?.772:.844)+bounds.top;
    caption.style.top=y+'px';caption.style.left=bounds.left+w/2+'px';
    rt.measurement={w,h,span:Math.max(stage.offsetWidth,stage.offsetHeight*1.42),dpr:window.devicePixelRatio||1,heart,stars,center,spread:buttons};
    rt.dirty=false;
  }
  function runtime(root,m) {
    const canvas=$in(root,'.j-canvas'), stage=$in(root,'.j-stage');
    const rt={root,m,stage,canvas,art:chakraLight(canvas,m.c),elapsed:0,p:1,dirty:true,
      last:null,frame:null,flash:-2,manual:false,visible:true,key:null,closed:false,outgoing:false};
    rt.paint=()=>{
      if(rt.dirty)measure(rt);
      const a=rt.measurement;
      if(!a.w||!a.h)return;
      rt.art.paint({...a,p:rt.p,index:m.pos-spread(m).start,
        elapsed:rt.elapsed,energy:rt.accent||0,flash:Math.min(1,(rt.elapsed-rt.flash)*1.55)});
    };
    rt.dispose=()=>{
      rt.closed=true;
      rt.listens?.abort();rt.size?.disconnect();rt.screen?.disconnect();
      if(rt.frame!=null)cancelAnimationFrame(rt.frame);rt.frame=null;
    };
    return rt;
  }
  function pauseClock(rt){
    if(rt.frame!=null) cancelAnimationFrame(rt.frame);
    rt.frame=null;rt.last=null;
  }
  function schedule(rt) {
    if(rt.closed||rt.waiting||rt.frame!=null||rt.manual||document.hidden||cinema.open||studio.open||
       (!rt.visible&&!rt.outgoing&&!runningShot)||(calm&&!runningShot))return;
    rt.frame=requestAnimationFrame(now=>{
      rt.frame=null;
      if(rt.closed||document.hidden||cinema.open||studio.open||rt.manual)return;
      const gap=rt.last===null?0:Math.max(0,now-rt.last);
      // Keep motion at rest gentle. During a shot use the full display cadence.
      const shoot=runningShot?.rt===rt;
      if(!shoot&&rt.last!==null&&gap<49&&!rt.dirty){schedule(rt);return}
      rt.last=now;
      if(shoot){
        runningShot.t+=Math.min(110,gap);
        const {t,ms,to,start}=runningShot;
        runningShot.sounds?.advance(t/ms);
        if(t>=ms) finishShot();
        else sample(rt,start+(to-start)*(t/ms));
      }else{
        rt.elapsed+=Math.min(116,gap)/1000;
        rt.paint();
      }
      schedule(rt);
    });
  }
  function sample(rt,p) {
    const {root,key}=rt;
    rt.p=p;
    if(rt.dirty)measure(rt);
    const {w,h,center,heart}=rt.measurement;
    const style=root.style;
    const arrival=ease(.74,.978,p);
    const landing=ease(.612,.96,p);
    const turn=ease(.695,.956,p);
    const fan=ease(.731,.987,p);
    const hand=ease(.55,.726,p);
    const rise=Math.sin(Math.PI*landing);
    const cue=rt.outgoing||rt.reverse?0:ease(.249,.351,p)*(1-ease(.562,.647,p));
    style.setProperty('--j-title',cue);
    style.setProperty('--j-chrome',arrival);
    style.setProperty('--j-stars',ease(.75,.96,p));
    style.setProperty('--j-fan',fan);
    style.setProperty('--j-card',hand);
    style.setProperty('--j-grow',(1-ease(.61,.985,p))*16+'px');
    const tx=(w*.5-center.x)*(1-landing);
    const ty=(h*.42-center.y)*(1-landing);
    const scale=.115+.885*hand-.084*rise;
    const tilt=180*(1-turn);
    $in(root,'.j-front').style.visibility=tilt>90?'hidden':'visible';
    $in(root,'.j-reverse').style.visibility=tilt>90?'visible':'hidden';
    $in(root,'.j-pivot').style.transform=`translate3d(${tx}px,${ty}px,0) scale(${scale}) rotateZ(${-19*(1-landing)}deg) rotateY(${tilt}deg) rotateX(${9*rise}deg)`;
    if(key){
      key.style.opacity=String(1-ease(.092,.305,p));
      const map=$in(key,'.orrery');
      if(map){
        const z=ease(.09,.391,p);
        const dx=(w*.5-heart.x)*z,dy=(h*.42-heart.y)*z;
        const anchor=$in(map,`.skyHeart[href="#cluster/${rt.m.c}"]`);
        map.style.transformOrigin='50% '+anchor.style.top;
        map.style.transform=`translate3d(${dx}px,${dy}px,0) scale(${1+.78*z})`;
      }
    }
    rt.paint();
  }
  function finishShot() {
    const shot=runningShot;
    if(!shot)return;
    runningShot=null;
    shot.sounds?.end();
    const {rt,to,after}=shot;
    const {root,key}=rt;
    if(key){
      if(rt.outgoing) {
        key.style.removeProperty('opacity');
        const map=$in(key,'.orrery');
        map?.style.removeProperty('transform');map?.style.removeProperty('transform-origin');
      }else key.remove();
    }
    rt.key=null;
    if(!to){
      rt.dispose();root.remove();
    }else{
      rt.p=1;rt.reverse=false;rt.accent=0;rt.dirty=true;rt.last=null;
      root.classList.remove('j-flying');root.dataset.phase='rest';
      for(const part of all(root,'.j-stage,.j-notes'))part.inert=false;
      for(const name of ['title','chrome','stars','fan','card','grow'])root.style.removeProperty('--j-'+name);
      $in(root,'.j-pivot').style.removeProperty('transform');
      $in(root,'.j-front').style.removeProperty('visibility');
      $in(root,'.j-reverse').style.removeProperty('visibility');
      const skip=$in(root,'.j-skip');
      if(skip===document.activeElement)$in(root,'h1').focus({preventScroll:true});
      skip.hidden=true;
      rt.paint();filmWake();
      schedule(rt);
    }
    if(after)after();
  }
  function ensureArrival(){
    if(!runningShot)return;
    mapSounds.stop();
    runningShot.rt.manual=false;
    finishShot();
    // A Chakra-to-Chakra trip has at most one connecting leg via the map.
    if(runningShot)finishShot();
  }
  function begin(rt,key,outgoing=false,after=null,manual=false,ms=null) {
    pauseClock(rt);
    rt.outgoing=outgoing;rt.manual=manual;
    const {root}=rt;
    root.classList.add('j-flying');
    root.dataset.phase=outgoing?'return':'arrival';filmWake();
    if(!outgoing)rt.elapsed=0;
    ray?.remove();ray=null;
    rt.key=outgoing?key:parkSky(key,rt);
    rt.dirty=true;
    for(const part of all(root,'.j-stage,.j-notes'))part.inert=true;
    const skip=$in(root,'.j-skip');
    skip.hidden=outgoing||!!tour||manual;
    runningShot={rt,ms:ms||(outgoing?shots.out:shots.in),start:outgoing?1:0,to:outgoing?0:1,t:0,after};
    if(!manual&&!tour&&!calm)runningShot.sounds=mapSounds.scene(rt.m.c,outgoing,runningShot.ms);
    sample(rt,outgoing?1:0);
    if(!manual)schedule(rt);
  }
  const hashSky=h=>h==='#sky'||h==='#'||!h||h.startsWith('#sky/brief?');
  let skyBreath=null;
  function openSky(hash){
    if(!hashSky(hash))return;
    const map=app.querySelector('.universe:not(.tracing) .orrery');
    if(map)skyBreath=breatheSky(map);
  }
  function origin(incoming){
    const card=current&&$in(current.root,'.j-card:not(.leaving)');
    if(!card||incoming!==current.m.order[current.m.pos].href)return null;
    const b=card.getBoundingClientRect();
    return b.bottom>0&&b.top<innerHeight?b:null;
  }
  function keepCard(from,to){
    const a=chapter(from), b=chapter(to);
    const id=b&&from.startsWith('#star/')?from.slice(6):a&&to.startsWith('#star/')?to.slice(6):'';
    const n=id&&getStar(id);
    if(!n||n.layer!=='capability'||n.center!==(a||b))return null;
    if(a&&current?.m.order[current.m.pos].id!==n.id)return null;
    const g=groupIndex(to);
    if(b&&g!=null&&family(b)[+g]!==n.group)return null;
    if(b)selectedByHash.set(to,n.id);
    const card=$in(app,a?'.j-card:not(.leaving)':'.focusCard');
    if(!card)return null;
    return {rect:card.getBoundingClientRect(),film:$in(card,'.tinyFilm'),id:n.id};
  }
  function transplant(memo,card){
    if(!card||!memo)return;
    const next=$in(card,'.tinyFilm'), previous=memo.film;
    if(!previous||!next||previous.dataset.movie!==next.dataset.movie)return;
    // Keep the player's current frame, native repeat and pan on both sides.
    next.replaceWith(previous);filmWake();
  }
  // One visit per Chakra, one saved selection per route, one parked player.
  // Never retain an outgoing sky or deck. A direct replay still uses the full score.
  const seen=new Set(),places=new Map();
  let parked=null,ray=null;
  function centerOf(el){
    if(!el)return null;
    const b=el.getBoundingClientRect();
    if(!b.width||b.bottom<0||b.top>innerHeight)return null;
    return {x:b.x+b.width/2,y:b.y+b.height/2}
  }
  function remember(rt,hash){
    const {root,m}=rt,n=m.order[m.pos];
    const card=$in(root,'.j-card:not(.leaving)');
    const focused=document.activeElement;
    const target=['.j-more','.j-card:not(.leaving)','.j-next','.j-prev','.j-browse',
      '.j-point[aria-pressed="true"]'].find(q=>focused===$in(root,q));
    const notes=$in(root,'.j-notes');
    selectedByHash.set(hash,n.id);
    places.set(hash,{id:n.id,focus:target,y:scrollY,top:notes?.scrollTop||0});
    parked={id:n.id,film:$in(card,'.tinyFilm')};
    return centerOf(card)
  }
  function resume(rt,hash,back,fromStar,retained){
    const prev=places.get(hash),{root,m}=rt;
    const same=prev?.id===m.order[m.pos].id;
    const face=$in(root,'.j-card:not(.leaving)');
    if(!retained&&same&&parked?.id===prev.id)transplant(parked,face);
    parked=null;
    if(same&&(back||fromStar)){
      if(!back)window.scrollTo(0,prev.y);
      $in(root,'.j-notes').scrollTop=prev.top;
    }
    const active=same&&(back||fromStar)&&prev.focus?$in(root,prev.focus):
      fromStar?$in(root,'.j-more'):face;
    if(active)active.focus({preventScroll:true})
  }
  function thread(from,to,c){
    if(calm||!to)return;
    const a=from||{x:to.x-38,y:to.y-51},x=to.x-a.x,y=to.y-a.y;
    const d=Math.hypot(x,y);
    if(d<4)return;
    const mark=ray=document.createElement('i');
    mark.className='j-return-ray';mark.setAttribute('aria-hidden','true');
    const width=Math.min(122,d*.8);
    Object.assign(mark.style,{left:a.x+'px',top:a.y+'px',width:width+'px',color:tone(c),
      rotate:Math.atan2(y,x)+'rad'});
    document.body.append(mark);
    const anim=mark.animate([{opacity:0,transform:'scaleX(.05)'},{opacity:1,offset:.25,
      transform:'translateX('+((d-width)*.18)+'px)'},{opacity:.85,offset:.7,transform:'translateX('+(d-width)+'px)'},
      {opacity:0,transform:'translateX('+d+'px) scaleX(0)'}],{duration:shots.revisit,easing:'cubic-bezier(.25,.55,.32,1)'});
    anim.oncancel=anim.onfinish=()=>{mark.remove();if(ray===mark)ray=null}
  }
  function leave(from,to,back){
    ray?.remove();ray=null;
    const c=chapter(to),repeat=!!c&&seen.has(c);
    const quick=repeat||hashSky(to)&&(back||current?.repeat);
    let source=centerOf(c&&hashSky(from)?$in(app,'.skyHeart[href="#cluster/'+c+'"]'):null);
    skyBreath?.freeze();
    skyBreath=null;
    const wasTour=!!tour;
    if(tour){tour.close();tour=null}
    ensureArrival();
    mapSounds.stop();
    let key=null,departing=null;
    const retained=keepCard(from,to);
    const relay=chapter(from)&&chapter(to)&&chapter(from)!==chapter(to)&&groupIndex(to)==null;
    if(current){
      const rt=current;current=null;
      source=remember(rt,from)||source;
      $in(rt.root,'.j-library')?.close();
      const canReturn=!quick&&(hashSky(to)||relay)&&!calm&&!wasTour&&rt.stage.getBoundingClientRect().bottom>0;
      if(canReturn){
        departing=rt;
        pauseClock(rt);rt.listens.abort();rt.size.disconnect();rt.screen.disconnect();
        // Preserve the exact left column even if its sidebar was scrolled.
        const top=rt.stage.getBoundingClientRect().top;
        freeze(rt.root);rt.root.style.top=top+'px';
      }else rt.dispose();
    }
    if(!repeat&&!calm&&chapter(to)&&hashSky(from)&&app.querySelector('.skyHeart')){
      key=freeze(app.firstElementChild);key.remove();
    }
    return {from,to,back,key,departing,retained,relay,quick,source,repeat};
  }
  function enter(flight){
    const {from,to,key,back,departing,retained,relay,quick,source,repeat}=flight;
    openSky(to);
    if(departing&&!relay){
      begin(departing,app.firstElementChild,true);
      return true;
    }
    if(to==='#intro'){
      tour=presentChakras({root:app, map:app.querySelector('.universe'), autoplay:launch&&!calm,
        runtime, measure, sample, flipSide, face, deal, play, pause, arrow, replay, orbit, shots, book});
      launch=false;return true;
    }
    const root=app.querySelector('.j-universe');
    if(!root){
      key?.remove();
      mapSounds.route(from,to,back);
      if(retained)transplant(retained,$in(app,'.focusCard'));
      if(quick&&chapter(from)&&hashSky(to)){
        const home=$in(app,'.skyHeart[href="#cluster/'+chapter(from)+'"]');
        thread(source,centerOf(home),chapter(from));return true
      }
      return false;
    }
    const m=nextModel;
    const rt=current=runtime(root,m);
    rt.repeat=!!repeat;seen.add(m.c);
    mount(rt);
    if(departing&&relay){
      rt.waiting=true;
      root.classList.add('j-pending','j-flying');
      $in(root,'.j-skip').hidden=false;
      const shared=parkSky(null,rt);
      begin(departing,shared,true,()=>{
        rt.waiting=false;
        root.classList.remove('j-pending');
        begin(rt,shared,false,null,false,shots.in*.81);
      },false,1340);
      return true;
    }
    const backToSpread=from.startsWith('#star/')&&back;
    const skip=repeat||backToSpread||retained||calm||groupIndex(to)!=null||from.startsWith('#index');
    if(skip){
      mapSounds.route(from,to,back);
      key?.remove();root.dataset.phase='rest';rt.paint();filmWake();schedule(rt);
      if(retained){
        const face=$in(root,'.j-card');
        transplant(retained,face);
        if(!calm&&retained.rect.bottom>0&&retained.rect.top<innerHeight)morph(retained.rect,face);
      }
      if(repeat||backToSpread)resume(rt,to,back,backToSpread,retained);
      if(repeat&&!retained){
        const face=$in(root,'.j-card:not(.leaving)');
        thread(source,centerOf(face),m.c);
        if(!calm&&face)finishAnim(face,[{scale:'.966',filter:'brightness(1.14)'},{scale:'1',filter:'none'}],shots.revisit)
      }
    }else{
      begin(rt,key);
    }
    return true;
  }
  function first(){
    openSky(location.hash);
    if(chapter(location.hash)||location.hash==='#intro') enter({to:location.hash,from:'',back:false});
  }
  function motion(rt,value){
    ensureArrival();
    calm=!value;
    if(calm){ray?.remove();ray=null}
    const button=$in(rt.root,'[data-j="motion"]');
    button.setAttribute('aria-pressed',String(!calm));
    button.innerHTML=(calm?play:pause)+'<span>Motion '+(calm?'off':'on')+'</span>';
    rt.root.classList.toggle('j-calm',calm);
    $in(rt.root,'[data-j="replay"]').hidden=calm;
    $in(rt.root,'[data-j="tour"]').lastChild.textContent=calm?' View all seven':' Play all seven';
    if(calm) {
      pauseClock(rt);
      for(const a of rt.root.getAnimations({subtree:true}))a.cancel();
      $in(rt.root,'.leaving')?.remove();
    } else schedule(rt);
    rt.paint();filmWake();
  }
  function mount(rt){
    const {root,m}=rt;
    selectionLabel(rt);
    root.classList.toggle('j-calm',calm);
    $in(root,'[data-j="replay"]').hidden=calm;
    $in(root,'[data-j="tour"]').lastChild.textContent=calm?' View all seven':' Play all seven';
    const controller=rt.listens=new AbortController();
    const listen=(el,what,fn,capture=false)=>el.addEventListener(what,fn,{signal:controller.signal,capture});
    const index=$in(root,'.j-library');
    listen(root,'click',e=>{
      const action=e.target.closest('[data-j]')?.dataset.j;
      const pick=e.target.closest('[data-j-select]');
      if(pick){select(rt,+pick.dataset.jSelect);return}
      if(action==='skip'){ensureArrival();return}
      if(action==='motion'){motion(rt,calm);return}
      if(action==='close'){index.close();return}
      if(action==='browse'){
        pauseClock(rt);root.classList.add('j-paused');filmWake();
        index.showModal();return;
      }
      if(action==='tour'){launch=true;return}
      if(action==='prev'||action==='next')select(rt,m.pos+(action==='prev'?-1:1));
      if(action==='replay'){
        if(rt.stage.getBoundingClientRect().top<0)window.scrollTo(0,0);
        begin(rt,null);
      }
    });
    let touch;
    const wheel=$in(root,'.j-wheel');
    listen(wheel,'pointerdown',e=>{
      if(e.isPrimary&&e.pointerType==='touch'&&!tour)touch=[e.clientX,e.clientY];
    });
    listen(wheel,'pointercancel',()=>{touch=null});
    listen(wheel,'pointerup',e=>{
      if(!touch)return;
      const dx=e.clientX-touch[0],dy=e.clientY-touch[1];touch=null;
      if(Math.abs(dx)<46||Math.abs(dy)>Math.abs(dx)*.68)return;
      const eat=event=>{event.preventDefault();event.stopImmediatePropagation()};
      wheel.addEventListener('click',eat,{once:true,capture:true});
      setTimeout(()=>wheel.removeEventListener('click',eat,true),380);
      select(rt,m.pos+(dx<0?1:-1));
    });
    listen(window,'keydown',e=>{
      if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||cinema.open||studio.open||
         e.target.matches('input,select,textarea,[contenteditable]'))return;
      if(index.open){
        if(e.key==='Escape'){e.preventDefault();index.close()}
        return;
      }
      if(runningShot&&(e.key==='Enter'||e.key===' ')){e.preventDefault();ensureArrival();return}
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();select(rt,m.pos+(e.key==='ArrowLeft'?-1:1));
      }
    },true);
    const wake=()=>{
      if(document.hidden||cinema.open||studio.open||index.open||tour?.paused)pauseClock(rt);
      else schedule(rt);
    };
    const dirty=()=>{
      if(rt.closed)return;
      rt.dirty=true;
      if(rt.manual||calm){rt.paint();return}
      schedule(rt);
    };
    rt.size=new ResizeObserver(dirty);rt.size.observe(rt.stage);
    rt.screen=new IntersectionObserver(([e])=>{rt.visible=e.isIntersecting;wake()});
    rt.screen.observe(rt.stage);
    listen(window,'resize',dirty);
    listen(window,'scroll',()=>{if(runningShot&&!rt.manual)rt.dirty=true});
    listen(document,'visibilitychange',wake);
    for(const el of [cinema,studio])listen(el,'close',wake);
    listen(index,'close',()=>{root.classList.remove('j-paused');filmWake();wake()});
    listen(index,'cancel',e=>{e.preventDefault();index.close()});
    listen(index,'click',e=>{if(e.target===index){
      const b=index.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)index.close()
    }});
    listen(matchMedia('(prefers-reduced-motion:reduce)'),'change',e=>{
      motion(rt,!e.matches);
    });
  }
  // Director interface for future editorial captures. Each sample resolves
  // the same interval as a real click. It never discovers or starts a service.
  async function freezeClip(film,seconds){
    if(!film||seconds==null)return;
    const key=film.dataset.movie;
    const t=seconds%deckData[key].seconds;
    if(film.classList.contains('boardOrbit')){
      runBoard(film);pausePreview(film);
      film.motion.currentTime=t*1000;film.meter.currentTime=t*1000;
      if(boardSheet instanceof HTMLImageElement){
        await boardSheet.decode();film.classList.add('ready')
      }
      return;
    }
    if(!film.src){
      focusPreview(film);bindClip(film,key);film.src=movieURL(key);
    }
    film.pause();
    const ready=type=>new Promise((resolve,reject)=>{
      const clean=()=>{
        clearTimeout(timeout);
        film.removeEventListener('error',fail);film.removeEventListener(type,ok)
      };
      const ok=()=>{clean();resolve()};
      const fail=()=>{clean();reject(new Error('Preview frame unavailable for '+key))};
      const timeout=setTimeout(fail,3500);
      film.addEventListener(type,ok);film.addEventListener('error',fail);
    });
    if(film.readyState<1)await ready('loadedmetadata');
    if(Math.abs(film.currentTime-t)>.0005||film.seeking){
      const done=ready('seeked');film.currentTime=t;await done;
    }
    if(film.readyState<2)await ready('loadeddata');
    if(film.pan)film.pan.currentTime=1000*t/deckData[key].seconds;
    film.classList.add('ready');
  }
  const director=Object.freeze({
    timings:shots,
    get sky(){return skyBreath?.director||null},
    get introduction(){return tour?.status()||null},
    get shot(){return current?.m.c||null},
    get frame(){return runningShot?.rt.p??current?.p??0},
    get selection(){return current?.m.order[current.m.pos].id||null},
    sample(position,seconds=0){
      const rt=current;
      if(!rt||tour||cinema.open||!Number.isFinite(position)||!Number.isFinite(seconds)||position<0||position>1||seconds<0)throw Error('Expected a Chakra, a normalized position and nonnegative seconds');
      if(!rt.manual){
        mapSounds.stop();
        ensureArrival();pauseClock(rt);begin(rt,null,false,null,true);
      }
      rt.elapsed=seconds;sample(rt,position);
      for(const a of rt.key.getAnimations({subtree:true})){
        a.pause();a.currentTime=(position*4.86+seconds)*1000;
      }
      return rt.p;
    },
    async renderFrame({phase,hold=0,clipTime=null,scoreTime=0,reverse=false}){
      const rt=current;
      if(!rt||!Number.isFinite(scoreTime)||scoreTime<0||
          (clipTime!==null&&(!Number.isFinite(clipTime)||clipTime<0)))throw Error('Invalid journey frame');
      rt.accent=levelAt(pulseLevels,scoreTime);
      rt.reverse=!!reverse;
      director.sample(phase,hold);
      const film=$in(rt.root,'.j-card:not(.leaving) .tinyFilm');
      await freezeClip(film,clipTime);
      return {id:director.selection,phase,media:film?.dataset.movie||null};
    },
    resume(){
      if(!current?.manual)return;
      current.manual=false;ensureArrival();schedule(current);
    }
  });
  Object.defineProperty(window,'hapaJourney',{value:director});
  return {view,leave,enter,first,origin};
})();
