// The unsounded opening shot. All seven groups share one timebase, including
// the dimmest stars. Only the light and the illustrated torso move. The router
// can carry the last painted frame straight into the next shot.
function breatheSky(map) {
  const canvas=map.querySelector('#spark'), ctx=canvas.getContext('2d');
  const room=map.closest('.observatory'), toggle=room.querySelector('#quiet');
  const TAU=2*Math.PI, duration=9.6, cx=590;
  const cycle=x=>x-Math.floor(x);
  const swell=t=>.5-.5*Math.cos(TAU*t);
  // Raised cosine with a flat, dark interval before the next crest.
  const wave=(time,peak,width)=>{
    const d=Math.abs(cycle(time-peak+.5)-.5);
    return d<width ? .5+.5*Math.cos(Math.PI*d/width) : 0;
  };
  const listeners=new AbortController(), options={signal:listeners.signal};
  const listen=(target,name,fn)=>target.addEventListener(name,fn,options);
  const lamps=new Map();
  function lamp(color) {
    if(lamps.has(color))return lamps.get(color);
    const tile=document.createElement('canvas');
    tile.width=tile.height=144;
    const ink=tile.getContext('2d'), g=ink.createRadialGradient(72,72,0,72,72,72);
    for(const [u,a] of [[0,'ff'],[.14,'c8'],[.32,'6a'],[.55,'26'],[.8,'08'],[1,'00']])
      g.addColorStop(u,color+a);
    ink.fillStyle=g;ink.fillRect(0,0,144,144);
    lamps.set(color,tile);
    return tile;
  }
  function glow(tile,x,y,w,h,a){
    if(a<.002)return;
    ctx.globalAlpha=a;
    ctx.drawImage(tile,x-w,y-h,2*w,2*h);
  }

  // The original figure is two mirrored sets of absolute M/L/Q/C paths.
  // Raise the collar and widen the ribcage by a few illustration units.
  // The head, fingers, crossed legs and every map coordinate stay anchored.
  function ribcage() {
    const curves=new Map();
    for(const outline of map.querySelectorAll('.seer .cosmos > g[transform] path[d]')){
      const d=outline.getAttribute('d');
      if(/[^MLQC0-9 .,-]/.test(d))continue;
      if(curves.has(d)){curves.get(d).els.push(outline);continue}
      const pairs=[];
      const chunks=d.split(/-?\d+(?:\.\d+)? +-?\d+(?:\.\d+)?/g);
      for(const pair of d.matchAll(/(-?\d+(?:\.\d+)?) +(-?\d+(?:\.\d+)?)/g)){
        const x=+pair[1],y=+pair[2],s=wave(y/1000,.308,.117);
        pairs.push({x,y,dx:(x-410)*s*.024,dy:-s*4.5});
      }
      if(pairs.some(p=>p.dy))curves.set(d,{els:[outline],pairs,chunks});
    }
    let previous=0;
    return level=>{
      if(previous===level)return;
      previous=level;
      for(const [d,{els,pairs,chunks}] of curves){
        let shape=chunks[0];
        if(level)for(let i=0;i<pairs.length;i++){
          const {x,y,dx,dy}=pairs[i];
          shape+=(x+dx*level).toFixed(3)+' '+(y+dy*level).toFixed(3)+chunks[i+1];
        }
        for(const el of els)el.setAttribute('d',level?shape:d);
      }
    };
  }
  const expand=ribcage(), gold=lamp('#ffe0a0'), pearl=lamp('#fff6db');
  const hearts=[...map.querySelectorAll('.skyHeart')].map(el=>{
    const c=Number(el.hash.split('/')[1]),color=tone(c);
    const group=map.querySelector('.threads > g[stroke="'+color+'"]');
    const lace=[...group.querySelectorAll('path')].filter(p=>p.getAttribute('d').includes('C'));
    const strands=lace.filter((_,i)=>i===1||i===5||i===9).map(p=>new Path2D(p.getAttribute('d')));
    const [x]=where.get(house(c)[2].split(' ')[0]);
    return {c,x,y:sy(c),color,tile:lamp(color),strands,petals:el.querySelector('svg > g > g')};
  });
  const stars=[...map.querySelectorAll('.speck[data-star]')].map(el=>{
    const [x,y]=where.get(el.dataset.star);
    const c=getStar(el.dataset.star).center;
    const lead=hearts.find(h=>h.c===c);
    const echo=.656+(7-c)*.028+Math.hypot(x-lead.x,y-lead.y)*.00046;
    return {x,y,echo,major:el.classList.contains('major'),delay:parseFloat(el.style.getPropertyValue('--d'))/5,
      tile:lamp(tone(c))};
  });
  ctx.setTransform(canvas.width/1180,0,0,canvas.height/800,0,0);
  ctx.globalCompositeOperation='lighter';
  let ornament=null;
  function engrave(amount){
    if(!ornament){
      const ring=map.querySelector('.h-sphere .h-ring');
      if(!ring)return;
      ornament={spinner:ring.querySelector('.h-spinner'),lotus:ring.querySelector('.h-lotus'),ring}
    }
    // A single cycle for the key frame, the two brass rings and the glow.
    const {spinner,lotus,ring}=ornament;
    if(spinner)spinner.style.transform='rotate('+(amount*7).toFixed(3)+'deg)';
    if(lotus)lotus.style.transform='rotate('+(-amount*4.5).toFixed(3)+'deg)';
    ring.style.opacity=(.71+amount*.22).toFixed(3)
  }
  function paint(seconds){
    const t=cycle(seconds/duration);
    // Slightly shorter inhale, longer release. One analytic periodic phase,
    // no accumulating particle positions or random per-frame noise.
    // A short rest between breaths keeps the fine outlines still while
    // the last points of light travel beyond the featured stars.
    const phase=Math.max(0,Math.min(1,(t-.026)/.948));
    const breath=swell(phase+.052*(1-Math.cos(TAU*phase)));
    engrave(breath);
    const bloom=swell(.5*Math.min(1,breath*5));
    expand(breath);
    ctx.clearRect(0,0,1180,800);
    glow(gold,cx,401,141+57*breath,234+69*breath,.038*breath);
    glow(lamp(tone(4)),cx,400,105+65*breath,96+44*breath,.102*breath);

    // Catch the engraved rings at the shoulders, then let them go dark.
    ctx.lineWidth=1.15;
    ctx.strokeStyle='#f8d89e';
    for(let i=0;i<3;i++){
      const light=wave(t,.425+.052*i,.29);
      const r=[263,288,311][i]*.94*800/670;
      ctx.globalAlpha=light*(.14-i*.025);
      for(const side of [-1,1]){
        const a=side<0?Math.PI:0;
        const angle=.30+.58*breath;
        ctx.beginPath();
        ctx.arc(cx,394,r,a-angle,a+angle);
        ctx.stroke();
        for(const end of [-1,1])
          glow(gold,cx+side*r*Math.cos(angle),394+end*r*Math.sin(angle),10,10,.24*light);
        ctx.globalAlpha=light*(.14-i*.025);
      }
    }
    for(const {c,x,y,color,tile,strands,petals} of hearts){
      const crest=.088+(c-1)*.055;
      const lift=wave(t,crest,.153);
      const open=wave(t,crest+.05,.288)*bloom;
      const release=.48+(7-c)*.028;
      const send=wave(t,release,.143);
      const echo=wave(t,release+.176,.114);
      const size=1+.088*open+.032*breath;
      if(size===1)petals.removeAttribute('transform');
      else petals.setAttribute('transform','rotate('+((c%2?-1:1)*open*5.8)+') scale('+size+')');
      glow(tile,cx,y,81+43*open,68+25*open,.094*breath+.28*open+.097*send);
      glow(pearl,cx,y,69,65,.127*lift);
      glow(tile,cx,y,112+27*open,4.8,.17*open);

      // Light follows the actual Béziers from the flower to its named star.
      const u=(t-release+.079)/.322;
      if(u>0&&u<1){
        const power=swell(u), spread=(x-cx)*u;
        const beam=ctx.createLinearGradient(cx+spread-85,y,cx+spread+85,y);
        beam.addColorStop(0,color+'00');beam.addColorStop(.5,color);
        beam.addColorStop(1,color+'00');
        ctx.strokeStyle=beam;ctx.lineWidth=1.5;
        ctx.globalAlpha=power*.49;
        for(const strand of strands)ctx.stroke(strand);
        glow(tile,cx+spread,y,88,18,power*.15);
      }
      glow(tile,x,y,85,55,echo*.20);
      glow(pearl,x,y,65,3.3,echo*.54);
      glow(tile,x,y,4,42,echo*.31);
    }

    // Warm core of the rising backlight, tucked between the seven flowers.
    const up=(t-.012)/.48;
    if(up>0&&up<1) {
      const y=783-768*up, a=swell(up);
      glow(pearl,cx,y,5,93,.46*a);
      glow(gold,cx,y,21,97,.21*a);
    }
    for(const star of stars){
      const {x,y,tile,major,delay,echo}=star;
      const light=.78*wave(t*2+delay,0,major ? .24 : .18)+.64*wave(t,echo,.099);
      if(light>0){
        const r=major?35:19;
        glow(tile,x,y,r,r,light*(major ? .31 : .405));
        glow(pearl,x,y,r*1.48,2.3,light*.40);
      }
    }
    ctx.globalAlpha=1;
  }

  let seconds=0, frame=null, last=null, visible=true, away=false, manual=false, closed=false;
  const canPlay=()=>!closed&&!calm&&!manual&&!away&&visible&&map.isConnected&&
    !document.hidden&&!cinema.open&&!studio.open;
  function halt(){
    if(frame!==null)cancelAnimationFrame(frame);
    frame=last=null;
  }
  function tick(now){
    frame=null;
    if(!canPlay()){last=null;return}
    if(last===null)last=now;
    const gap=now-last;
    if(gap>=1000/30-1){
      seconds=(seconds+Math.min(90,gap)/1000)%duration;
      paint(seconds);
      last=now;
    }
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    if(closed)return;
    if(!canPlay())halt();
    else if(frame===null)frame=requestAnimationFrame(tick);
  }
  function motion(){
    manual=false;
    map.classList.toggle('j-breathing',!calm);
    if(calm){
      ctx.clearRect(0,0,1180,800);
      for(const h of hearts)h.petals.removeAttribute('transform');
      expand(0);engrave(0);
    }else paint(seconds);
    sync();
  }
  const screen=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()});
  screen.observe(map);
  const modals=new MutationObserver(sync);
  for(const el of [cinema,studio])modals.observe(el,{attributes:true,attributeFilter:['open']});
  listen(document,'visibilitychange',sync);
  listen(window,'pagehide',()=>{away=true;sync()});
  listen(window,'pageshow',()=>{away=false;sync()});
  listen(toggle,'click',motion);
  listen(matchMedia('(prefers-reduced-motion:reduce)'),'change',e=>{
    if(!e.matches||calm)return;
    calm=true;
    room.classList.add('calm');
    toggle.textContent='Motion off';toggle.setAttribute('aria-pressed','true');
    hidePeek();filmWake();motion();
  });
  motion();
  const director=Object.freeze({
    duration,
    get time(){return seconds},
    get playing(){return frame!==null},
    sample(value){
      if(closed||calm||!Number.isFinite(value)||value<0)throw Error('Expected a moving sky and nonnegative seconds');
      manual=true;halt();seconds=value%duration;paint(seconds);
      return seconds;
    },
    resume(){manual=false;sync()}
  });
  return {
    director,
    freeze(){
      closed=true;halt();listeners.abort();screen.disconnect();modals.disconnect();
    }
  };
}
