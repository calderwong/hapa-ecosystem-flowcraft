// Offline, one controlled browser. Use the installed edition directly.
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),ROOT=path.resolve(process.argv[2]||'.');
const local=pathToFileURL(path.join(ROOT,'Hapa-Constellations/index.html')).href;
let browser,p,errs=[];const tick=ms=>p.waitForTimeout(ms);const select=(s)=>p.locator(s).first();
const nav=async hash=>{await p.evaluate(h=>location.hash=h,hash);await tick(260)};
const start=async(opts={})=>{if(p)await p.close();p=await browser.newPage({viewport:{width:1440,height:900},offline:true,reducedMotion:'reduce',...opts});p.setDefaultTimeout(5100);p.on('pageerror',e=>{console.log('error',e.message.slice(0,177));errs.push(e.name)});p.on('request',r=>{if(/^https?:/.test(r.url())&&opts.offline!==false){console.log('external request');errs.push('http')}});p.on('console',m=>{if(m.type()==='error'&&!m.text().startsWith('Failed to load resource'))console.log('console',m.text().slice(0,100))})};
let alarm=setTimeout(()=>{console.log('budget expired');browser?.close();process.exitCode=1},110000);
(async()=>{browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,timeout:12000,args:['--constellations-proof','--mute-audio','--no-first-run','--disable-background-networking','--disable-sync','--renderer-process-limit=3','--disable-component-update','--disable-gpu','--disk-cache-size=2097152','--media-cache-size=2097152']});
// Compare the complete directory contracts (including every paged history row).
const cli=key=>JSON.parse(require('node:child_process').execFileSync('python3',['-B','tools/atlas.py','origins','--directory',key],{cwd:ROOT,encoding:'utf8',timeout:35000,maxBuffer:800000})).data;
const tools=cli('tools'),history=cli('projects');
await start({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
let optional=0;p.on('request',r=>{if(r.url().includes('/Blocks/'))optional++});
const list=s=>p.locator(s);
const entry='#resultList article';
const width=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await p.goto(local+'#index');
await select(entry).waitFor();
assert.deepEqual(await p.evaluate(()=>hapaOrigins.directory()),tools);
assert.equal(optional,0);
const fields=await list(entry).evaluateAll(a=>a.map(row=>[row.dataset.id,row.dataset.access,
  row.querySelector('.hd-source')?.textContent.replace('↗','').trim(),row.querySelector('.sname').hash,
  row.querySelector('button[data-show]')?.dataset.show||null]));
assert.equal(fields.length,tools.total);
for(const t of tools.rows){
  const row=fields.find(([id])=>t.id===id);
  assert.deepEqual(row.slice(1,4),[t.access,t.label,t.route]);
  if(t.recording)assert.equal(t.recording,row[4])
}
const counts=rows=>rows.reduce((res,x)=>(res[x.access]=(res[x.access]||0)+1,res),{});
console.log('Access',counts(tools.rows),counts(history.rows));
for(const a of ['public','private','unlinked']){
  const t=tools.rows.find(x=>x.access===a&&x.recording);
  await select('#query').fill(t.name);
  const row=p.locator(entry+'[data-id="'+t.id+'"]');
  await row.waitFor();await width();
  const first=row.locator('div').last().locator('button').first();
  await first.click();await select('.cinema[open]').waitFor();
  await p.waitForFunction(()=>document.querySelector('#bigClip')?.currentTime>.08);
  await p.keyboard.press('Escape');
  console.log('watch',a,t.id)
}
await select('#query').fill('Avatar Builder');await select('[data-other-list]').click();
await select('#or-query').waitFor();assert.equal(await select('#or-query').inputValue(),'Avatar Builder');
await select('#or-query').fill("tools & apps + Hapa");await select('[data-other-list]').click();
await select('#query').waitFor();assert.equal(await select('#query').inputValue(),"tools & apps + Hapa");
await select('#resetFilter').click();
await select('.hd-fold summary').click();
await select('a[href="#index/roles"]').click();
await p.waitForFunction(()=>document.querySelector('#vis')?.value==='roles');
assert.equal(await list(entry).count(),16);
await nav('#index/inventory');assert.equal(await list(entry).count(),303);
await nav('#index/hold');assert.equal(await list(entry).count(),22);
await nav('#origins/projects');
await select('[data-history]').waitFor();
assert.deepEqual(await p.evaluate(()=>hapaOrigins.directory('projects')),history);
const found=new Map();
for(let i=0;i<Math.ceil(history.total/12);i++){
  const rows=await list('[data-history]').evaluateAll(a=>a.map(x=>[x.dataset.history,x.dataset.access]));
  for(const [key,val] of rows){assert(!found.has(key));found.set(key,val)}
  const next=p.locator('[data-or-page]').last();
  if(!await next.count()||await next.isDisabled())break;
  await next.click()
}
assert.equal(found.size,history.total);
history.rows.forEach(x=>assert.equal(found.get(x.id),x.access));
for(const w of [320,375,768,1110,1460]){
  await p.setViewportSize({width:w,height:800});await tick(70);await width()
}
await nav('#index/nodes?q=Avatar+Builder');assert.equal(await select('#query').inputValue(),'Avatar Builder');
for(const w of [1460,1110,768,375,320]){
  await p.setViewportSize({width:w,height:800});await tick(70);await width()
}
console.log('UI, API and CLI agree',tools.total,history.total);
assert.deepEqual(errs,[]);console.log('PASS')})().catch(e=>{console.error(e.stack.slice(0,592));process.exitCode=1}).finally(async()=>{clearTimeout(alarm);await browser?.close()})
