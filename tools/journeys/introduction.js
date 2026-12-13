// An opt-in student of the same seven shots, with one continuous score clock.
// A modal canvas renders on top of the real sky. No screenshots of the map.
function presentChakras({root,map,autoplay,runtime,measure,sample,flipSide,face,deal,
                          play,pause,arrow,replay,orbit,shots,book}){
  const order=[
    [1,'verseus-prototype','papas-island-godot',
     'See what a move changed.',
     'Follow the blue group as it turns away. A replay lets you go back and see where the group split.',
     'Find the wooden pier. As the game clock speeds through dusk, the lamps show the way back.'],
    [3,'tables','catalog-node',
     'Decide who takes part.',
     'Put Pip and Nori on either side of the quay. Reopen the table and each Card is still where you put it.',
     'Which scene should the next person see first? Move Moon Gate to the front and check the saved order.'],
    [5,'roomlet','drama',
     'Give each person a voice.',
     'Join one table from two windows. Both guests see the same Cards, but each can inspect a different one.',
     'Give one line a little more time. Compare the recordings to see how the speaker’s delivery changed.'],
    [4,'harness','dash',
     'Run the tools behind a turn.',
     'Switch the AI model and ask “When?” A scripted test shows how Harness carries the earlier answer into the next turn.',
     'Start a test app. Its status changes to Live. Open the page to check which service actually started.'],
    [7,'second-brain-node','memvid-node',
     'Keep a memory you can check.',
     'Was it a promise to deliver a map, or to help draw one? Read the original words alongside the character’s memory.',
     'Restore a sample collection. Search for “blue lantern” to check that the note about Pier 4 survived.'],
    [6,'dreamer','avatar-builder',
     'Choose what to learn.',
     'A playtester suggests changing a silent gate. Dreamer links that idea to the notes that prompted it.',
     'A character can have a rule for handling new information. Look at Blue’s profile to find the instruction to ask for evidence.'],
    [2,'writers-room','anvil-node',
     'Make something to take back.',
     'Mara asked for no speeches. A writer revises the reunion to show what matters through the way she takes her tea.',
     'Link the Lantern Card to Pike Quay. Fixing that missing reference gives the next scene a place to start.']
  ];
  const size=secondsLong/order.length;
  const chapterAt=t=>Math.max(0,Math.min(order.length-1,Math.floor(t/size)));
  const format=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  const dialog=document.createElement('dialog');
  dialog.className='j-cinema j-paused';
  dialog.setAttribute('aria-label','An introduction to Hapa');
  const select=s=>dialog.querySelector(s);
  const cover=calm?'View still cards':'Play introduction';
  dialog.innerHTML=`<div class="j-projection"></div>
    <div class="j-prologue">
      <canvas class="j-vellum" width="1760" height="1000" aria-hidden="true"></canvas>
      <div class="j-cover">
        <div class="j-handful" aria-hidden="true">${[1,2,3,4,5,6,7].map(c=>
          `<span style="--i:${c-4};--depth:${Math.abs(c-4)};--tone:${tone(c)}">${flipSide(c)}</span>`).join('')}</div>
        <div class="j-line">Seven Chakras &nbsp; ✧ &nbsp; Fourteen Cards</div>
        <h1>An introduction to <i>Hapa</i></h1>
        <p>Explore the tools people and AI characters use to play, remember and create together.</p>
        <button type="button" data-jf="start" class="j-begin">${play} ${cover} <small>${format(secondsLong)}</small></button>
      </div>
    </div>
    <div class="j-filmhead">
      <button type="button" data-jf="close" aria-label="Exit to star map">${arrow} Star map</button>
      <div class="j-film-mark">H A P A &nbsp; ✧ &nbsp; <span>Introduction</span></div>
      <button type="button" data-jf="sound" aria-pressed="false" aria-label="Soundtrack · Fiddle Wobble">♫ &nbsp; Fiddle Wobble <span>Off</span></button>
    </div>
    <div class="j-transport" hidden>
      <div class="j-filmnav" role="navigation" aria-label="Choose a film chapter">${order.map(([c],i)=>`<button type="button" data-jf="jump" data-to="${i}" title="${C(c).term} · ${format(i*size)}" aria-label="Jump to ${C(c).term}" style="--jc:${tone(c)}">${lotus(c,tone(c))} <span>${C(c).term}</span></button>`).join('')}</div>
      <div class="j-strip">
        <button type="button" data-jf="toggle" aria-label="Pause introduction">${pause}</button>
        <time class="j-stamp">0:00</time>
        <input type="range" min="0" max="${secondsLong}" step="0.01" value="0" aria-label="Position in introduction">
        <time>${format(secondsLong)}</time>
        <button type="button" data-jf="next" aria-label="Next chapter">${arrow}</button>
      </div>
    </div>
    <div class="hidden" aria-live="polite" data-jf-status></div>`;
  root.append(dialog);
  dialog.showModal();document.title='An introduction to Hapa';
  if(!autoplay){
    const dust=select('.j-vellum'),v=dust.getContext('2d'),dice=seeded(23117);
    const w=dust.width,h=dust.height;
    v.globalCompositeOperation='lighter';
    for(let j=0;j<915;j++){
      const x=w*dice(), y=h*dice(),k=dice(),c=dice(),color=c>.77?'#edcc90':c<.33?'#fff9f2':'#b0b4fe';
      const r=.23+1.13*(k**3);
      v.globalAlpha=.1+.57*dice();v.fillStyle=color;
      v.beginPath();v.arc(x,y,r,0,2*Math.PI);v.fill();
      if(k<.965)continue;
      const g=v.createRadialGradient(x,y,0,x,y,27);
      g.addColorStop(0,color+'ba');g.addColorStop(.32,color+'24');g.addColorStop(1,color+'00');
      v.fillStyle=g;v.fillRect(x-27,y-27,54,54);
      v.fillStyle=color;v.fillRect(x-6,y-.52,12,1);v.fillRect(x-.52,y-8,1,16);
    }
  }
  const under=select('.j-projection'), title=select('.j-prologue'), bar=select('.j-transport');
  const timeline=select('input'),stamp=select('.j-stamp'),toggle=select('[data-jf="toggle"]');
  const sound=select('[data-jf="sound"]'), buttons=Array.from(select('.j-filmnav').children);
  const headline=select('[data-jf-status]');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const state={chapter:-1,star:null,rt:null,paused:true,played:false,closed:false,at:0,base:0,
    anchor:0,scrub:false,resume:false,raf:null,sound:false,context:null,source:null,decoding:null,
    recording:null,trackAt:0,from:0,part:0,still:calm,wasPlaying:false};
  const signal=new AbortController();
  const listen=(obj,name,handler,cap=false)=>obj.addEventListener(name,handler,{signal:signal.signal,capture:cap});
  function stopAudio(){
    if(!state.source)return;
    try{state.source.stop()}catch{}
    state.source.disconnect();state.source=null;
  }
  function playAudio(){
    stopAudio();
    if(!state.sound||!state.recording||state.paused||state.closed||state.at>=secondsLong)return;
    const ctx=state.context;
    const src=ctx.createBufferSource();
    src.buffer=state.recording.buffer;
    const gain=ctx.createGain();
    gain.gain.setValueAtTime(0,ctx.currentTime);
    gain.gain.linearRampToValueAtTime(.76,ctx.currentTime+.095);
    src.connect(gain);gain.connect(ctx.destination);
    state.trackAt=ctx.currentTime;state.from=state.at;
    src.start(state.trackAt,state.recording.offset+state.at,Math.max(.001,secondsLong-state.at));
    state.source=src;
  }
  function readTime() {
    if(state.paused)return state.at;
    return state.source&&state.context.state==='running'
      ?state.from+state.context.currentTime-state.trackAt
      :state.base+(performance.now()-state.anchor)*.001;
  }
  function anchor(){
    state.base=state.at;state.anchor=performance.now();
  }
  async function soundToggle(){
    state.at=readTime();anchor();
    state.sound=!state.sound;
    sound.setAttribute('aria-pressed',String(state.sound));
    sound.querySelector('span').textContent=state.sound?'On':'Off';
    if(!state.sound){stopAudio();return}
    try{
      if(!state.context)state.context=new AudioContext();
      const context=state.context;
      const unmute=context.resume();
      if(!state.decoding)state.decoding=readSong(context);
      sound.querySelector('span').textContent='Loading';
      const [record]=await Promise.all([state.decoding,unmute]);
      if(!state.sound||state.closed||context!==state.context)return;
      state.at=readTime();anchor();
      state.recording=record;sound.querySelector('span').textContent='On';
      playAudio();
    }catch{
      if(state.closed)return;
      state.sound=false;state.decoding=null;
      sound.querySelector('span').textContent='Unavailable';
      sound.setAttribute('aria-pressed','false');
      headline.textContent='Audio unavailable. The introduction will continue silently.';
    }
  }
  function setScene(index){
    const [c]=order[index],s=chakraBook[c];
    state.rt?.dispose();
    state.chapter=index;state.star=null;
    const m=book(c,0,'#cluster/'+c);
    under.innerHTML=`<section class="j-universe j-film" style="--tone:${tone(c)};--t:${tone(c)}">
      <div class="j-stage">
        <canvas class="j-canvas" aria-hidden="true"></canvas>
        <div class="j-passage" aria-hidden="true">
          <div class="j-line">${C(c).term} &nbsp; ✧ &nbsp; ${s.verb}</div><p>${esc(s.cue)}</p>
        </div>
        <div class="j-frame">
          <div class="j-deck"><div class="j-pivot">${flipSide(c)}<div class="j-front"></div></div></div>
          <div class="j-voice">
            <div class="j-line">${lotus(c,tone(c))} Chapter ${orbit[index+1]} &nbsp; / &nbsp; ${C(c).term}</div>
            <h2>${esc(order[index][3])}</h2>
            <div class="j-reading"></div>
          </div>
        </div>
      </div></section>`;
    state.rt=runtime(select('.j-film'),m);
    state.rt.key=map;
    buttons.forEach((b,i)=>b.setAttribute('aria-current',i===index?'step':'false'));
  }
  function showCard(which,animate){
    const {rt,chapter}=state;
    const stop=order[chapter], n=getStar(stop[which+1]);
    state.part=which;state.star=n.id;
    deal(select('.j-front'),n,1,animate);
    const panel=select('.j-reading');
    panel.innerHTML=`<div class="j-line">${dustIcon} ${esc(n.name)}</div><p>${esc(stop[4+which])}</p>`;
    if(animate)panel.animate([{opacity:0,translate:'0 9px'},{opacity:1,translate:'0 0'}],{duration:650});
    headline.textContent=rt.m.x.term+' · '+n.name+'. '+stop[4+which];
    filmWake();
  }
  function synchronize(video,at){
    if(!video)return;
    const key=video.dataset.movie;
    const t=Math.max(0,at)%deckData[key].seconds;
    if(video.tagName==='VIDEO'){
      if(!video.src){
        focusPreview(video);bindClip(video,key);
        video.src=movieURL(key);
      }
      video.currentTime=t;
      if(video.pan)video.pan.currentTime=1000*t/deckData[key].seconds;
      if(state.paused){
        video.pause();
        const ready=()=>video.classList.add('ready');
        if(video.readyState>=2)ready();
        else video.addEventListener('loadeddata',ready,{once:true});
      }
    }else if(video.classList.contains('boardOrbit')){
      runBoard(video);
      if(state.paused)pausePreview(video);
      for(const motion of [video.motion,video.meter])motion.currentTime=1000*t;
    }
  }
  function paint(at,seek=false) {
    at=state.at=Math.min(secondsLong,Math.max(0,at));
    const index=chapterAt(at),elapsed=at-size*index;
    const changed=index!==state.chapter;
    if(changed)setScene(index);
    const {rt}=state;
    const rise=.25,first=rise+4.755,fall=size-1.95;
    const second=first+(fall-first)*.488;
    const part=elapsed>=second?1:0;
    const still=state.still;
    const progress=still?1:elapsed<first?Math.max(0,(elapsed-rise)/(first-rise)):
      Math.min(1,Math.max(0,(size-elapsed)/(size-fall)));
    const turn=part!==state.part;
    const paused=state.paused||still;
    const showClip=!still&&progress>.85;
    const appear=rt.root.classList.contains('j-still')===showClip;
    rt.root.classList.toggle('j-still',!showClip);
    if(changed||turn)showCard(part,turn&&!changed&&!seek&&!paused);
    if(appear)filmWake();
    if((seek||turn||changed)&&showClip&&!still){
      synchronize(select('.j-card:not(.leaving) .tinyFilm'),elapsed-(part?second:first-.55));
    }
    const now=Math.max(0,Math.min(fall,elapsed)-first);
    rt.elapsed=still?0:now;
    rt.accent=still?0:levelAt(pulseLevels,at);
    rt.reverse=elapsed>fall;
    // The still edition advances captions and time without redrawing the
    // same light composition every animation frame.
    if(!still||changed||turn||seek||rt.dirty)sample(rt,progress);
    const active=state.played&&progress<.11&&!state.paused&&!state.scrub;
    dialog.classList.toggle('j-window',active);
    if(!state.scrub)timeline.value=at.toFixed(3);
    stamp.textContent=format(at);
    timeline.style.setProperty('--j-position',(at/secondsLong*100)+'%');
    timeline.setAttribute('aria-valuetext',format(at)+' · '+C(order[index][0]).term);
  }
  function tick(){
    state.raf=null;
    if(state.closed||state.paused||document.hidden)return;
    const t=readTime();
    if(t>=secondsLong){exit();return}
    paint(t);
    state.raf=requestAnimationFrame(tick);
  }
  function setPaused(flag){
    if(state.closed)return;
    if(!state.paused)state.at=readTime();
    state.paused=flag;
    dialog.classList.toggle('j-paused',flag);
    toggle.innerHTML=flag?play:pause;
    toggle.setAttribute('aria-label',flag?'Resume introduction':'Pause introduction');
    if(flag){
      stopAudio();dialog.classList.remove('j-window');
      if(state.raf!=null)cancelAnimationFrame(state.raf);state.raf=null;
    }else{
      if(state.at>=secondsLong)state.at=0;
      anchor();playAudio();
      if(state.raf===null)state.raf=requestAnimationFrame(tick);
    }
    for (const anim of under.getAnimations({subtree:true})){
      if(anim.playState==='finished'||anim.playState==='idle')continue;
      if(flag)anim.pause();
      else if(anim.effect?.target?.classList.contains('j-card'))anim.play();
    }
    filmWake();
  }
  function jump(t){
    const was=!state.paused;
    if(was)setPaused(true);
    paint(t,true);
    if(was)setPaused(false);
  }
  function begin(){
    if(state.played)return;
    state.played=true;
    title.hidden=true;bar.hidden=false;
    dialog.classList.add('j-playing');
    paint(0,true);
    setPaused(false);
    toggle.focus({preventScroll:true});
  }
  function exit(){
    if(state.closed)return;
    close();
    location.hash='sky';
  }
  function close(){
    if(state.closed)return;
    state.closed=true;signal.abort();
    if(state.raf!=null)cancelAnimationFrame(state.raf);
    stopAudio();
    if(state.context)state.context.close().catch(()=>{});
    state.rt?.dispose();
    map.style.removeProperty('opacity');
    const sky=map.querySelector('.orrery');
    sky?.style.removeProperty('transform');sky?.style.removeProperty('transform-origin');
    dialog.close();dialog.remove();filmWake();
  }
  function skip(dir){
    if(state.chapter+dir>=order.length){exit();return}
    jump(Math.max(0,state.chapter+dir)*size+.001);
  }
  listen(dialog,'click',e=>{
    const control=e.target.closest('[data-jf]');
    const op=control?.dataset.jf;
    if(e.target.closest('.j-card')){setPaused(true);return}
    if(op==='start')begin();
    if(op==='toggle')setPaused(!state.paused);
    if(op==='close')exit();
    if(op==='sound')soundToggle();
    if(op==='next')skip(1);
    if(op==='jump')jump(Number(control.dataset.to)*size+.001);
  });
  listen(window,'keydown',e=>{
    if(e.defaultPrevented||cinema.open||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='Escape'){e.preventDefault();exit();return}
    if(!state.played||e.target===timeline)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();skip(e.key==='ArrowLeft'?-1:1)}
    else if(e.key===' '&&(!e.target.closest('button')||e.target===toggle)){
      e.preventDefault();setPaused(!state.paused)
    }
  },true);
  listen(dialog,'cancel',e=>{e.preventDefault();exit()});
  listen(timeline,'pointerdown',e=>{
    state.scrub=true;state.resume=!state.paused;setPaused(true);
    timeline.setPointerCapture(e.pointerId);
  });
  function release(){
    if(!state.scrub)return;
    state.scrub=false;
    if(state.resume)setPaused(false);
    state.resume=false;
  }
  listen(timeline,'pointerup',release);
  listen(timeline,'pointercancel',release);
  listen(timeline,'input',()=>jump(+timeline.value));
  listen(window,'resize',()=>{
    if(state.rt){state.rt.dirty=true;paint(state.at)}
  });
  listen(document,'visibilitychange',()=>{if(document.hidden&&state.played)setPaused(true)});
  listen(reduced,'change',e=>{
    state.still=calm=e.matches;
    if(!state.played){
      select('[data-jf="start"]').innerHTML=play+(calm?' View still cards ':' Play introduction ')+'<small>'+format(secondsLong)+'</small>';
    }
    if(state.played){setPaused(true);paint(state.at,true)}
  });
  listen(window,'pagehide',close);
  if(autoplay)begin();
  else select('[data-jf="start"]').focus({preventScroll:true});
  // Hash routing runs after the dialog has been removed. Never advertise
  // a final frame of playback after the audio and picture have closed.
  return {close,status:()=>state.closed?null:({playing:state.played&&!state.paused,paused:state.paused,at:state.at,
    duration:secondsLong,chapter:state.chapter+1,star:state.star,active:state.rt?.m.c??null,
    phase:state.rt?.p??0,sound:!!state.source,still:state.still})};
}
