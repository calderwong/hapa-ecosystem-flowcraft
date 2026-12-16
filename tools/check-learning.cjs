// Local, offline learning loop regression. One browser, no screenshots or persistent state.
'use strict';
const {chromium}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),ROOT=path.resolve(process.argv[2]||'.');
const local=pathToFileURL(path.join(ROOT,'Hapa-Constellations/index.html')).href;
let browser,p,errs=[];const select=(s)=>p.locator(s).first();
const start=async(opts={})=>{if(p)await p.close();p=await browser.newPage({viewport:{width:1440,height:900},offline:true,reducedMotion:'reduce',...opts});p.setDefaultTimeout(5100);p.on('pageerror',e=>{console.log('error',e.message.slice(0,177));errs.push(e.name)});p.on('request',r=>{if(/^https?:/.test(r.url())&&opts.offline!==false){console.log('external request');errs.push('http')}});p.on('console',m=>{if(m.type()==='error'&&!m.text().startsWith('Failed to load resource'))console.log('console',m.text().slice(0,100))})};
let alarm=setTimeout(()=>{console.log('budget expired');browser?.close();process.exitCode=1},110000);
(async()=>{browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,timeout:12000,args:['--constellations-proof','--mute-audio','--no-first-run','--disable-background-networking','--disable-sync','--renderer-process-limit=3','--disable-component-update','--disable-gpu','--disk-cache-size=2097152','--media-cache-size=2097152']});

await start({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
await p.goto(local+'#loop/avatar/0',{waitUntil:'domcontentloaded',timeout:13000});
await p.waitForSelector('.rl-story');
const ids=['avatar-builder','role-npc','harness','second-brain-node','dreamer'];
const trail=await p.evaluate(ids=>hapaOrigins.trail(ids),ids);
const memory=await p.evaluate(()=>hapaOrigins.learningLoop('avatar'));
assert.deepEqual(trail.illustration,memory);
assert.equal(memory.owner,'second-brain-node');
assert.equal(memory.steps[1].exchanges[1].status,'documented');
assert.equal(memory.steps[2].exchanges[0].status,'proposed');
const totals={steps:0,links:0};
for(const key of ['avatar','card','song','wisdom']){
 const example=await p.evaluate(k=>hapaOrigins.learningLoop(k),key);
 assert.equal(example.kind,'Illustrative example');
 if(key==='song')await p.setViewportSize({width:1440,height:900});
 if(key!=='avatar')await select('[data-cycle="'+key+'"]').click();
 for(const [i,s] of example.steps.entries()){
   await select('#bars8 button[data-beat="'+i+'"]').click();
   await p.waitForFunction(route=>location.hash===route,s.route);
   assert.equal(await select('.rl-change span').innerText(),s.change);
   assert((await select('.rl-actions h2').innerText()).includes(s.title));
   assert(await select('.rl-change').evaluate(el=>el.getBoundingClientRect().height<164&&document.documentElement.scrollWidth<=innerWidth+1));
   if(i)assert.equal(example.steps[i-1].output,s.input);
   assert.equal(await p.locator('.rl-source strong').count(),s.exchanges.length);
   for(const [leg,x] of s.exchanges.entries()){
     if(leg)await select('.rl-next-leg').click();
     assert.equal(await select('.rl-path').getAttribute('data-proof'),x.status);
     assert.equal(await select('#passage').innerText(),x.action);
     assert((await p.locator('.rl-source small').nth(leg).textContent()).includes(x.pointer));
     totals.links++;
   }
   totals.steps++;
 }
}
assert.equal(totals.steps,32);
await select('.rl-source summary').click();
await select('.rl-source>a').click();
await p.waitForFunction(()=>location.hash.startsWith('#origins/agents?stars='));
console.log(totals);

assert.deepEqual(errs,[]);console.log('PASS')})().catch(e=>{console.error(e.stack.slice(0,592));process.exitCode=1}).finally(async()=>{clearTimeout(alarm);await browser?.close()})
