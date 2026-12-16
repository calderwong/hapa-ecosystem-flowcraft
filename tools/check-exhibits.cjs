// Exercise the seven real clips and the embedded project dial on a single offline page.
// Only DOM state and counts leave this test. One headless process, no screenshots or retries.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const base=path.resolve(process.argv[2]||'.','Hapa-Constellations');
const sky=JSON.parse(fs.readFileSync(path.join(base,'ecosystem.json')));
const tree=require('./skill-tree.cjs').readTree(base);
const measuredByStar=new Map(tree.work.filter(w=>w.star).map(w=>[w.star,w]));
const result={guides:[],recordings:[],calls:[],errors:[],mismatches:[],ok:false};
let b,stage='';
const check=async()=>{
  b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
    args:['--constellations-proof','--no-first-run','--mute-audio','--disable-gpu','--disable-background-networking',
      '--disable-sync','--disable-component-update','--renderer-process-limit=3','--disk-cache-size=1048576','--media-cache-size=1048576']});
  const p=await b.newPage({offline:true,reducedMotion:'no-preference',viewport:{width:1380,height:910}});
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>result.errors.push([stage,e.message.slice(0,128)]));
  p.on('request',req=>{if(/^https?:/.test(req.url()))result.calls.push(stage)});
  const enter=async(route,selector)=>{
    stage=route;
    await p.evaluate(r=>{location.hash=r},route);
    await p.waitForSelector(selector)
  };
  const assertMovie=async(key,selector)=>{
    await p.waitForFunction(sel=>{
      const v=document.querySelector(sel);
      return !!(v&&v.loop&&v.muted&&v.readyState>1&&v.currentTime>0&&!v.paused&&v.videoWidth>0)
    },selector);
    // Browser playback identifies the selected asset. Existing maintenance
    // validation binds its bytes and poster to the pinned file.
    const [id,duration]=await p.locator(selector).evaluate(v=>[v.dataset.movie,v.duration]);
    if(id)assert.equal(id,key);
    assert(Math.abs(duration-sky.clips[key].seconds)<.12,selector+' wrong duration')
  };
  stage='guide';
  await p.goto(pathToFileURL(path.join(base,'index.html')).href+'#guide',{waitUntil:'domcontentloaded',timeout:12000});
  await p.waitForSelector('.he-guide');
  const links=await p.evaluate(()=>hapaOrigins.examples());
  assert.equal(links.length,7);assert.equal(new Set(links.map(r=>r.id)).size,7);
  if(!process.argv[3]){
    for(const [i,c] of sky.centers.entries()){
      const e=links[i];stage='guide '+e.id;
      assert(sky.nodes.some(n=>n.center===c.id&&n.id===e.id&&n.demoCoverage==='action'));
      assert.equal(sky.clips[e.recording]?.classification,'verified');
      assert.equal(sky.clips[e.recording].digest,e.sha256);
      await p.locator('.he-guide [data-chakra="'+c.id+'"]').click();
      const movie='.he-guide video[data-movie="'+e.recording+'"]';
      await p.locator(movie).scrollIntoViewIfNeeded();
      await assertMovie(e.recording,movie);
      assert.equal(await p.locator('.he-guide video').count(),1);
      result.guides.push(e.recording);
    }
    await p.locator('.he-guide [aria-pressed=true]').focus();
    await p.keyboard.press('ArrowRight');
    assert.equal(await p.locator('.he-mark[aria-pressed=true]').getAttribute('data-chakra'),String(sky.centers[0].id));
    await p.locator('.he-guide .or-screen').click();
    await assertMovie(links[0].recording,'#bigClip');
    await p.keyboard.press('Escape');
    await p.waitForSelector('.cinema[open]',{state:'hidden'});
  }
  await enter('#origins','.or-presented');
  const record=p.frames().at(-1);
  await record.locator('.he-locate').click();
  await record.waitForFunction(()=>{
    const rect=document.querySelector('#he-history').getBoundingClientRect();
    return rect.y>0&&rect.y<150
  });
  await record.locator('#he-select').waitFor({state:'visible'});
  if(process.argv[3]!=='links'){
    for(const [i,c] of sky.centers.entries()){
      const e=links[i];stage='watch '+e.id;
      await record.locator('.he-profile [data-chakra="'+c.id+'"]').click();
      assert.equal(await record.locator('#he-select').inputValue(),e.id);
      await record.waitForFunction(()=>!document.querySelector('.he-entrance').getAnimations().length);
      await record.evaluate(()=>{
        const control=document.querySelector('.he-open');
        control.addEventListener('click',()=>{window.__before=scrollY},{once:true})
      });
      const initY=await record.evaluate(()=>scrollY);
      const watch=record.locator('.he-open').first();
      try{await watch.click({timeout:2250})}catch(error){
        console.error('Dial',await watch.evaluate(el=>{
          const r=el.getBoundingClientRect();
          const seen=document.elementsFromPoint(r.x+r.width/2,r.y+r.height/2);
          return [r.toJSON(),getComputedStyle(el).visibility,innerHeight,scrollY,seen.slice(0,5).map(n=>[n.tagName,n.className])]
        }));throw error
      }
      await assertMovie(e.recording,'#bigClip');
      assert.equal(await p.locator('.cinema select').inputValue(),e.recording);
      await p.keyboard.press('Escape');
      await p.waitForSelector('.cinema[open]',{state:'hidden'});
      assert.equal(await record.locator('#he-select').inputValue(),e.id);
      const [startY,endY,focus]=await record.evaluate(()=>[window.__before,scrollY,document.activeElement.className]);
      assert(Math.abs(endY-startY)<=1,'Lost reading position '+[initY,startY,endY,focus]);
      result.recordings.push(e.id)
    }
    stage='all monthly records';
    const summary=await record.evaluate(async()=>{
      const rows=[];
      for(const b of document.querySelectorAll('.he-profile .he-mark')){
        b.click();
        const n=document.querySelector('#he-select');
        for(const opt of n.options){
          n.value=opt.value;
          n.dispatchEvent(new Event('change',{bubbles:true}));
          const poster=document.querySelector('.sk-film img');
          if(poster)await new Promise((resolve,reject)=>{
            const id=opt.value,timer=setTimeout(()=>reject(Error('Poster load '+id)),2500);
            poster.onload=()=>{clearTimeout(timer);resolve()};
            poster.onerror=()=>{clearTimeout(timer);reject(Error('Poster decode '+id))}
          });
          const num=s=>document.querySelector(s)?.textContent;
          const data=Object.fromEntries(Array.from(document.querySelectorAll('.he-bar')).filter(x=>x.title&&!x.title.endsWith(' · 0')).map(x=>{
            const [mon,qty]=x.title.split(' · ');
            return [mon.slice(-4)+'-'+String(1+'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').indexOf(mon.slice(0,3))).padStart(2,'0'),Number(qty.replaceAll(',',''))]
          }));
          const count=(s)=>Number((num(s)||'0').replace(/[^0-9]/g,''));
          rows.push({id:opt.value,chakra:b.dataset.chakra,preview:poster?poster.naturalWidth:0,names:count('.he-total b'),undated:count('.he-total small'),
            dated:data,watch:[...document.querySelectorAll('.he-open')].some(b=>b.textContent.includes('demo'))})
        }
      }
      return rows
    });
    for(const n of sky.nodes){
      const row=summary.find(r=>r.id===n.id);
      const measured=measuredByStar.get(n.id),{undated,...dated}=measured.months;
      try{
        assert.equal(row.chakra,String(n.center));assert.equal(row.names,measured.requests);
        assert.equal(row.undated,undated||0);assert.deepEqual(row.dated,dated);
        assert.equal(row.watch,n.demoCoverage==='action');
        assert.equal(row.preview>=96,row.watch)
      }catch(e){result.mismatches.push(n.id)}
    }
    assert.equal(summary.length,sky.nodes.length);
    result.posters=summary.filter(q=>q.preview).length;
    result.profiles=summary.length;assert.deepEqual(result.mismatches,[]);
  }
  stage='select mind';
  await record.locator('[data-chakra="6"]').click();
  await record.selectOption('#he-select','avatar-builder');
  const bar=record.locator('.he-bar').first();
  await bar.focus();await p.keyboard.press('ArrowRight');
  assert.equal(await record.locator('.he-readout').innerText(),await record.locator('.he-bar').nth(1).getAttribute('title'));
  stage='open project';
  await record.waitForFunction(()=>!document.querySelector('.he-entrance').getAnimations().length);
  await record.locator('.he-open').nth(1).click();
  await p.waitForURL(url=>url.hash==='#origins/project/avatar-builder');
  await p.waitForSelector('.h-project');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.setViewportSize({width:375,height:812});
  await enter('#guide','.he-guide');
  stage='compact proof';await p.locator('.he-guide [data-chakra="1"]').click();
  await p.locator('.he-guide video').scrollIntoViewIfNeeded();
  assert(await p.locator('.he-guide video').evaluate(v=>v.paused));
  for(const w of [320,375,580,768,820,1024]){
    await p.setViewportSize({width:w,height:824});
    const ok=await p.evaluate(()=>{
      const inside=document.querySelector('.he-shell').getBoundingClientRect();
      return document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.he-mark')].every(b=>{
        const r=b.getBoundingClientRect();
        return r.width>=42&&r.left>=inside.left&&r.right<=inside.right
      })
    });
    assert(ok,'dial overflow or small target at '+w)
  }
  assert.deepEqual(result.errors,[]);assert.deepEqual(result.calls,[]);
  result.ok=true
};
const cap=setTimeout(()=>{process.exitCode=1;b?.close().catch(()=>{})},82000);
check().catch(e=>{process.exitCode=1;console.error(stage,e.message.slice(-540))})
.finally(async()=>{clearTimeout(cap);await b?.close();console.log(JSON.stringify(result).slice(0,880))});
