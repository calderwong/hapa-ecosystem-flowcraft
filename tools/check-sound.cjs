// One offline Chromium tab. Read a fork of the app's Web Audio output in this
// test only. No laptop audio, microphone, live services or auto-retries.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const target=path.resolve(process.argv[2]||'.');
const proof=process.argv[3]&&path.resolve(process.argv[3]);
const mode=process.argv[4]||'check';
const file=path.join(target,'Hapa-Constellations/index.html');
const page=pathToFileURL(file).href;
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const result={html:sha(fs.readFileSync(file)),mode};
let browser;
process.umask(0o077);
if(proof)fs.mkdirSync(proof,{recursive:true});
function installMeter(){
  const Native=window.AudioContext;
  const probe=window.cueProbe={contexts:0,graphs:0,osc:[],sum:0,n:0,peak:0,blocks:[],samples:[],live:0,high:0};
  const direct=AudioNode.prototype.connect;
  window.AudioContext=class extends Native{
    constructor(opts){super(opts);probe.contexts++}
    createOscillator(){
      const o=super.createOscillator(),start=o.start.bind(o);
      o.start=t=>{
        if(probe.osc.length<1200)probe.osc.push([performance.now(),o.frequency.value,t]);
        probe.live++;probe.high=Math.max(probe.live,probe.high);
        o.addEventListener('ended',()=>probe.live--,{once:true});
        start(t);
      };
      return o;
    }
  };
  AudioNode.prototype.connect=function(dest,...args){
    if(dest===this.context.destination && this instanceof GainNode && !probe.graphs){
      const ctx=this.context;
      probe.graphs++;
      // No worklet URL is required for this disposable, headless graph.
      const tap=ctx.createScriptProcessor(1024,2,1);
      probe.sr=ctx.sampleRate;
      tap.onaudioprocess=e=>{
        const left=e.inputBuffer.getChannelData(0),right=e.inputBuffer.getChannelData(1);
        let peak=0,power=0;
        for(let i=0;i<left.length;i++){
          const a=left[i],b=right[i];
          peak=Math.max(peak,Math.abs(a),Math.abs(b));
          power+=a*a+b*b;
          if(probe.samples.length<ctx.sampleRate*7 && i%2===0){
            probe.samples.push(Math.round(Math.min(1,Math.max(-1,.5*(a+b)))*32766));
          }
        }
        probe.sum+=power;probe.n+=left.length*2;
        probe.peak=Math.max(probe.peak,peak);
        probe.blocks.push([performance.now(),peak,Math.sqrt(power/(2*left.length))]);
        if(probe.blocks.length>2600)probe.blocks.shift();
      };
      direct.call(this,tap);direct.call(tap,ctx.destination);
    }
    return direct.call(this,dest,...args);
  };
}
async function run(){
  const errors=[];
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
    args:['--mute-audio','--disable-background-networking','--disable-component-update','--disable-sync',
          '--no-first-run','--disable-gpu','--disk-cache-size=1048576','--media-cache-size=1048576']});
  const p=await browser.newPage({viewport:{width:1440,height:900},offline:true,reducedMotion:'no-preference'});
  p.setDefaultTimeout(6500);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,300))});
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('External request')});
  await p.addInitScript(installMeter);
  const snap=async name=>{
    if(!proof)return;
    const img=await p.screenshot({type:'jpeg',quality:86});
    assert(img.length<925000);fs.writeFileSync(path.join(proof,name+'.jpg'),img);
  };
  const meter=()=>p.evaluate(()=>{
    const {graphs,contexts,osc,live,peak,n,sum,blocks,high}=window.cueProbe;
    return{graphs,contexts,live,high,tones:osc.length,peak,rms:n?Math.sqrt(sum/n):0,
      recent:Math.max(0,...blocks.slice(-6).map(v=>v[1]))}
  });
  const changed=async (n,label)=>{
    await p.waitForFunction(before=>window.cueProbe.osc.length>before,n,{timeout:2000});
    const r=await meter();result[label]=r.tones-n;return r;
  };
  const hover=async selector=>{await p.locator(selector).hover();await p.waitForTimeout(242)};
  const away=async()=>{await p.mouse.move(2,2);await p.waitForTimeout(200)};
  const arrival=async()=>p.waitForSelector('.j-universe[data-phase="rest"]',{timeout:11500});
  const heart='.skyHeart[href="#cluster/7"]';
  const sound=p.locator('#j-cues');
  const flag=()=>sound.getAttribute('aria-pressed');
  await p.goto(page+'#sky');
  await p.waitForSelector('.orrery .skyHeart');
  await sound.waitFor();
  if(mode==='motifs'){
    // Measure the first struck note in the rendered audio for each actual
    // flower, apart from the test of generic UI events. The seven expected
    // frequencies are fixed musical references, not read from the app code.
    const scale=[164.81,196,220,246.94,293.66,329.63,392];
    const notes=[];
    await p.setViewportSize({width:1280,height:800});
    await p.click('#j-cues');await p.mouse.move(2,2);
    await p.waitForTimeout(1080);
    for(let c=1;c<=7;c++){
      await p.evaluate(()=>{cueProbe.samples.length=0});
      const start=await meter();
      await p.locator('.skyHeart[href="#cluster/'+c+'"]').click();
      await p.mouse.move(2,2);
      await arrival();
      const full=await meter();
      assert(full.tones-start.tones>=34,'short arrival '+c);
      const analysis=await p.evaluate(scale=>{
        const {samples,sr}=cueProbe;
        // Locate the main first note. Ignore any brief pointer preview.
        const fs=sr/2;
        const onset=samples.findIndex(v=>Math.abs(v)>1080);
        if(onset<0)return {silence:true};
        const s=samples.slice(onset,onset+Math.round(.225*fs));
        const bins=scale.map(hz=>{
          let a=0,b=0;
          for(let j=0;j<s.length;j++){
            const w=.5-.5*Math.cos(2*Math.PI*j/s.length);
            const f=2*Math.PI*j*hz/fs;
            a+=w*Math.sin(f)*s[j];b+=w*Math.cos(f)*s[j];
          }
          return Math.hypot(a,b);
        });
        const strongest=bins.indexOf(Math.max(...bins));
        return {measured:scale[strongest],onset:Math.round(1000*onset/fs),
          contrast:+(bins[strongest]/bins.slice().sort((x,y)=>y-x)[1]).toFixed(1)};
      },scale);
      assert.equal(analysis.measured,scale[c-1],'pitch '+c+' '+JSON.stringify(analysis));
      await p.click('.j-away');await p.mouse.move(2,2);
      await p.waitForSelector('.j-universe',{state:'detached',timeout:6500});
      const home=await meter();
      assert(home.tones-full.tones>=14,'short return '+c);
      notes.push({c,...analysis,entry:full.tones-start.tones,back:home.tones-full.tones});
      await p.waitForTimeout(650);
    }
    result.notes=notes;
    result.mix=await meter();
    assert(result.mix.contexts===1 && result.mix.peak<.55);
    assert.deepEqual(errors,[]);
    result.ok=true;
    console.log(JSON.stringify(result));return;
  }
  result.widths=[];
  if(mode!=="stress")for(const width of [1440,1280,1261,1181,1080,930,871,870,768,571,510,480,430,390,375,320]){
    await p.setViewportSize({width,height:Math.min(900,width+450)});
    const metrics=await p.evaluate(()=>{
      const box=s=>document.querySelector(s).getBoundingClientRect();
      const a=box('header .brand'),b=box('header nav'),c=box('.j-head-tools'),d=box('header');
      const collide=(x,y)=>x.right>y.left+.5&&x.bottom>y.top+.5&&y.right>x.left+.5&&y.bottom>x.top+.5;
      return{header:Math.round(d.height),overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth,Math.ceil(c.right-innerWidth)),
        cross:collide(a,c)||collide(b,c)||collide(a,b),stacked:Math.abs(a.y-c.y)>14};
    });
    result.widths.push([width,metrics.header,metrics.overflow,metrics.cross,metrics.stacked]);
    if([320,390,871].includes(width))await snap('width-'+width);
  }
  await p.setViewportSize({width:1440,height:900});
  if(mode==="stress"){
    await p.click(heart);await p.click('.j-skip');await arrival();
    await p.click('#j-volume');await p.locator('#j-loudness').press('End');await p.keyboard.press('Escape');
    await p.locator('.j-point').first().focus();await p.waitForTimeout(290);
    const start=await meter();
    for(let i=0;i<36;i++)await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(2050);
    result.rapid=await meter();
    assert.equal(result.rapid.contexts,1);
    assert(result.rapid.high<42&&result.rapid.live===0&&result.rapid.recent<.001);
    await p.keyboard.press('ArrowRight');await changed(result.rapid.tones,'recovered');
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({start,...result}));return;
  }
  await hover('.speck[data-star="second-brain-node"]');
  assert.equal((await meter()).contexts,0,'no autoplay');
  await away();await snap('before');
  if(mode==='layout'){console.log(JSON.stringify(result));return}
  await sound.click();
  await p.waitForTimeout(230);
  const initial=await meter();
  assert.equal(initial.contexts,1); assert.equal(initial.graphs,1);
  assert.equal(await flag(),'true');
  assert(initial.peak>.003,'audible cue '+JSON.stringify(initial));
  await p.click('#j-volume');await snap('volume');
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#j-mix').isHidden(),true);
  await hover('.speck[data-star="second-brain-node"]');
  const star=await changed(initial.tones,'star');
  await p.waitForTimeout(280);
  assert.equal((await meter()).tones,star.tones,'hover repeats');
  await away();
  await hover('.speck[data-role="role-cards"]');
  const role=await changed(star.tones,'role');
  await away();
  await hover(heart);
  const bloom=await changed(role.tones,'flower');
  await p.click(heart);await p.mouse.move(2,2);await arrival();
  const opened=await changed(bloom.tones,'entry');
  await p.waitForTimeout(270);
  await p.keyboard.press('ArrowRight');await p.waitForTimeout(620);
  const dealt=await changed(opened.tones,'card');
  await p.click('.j-away');await p.mouse.move(2,2);
  await p.waitForSelector('.j-universe',{state:'detached',timeout:7500});
  const returned=await changed(dealt.tones,'return');
  await p.waitForTimeout(1120);
  result.mix=await meter();
  if(proof){
    const pcm=await p.evaluate(()=>{
      const {samples,sr}=window.cueProbe;
      const bytes=new Uint8Array(Int16Array.from(samples).buffer);
      let b='';
      for(let i=0;i<bytes.length;i+=24000)b+=String.fromCharCode(...bytes.subarray(i,i+24000));
      return{base64:btoa(b),rate:sr/2};
    });
    const samples=Buffer.from(pcm.base64,'base64');
    assert(samples.length<1800000);
    fs.writeFileSync(path.join(proof,'cues.s16le'),samples);
    result.capture={sha256:sha(samples),bytes:samples.length,sampleRate:pcm.rate};
  }
  assert(result.mix.peak<.55 && result.mix.peak>.02,'output outside test bounds');
  assert(result.mix.recent<.002,'voices left behind');
  assert(result.entry>22&&result.return>8,'partial journey');
  await sound.click();
  assert.equal(await flag(),'false');
  await hover(heart);await p.click(heart);await p.click('.j-skip');await arrival();
  await p.keyboard.press('ArrowRight');await p.waitForTimeout(470);
  assert.equal((await meter()).tones,returned.tones,'muted navigation emitted tones');
  assert((await meter()).recent<.00001);
  await p.reload();await p.waitForSelector('.j-skip');await p.click('.j-skip');await arrival();
  assert.equal(await p.locator('.j-sound').getAttribute('data-state'),'muted');
  assert.equal((await meter()).contexts,0,'persisted mute created a new graph');
  await p.click('#j-volume');await p.locator('#j-loudness').press('ArrowRight');
  await p.waitForTimeout(100);
  assert.equal(await flag(),'true');
  assert.equal(await p.locator('#j-loudness').inputValue(),'1');
  await p.keyboard.press('Escape');assert(page+'#cluster/7'===p.url());
  await sound.click();await p.click('#j-volume');
  await p.locator('#j-loudness').press('End');await p.keyboard.press('Escape');
  assert.equal(await p.locator('#j-loudness').inputValue(),'100');
  await p.click('[data-j=replay]');await p.waitForTimeout(290);
  await p.click('.j-skip');await arrival();
  const end=(await meter()).tones;
  await p.waitForTimeout(970);
  assert.equal((await meter()).tones,end,'late note after Skip');
  await p.evaluate(()=>window.hapaJourney.renderFrame({phase:.54,hold:.2}));
  await p.evaluate(()=>window.hapaJourney.resume());
  assert.equal((await meter()).tones,end,'manual sampling emitted sound');
  const old=await meter();
  await p.keyboard.press('Tab');
  await p.locator('.j-point').first().focus();
  await p.waitForTimeout(280);
  await changed(old.tones,'keyboard');
  const steps=24;
  for(let i=0;i<steps;i++)await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(1850);
  result.rapid=await meter();
  assert.equal(result.rapid.contexts,1);
  assert(result.rapid.high<42 && result.rapid.peak<.72 && result.rapid.live===0 && result.rapid.recent<.001);
  await p.click('header a[href="#sky"].brand');
  await p.waitForSelector('.j-universe',{state:'detached',timeout:7400});
  const h=await meter();
  await p.goto(page+'#loop/avatar/0');await p.waitForSelector('#ride');
  await hover(heart);
  assert.equal((await meter()).tones,h.tones,'no hover layer over music');
  await p.goto(page+'#intro');await p.waitForSelector('.j-prologue');
  await p.click('[data-jf=start]');await p.waitForFunction(()=>hapaJourney.introduction?.playing);
  await p.waitForTimeout(660);
  assert.equal((await meter()).tones,h.tones,'film must not trigger map tones');
  await p.keyboard.press('Escape');await p.waitForURL(/#sky$/);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.reload();await p.waitForSelector(heart);await p.click(heart);await arrival();
  await p.waitForTimeout(260);
  result.compact=await meter();
  assert(result.compact.tones>=3 && result.compact.tones<=10);
  await p.goto(page+'#sky');await p.waitForSelector(heart);
  await p.setViewportSize({width:390,height:844});await p.click('#j-volume');await snap('narrow');
  assert(await p.locator('#j-mix').evaluate(e=>e.getBoundingClientRect().left>=0&&e.getBoundingClientRect().right<=innerWidth));
  assert.deepEqual(errors,[]);
  assert(result.widths.every(x=>!x[2]&&!x[3]&&!x[4]),'header '+JSON.stringify(result.widths));
  result.ok=true;
  console.log(JSON.stringify(result));
}
const guard=setTimeout(()=>{process.exitCode=1;browser?.close().catch(()=>{})},82000);
run().then(()=>{if(proof)fs.writeFileSync(path.join(proof,mode+'.json'),JSON.stringify(result,null,2))})
.catch(e=>{console.error(e.stack?.slice(0,1200));console.error(JSON.stringify(result).slice(0,1550));process.exitCode=1})
.finally(async()=>{clearTimeout(guard);await browser?.close()});
