// One offline tab. Pass the repo root, or the preview directory containing Hapa-Constellations.
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');
const root = path.resolve(process.argv[2]||'.'), base = path.join(root,'Hapa-Constellations');
const sky = JSON.parse(fs.readFileSync(path.join(base,'ecosystem.json')));
const url = pathToFileURL(path.join(base,'index.html')).href;
const queue = pathToFileURL(path.join(root,'Hapa-Constellations-Demos.html')).href;
let browser;
async function run(){
  const errors=[];
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
    args:['--mute-audio','--disable-background-networking','--disable-component-update','--disable-sync',
          '--no-first-run','--disable-gpu','--disk-cache-size=1048576','--media-cache-size=1048576']});
  const p=await browser.newPage({viewport:{width:1320,height:860},offline:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(5500);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected network request')});
  await p.goto(url+'#sky');
  await p.waitForSelector('.orrery .skyHeart');
  assert.equal(await p.locator('.skyHeart').count(),7);
  const samples=[];
  for(const [attr,rows,fallback] of [['star',sky.nodes,'anvil-node'],['role',sky.annotations,'role-cards']]){
    const ids=await p.locator('.speck[data-'+attr+']').evaluateAll((els,key)=>els.map(e=>e.dataset[key]),attr);
    assert.deepEqual(ids.sort(),rows.map(n=>n.id).sort());
    const id=process.argv[attr==='star'?3:4]||fallback;
    const current=rows.find(n=>n.id===id);
    assert(current,'Use a visible '+attr+' ID');
    await p.locator('.speck[data-'+attr+'="'+id+'"]').focus();
    await p.keyboard.press('Enter');
    await p.waitForURL(url+'#star/'+id);
    await p.waitForSelector('.starData');
    const content=await p.locator('body').innerText();
    for(const text of [current.name,current.question,current.why,current.example.output]){
      assert(content.includes(text),'missing '+id+' detail · '+text);
    }
    assert(await p.locator('a[href="#star/'+current.next.id+'"]').count()>=1);
    if(current.clips?.length && current.clips[0]!=='closeup'){
      const key=current.clips[0];
      await p.locator('button[data-show="'+key+'"]').first().click();
      await p.waitForFunction(()=>{const v=document.querySelector('#bigClip');return v&&v.readyState>=2});
      const proof=await p.locator('#bigClip').evaluate(async v=>{
        v.muted=true;await v.play();return {duration:v.duration,loop:v.loop};
      });
      assert(proof.loop && Math.abs(proof.duration-sky.clips[key].seconds)<.26);
      await p.waitForFunction(()=>document.querySelector('#bigClip').currentTime>.1);
      await p.keyboard.press('Escape');
    }
    await p.goto(url+'#index/'+(attr==='role'?'roles':'nodes'));
    await p.locator('#query').fill(current.name);
    await p.locator('#resultList a[href="#star/'+id+'"]').first().waitFor();
    await p.goto(queue+'#film-'+id);
    assert.equal(await p.locator('article#film-'+id).getAttribute('data-stage'),current.filmStatus);
    samples.push({id,verified:['star map','Card','directory','demo queue'],clip:current.clips?.[0]||null});
    await p.goto(url+'#sky');await p.waitForSelector('.orrery .skyHeart');
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({ok:true,nodes:sky.nodes.length,roles:sky.annotations.length,samples}));
}
const cap=setTimeout(()=>{process.exitCode=1;browser?.close().catch(()=>{})},45000);
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{clearTimeout(cap);await browser?.close()});
