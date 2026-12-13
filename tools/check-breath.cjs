// Offline regression for the opening map. One owned browser, no audio output,
// no network, no worker scripts. Images are small review derivatives only.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const target=path.resolve(process.argv[2]||'.');
const proof=process.argv[3]&&path.resolve(process.argv[3]);
const file=path.join(target,'Hapa-Constellations/index.html');
const url=pathToFileURL(file).href;
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const result={html:sha(fs.readFileSync(file)),viewports:[]};
const started=Date.now();
let browser;
process.umask(0o077);
if(proof)fs.mkdirSync(proof,{recursive:true});

async function run(){
  const errors=[];
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
    args:['--mute-audio','--disable-background-networking','--disable-component-update','--disable-sync',
      '--no-first-run','--disable-gpu','--disk-cache-size=1048576','--media-cache-size=1048576']});
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:900},reducedMotion:'no-preference'});
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,420))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network request')});
  await p.addInitScript(()=>{
    window.startedContexts=0;
    window.AudioContext=class extends AudioContext {
      constructor(options){super(options);window.startedContexts++}
    };
  });
  const sample=t=>p.evaluate(t=>hapaJourney.sky.sample(t),t);
  const moving=()=>p.evaluate(()=>hapaJourney.sky?.playing);
  const state=()=>p.evaluate(()=>hapaJourney.sky.time);
  const anchors=()=>p.evaluate(()=>[...document.querySelectorAll('.orrery a')].map(el=>{
    const b=el.getBoundingClientRect();
    return [el.hash,b.x,b.y,b.width,b.height];
  }));
  const pixels=()=>p.screenshot({type:'png'});
  const signature=async()=>sha(await pixels());
  const compare=async(first,last)=>{
    if(first.equals(last))return {changed:0,max:0};
    return p.evaluate(async bytes=>{
      const [a,b]=await Promise.all(bytes.map(async s=>{
        const image=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob());
        const cvs=new OffscreenCanvas(image.width,image.height),ctx=cvs.getContext('2d');
        ctx.drawImage(image,0,0);
        return ctx.getImageData(0,0,cvs.width,cvs.height);
      }));
      let max=0,changed=0,total=0,strong=0,x0=a.width,x1=0,y0=a.height,y1=0;
      for(let i=0;i<a.data.length;i+=4){
        const d=Math.max(...[0,1,2].map(j=>Math.abs(a.data[i+j]-b.data[i+j])));
        if(d===0)continue;
        const x=i/4%a.width,y=Math.floor(i/4/a.width);
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
        max=Math.max(max,d);changed++;total+=d;if(d>7)strong++;
      }
      return {changed,max,strong,total,box:[x0,y0,x1,y1]};
    },[first.toString('base64'),last.toString('base64')]);
  };
  const image=async name=>{
    if(!proof)return;
    const file=name+'.jpg';
    const used=fs.readdirSync(proof).filter(f=>f!==file).reduce((sum,f)=>sum+fs.statSync(path.join(proof,f)).size,0);
    const img=await p.screenshot({type:'jpeg',quality:92});
    assert(used+img.length<=4*1024**2);
    fs.writeFileSync(path.join(proof,file),img);
  };
  await p.goto(url);
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForFunction(()=>window.hapaJourney?.sky?.time>.08);
  result.duration=await p.evaluate(()=>hapaJourney.sky.duration);
  assert.equal(result.duration,9.6);
  for(const [width,height] of [[1440,900],[390,844]]){
    await p.setViewportSize({width,height});
    // Compare two crossings under the same compositor conditions. Also
    // measure the very first paint separately from an ongoing loop.
    await sample(0);
    const cold=await pixels();
    const leadIn=async()=>{
      await sample(result.duration-1/30);
      return pixels();
    };
    const preceding=await leadIn();
    await sample(0);
    const a=await anchors();
    const n=await p.locator('.orrery .speck').count();
    assert.equal(a.length,n+14);
    const initial=await pixels();
    const start=sha(initial);
    const region=async()=>p.evaluate(()=>[document.querySelector('.orrery').innerHTML,document.querySelector('#spark').toDataURL(),document.querySelector('.orrery').getAnimations({subtree:true}).map(a=>a.animationName)]).then(([dom,canvas,anim])=>[sha(dom),sha(canvas),anim]);
    const first=await region();
    await image('rest-'+width);
    const pose=()=>p.evaluate(()=>document.querySelector('.seer .cosmos > g[transform] path').getAttribute('d'));
    const before=await pose();
    await sample(4);
    const high=await signature();
    assert.notEqual(high,start);
    assert.notEqual(await pose(),before);
    await image('crest-'+width);
    assert.deepEqual(await anchors(),a);
    await sample(6.1);
    const out=await signature();
    assert.notEqual(out,high);
    await image('exhale-'+width);
    assert.deepEqual(await anchors(),a);
    await leadIn();
    await sample(result.duration);
    const end=await pixels();
    const coldDelta=await compare(cold,end);
    const across=await compare(preceding,end);
    await sample(1/30);
    const next=await compare(end,await pixels());
    await sample(result.duration);
    assert.deepEqual(await region(),first);

    const seam=await compare(initial,end);
    // Require byte-identical geometry, markup and pixel buffer above.
    // Chromium's SVG antialiasing can vary by a few gray levels on a
    // partial repaint. Bound that independently from actual loop motion.
    for(const delta of [coldDelta,seam]){
      assert(delta.changed<=width*height*.001 && delta.max<=8,
        'visible difference in identical sky samples '+JSON.stringify(delta));
    }
    assert((across.total||0) < 2.1*(next.total||1),'jump at the loop boundary');
    assert.equal(await pose(),before);
    assert.deepEqual(await anchors(),a);
    result.viewports.push({width,height,links:a.length,geometry:sha(JSON.stringify(a)),start,high,out,seam,coldDelta,across,next});
  }
  await p.evaluate(()=>{hapaJourney.sky.resume();window.scrollTo(0,document.body.scrollHeight)});
  await p.waitForFunction(()=>document.querySelector('.orrery').getBoundingClientRect().bottom<=0&&!hapaJourney.sky.playing);
  const paused=await state();
  await p.waitForTimeout(175);
  assert.equal(await state(),paused);
  await p.evaluate(()=>window.scrollTo(0,0));
  await p.waitForFunction(()=>hapaJourney.sky.playing);
  result.offscreen=true;
  assert.equal(await p.evaluate(()=>window.startedContexts),0);
  assert.equal(await p.locator('#spark').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  await p.setViewportSize({width:1440,height:900});
  await sample(9.44);
  await p.evaluate(()=>hapaJourney.sky.resume());
  await p.waitForFunction(()=>hapaJourney.sky.time<.75);
  assert(await moving());
  const stamp=await state();
  await p.waitForFunction(t=>hapaJourney.sky.time>t+.12,stamp);
  result.liveWrap=true;
  result.cadence=await p.evaluate(async()=>{
    const gaps=[],start=performance.now();
    let prev=start,at=hapaJourney.sky.time;
    for(let i=0;i<90&&performance.now()-start<950;i++){
      const now=await new Promise(requestAnimationFrame);
      if(hapaJourney.sky.time!==at){
        gaps.push(Math.round(now-prev));
        at=hapaJourney.sky.time;prev=now;
      }
    }
    gaps.sort((a,b)=>a-b);
    return {advances:gaps.length,ms:Math.round(performance.now()-start),
      median:gaps[Math.floor(gaps.length*.5)],p90:gaps[Math.floor(gaps.length*.9)]};
  });
  assert(result.cadence.advances>0);
  await p.click('#quiet');
  assert.equal(await moving(),false);
  assert.equal(await p.locator('#quiet').textContent(),'Motion off');
  await p.mouse.move(1,1);
  const still=await signature();
  await p.waitForTimeout(250);
  assert.equal(still,await signature());
  await p.click('#quiet');assert.equal(await moving(),true);
  // Hold the mid-inhale picture through the first instant of a Soul shot.
  await sample(2.4);
  await p.evaluate(()=>{window.previousSky=hapaJourney.sky});
  await p.click('.skyHeart[href="#cluster/7"]');
  await p.waitForSelector('.j-universe[data-j-chakra="7"]');
  assert(await p.evaluate(()=>!hapaJourney.sky&&!previousSky.playing&&previousSky.time===2.4));
  await p.click('.j-skip');
  await p.waitForSelector('.j-universe[data-phase="rest"]');
  await p.click('.j-away');
  await p.waitForSelector('.j-universe',{state:'detached',timeout:7500});
  assert(await moving());
  assert.equal(await p.locator('.j-breathing').count(),1);
  await p.evaluate(()=>{location.hash='#loop/avatar/0'});
  await p.waitForSelector('.tracing');
  assert(await p.evaluate(()=>!hapaJourney.sky&&!document.querySelector('.j-breathing')));
  await p.evaluate(()=>{location.hash='#intro'});
  await p.waitForFunction(()=>!!hapaJourney.introduction);
  assert(await p.evaluate(()=>!hapaJourney.sky));
  await p.evaluate(()=>{location.hash='#sky'});
  await p.waitForFunction(()=>hapaJourney.sky?.playing);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForFunction(()=>!hapaJourney.sky.playing);
  await p.reload();
  await p.waitForSelector('.observatory.calm');
  assert.equal(await moving(),false);
  assert.equal(await p.locator('.j-breathing').count(),0);
  assert.equal(await p.locator('.orrery').evaluate(e=>e.getAnimations({subtree:true}).length),0);
  assert.equal(await p.evaluate(()=>window.startedContexts),0);
  assert.deepEqual(errors,[]);
  assert.equal(result.html,sha(fs.readFileSync(file)));
  result.routes=['default','sky','Soul','return','loop','intro'];
  result.reduced=true;
  result.silent=true;
}
const timer=setTimeout(()=>{process.exitCode=1;browser?.close().catch(()=>{})},55000);
run().then(()=>{
  assert(!process.exitCode);
  result.ok=true;result.durationMs=Date.now()-started;
  if(proof){
    fs.writeFileSync(path.join(proof,'check.tmp'),JSON.stringify(result,null,2));
    fs.renameSync(path.join(proof,'check.tmp'),path.join(proof,'check.json'));
  }
  console.log(JSON.stringify({...result,viewports:result.viewports.map(({width,links,seam,coldDelta})=>({width,links,seam,coldDelta}))}));
}).catch(e=>{console.error(String(e.stack).slice(0,840));process.exitCode=1})
  .finally(async()=>{clearTimeout(timer);await browser?.close()});
