// The atlas plays short acoustic gestures. No downloaded samples, microphone,
// analysis of the user's sound output, clock of its own or change to the score.
const mapSounds = (() => {
  'use strict';
  const Context = window.AudioContext || window.webkitAudioContext;
  const prefs = 'hapa.constellations.cues.v1';
  const gate = document.getElementById('edit');
  const tools = document.createElement('div');
  tools.className = 'j-head-tools';
  gate.before(tools);
  tools.innerHTML = `<div class="j-sound">
    <button type="button" id="j-cues" aria-label="Map sounds" aria-describedby="j-cue-hint">
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none"
        stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
        <path d="M3.5 10.2v3.6M7.7 6.8v10.4M12 3v18M16.3 7v10M20.5 10v4"/>
        <path class="j-slash" d="M3 3l18 18"/>
      </svg>
      <span></span>
    </button>
    <button type="button" id="j-volume" aria-controls="j-mix" aria-expanded="false"
      aria-label="Adjust map volume" title="Adjust map volume">
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="m3.5 6 4.5 4 4.5-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </button>
    <div id="j-mix" hidden>
      <label for="j-loudness">Map sounds <output id="j-percent" for="j-loudness"></output></label>
      <input type="range" min="0" max="100" step="1" id="j-loudness" aria-describedby="j-cue-hint">
      <p id="j-cue-hint">Stars, transitions and Tarot Cards. Music has its own controls.</p>
    </div></div>`;
  tools.append(gate);
  /* GitHub mark, Primer Octicons · https://github.com/primer/octicons/blob/main/icons/mark-github-16.svg
  Blob 0e55a8ef2db1913cb35f81ae09ffdb58b5422319
  MIT License

  Copyright (c) 2026 GitHub Inc.

  Permission is hereby granted, free of charge, to any person obtaining a copy
  of this software and associated documentation files (the "Software"), to deal
  in the Software without restriction, including without limitation the rights
  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
  copies of the Software, and to permit persons to whom the Software is
  furnished to do so, subject to the following conditions:

  The above copyright notice and this permission notice shall be included in all
  copies or substantial portions of the Software.

  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
  SOFTWARE.
  */
  tools.insertAdjacentHTML('beforeend', `
    <a id="atlas-github" href="https://github.com/calderwong/hapa-ecosystem-flowcraft" target="_blank" rel="noopener noreferrer"
       aria-label="View Hapa Constellations on GitHub (opens in a new tab)" title="View the source on GitHub">
      <svg width="23" height="23" fill="currentColor" aria-hidden="true" focusable="false" viewBox="0 0 16 16"><path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"/></svg>
    </a>`);
  const panel=tools.firstElementChild, toggle=panel.querySelector('#j-cues');
  const more=panel.querySelector('#j-volume'), mix=panel.querySelector('#j-mix');
  const slider=mix.querySelector('input'), percent=mix.querySelector('output');
  let enabled=true, volume=60, failed=!Context, interacted=false;
  try {
    const saved=JSON.parse(localStorage.getItem(prefs));
    if(typeof saved?.on==='boolean' && Number.isInteger(saved.volume) && saved.volume>0 && saved.volume<=100){
      enabled=saved.on; volume=saved.volume;
    }
  } catch {} // Keep an in-memory preference in browsers that restrict file storage.
  function save(){
    try {localStorage.setItem(prefs,JSON.stringify({on:enabled,volume}))} catch {}
  }
  let ctx=null, master=null, room=null, air=null, lastHover=-Infinity, lastTurn=-Infinity;
  let hot=null, timer=0, quietUntil=0, activeScene=null;
  const voices=new Set();
  // Include fading sources until the audio thread actually retires them.
  // A gesture can create at most eleven sources (four partials per note).
  let pendingSources=0;
  const sourceLimit=36;
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const mapRoute=()=> /^(?:#(?:sky|index|star|cluster)(?:\/.*)?|#?)$/.test(location.hash);
  function update(){
    const muted=!enabled||failed;
    const state=failed?'Unavailable':!enabled?'Muted':interacted?'Sound on':'Enable sound';
    const label=failed?'Map sound unavailable':!enabled?'Enable map sounds':interacted?'Mute map sounds':'Hear stars and Card turns. Your first map click also enables sound.';
    toggle.title=label;
    toggle.querySelector('span').textContent=state;
    toggle.setAttribute('aria-pressed',String(enabled&&interacted&&!failed));
    panel.dataset.state=failed?'unavailable':muted?'muted':interacted?'on':'ready';
    toggle.disabled=more.disabled=failed;
    slider.value=muted?0:volume;
    percent.value=slider.value+'%';
    slider.setAttribute('aria-valuetext',muted?'Muted':volume+' percent');
  }
  const level=()=>enabled&&!failed&&!document.hidden?Math.pow(volume/100,1.15)*.98:0;
  function adjust(){
    if(master && ctx.state!=='closed') master.gain.setTargetAtTime(level(),ctx.currentTime,.008);
  }
  function dismiss(){
    mix.hidden=true;more.setAttribute('aria-expanded','false');
  }
  more.addEventListener('click',()=>{
    if(!mix.hidden){dismiss();return}
    mix.hidden=false;more.setAttribute('aria-expanded','true');
    slider.focus({preventScroll:true});
  });
  document.addEventListener('pointerdown',e=>{if(!panel.contains(e.target))dismiss()},true);
  document.addEventListener('focusin',e=>{if(!panel.contains(e.target))dismiss()},true);
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !mix.hidden){
      e.stopImmediatePropagation();e.preventDefault();dismiss();more.focus({preventScroll:true});
    }
  },true);
  // The seven tones climb from World to Soul. Other voices use the same
  // E-minor pentatonic collection, including small variations per stable ID.
  const degrees=[0,3,5,7,10];
  const pitch=i=>164.813778*Math.pow(2,Math.floor(i/5)+degrees[(i%5+5)%5]/12);
  const variant=id=>Array.from(id||'').reduce((k,s)=>(k*31+s.charCodeAt(0))>>>0,17)%3;
  function texture(){
    // Short velvet-noise room with a few early reflections, shared by all cues.
    const sr=ctx.sampleRate;
    let seed=0x1345bc;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1;
    const impulse=ctx.createBuffer(2,Math.round(sr*.89),sr);
    for(let ch=0;ch<2;ch++){
      const data=impulse.getChannelData(ch);
      let last=0;
      for(let k=Math.round(.018*sr);k<data.length;k++){
        last=.71*last+.29*random();
        data[k]=last*Math.exp(-7.9*k/sr);
      }
      for(const [s,g] of [[.021,.73],[.037,.49],[.064,.24],[.101,.18]]){
        data[Math.floor((s+ch*.005)*sr)]+=g;
      }
    }
    room=ctx.createConvolver();room.buffer=impulse;
    const send=ctx.createGain();send.gain.value=.29;
    room.connect(send);send.connect(master);
    air=ctx.createBuffer(1,Math.ceil(sr*1.3),sr);
    const noise=air.getChannelData(0);
    for(let i=0;i<noise.length;i++)noise[i]=random();
  }
  function broken(){
    stop();failed=true;
    if(master)master.gain.value=0;
    dismiss();update();
  }
  function wake(){
    if(!enabled||failed||document.hidden)return false;
    try {
      if(!ctx){
        ctx=new Context({latencyHint:'interactive'});
        master=ctx.createGain();master.gain.value=level();
        master.connect(ctx.destination);texture();
      }
      if(ctx.state==='closed')return false;
      if(ctx.state!=='running')ctx.resume().catch(broken);
      if(!interacted){interacted=true;update()}
      return true;
    } catch {broken();return false}
  }
  // A gesture opens the graph. Moving a mouse across a freshly loaded file
  // must never queue hundreds of autoplay requests or delayed sounds.
  function activate(event){
    if(!event.isTrusted||panel.contains(event.target)||!mapRoute()||
       event.metaKey||event.ctrlKey||event.altKey||event.target.closest?.('input,textarea,select'))return;
    if(!interacted || ctx?.state!=='running')wake();
  }
  document.addEventListener('pointerdown',e=>{
    if(e.isPrimary&&e.button===0&&e.pointerType!=='touch')activate(e);
  },true);
  document.addEventListener('pointerup',e=>{if(e.isPrimary&&e.pointerType==='touch')activate(e)},true);
  document.addEventListener('keydown',e=>{
    if(!e.repeat&&['Tab','Enter',' ','ArrowLeft','ArrowRight'].includes(e.key))activate(e)
  },true);
  document.addEventListener('click',activate,true);
  function cancelHover(){clearTimeout(timer);timer=0;hot=null}
  function fade(v){
    const t=ctx.currentTime;
    v.bus.gain.cancelScheduledValues(t);
    v.bus.gain.setTargetAtTime(0,t,.008);
    for(const node of v.nodes)try{node.stop(t+.042)}catch{}
    voices.delete(v);
  }
  function stop(){
    activeScene=null;cancelHover();
    for(const v of voices)fade(v);
    quietUntil=performance.now()+140;
  }
  // One disposable bus per gesture. A swipe or interrupted flight releases
  // earlier voices rather than letting their delayed notes play over the next.
  function voice(kind,pan=0){
    if(!enabled||failed||!interacted||!ctx||document.hidden||ctx.state==='closed')return;
    if(kind!=='setting'&&((kind!=='read'&&!mapRoute())||studio.open||cinema.open))return;
    if(ctx.state!=='running')ctx.resume().catch(broken);
    if(pendingSources+11>sourceLimit)return;
    if(voices.size>=5)fade(voices.values().next().value);
    const bus=ctx.createGain();
    const route=ctx.createStereoPanner?.()||ctx.createGain();
    if(route.pan)route.pan.value=clamp(pan,-.74,.74);
    bus.connect(route);route.connect(master);route.connect(room);
    const v={bus,route,kind,nodes:new Set(),t:ctx.currentTime+.007};
    voices.add(v);
    return v;
  }
  function play(v,node,at,duration){
    v.nodes.add(node); pendingSources++;
    node.onended=()=>{
      pendingSources--;
      v.nodes.delete(node);node.disconnect();
      if(!v.nodes.size){v.bus.disconnect();v.route.disconnect();voices.delete(v)}
    };
    node.start(at);node.stop(at+duration+.005);
  }
  function tone(v,index,delay,amp,len,style='glass'){
    if(!v)return;
    const hz=pitch(index);
    const color = style==='felt' ? [[1,1],[2.001,.32],[3.003,.08]] :
                  style==='reed' ? [[1,1],[1.004,.26],[2.003,.19],[3,.08]] :
                  [[1,1],[2.008,.24],[3.012,.075],[4.095,.027]];
    for(let i=0;i<color.length;i++){
      const [ratio,gain]=color[i];
      const at=v.t+delay+i*.0016;
      const duration=len/(1+i*.39);
      const a=Math.min(duration*.27,(style==='reed'?.112:style==='felt'?.028:.008));
      const envelope=ctx.createGain(), osc=ctx.createOscillator();
      osc.frequency.setValueAtTime(hz*ratio*(style==='glass'?1.006:1.002),at);
      osc.frequency.exponentialRampToValueAtTime(hz*ratio,at+a+.028);
      const g=envelope.gain;
      g.setValueAtTime(0,at);g.linearRampToValueAtTime(amp*gain,at+a);
      g.exponentialRampToValueAtTime(amp*gain*.0012,at+duration);
      g.linearRampToValueAtTime(0,at+duration+.004);
      osc.connect(envelope);envelope.connect(v.bus);
      play(v,osc,at,duration+.005);
    }
  }
  function brush(v,delay,len,from,to,amount,peak=.42){
    if(!v||calm)return;
    const node=ctx.createBufferSource(), env=ctx.createGain(), filter=ctx.createBiquadFilter();
    node.buffer=air;
    const t=v.t+delay;
    filter.type='bandpass';filter.Q.value=.85;
    filter.frequency.setValueAtTime(from,t);filter.frequency.exponentialRampToValueAtTime(to,t+len);
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(amount,t+len*peak);
    env.gain.exponentialRampToValueAtTime(.00003,t+len);
    node.connect(filter);filter.connect(env);env.connect(v.bus);
    play(v,node,t,len);
  }
  function paper(v,direction,amt=1){
    const up=direction>0;
    brush(v,0,.235,up?680:2050,up?2350:590,.107*amt,.31);
    brush(v,.078,.124,3300,940,.047*amt,.23);
    brush(v,.162,.068,1700,560,.064*amt,.18);
  }

  function confirm(){
    if(!mapRoute())return;
    const v=voice('setting');
    tone(v,5,0,.118,.67,'felt');
    tone(v,8,.068,.066,.87);
    tone(v,10,.135,.025,.72);
  }
  toggle.addEventListener('click',()=>{
    enabled=!(enabled&&interacted);
    if(!enabled)stop();
    else if(wake())confirm();
    adjust();update();save();
  });
  slider.addEventListener('input',()=>{
    const now=+slider.value;
    enabled=!!now;
    if(enabled){volume=now;wake()}else stop();
    adjust();update();save();
  });
  slider.addEventListener('change',()=>{
    if(enabled){stop();confirm()}
  });
  window.addEventListener('pagehide',e=>{
    stop();dismiss();
    if(ctx&&!e.persisted){ctx.close().catch(()=>{});ctx=master=room=air=null;interacted=false}
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){stop();dismiss()}
    adjust();
  });
  const targetSelector='a.speck,a.nameplate,a.skyHeart,a.orbitStar,a.sname,.houseNav a,.j-point,.j-choices button,.j-roles a';
  function hover(el){
    if(!el||!el.isConnected||!mapRoute()||!enabled||!interacted||activeScene||document.hidden||
        el.closest('[inert],.j-flying,.j-frozen,.j-window')||studio.open||cinema.open)return;
    const now=performance.now();
    if(now<quietUntil || now-lastHover<168)return;
    const center=el.hash?.match(/^#cluster\/([1-7])/)?.[1];
    const n=el.hasAttribute('data-j-select')?null:pointTo(el);
    const c=Number(center||n?.center||el.closest('[data-j-chakra]')?.dataset.jChakra);
    if(!(c>=1&&c<=7))return;
    const role=n?.layer==='role';
    const box=el.getBoundingClientRect();
    const pan=clamp((box.left+box.width/2)/innerWidth*1.4-.7,-.67,.67);
    const v=voice('hover',pan);
    if(!v)return;
    lastHover=now;
    if(center){
      tone(v,c-1+3,0,.084,.84,'felt');
      tone(v,c-1+8,.049,.036,.77);
    }else if(role){
      tone(v,c+1,0,.077,.52,'felt');
      tone(v,c+4,.078,.041,.46,'felt');
    }else{
      const key=c+3+variant(n?.id||el.getAttribute('aria-label'));
      tone(v,key,0,.064,.615);
      tone(v,key+3,.043,.014,.52);
    }
  }
  function approach(e,keyboard){
    if(!interacted||!enabled||!e.isTrusted||activeScene||!mapRoute())return;
    const el=e.target.closest?.(targetSelector);
    if(!el||el===hot||el===hoverPin)return;
    if(keyboard&&!el.matches(':focus-visible'))return;
    cancelHover();hot=el;
    // Let the last focused star ring once when the return or turn has just
    // settled. Earlier targets are discarded when the pointer leaves.
    const now=performance.now();
    const wait=Math.max(keyboard?22:86,quietUntil-now+6,lastHover+175-now);
    timer=setTimeout(()=>{timer=0;if(hot===el)hover(el)},wait);
  }
  document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='touch'&&(e.movementX||e.movementY))approach(e,false);
  },{passive:true});
  document.addEventListener('focusin',e=>approach(e,true));
  for(const name of ['pointerout','focusout'])document.addEventListener(name,e=>{
    if(hot?.contains(e.target)&&!hot.contains(e.relatedTarget))cancelHover();
  });
  window.addEventListener('scroll',cancelHover,{passive:true});
  // Subtle variations share a register and a common final E. Notes are
  // addressed by scale degree. World is index zero, Soul is index six.
  const songs={
    1:[0,3,4,5],  // globe • grounded, open fifth
    2:[0,1,3,5],  // fan • rising
    3:[0,2,1,3],  // compass • turn
    4:[0,3,1,4],  // weave • crossing strands
    5:[0,2,3,2],  // wave • answer
    6:[0,3,2,5],  // iris • refocus
    7:[0,2,4,5]   // lotus • opening petals
  };
  function scene(c,outgoing,duration){
    stop();
    if(!mapRoute()||failed||!interacted||!enabled||document.hidden)return null;
    const token=activeScene={}, root=c-1, part=songs[c];
    const span=duration/1000;
    const at=(pan=0)=>voice('journey',pan);
    const beats=outgoing?[
      [0,()=>{const v=at();paper(v,-1,.8);tone(v,root+5,0,.077,.78,'felt')}],
      [.23,()=>{const v=at();brush(v,0,span*.43,1800,180,.127,.32);
                            tone(v,root+part[1],0,.081,.84,'reed')}],
      [.555,()=>tone(at(),root,0,.091,.87,'felt')],
      [.85,()=>{const v=at();tone(v,0,0,.09,.76,'felt');tone(v,5,.042,.042,.9)}]
    ]:[
      [0,()=>{const v=at();tone(v,root,0,.13,1.52,'felt');
                     tone(v,root+5,.033,.054,1.12);brush(v,0,span*.278,210,1620,.104,.58)}],
      [.16,()=>{const v=at(-.21);tone(v,root+part[1],0,.064,1.7,'reed');
                     tone(v,root+part[2]+5,.082,.025,.8)}],
      [.315,()=>{const v=at(.24);tone(v,root+part[2],0,.081,1.84,'reed');
                    tone(v,root+part[3],.071,.028,1.09)}],
      [.54,()=>{const v=at();tone(v,root,0,.062,1.65,'reed');brush(v,0,span*.275,280,2490,.097,.65)}],
      [.712,()=>{const v=at(-.19);tone(v,root+part[1]+2,0,.033,.82);
                            tone(v,root+part[2]+2,.066,.027,.84)}],
      [.785,()=>paper(at(),1,.77)],
      [.84,()=>{const v=at(.16);tone(v,root+5,0,.076,1.49);
                                 tone(v,root,.014,.095,1.43,'felt');
                                 tone(v,root+part[1]+5,.093,.028,1.12)}]
    ];
    let i=0;
    function advance(progress){
      if(activeScene!==token)return;
      while(i<beats.length&&beats[i][0]<=progress)beats[i++][1]();
    }
    advance(0);
    return {advance,end(){if(activeScene===token){activeScene=null;quietUntil=performance.now()+165}}};
  }
  function turn(n,direction=1){
    if(!n)return;
    const now=performance.now();
    // Keep the visual deck responsive at key-repeat speed. Sound a gesture,
    // not every intermediate frame or held-key repeat.
    const gap=now-lastTurn;
    lastTurn=now;
    if(gap<148)return;
    stop();
    const v=voice('turn',direction*.17);
    const k=n.center+2+variant(n.id);
    paper(v,direction);
    tone(v,k,calm?0:.089,.066,.51,'felt');
    tone(v,k+3,calm?.04:.21,.041,.72);
    quietUntil=now+310;
  }
  function route(from,to,back){
    if(!from||from===to||!mapRoute())return;
    const here=to.startsWith('#star/')&&getStar(to.slice(6));
    const prior=from.startsWith('#star/')&&getStar(from.slice(6));
    const c=here?.center||prior?.center||Number((to+' '+from).match(/#cluster\/([1-7])/)?.[1]);
    if(!c)return;
    const v=voice('move');
    const key=c+2;
    const returning=back||to==='#sky';
    brush(v,0,.34,returning?1630:340,returning?300:1860,.078,.38);
    tone(v,key+(returning?2:0),0,.096,.62,'felt');
    tone(v,key+(returning?0:3),calm?.045:.14,.051,.84);
    quietUntil=performance.now()+300;
  }
  document.addEventListener('click',e=>{
    const card=e.target.closest?.('[data-face],[data-show]');
    if(!card||card.closest('dialog')||!mapRoute()||!e.isTrusted)return;
    const n=getStar(card.dataset.for||card.dataset.face||deckData[card.dataset.show]?.appId);
    if(n)turn(n);
  },true);
  update();
  // On a trusted click, wake synchronously but sound the interval after the
  // previous route fades. A deliberate page selection or physical Card
  // change gets a short resolving interval. No hover or scroll sonification.
  let lastRead=-Infinity, pendingPage=null;
  function arrived(){
    const cue=pendingPage;pendingPage=null;
    if(cue&&cue.hash===location.hash&&performance.now()-cue.when<920)read(cue.key)
  }
  function read(key,direction=0){
    if(!enabled||failed||activeScene||document.hidden||studio.open||cinema.open||
      /^#(?:loop|sound|intro)(?:\/|$)/.test(location.hash)||performance.now()-lastRead<210)return;
    if(!interacted||ctx?.state!=='running'){if(!wake())return}
    lastRead=performance.now();
    const v=voice('read',direction*.16);
    if(direction)paper(v,direction,.56);
    tone(v,key,0,.057,.40,'felt');
    tone(v,key+3,calm?.018:.086,.026,.55);
  }
  document.addEventListener('click',e=>{
    if(!e.isTrusted||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
    const link=e.target.closest?.('a[href^="#"]');
    if(link&&link.hash!==location.hash&&/^(?:#protocol|#cards|#origins|#guide|#flow|#map|#io|#trace)(?:\/|$)/.test(link.hash)){
      if(enabled&&wake())pendingPage={hash:link.hash,when:performance.now(),key:link.hash.startsWith('#origins')?4:6}
    }
  },true);
  return {scene,stop,turn,route,read,arrived};
})();
