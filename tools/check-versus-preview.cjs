// One offline tab, two continuous passes and one director sample. No recording.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const base=path.resolve(process.argv[2]||'.','Hapa-Constellations');
const url=pathToFileURL(path.join(base,'index.html')).href;
const {preview,seconds,appId}=JSON.parse(fs.readFileSync(path.join(base,'ecosystem.json'))).clips.closeup;
const expected=pathToFileURL(path.join(base,'Clips',preview.digest+'.jpg')).href;
const result={ok:false,errors:[],samples:[],sheets:0};
let browser;
async function check(){
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
    args:['--constellations-proof','--no-first-run','--mute-audio','--disable-gpu','--disable-background-networking',
      '--disable-sync','--disable-component-update','--renderer-process-limit=3','--disk-cache-size=1048576','--media-cache-size=1048576']});
  const p=await browser.newPage({offline:true,reducedMotion:'no-preference',viewport:{width:1536,height:945}});
  p.setDefaultTimeout(5600);
  p.on('pageerror',e=>result.errors.push(e.message.slice(0,128)));
  p.on('request',r=>{
    if(/^https?:/.test(r.url()))result.errors.push('network attempt');
    if(r.url()===expected)result.sheets++
  });
  await p.goto(url+'#star/'+appId,{waitUntil:'domcontentloaded',timeout:14000});
  const tile=p.locator('.arcana:not(.leaving) .boardOrbit.ready').first();
  await tile.waitFor();
  const first=await tile.evaluate(v=>({
    duration:v.motion.effect.getTiming().duration,keys:v.motion.effect.getKeyframes().length,
    source:getComputedStyle(v).backgroundImage,state:v.motion.playState,at:v.motion.currentTime
  }));
  assert.equal(first.duration,seconds*1000);assert.equal(first.state,'running');
  assert.equal(first.keys,preview.frames+1);assert(first.source.includes(expected));
  const round=Math.ceil(first.at/first.duration-.11);
  for(const phase of [0,.25,.5,.75,1,1.25,1.5,1.75,2]){
    const dest=(round+phase)*first.duration;
    await p.waitForFunction(t=>document.querySelector('.arcana:not(.leaving) .boardOrbit')?.motion?.currentTime>=t,dest,{timeout:first.duration+1600});
    const pos=await tile.evaluate(v=>[v.motion.currentTime,getComputedStyle(v).backgroundPosition,v.motion.playState]);
    assert(pos[0]-dest<1500);assert.equal(pos[2],'running');
    result.samples.push([Math.round(pos[0]),pos[1]]);
    if(process.argv[3]){
      const image=await tile.screenshot({type:'jpeg',quality:82,timeout:2300});
      assert(image.length<131072);
      fs.writeFileSync(path.join(path.resolve(process.argv[3]),'orbit-'+phase*4+'.jpg'),image,{flag:'wx',mode:0o600})
    }
  }
  assert(new Set(result.samples.map(v=>v[1])).size>=4);
  assert(result.sheets>=1);
  await p.goto(url+'#loop/avatar/0');
  await p.waitForSelector('.boardOrbit.ready');
  await p.goto(url+'#cluster/1');
  await p.waitForFunction(()=>window.hapaJourney?.shot===1);
  const pair=await p.evaluate(async t=>{
    const states=[];
    for(const time of [0,t/2,t]){
      const f=await hapaJourney.renderFrame({phase:1,clipTime:time});
      const card=document.querySelector('.j-card:not(.leaving) .boardOrbit.ready');
      states.push([f.id,f.media,card&&getComputedStyle(card).backgroundPosition])
    }
    return states
  },seconds);
  assert(pair.every(x=>x[0]===appId&&x[1]==='closeup'&&x[2]));
  assert.deepEqual(pair[0],pair[2]);assert.notEqual(pair[0][2],pair[1][2]);
  result.director=pair;assert.deepEqual(result.errors,[]);result.ok=true
}
const cap=setTimeout(()=>{process.exitCode=1;browser?.close().catch(()=>{})},55000);
check().catch(e=>{process.exitCode=1;console.error(e.message.slice(0,310),e.stack?.split('\n').find(v=>v.includes('check-versus-preview.cjs'))||'')})
  .finally(async()=>{clearTimeout(cap);await browser?.close();console.log(JSON.stringify(result))});
