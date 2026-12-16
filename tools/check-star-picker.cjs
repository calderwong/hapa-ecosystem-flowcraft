// Local, offline sky regression. One browser, no screenshots or persistent state.
'use strict';
const {chromium}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),ROOT=path.resolve(process.argv[2]||'.');
const local=pathToFileURL(path.join(ROOT,'Hapa-Constellations/index.html')).href;
let browser,p,errs=[];const select=(s)=>p.locator(s).first();
const start=async(opts={})=>{if(p)await p.close();p=await browser.newPage({viewport:{width:1440,height:900},offline:true,reducedMotion:'reduce',...opts});p.setDefaultTimeout(5100);p.on('pageerror',e=>{console.log('error',e.message.slice(0,177));errs.push(e.name)});p.on('request',r=>{if(/^https?:/.test(r.url())&&opts.offline!==false){console.log('external request');errs.push('http')}});p.on('console',m=>{if(m.type()==='error'&&!m.text().startsWith('Failed to load resource'))console.log('console',m.text().slice(0,100))})};
let alarm=setTimeout(()=>{console.log('budget expired');browser?.close();process.exitCode=1},110000);
(async()=>{browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,timeout:12000,args:['--constellations-proof','--mute-audio','--no-first-run','--disable-background-networking','--disable-sync','--renderer-process-limit=3','--disable-component-update','--disable-gpu','--disk-cache-size=2097152','--media-cache-size=2097152']});
const area=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(100);const result=await p.evaluate(()=>{
const all=[...document.querySelectorAll('.orrery .speck')],miss=[],collisions=[];const names=[...document.querySelectorAll('.nameplate,.hs-label')].map(el=>el.getBoundingClientRect());
for(const a of all){let b=a.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,el=document.elementFromPoint(x,y);if(!a.contains(el))miss.push([a.dataset.star||a.dataset.role,el?.closest('a')?.hash,Math.round(y)]);if(names.some(q=>x>q.left&&x<q.right&&y>q.top&&y<q.bottom))collisions.push(a.dataset.star||a.dataset.role)}
return {all:all.length,miss:miss.slice(0,5),collisions,tab:[...document.querySelectorAll('.orrery a')].filter(a=>a.tabIndex===0).length,width:document.documentElement.scrollWidth}});
assert.deepEqual(result,{all:154,miss:[],collisions:[],tab:7,width},'Star hit regions at '+width+'px '+JSON.stringify(result));
};

await start({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
await p.goto(local+'#sky',{waitUntil:'domcontentloaded',timeout:12000});
await p.waitForSelector('.hs-doors');
assert.match(await select('.headline p').innerText(),/People and AI agents.*Choose a star/);
const ids=await p.locator('.orrery .speck').evaluateAll(links=>links.map(a=>a.hash).sort());
assert.equal(new Set(ids).size,154);
for(const w of [390,320,430,560,640,641,768,920,921,1024,1100,1280,1440])await area(w,w>800?900:844);
for(const width of [390,1440]){
 await p.setViewportSize({width,height:width===390?844:900});
 for(const k of ['lance-node','qwen-creative-writer-agent','second-brain-node']){
  const b=await select('.orrery [data-star="'+k+'"]').boundingBox();
  await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
  await p.waitForFunction(k=>location.hash==='#star/'+k,k);
  await p.goBack();await p.waitForSelector('.hs-doors')
 }
}
await p.setViewportSize({width:390,height:844});
const pair=await p.locator('.orrery .speck').evaluateAll(links=>{
 const coords=links.map(a=>{const b=a.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2,hash:a.hash}});
 for(const a of coords)for(const b of coords){
   const x=(a.x+b.x)/2,y=(a.y+b.y)/2,d=Math.hypot(a.x-x,a.y-y);
   if(d>5&&d<10&&coords.every(t=>Math.hypot(t.x-x,t.y-y)>d-.1)&&!document.elementFromPoint(x,y).closest('.skyHeart,.hs-label,.nameplate'))return {x,y,a:a.hash,b:b.hash}
 }
});
assert(pair);
await p.touchscreen.tap(pair.x,pair.y);
await p.waitForSelector('.hs-pick[open]');
const near=await p.locator('.hs-list a').evaluateAll(els=>els.map(e=>e.hash));
assert(near.includes(pair.a)&&near.includes(pair.b));
await p.keyboard.press('Escape');
await select('[data-stars]').click();
const options=[];
for(const b of await p.locator('.hs-groups button').all()){
 await b.click();
 options.push(...await p.locator('.hs-list a').evaluateAll(els=>els.map(e=>e.hash)))
}
assert.deepEqual(options.sort(),ids);
await p.keyboard.press('Escape');
assert(await select('[data-stars]').evaluate(a=>a===document.activeElement));
await select('.skyHeart').focus();
const groups=new Set();
for(let i=0;i<7;i++){
 const at=()=>p.evaluate(()=>document.activeElement.hash);
 const focus=await at();assert.match(focus,/^#cluster\/[1-7]$/);groups.add(focus);
 await p.keyboard.press('ArrowDown');assert(ids.includes(await at()));
 await p.keyboard.press('Escape');assert.equal(await at(),focus);
 await p.keyboard.press('Space');await p.waitForSelector('.hs-pick');
 await p.keyboard.press('Escape');assert.equal(await at(),focus);
 await p.keyboard.press('Tab')
}
assert.equal(groups.size,7);
await select('.hs-doors a').focus();await p.keyboard.press('Enter');
await p.waitForFunction(()=>location.hash==='#cluster/7');
console.log('154 centers × 13 widths, 6 coordinate taps, ambiguous touch, 7 keyboard groups and complete list');

assert.deepEqual(errs,[]);console.log('PASS')})().catch(e=>{console.error(e.stack.slice(0,592));process.exitCode=1}).finally(async()=>{clearTimeout(alarm);await browser?.close()})
