// One headless browser. Fulfill every request from the checkout, without a server.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core');
const root=path.resolve(process.argv[2]||'.'),app=path.join(root,'Hapa-Constellations');
const read=name=>fs.readFileSync(path.join(app,name),'utf8');
const html=read('index.html'),agent=read('agent-data.html');
const {activity:a,daily:d,map:m}=JSON.parse(execFileSync('python3',['-B','tools/atlas.py','public-state'],{cwd:root})).data;
const fmt=n=>n.toLocaleString('en-US');
const expected=[a.humanInputs,a.inputWords,a.linkedReplyWords,d.youtube.watched,d.cards.wiki,a.skills,m.capabilities].map(fmt);
const archive=JSON.parse(html.match(/id="hapa-records"[^>]*>([^<]+)/)[1]);
const {sheet,catalog}=JSON.parse(html.match(/const sheetBlocks=(.*);/)[1]);
const base='http://127.0.0.1';
const block=ref=>'/Blocks/'+ref.block+'.css';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function check(browser,entry){
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  page.setDefaultTimeout(12000);
  let release;
  const hold=new Promise(resolve=>{release=resolve});
  const requests=[],errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>{
    const get=Document.prototype.getElementById;
    window.packetReads=0;
    Document.prototype.getElementById=function(id){
      if(id==='hapa-records')window.packetReads++;
      return get.call(this,id)
    };
    // Watch from document creation, including the first values in the opaque
    // srcdoc before it announces readiness. Ignore empty layout placeholders.
    window.firstFigures=[];
    const selector=window===top?'.or-current-counts strong':'.cr-totals strong,.cr-track strong';
    const observer=new MutationObserver(()=>{
      const cells=[...document.querySelectorAll(selector)];
      for(const [i,node] of cells.entries()){
        if(node.textContent.trim())window.firstFigures[i]??=node.textContent.trim()
      }
      if(window.firstFigures.filter(Boolean).length===7)observer.disconnect()
    });
    observer.observe(document,{childList:true,subtree:true,characterData:true})
  });
  await page.route('**/*',async route=>{
    const {origin,pathname}=new URL(route.request().url());
    requests.push(pathname);
    if(origin!==base){errors.push('Unexpected origin '+origin);return route.abort()}
    if(pathname==='/index.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
    if(pathname==='/agent-data.html'){
      await sleep(250);
      return route.fulfill({contentType:'text/html; charset=utf-8',body:agent})
    }
    if(pathname===block(sheet))await hold;
    if(/^\/(Blocks|Loops|Clips)\/[\w.-]+$/.test(pathname))
      return route.fulfill({path:path.join(app,pathname)});
    return route.abort()
  });
  const archiveRequests=()=>requests.filter(x=>x===block(archive)||x.endsWith('/Living-Resume.json'));
  try{
    await page.goto(base+'/index.html'+entry,{waitUntil:'domcontentloaded'});
    if(entry!=='#origins')await page.locator('.or-door[href="#origins"]:visible').first().click();
    const summary=page.locator('.or-current-summary');
    await summary.waitFor();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    assert.deepEqual(await page.evaluate(()=>window.firstFigures),expected);
    assert.deepEqual(await summary.locator('strong').allInnerTexts(),expected);
    assert.equal(await page.locator('.or-presentation iframe').isVisible(),false);
    assert(requests.includes(block(sheet)));
    assert.deepEqual(archiveRequests(),[]);
    release();
    const frame=page.frameLocator('.or-presented iframe');
    await frame.locator('#cr-chart button').first().waitFor();
    assert.deepEqual(await frame.locator('body').evaluate(()=>window.firstFigures),expected);
    assert.deepEqual(await frame.locator('.cr-totals strong,.cr-track strong').allInnerTexts(),expected);
    assert.equal(await frame.locator('#founder-record').count(),0);
    assert.equal(await summary.isVisible(),false);
    assert.equal(await frame.locator('.cr-muse-loop').getAttribute('src'),null);
    assert.equal(await page.evaluate(async()=>(await hapaOrigins.skillTree()).activity.edition),a.edition);
    assert(!requests.includes(block(catalog)));
    await frame.locator('#reading-paths [data-book]').first().click();
    await frame.locator('#media-catalog-rows tr').first().waitFor();
    assert(requests.includes(block(catalog)));
    await sleep(500);
    assert.deepEqual(archiveRequests(),[]);
    assert.equal(await page.evaluate(()=>window.packetReads),0);
    await page.locator('.or-tabs a[href="#origins/library"]').press('Enter');
    await page.locator('.or-browser').waitFor();
    assert.deepEqual(archiveRequests(),[block(archive)]);
    assert.equal(await page.evaluate(()=>window.packetReads),1);
    const old=await page.evaluate(()=>hapaOrigins.read('contributions.json','/conversations/totals/exchanges'));
    assert.notEqual(old,a.humanInputs);
    assert.deepEqual(errors,[]);
    console.log(entry,'first figures',expected.join(' / '),'zero archive reads until Sources')
  }finally{release();await page.close()}
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
    args:['--disable-background-networking','--disable-sync','--disable-component-update','--mute-audio','--disable-gpu']});
  try{for(const entry of ['#origins','#sky','#star/living-resume'])await check(browser,entry)}
  finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
