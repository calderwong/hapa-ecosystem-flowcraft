// Check a visitor's selection in the real map, including labels, strokes and downloads.
// One headless offline tab, a two MiB browser cache and only temporary browser downloads.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const dir=path.resolve(process.argv[2]||'.','Hapa-Constellations');
const file=pathToFileURL(path.join(dir,'index.html')).href;
const data=JSON.parse(fs.readFileSync(path.join(dir,'ecosystem.json')));
const ids=new Set([...data.nodes,...data.annotations].map(n=>n.id));
const report={presets:0,steps:0,labels:0,supplemental:0,files:0,errors:[],external:[]};
let browser,page,stage='';
async function test(){
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
    args:['--constellations-proof','--no-first-run','--mute-audio','--disable-gpu','--disable-background-networking',
      '--disable-sync','--disable-component-update','--renderer-process-limit=3','--disk-cache-size=1048576','--media-cache-size=1048576']});
  page=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1440,height:900}});
  page.setDefaultTimeout(5100);
  page.on('pageerror',e=>report.errors.push([stage,e.message.slice(0,130)]));
  page.on('request',r=>{if(/^https?:/.test(r.url()))report.external.push(stage)});
  await page.goto(file+'#origins/agents');
  await page.waitForSelector('[data-path]');
  assert.equal(await page.locator('[data-path]').count(),data.readingPaths.length);
  const dimensions=async width=>{
    await page.setViewportSize({width,height:870});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const result=await page.evaluate(()=>{
      const rect=b=>b.getBoundingClientRect();
      const area=rect(document.querySelector('.orrery'));
      const marks=[...document.querySelectorAll('.hc-label')].map(rect);
      const collision=marks.findIndex((m,i)=>marks.some((q,j)=>i!==j&&q.left<m.right&&m.left<q.right&&q.top<m.bottom&&m.top<q.bottom));
      const bad=marks.findIndex(q=>q.left<area.left-1||q.right>area.right+1||q.width<18||!q.height);
      const occluded=[...document.querySelectorAll('.hc-target')].findIndex(el=>{
        const tag=el.querySelector('.hc-label'),q=rect(tag);
        const x=(q.left+q.right)/2,y=(q.top+q.bottom)/2;
        if(y>innerHeight||y<0)return false;
        return document.elementFromPoint(x,y)?.closest('.speck')!==el
      });
      return [document.documentElement.scrollWidth-innerWidth,collision,bad,occluded,marks.length]
    });
    report.labels+=result[4];
    assert.deepEqual(result.slice(0,4),[0,-1,-1,-1],stage+' '+width+'px '+result)
  };
  for(const [i,[title,...proposed]] of data.readingPaths.entries()){
    stage=title;
    await page.locator('[data-path="'+i+'"]').click();
    const selected=proposed.map(r=>r[0]).filter(id=>ids.has(id));
    const pack=await page.evaluate(keys=>hapaOrigins.trail(keys),selected);
    const refs=proposed.filter(r=>!ids.has(r[0]));
    assert.equal(pack.readingPath,title);
    const btn=page.locator('.hc-cta a');
    await btn.click();
    await page.waitForSelector('.hc-view');
    assert.equal(await page.locator('.hc-target').count(),selected.length);
    assert.equal(await page.locator('.hc-shelf li').count(),selected.length);
    assert.equal(await page.locator('.hc-footnote a').count(),refs.length);
    assert.equal(await page.locator('.orrery .speck').count(),ids.size);
    report.supplemental+=refs.length;
    await dimensions(1440);
    for(const [j,e] of pack.connections.entries()){
      const note=pack.connectionNotes[j];
      assert(note.meaning);
      assert.equal(await page.locator('.hc-article>p').innerText(),note.meaning);
      assert.equal(await page.locator('.hc-article .hc-original p').textContent(),e.what);
      assert.equal(await page.locator('.hc-article .hc-original small').textContent(),e.reference);
      const dotted=['planned','proposed'].includes(e.status);
      assert.equal(await page.locator('.hc-routes .hc-draft').count(),Number(dotted));
      assert.equal(await page.locator('.hc-routes .hc-flare').count(),Number(!dotted));
      assert.equal(await page.locator('.hc-target.hc-linked').count(),2);
      if(pack.connections.length>1)await page.locator('.hc-controls [data-step="1"]').click();
      report.steps++
    }
    if(!pack.connections.length)assert.equal(await page.locator('.hc-routes path').count(),0);
    for(const width of [320,390,768,905]){
      await dimensions(width);
      await page.locator('.observatory>.hc-article').waitFor();
      assert.equal(await page.locator('.hc-view [data-step="1"]:visible').count(),Number(pack.connections.length>1));
      assert.equal(await page.locator('.hc-article').count(),1)
    }
    if(pack.connections.length>1){
      await page.locator('.hc-controls [data-step="1"]').click();
      assert.equal(await page.locator('.hc-article>p').innerText(),pack.connectionNotes[1].meaning);
      await page.locator('.hc-controls [data-step="-1"]').click();
    }
    await dimensions(1280);
    await page.locator('.hc-notes>.hc-article').waitFor();
    assert.equal(await page.locator('.hc-article').count(),1);
    await dimensions(390);
    await page.locator('.observatory>.hc-article').waitFor();
    const dl=page.waitForEvent('download');
    await page.locator('[data-sky-save]').click();const item=await dl;
    assert.deepEqual(JSON.parse(fs.readFileSync(await item.path())),pack);
    await item.delete();report.files++;
    if(i===0){
      await page.locator('.hc-target[data-order="1"] .hc-label').click();
      await page.waitForSelector('.starData');assert.equal(new URL(page.url()).hash,'#star/'+selected[0]);
      await page.goBack();await page.waitForSelector('.hc-view');
      assert.equal(await page.locator('.hc-label').count(),selected.length)
    }
    await page.locator('.hc-view a:visible').filter({hasText:'Edit brief'}).first().click();
    await page.waitForSelector('.hc-cta');
    assert.equal(await page.locator('.h-gather li').count(),selected.length);
    report.presets++
  }
  stage='crowding';
  for(const c of data.centers){
    const subset=data.nodes.filter(n=>n.center===c.id).slice(0,7).map(n=>n.id);
    await page.evaluate(a=>{location.hash='sky/brief?stars='+a.join(',')},subset);
    await page.waitForFunction(id=>document.querySelector('.hc-target[data-order="1"]')?.dataset.star===id,subset[0]);
    await dimensions(320);await dimensions(390);await dimensions(1280)
  }
  stage='reference and changed edition';
  await page.evaluate(()=>{location.hash='sky/brief?stars=overcard'});
  await page.waitForSelector('.welcome');
  assert.equal(await page.locator('.hc-target').count(),0);
  await page.evaluate(()=>{location.hash='star/second-brain-node'});
  await page.locator('.starData .readDeeper>summary').filter({hasText:'How it connects'}).click();
  const source=page.locator('.starData .hc-original').first();
  await source.locator('summary').click();
  await source.locator('p').waitFor({state:'visible'});
  assert((await source.locator('small').innerText()).length>0);
  assert.equal(new URL(page.url()).hash,'#star/second-brain-node');
  const glossary=await page.evaluate(()=>{
    const one=field.edges[0];
    return [field.edges.filter(e=>atlasPaths.explain(e)).length,
      ['target','source','status','label','reference','what','layer'].every(k=>!atlasPaths.explain({...one,[k]:'edited'}))]
  });
  assert.deepEqual(glossary,[data.edges.length,true]);
  report.glossary=glossary[0];
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);report.ok=true
}
const cap=setTimeout(()=>{process.exitCode=1;browser?.close().catch(()=>{})},78000);
test().catch(e=>{console.error(stage,e.stack?.slice(0,700));process.exitCode=1})
  .finally(async()=>{clearTimeout(cap);await browser?.close();console.log(JSON.stringify(report).slice(0,640))});
