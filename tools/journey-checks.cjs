'use strict';
module.exports=async function check({base,mode,url,p,shot,sky,assert,fs,path,sha,result}){
  // A contributor can review the local checkout without an owner's installation
  // ledger. Keep its report separate from every staging and delivery receipt.
  const walkthrough=mode==='verify'||mode==='local';
  const sample=async (name,position,t=0)=>{
    await p.evaluate(([v,s])=>window.hapaJourney.sample(v,s),[position,t]);
    await shot(name);
  };
  const resume=()=>p.evaluate(()=>window.hapaJourney.resume());
  const arrival=()=>p.waitForSelector('.j-universe[data-phase="rest"]',{timeout:9500});
  const select=async c=>{await p.locator('.skyHeart[href="#cluster/'+c+'"]').click();await p.mouse.move(4,1);await p.waitForSelector('.j-universe[data-j-chakra="'+c+'"]')};
  const status=()=>p.evaluate(()=>({
    chapter:window.hapaJourney?.shot,frame:window.hapaJourney?.frame,
    card:window.hapaJourney?.selection,hash:location.hash,
    visible:[...document.querySelectorAll('.j-card .tinyFilm')].map(v=>[v.dataset.movie,v.currentTime,v.paused,v.readyState,v.loop]),
    size:[document.documentElement.clientWidth,document.documentElement.scrollWidth],
    root:document.querySelector('.j-universe')?.dataset.phase
  }));
  if(mode==='first'){
    await select(7);
    await arrival();result.status=await status();
    await shot('soul');
    for(const n of [0,14,31,47,66,82,97]){
      await sample('soul-'+n,n/100);
    }
    await resume();
    await p.locator('[data-j="next"]').click();
    await p.waitForTimeout(770);await shot('soul-next');
    result.next=await status();
    await p.setViewportSize({width:390,height:844});
    await p.waitForTimeout(140);await shot('small',{fullPage:true});
    return;
  }
  if(mode==='keyframes'){
    const ids=[7,6,5,4,3,2,1];
    for(const id of ids){
      await p.goto(url+'#cluster/'+id);
      await p.waitForSelector('.j-universe[data-j-chakra="'+id+'"]');
      await sample('shape-'+id,.49);
      await resume();await p.waitForTimeout(200);
      await shot('rest-'+id);
    }
    return;
  }
  const filmStatus=()=>p.evaluate(()=>window.hapaJourney.introduction);
  const gotoTime=t=>p.locator('.j-strip input').evaluate((e,t)=>{
    e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}))
  },t);
  const toggleFilm=()=>p.locator('[data-jf=toggle]').click();
  if(mode==='film'){
    await p.goto(url+'#intro');
    await p.waitForSelector('.j-prologue');
    await p.waitForTimeout(1420);
    await shot('cover');
    await p.click('[data-jf=start]');
    await p.waitForTimeout(450);
    await toggleFilm();
    for(const [t,name] of [[2.48,'film-world'],[7.9,'film-board'],[35.3,'film-tables'],[74,'film-direct'],[148,'film-dream'],[187,'film-last']]){
      await gotoTime(t);await p.waitForTimeout(165);await shot(name);
    }
    await p.setViewportSize({width:390,height:844});
    await p.waitForTimeout(160);
    await shot('film-small');
    await gotoTime(2.5);await shot('film-small-g');
    await p.click('[data-jf=sound]');
    await toggleFilm();await p.waitForTimeout(1600);
    result.film=await filmStatus();
    await p.keyboard.press('Escape');
    await p.waitForURL(/#sky$/);
    return;
  }
  if(mode==='fit'||walkthrough){
    await p.emulateMedia({reducedMotion:'reduce'});
    // Use a genuine reduced-motion load so the fit pass never starts a carousel.
    await p.reload();
    const results=[];
    const viewportSizes=mode==='fit'?[[1440,900],[1280,720],[930,765],[768,1024],[625,824],[390,844],[320,640]]:[[1280,786],[930,780],[390,844]];
    const originals=new Set(sky.nodes.map(x=>x.id));
    const chosen=new Set();
    for(const [width,height] of viewportSizes){
      await p.setViewportSize({width,height});
      const failures=[];
      const stories=[];
      for(const {id:c} of sky.centers){
        await p.goto(url+'#cluster/'+c);
        await arrival();
        const info=await p.evaluate(c=>{
          const root=document.querySelector('.j-universe');
          const rect=e=>e.getBoundingClientRect();
          const ids=[],bad=[];
          const check=(v,what,x=0)=>{if(!v)bad.push([window.hapaJourney.selection,what,Math.round(x)])};
          check(+root.dataset.jChakra===c,'page');
          const buttons=[...root.querySelectorAll('.j-library [data-j-select]')].sort((a,b)=>a.dataset.jSelect-b.dataset.jSelect);
          const cardBox=root.querySelector('.j-deck');
          const bk=rect(cardBox);
          const margin=bk.width*.132;
          const wheel=rect(root.querySelector('.j-wheel'));
          check(bk.top>=wheel.top-2&&bk.bottom<=wheel.bottom+2,'wheel');
          for(let i=0;i<buttons.length;i++){
            buttons[i].click();
            const card=root.querySelector('.j-card:not(.leaving)'),space=rect(card);
            ids.push(card.dataset.key);
            check(card.dataset.key===window.hapaJourney.selection,'sync');
            check(buttons[i].querySelector('span').firstChild.nodeValue===card.querySelector('.arcTitle').textContent,'button');
            check(root.querySelector('.j-beacons').dataset.active===card.querySelector('.arcTitle').textContent,'active name');
            check(root.querySelector('.j-example').dataset.key===card.dataset.key,'example');
            const info=rect(card.querySelector('.arcFoot')), txt=rect(card.querySelector('.arcText'));
            const mark=rect(card.querySelector('.arcMark'));
            check(info.bottom<=space.bottom-space.width*.061,'foot',space.bottom-info.bottom);
            check(mark.top>=space.top+space.width*.057,'top',mark.top-space.top);
            check(txt.bottom<=info.top,'summary',txt.bottom-info.top);
            check(card.scrollWidth<=card.offsetWidth+1,'overflow',card.scrollWidth-card.offsetWidth);
            const targets=root.querySelectorAll('.j-point');
            check([...targets].some(k=>k.matches('[aria-pressed=true]')&&k.dataset.jSelect===buttons[i].dataset.jSelect),'active');
            if(i===0||targets[0].dataset.jSelect===buttons[i].dataset.jSelect){
              for(const b of targets){
                const label=rect(b.querySelector('.j-sname'));
                if(!label.width) continue;
                check(label.left>=0&&label.right<=innerWidth,'bounds');
                if(innerWidth>620){
                  const gap=b.classList.contains('west')?space.left-label.right:label.left-space.right;
                  check(gap>=(label.top<space.top+.39*space.height?margin:0),'label',gap-margin);
                }
              }
            }
          }
          check(document.documentElement.scrollWidth<=innerWidth,'viewport',document.documentElement.scrollWidth-innerWidth);
          return {ids,bad};
        },c);
        stories.push(...info.ids);failures.push(...info.bad);
        for(const id of info.ids)chosen.add(id);
        if(mode==='fit'&&c===2&&[930,390,625].includes(width))await shot('fit-'+width);
      }
      assert.deepEqual(new Set(stories),originals);
      assert.equal(stories.length,originals.size);
      results.push({width,height,errors:failures.length,failures});
    }
    result.layout=results.map(r=>({w:r.width,n:r.errors,examples:r.failures.slice(0,3)}));
    result.reached=chosen.size;
    if(mode==='fit'){
      fs.writeFileSync(path.join(base,'geometry.json'),JSON.stringify(results));
      return;
    }
    assert.equal(results.reduce((n,r)=>n+r.errors,0),0,JSON.stringify(result.layout));
  }
  if(mode==='roundtrip'){
    const measurements=()=>p.evaluate(()=>[...document.querySelectorAll('#app .skyHeart,#app .speck')].map(e=>{
      const b=e.getBoundingClientRect();return [e.hash,Math.round(b.x),Math.round(b.y)]
    }));
    result.before=sha(JSON.stringify(await measurements()));
    await p.evaluate(()=>{
      const audit=window.audit={phases:[],start:performance.now(),missed:false};
      const frame=()=>{
        const t=performance.now()-audit.start;
        if(t>11000||audit.done)return;
        const f=window.hapaJourney?.frame;
        if(f>0&&f<1)audit.phases.push([Math.round(t),f]);
        if(document.querySelector('.j-universe[data-phase=rest]')){audit.done=t;return}
        requestAnimationFrame(frame);
      };requestAnimationFrame(frame)
    });
    await select(7);await arrival();
    result.intro=await p.evaluate(()=>{
      const {phases,done}=window.audit;
      const dif=phases.slice(1).map(([t],i)=>t-phases[i][0]).sort((a,b)=>a-b);
      return {frames:phases.length,time:done,gap50:dif[Math.floor(.5*dif.length)],gap90:dif[Math.floor(.9*dif.length)],max:dif.at(-1)}
    });
    await p.locator('.j-away').click();
    await p.mouse.move(3,3);
    await p.waitForTimeout(365);await shot('back-card');
    await p.waitForTimeout(510);await shot('back-fire');
    await p.waitForTimeout(517);await shot('back-sky');
    await p.waitForSelector('.j-universe',{state:'detached',timeout:7500});
    await shot('home');
    result.home=sha(JSON.stringify(await measurements()));
    assert.equal(result.home,result.before);
    await p.locator('.nameplate[href="#cluster/4"]').click();await p.waitForSelector('.j-universe');
    await p.click('.j-skip');
    await arrival();
    await p.locator('.j-browse').click();
    await shot('browser');
    await p.getByRole('button',{name:'Dash Action demo',exact:true}).click();
    result.dash=await status();
    await p.click('.j-more');
    await p.waitForSelector('.cardCore .arcana');
    await p.mouse.move(1,1);
    await p.keyboard.press('Escape');await arrival();
    result.restored=await status();assert.equal(result.restored.card,'dash');
    return;
  }
  if(mode==='control'){
    await p.goto(url+'#intro');
    await p.waitForSelector('.j-prologue');
    await p.waitForTimeout(1620);
    await shot('cover');
    for(const [w,h]of [[390,844],[844,390],[1280,720]]){
      await p.setViewportSize({width:w,height:h});
      await shot('cover-'+w);
    }
    await p.click('[data-jf=start]');
    await p.waitForFunction(()=>hapaJourney.introduction.at>.6);
    await toggleFilm();
    await gotoTime(7);
    await p.waitForTimeout(120);
    await shot('film-frame');
    await p.click('[data-jf="sound"]');
    await p.waitForSelector('[data-jf="sound"][aria-pressed=true] span:text("On")');
    await toggleFilm();await p.waitForTimeout(440);
    result.started=await filmStatus();
    assert.equal(result.started.sound,true);
    await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(180);
    await toggleFilm();
    result.paused=await filmStatus();
    assert.equal(result.paused.sound,false);
    assert.equal(result.paused.chapter,2);
    await p.click('[data-jf=jump][data-to="4"]');
    assert.equal((await filmStatus()).chapter,5);
    await gotoTime(125);
    await p.waitForTimeout(160);
    await p.click('.j-film .j-card');
    await p.waitForSelector('#bigClip');
    await p.keyboard.press('Escape');
    await p.waitForSelector('#bigClip',{state:'detached'});
    assert.equal((await filmStatus()).paused,true);
    await gotoTime(194.2);await toggleFilm();await p.waitForURL(/#sky$/);
    assert.equal(await filmStatus(),null);
    assert.equal(await p.locator('.j-cinema').count(),0);
    await p.goto(url+'#cluster/6/0');
    await arrival();
    await p.click('.j-playall');
    await p.waitForFunction(()=>hapaJourney.introduction?.playing);
    result.fromMind=await filmStatus();
    await p.keyboard.press('Escape');
    await p.waitForURL(/#sky$/);
    return;
  }
  if(mode==='links'||walkthrough){
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.setViewportSize({width:1440,height:900});
    await p.goto(url+'#sky');
    await p.reload();
    await select(7);
    await p.click('.j-skip');await arrival();
    const video='.j-card:not(.leaving) video';
    await p.waitForFunction(sel=>document.querySelector(sel)?.currentTime>.43,video);
    const stamp=()=>p.evaluate(()=>[...document.querySelectorAll('video.tinyFilm')].map(v=>({time:v.currentTime,tag:v.dataset.transfer,key:v.dataset.movie,paused:v.paused})));
    await p.locator(video).evaluate(v=>v.dataset.transfer='same');
    const s0=await stamp();
    await p.click('.j-more');await p.waitForSelector('.focusCard');
    await p.waitForFunction(()=>document.querySelector('.focusCard video')?.paused===false);
    const s1=await stamp();
    await p.keyboard.press('Escape');await arrival();
    await p.waitForFunction(sel=>document.querySelector(sel)?.paused===false,video);
    const s2=await stamp();
    assert(s0[0].time<=s1[0].time&&s1[0].time<=s2[0].time&&s2[0].tag==='same',JSON.stringify([s0,s1,s2]));
    result.samePlayer=[s0,s1,s2].map(s=>s[0].time);
    await p.locator('.j-rail a[href="#cluster/6"]').click();await p.mouse.move(5,5);
    await p.waitForSelector('.j-pending');
    if(mode==='links'){
      await p.waitForTimeout(630);await shot('relay-out');
      await p.waitForTimeout(618);await shot('relay-sky');
      await p.waitForTimeout(1900);await shot('relay-in');
    }
    await arrival();
    assert.equal(await p.locator('.j-universe').count(),1);
    assert.equal(await p.locator('.j-frozen').count(),0);
    assert.equal((await status()).chapter,6);
    await p.locator('.j-rail a[href="#cluster/5"]').click();
    await p.waitForSelector('.j-pending');
    await p.locator('.j-skip:visible').last().click({timeout:1800});
    await arrival();
    assert.equal((await status()).chapter,5);
    assert.equal(await p.locator('.j-frozen').count(),0);
    await p.click('.j-point[data-j-select="2"]');
    await p.waitForFunction(sel=>document.querySelector(sel)?.currentTime>.25,video);
    await p.keyboard.press('ArrowRight');await p.waitForTimeout(690);
    assert.equal((await status()).card,'emoji-keyboard');
    await p.click('[data-j="motion"]');
    assert(await p.locator(video).evaluate(v=>v.paused));
    await p.click('[data-j="motion"]');
    await p.waitForFunction(sel=>document.querySelector(sel)?.paused===false,video);
    await p.click('[data-j="browse"]');
    await p.waitForFunction(sel=>document.querySelector(sel)?.paused===true,video);
    await p.keyboard.press('Escape');
    await p.waitForFunction(sel=>document.querySelector(sel)?.paused===false,video);
    await p.click('.j-card');await p.waitForSelector('#bigClip');
    await p.keyboard.press('Escape');
    await p.waitForSelector('#bigClip',{state:'detached'});
    assert.equal((await status()).card,'emoji-keyboard');
    await p.click('[data-j="replay"]');await p.waitForSelector('.j-flying');
    await p.click('.j-skip');await arrival();
    assert.equal((await status()).card,'emoji-keyboard');
    result.relay='full, skip, playback, motion, drawer, dialog, replay';
    if(mode==='links')return;
  }
  if(walkthrough||mode==='loops'){
    await p.setViewportSize({width:1280,height:800});
    await p.goto(url+'#sky');
    await p.waitForSelector('#app .orrery');
    await p.waitForSelector('.j-frozen',{state:'detached',timeout:6500});
    const map=()=>p.evaluate(()=>[...document.querySelectorAll('#app .skyHeart,#app .speck')].map(n=>{
      const b=n.getBoundingClientRect();return [n.hash,+b.x.toFixed(2),+b.y.toFixed(2)]
    }));
    const baseMap=await map();
    result.map=sha(JSON.stringify(baseMap));
    const loops=[],roles=[],posters=[];
    for(const {id:c,name} of sky.centers){
      const trigger=(c%2?'.skyHeart':'.nameplate')+'[href="#cluster/'+c+'"]';
      await p.locator(trigger).click();
      await p.mouse.move(2,2);
      await p.waitForSelector('.j-universe[data-j-chakra="'+c+'"]');
      const members=sky.nodes.filter(n=>n.center===c);
      assert.equal(await p.locator('.j-library [data-j-select]').count(),members.length);
      const links=await p.locator('.j-roles a').evaluateAll(a=>a.map(x=>x.hash));
      roles.push(...links);
      assert.equal(await p.locator('.houseNav a').count(),7);
      assert.equal(await p.locator('.j-rail .current').innerText(),name);
      const scene=await p.evaluate(async ()=>{
        const cam=window.hapaJourney;
        const canv=()=>document.querySelector('.j-canvas');
        const one=async t=>{
          await cam.renderFrame({phase:t,scoreTime:5});
          const c=canv();const x=c.getContext('2d');
          const region=x.getImageData(Math.floor(c.width/2-80),Math.floor(c.height*.42-80),160,160).data;
          let power=0;
          for(let i=0;i<region.length;i+=4)power+=region[i]+region[i+1]+region[i+2];
          return power;
        };
        const zero=await one(0),rise=await one(.28),bloom=await one(.5);
        const snap=canv().toDataURL('image/jpeg',.3);
        await one(.67);
        const reverse=window.getComputedStyle(document.querySelector('.j-reverse')).visibility;
        const face=window.getComputedStyle(document.querySelector('.j-front')).visibility;
        const repeated=await one(.5);
        const match=canv().toDataURL('image/jpeg',.3)===snap;
        cam.resume();
        return {zero,rise,bloom,reverse,face,repeated,match};
      });
      assert.equal(scene.zero,0);
      assert(scene.bloom>1000000);
      assert.equal(scene.reverse,'visible');
      assert.equal(scene.face,'hidden');
      assert(scene.match,'same-time visual drift '+name+JSON.stringify(scene));
      assert(!posters.includes(scene.bloom),'duplicate formation');
      posters.push(scene.bloom);
      await arrival();
      const loop=await p.evaluate(async()=>{
        const v=document.querySelector('.j-card:not(.leaving) .tinyFilm');
        if(!v)throw Error('missing hero');
        const ms=()=>performance.now(),ref=ms(),ready=fn=>new Promise((ok,no)=>{
          function inspect(){
            if(fn())ok();
            else if(ms()-ref>4700)no(new Error('playback timeout '+v.dataset.movie+' '+v.currentTime));
            else requestAnimationFrame(inspect);
          }
          inspect();
        });
        if(v.tagName==='VIDEO'){
          await ready(()=>v.readyState>=2&&!v.paused&&v.currentTime>.12);
          v.currentTime=v.duration-.29;
          await ready(()=>v.currentTime>v.duration-.45&&!v.seeking);
          await ready(()=>v.currentTime<1&&v.currentTime>.05&&!v.paused);
          return [v.dataset.movie,'native',v.loop&&v.muted&&v.playsInline];
        }
        await ready(()=>v.motion?.playState==='running'&&v.motion.currentTime>100);
        const d=v.motion.effect.getTiming().duration;
        v.motion.currentTime=d-250;
        await ready(()=>v.motion.currentTime>d+60&&v.motion.playState==='running');
        return [v.dataset.movie,'motion sheet',v.motion.effect.getComputedTiming().currentIteration>=1];
      });
      loops.push(loop);assert.equal(loop[2],true);
      await p.click('.j-away');
      await p.waitForURL(/#sky$/);
      await p.waitForSelector('.j-universe',{state:'detached',timeout:8000});
      assert.deepEqual(await map(),baseMap,'layout drift on '+name);
      assert.equal(await p.locator('.j-frozen').count(),0);
    }
    assert.deepEqual(roles.sort(),sky.annotations.map(n=>n.href).sort());
    result.roles=roles.length;result.loops=loops;result.formations=posters;
    if(mode==='loops')return;
  }
  if(mode==='watch'){
    await p.setViewportSize({width:1280,height:800});
    await p.goto(url+'#intro');
    await p.waitForSelector('.j-prologue');
    await p.locator('[data-jf="sound"]').click();
    await p.waitForSelector('[data-jf="sound"][aria-pressed=true] span:text("On")');
    await p.click('[data-jf=start]');
    // Observe the real audio clock, chapter transitions and first and last
    // frame. No seeking or speedup. A single self-terminating frame observer.
    const state=await p.evaluate(()=>new Promise(resolve=>{
      const summary={screens:{},chapters:[],audio:0,stalls:0,samples:0,backsteps:0,maxGap:0,missing:[]};
      const start=performance.now();let last=start,prev=0;
      function frame(now){
        const m=window.hapaJourney.introduction;
        if(!m||now-start>218000||m.paused){
          summary.end=m;summary.wall=(now-start)/1000;
          summary.current=location.hash;
          resolve(summary);return;
        }
        if(m.at<prev)summary.backsteps++;
        if(now-last>350)summary.stalls++;
        summary.maxGap=Math.max(summary.maxGap,Math.round(now-last));
        last=now;prev=m.at;summary.samples++;
        if(m.sound)summary.audio++;
        else if(summary.missing.length<8)summary.missing.push([m.at,location.hash,!!document.querySelector('.j-cinema[open]')]);
        if(summary.chapters.at(-1)!==m.active)summary.chapters.push(m.active);
        const el=document.querySelector('.j-frame .arcana:not(.leaving) .tinyFilm');
        if(m.phase>.955&&el){
          const time=el.tagName==='VIDEO'?el.currentTime:el.motion?.currentTime/1000;
          const row=summary.screens[m.star]||={start:m.at,frames:0,seen:0,min:Infinity,max:0};
          row.end=m.at;row.frames++;
          if(Number.isFinite(time)&&el.classList.contains('ready')){
            row.seen++;
            row.min=Math.min(row.min,time);row.max=Math.max(row.max,time);
          }
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }));
    fs.writeFileSync(path.join(base,'watch-audit.json'),JSON.stringify(state,null,2));
    assert.equal(state.end,null,JSON.stringify(state.end));
    await p.waitForURL(/#sky$/);
    assert.equal(await p.locator('.j-cinema').count(),0);
    assert.equal(await p.locator('.speck[data-star]').count(),sky.nodes.length);
    assert.deepEqual(state.chapters,[1,3,5,4,7,6,2]);
    assert.equal(Object.keys(state.screens).length,14);
    // Two distinct stars in each chapter, both from that Chakra.
    assert.deepEqual(Object.keys(state.screens).map(id=>sky.nodes.find(x=>x.id===id).center),
      state.chapters.flatMap(c=>[c,c]));
    assert.equal(state.samples,state.audio,JSON.stringify(state.missing));
    assert.equal(state.backsteps,0);
    assert(state.wall>190&&state.wall<217,'wall time '+state.wall);
    for(const [id,record] of Object.entries(state.screens)){
      const star=sky.nodes.find(n=>n.id===id),clip=sky.clips[star.clips[0]];
      assert(record.max-record.min>clip.seconds*.78&&record.seen>40,id+' '+JSON.stringify(record))
    }
    result.watch={seconds:state.wall,chapters:state.chapters,cards:Object.keys(state.screens).length,
      frames:state.samples,audioClockFrames:state.audio,stallOver350ms:state.stalls,maxGap:state.maxGap};
    return;
  }
  if(walkthrough||mode==='readback'||mode==='play'){
    if(mode!=='local'){
      const pin=JSON.parse(fs.readFileSync(path.join(base,'staging.json')));
      assert.equal(pin.html,result.html,'wrong stage');
    }
    if(mode==='readback'){
      const delivery=JSON.parse(fs.readFileSync(path.join(base,'delivered.json')));
      const proof=JSON.parse(fs.readFileSync(path.join(base,'visual.json')));
      assert.equal(result.html,delivery.html);assert.equal(result.html,proof.html);
      assert.equal(proof.reached,sky.nodes.length);
    }
    await p.setViewportSize({width:390,height:844});
    await p.goto(url+'#sky');
    await p.reload();
    assert.equal(await p.locator('.skyHeart').count(),sky.centers.length);
    await select(7);
    await p.click('.j-skip');await arrival();
    const start=await status();
    assert.equal(start.card,'second-brain-node');
    assert.equal(start.size[0],start.size[1]);
    const keys=await p.locator('.j-library [data-j-select]').count();
    await p.keyboard.press('ArrowLeft');
    assert.equal(await p.locator('.j-point[aria-pressed=true]').getAttribute('data-j-select'),String(keys-1));
    await p.keyboard.press('ArrowRight');assert.equal((await status()).card,start.card);
    // Pointer dispatch exercises the touch threshold without opening a hardware or network session.
    const touch=(step,x,y)=>p.locator('.j-wheel').dispatchEvent(step,{isPrimary:true,
      pointerType:'touch',pointerId:2,clientX:x,clientY:y});
    await touch('pointerdown',280,400);await touch('pointerup',139,393);
    assert.equal((await status()).card,'turn-ledger');
    await p.waitForSelector('.j-card.leaving',{state:'detached'});
    await p.click('.j-browse');
    assert(await p.locator('.j-library').evaluate(e=>e.open));
    await p.locator('.j-library').getByRole('button',{name:'Memvid Action demo',exact:true}).click();
    assert.equal((await status()).card,'memvid-node');
    await p.waitForFunction(()=>document.querySelector('.j-card:not(.leaving) video')?.currentTime>.12);
    await p.click('.j-more');await p.waitForURL(/#star\/memvid-node$/);
    await p.goBack();await arrival();assert.equal((await status()).card,'memvid-node');
    await p.click('.j-away');
    await p.waitForSelector('.j-universe',{state:'detached',timeout:7500});
    assert.equal(await p.locator('.j-frozen,.j-cinema').count(),0);
    result.mobile={width:390,chosen:start.card,wrap:keys,touch:'turn-ledger',back:'memvid-node'};
    await p.setViewportSize({width:1280,height:800});
    await p.goto(url+'#cluster/2/0');
    await arrival();
    await p.click('.j-browse');
    await p.locator('.j-roles a[href="#star/role-cards"]').click();
    await p.waitForSelector('.focusCard');
    assert.equal(await p.locator('.focusCard .arcTitle').innerText(),'Hapa Cards');
    await p.keyboard.press('Escape');await arrival();
    assert.equal((await status()).chapter,2);
    await p.click('.j-links a[href^="#loop/"]');
    await p.waitForSelector('#ride');
    assert.equal(await p.locator('#bars8 button').count(),8);
    await p.goto(url+'#index');
    await p.fill('#query','Second Brain');
    await p.waitForSelector('#resultList a.sname[href="#star/second-brain-node"]');
    await p.goto(url+'#intro');
    await p.waitForSelector('.j-prologue');
    await p.click('[data-jf=start]');
    await p.waitForFunction(()=>hapaJourney.introduction?.playing);
    await p.click('[data-jf="jump"][data-to="4"]');
    await toggleFilm();await gotoTime(119);
    assert.equal((await filmStatus()).star,'second-brain-node');
    assert.equal((await filmStatus()).paused,true);
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.waitForFunction(()=>hapaJourney.introduction?.still);
    await toggleFilm();
    await p.waitForFunction(()=>hapaJourney.introduction.at>119.26);
    assert(await p.locator('.j-film .tinyFilm').evaluate(v=>v.paused));
    assert.equal((await filmStatus()).phase,1);
    await p.keyboard.press('Escape');
    await p.waitForURL(/#sky$/);
    await p.waitForFunction(()=>!hapaJourney.introduction&&!document.querySelector('.j-cinema'));
    await select(1);await arrival();
    assert.equal(await p.locator('.j-flying,.j-frozen,.j-cinema').count(),0);
    await p.click('.j-away');
    await p.waitForSelector('#app .orrery');
    assert.equal(await p.locator('.speck[data-star]').count(),sky.nodes.length);
    result.regression=['Hapa Cards role','learning loop','directory search','chapter seek',
      'reduced motion while playing','reduced motion return'];
    return;
  }
  throw Error('Unknown check '+mode);
};
