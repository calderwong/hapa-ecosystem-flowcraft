'use strict';
const assert=require('node:assert/strict'), {chromium}=require('playwright-core');
const base=new URL(process.argv[2]||'http://127.0.0.1:18766/Hapa-Constellations/');
const main='#origins', totals='.cr-totals button:not([data-measure]) strong';
const video='video.cr-muse-loop', asset='**/Loops/valley-loop-web.mp4';
const fmt=n=>n.toLocaleString('en-US');
(async()=>{
  const state=await fetch(new URL('Skill-Activity.json',base)).then(r=>{assert(r.ok);return r.json()});
  const daily=await fetch(new URL('Resume-Metrics.json',base)).then(r=>{assert(r.ok);return r.json()});
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--mute-audio','--disable-background-networking','--disable-sync']});
  try{
    const opened=[];
    const view=async (entry,opts={})=>{
      const p=await b.newPage({viewport:{width:1440,height:900},...opts});
      opened.push(p);
      p.on('pageerror',e=>console.error(e.message));
      return {p,open:async()=>{
        await p.goto(new URL(entry,base).href);
        if(entry.includes('#star/'))await p.locator('.or-door[href="#origins"]').first().click();
        const f=p.frameLocator('.or-presentation iframe');
        await f.locator(totals).waitFor();
        assert.equal(await f.locator(totals).textContent(),fmt(state.measurements.textInputs));
        assert.equal(await f.locator('.cr-track [data-insight=skills] strong').textContent(),fmt(Object.keys(state.skills).length));
        assert.equal(await f.locator('.cr-track [data-insight=learning] strong').textContent(),fmt(daily.youtube.watched));
        return f;
      }};
    };
    const playable=async(f)=>{
      await f.locator(video+'[data-loop-active]').waitFor({timeout:12000});
      assert(await f.locator(video).evaluate(v=>!v.paused && v.videoWidth>0));
    };
    const stopped=async(f)=>{
      await f.locator(video+':not([data-loop-active])').waitFor({timeout:8000});
      assert(await f.locator(video).evaluate(v=>v.paused));
    };
    const direct=await view(main); const f=await direct.open();await playable(f);
    await direct.p.locator('#atlas-motion').click();await stopped(f);
    await direct.p.locator('#atlas-motion').click();await playable(f);
    const star=await view('index.html#star/living-resume');const fromStar=await star.open();await playable(fromStar);
    await fromStar.locator('body').evaluate(()=>scrollTo(0,1200));await stopped(fromStar);
    const phone=await view(main,{viewport:{width:390,height:844},reducedMotion:'reduce'});
    let requests=0;phone.p.on('request',r=>{if(r.url().includes('/Loops/valley-loop-web.mp4'))requests++});
    const fp=await phone.open();await stopped(fp);assert.equal(requests,0);assert.equal(await fp.locator(video).getAttribute('src'),null);
    const failed=await view(main);await failed.p.route(asset,r=>r.abort());
    const ff=await failed.open();await stopped(ff);assert.equal(await ff.locator(video).getAttribute('src'),null);
    for(const p of opened)await p.close();
    console.log('PASS: reviewed counts and landing loop agree for direct and résumé-star entry; motion, offscreen, reduced-motion and failed-asset behavior verified.');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
