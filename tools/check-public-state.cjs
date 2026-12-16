'use strict';
// Compare the exact data served over local HTTP, default CLI, fresh browser and no-JS routes.
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const url=process.argv.slice(2).find(x=>!x.startsWith('--')) || 'http://127.0.0.1:8223/Hapa-Constellations/';
const state=JSON.parse(execFileSync('python3',['-B','tools/atlas.py','public-state'])).data;
const number=n=>n.toLocaleString('en-US');
(async()=>{
  const data={};
  for (const [file,{sha256}] of Object.entries(state.sources)) {
    const r=await fetch(new URL(file,url));assert(r.ok,file);
    const bytes=Buffer.from(await r.arrayBuffer());
    assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256,file);
    data[file]=JSON.parse(bytes.toString('utf8'));
  }
  const shells=await Promise.all(['','#origins','#protocol','#origins/agents'].map(async hash=>{
    const r=await fetch(url+hash);assert(r.ok);return r.text()
  }));
  assert(shells.every(s=>s===shells[0]));
  assert.match(shells[0],/<noscript><p><a href="agent-data.html">/);
  const entry=await fetch(new URL('agent-data.html',url));
  assert(entry.ok);
  const inline = await entry.text();
  assert.match(inline,/Skill-Activity.json/);
  const embedded = inline.match(/<script type="application\/json" id="hapa-public-state">([^<]+)<\/script>/);
  assert(embedded,'Missing single-fetch inline state');
  assert.deepEqual(JSON.parse(embedded[1]),state,'inline HTML and CLI state differ');
  const copy=JSON.parse(execFileSync('python3',['-B','tools/atlas.py','lab-context'])).data;
  const lab=inline.match(/<script type="application\/json" id="hapa-lab-context">([^<]+)<\/script>/);
  assert(lab,'Missing first-read scope data');
  assert.deepEqual(JSON.parse(lab[1]),copy);

  for(const n of [state.activity.humanInputs,state.activity.recurring,state.map.capabilities,
    state.daily.registrations,state.daily.youtube.transcribed])
    assert(inline.replace(/<script[^>]*>[\s\S]*?<\/script>/g,'').includes(number(n)), 'missing visible '+n);

  const fn=shells[0].match(/function presentCounts\(\)\{[\s\S]*?\n    \}(?=\n    window\.addEventListener)/)?.[0];
  assert(fn,'Missing exact embedded rendering function');
  const activity=data['Skill-Activity.json'], elems=new Map(), note={};
  const element=s=>{if(!elems.has(s))elems.set(s,{before:()=>{}});return elems.get(s)};
  const a=state.activity,m=state.map,d=state.daily;
  runInNewContext(fn+';presentCounts()',{
    metrics:data['Resume-Metrics.json'],
    sky:{tree:{activity,totals:{personal:Object.keys(activity.skills).length,recurring:Object.values(activity.skills).filter(s=>s.conversations>1).length}}},
    document:{querySelector:element,querySelectorAll:()=>[],createElement:t=>t==='p'?note:{setAttribute:()=>{},append:()=>{}}}
  ,});
  const fmt=(k,v)=>{const s=elems.get(k);assert(s&&s.textContent.includes(typeof v==='number'?number(v):v),k)};
  fmt('.cr-totals button:not([data-measure]) strong',a.humanInputs);
  fmt('.cr-totals button:not([data-measure]) span',a.conversations);
  fmt('.cr-totals [data-measure=sentWords] strong',a.inputWords);
  fmt('.cr-totals [data-measure=replyWords] strong',a.linkedReplyWords);
  fmt('.cr-totals [data-measure=replyWords] span',a.inputsWithReply);
  fmt('.cr-track [data-insight=skills] strong',a.skills);
  fmt('.cr-track [data-insight=skills] small',a.recurring);
  fmt('.cr-track [data-insight=nodes] small',d.registrations);
  fmt('.cr-track [data-insight=learning] strong',d.youtube.watched);
  fmt('.cr-track [data-insight=learning] small',d.youtube.transcribed);
  fmt('.cr-track [data-insight=cards] strong',d.cards.wiki);
  fmt('.cr-track [data-insight=cards] small',d.cards.indexed);
  assert(note.textContent.includes(a.through)&&note.textContent.includes(d.asOf)&&note.textContent.includes(d.youtube.historyImportedThrough));
  const evaluate=(metrics,activity,now)=>{
    elems.clear();
    class FixedDate extends Date {static now(){return Date.parse(now)}}
    runInNewContext(fn+';presentCounts()',{
      Date:FixedDate,metrics,
      sky:{tree:{activity,totals:{personal:a.skills,recurring:a.recurring}}},
      document:{querySelector:element,querySelectorAll:()=>[],createElement:t=>t==='p'?note:{setAttribute:()=>{},append:()=>{}}}
    });
  };
  const daily=data['Resume-Metrics.json'];
  const later={...daily,asOf:'2026-12-17',youtube:{...daily.youtube,watched:d.youtube.watched+1}};
  evaluate(later,activity,'2026-12-17T12:00:00Z');
  fmt('.cr-track [data-insight=learning] strong',d.youtube.watched+1);
  fmt('.cr-totals button:not([data-measure]) strong',a.humanInputs);
  assert(note.textContent.includes(a.through)&&note.textContent.includes(later.asOf));
  evaluate(later,activity,'2026-12-21T12:00:00Z');
  assert.match(note.textContent,/Last synced reading/);
  evaluate({...later,snapshot:true},activity,'2026-12-17T12:00:00Z');
  assert.match(note.textContent,/Pinned offline/);
  fmt('.cr-totals button:not([data-measure]) strong',a.humanInputs);
  evaluate(later,null,'2026-12-17T12:00:00Z');
  assert.match(note.textContent,/Current activity edition unavailable/);
  fmt('.cr-totals button:not([data-measure]) strong','—');
  fmt('.cr-track [data-insight=skills] strong','—');
  if(process.argv.includes('--http-only')){
    console.log('Matched source bytes, CLI, exact embedded renderer in a DOM stub, and no-JS HTTP discovery (not a browser run).');
    return;
  }
  const {chromium}=require('playwright-core');
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',headless:true,timeout:12000,args:['--constellations-proof','--no-first-run','--mute-audio','--disable-gpu',
      '--disable-background-networking','--disable-sync','--disable-component-update','--renderer-process-limit=3',
      '--disk-cache-size=1048576','--media-cache-size=1048576']});
  try{
    const p=await browser.newPage();
    p.setDefaultTimeout(12000);
    const isolate=page=>page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
    await isolate(p);
    await p.goto(url+'#origins',{waitUntil:'domcontentloaded'});
    const f=p.frameLocator('.or-presentation iframe');
    await f.locator('.cr-track [data-insight=learning] strong').waitFor({timeout:25000});
    const reader=f.getByRole('region',{name:'How to read this evidence'});
    const totals=f.locator('.cr-totals');
    assert(await totals.evaluate(e=>e.getBoundingClientRect().bottom<innerHeight));
    assert((await f.locator('.cr-cutoff').innerText()).includes(state.activity.through));
    assert.equal(await reader.locator('details').evaluate(d=>d.open),false);
    await reader.locator('summary').click();
    assert.deepEqual((await reader.locator('p').allTextContents()).slice(0,2),copy.paragraphs);
    assert(await reader.getByRole('link',{name:'Read the evidence and what you can verify'}).isVisible());
    assert(await reader.evaluate(e=>e.getBoundingClientRect().top < innerHeight));
    if(process.env.HAPA_FIRST_READ_SCREENSHOT)await p.screenshot({path:process.env.HAPA_FIRST_READ_SCREENSHOT});

    const check = async (selector,want) => {
      await f.locator(selector).first().waitFor();
      assert((await f.locator(selector).first().innerText()).includes(typeof want==='number'?number(want):want),selector);
    };
    const a=state.activity,m=state.map,d=state.daily;
    await check('.cr-totals button:not([data-measure]) strong',a.humanInputs);
    await check('.cr-totals button:not([data-measure]) span',a.conversations);
    await check('.cr-totals [data-measure=sentWords] strong',a.inputWords);
    await check('.cr-totals [data-measure=replyWords] strong',a.linkedReplyWords);
    await check('.cr-totals [data-measure=replyWords] span',a.inputsWithReply);
    await check('.cr-track [data-insight=skills] strong',a.skills);
    await check('.cr-track [data-insight=skills] small',a.recurring);
    await check('.cr-track [data-insight=nodes] strong',m.capabilities);
    await check('.cr-track [data-insight=nodes] small',d.registrations);
    await check('.cr-track [data-insight=learning] strong',d.youtube.watched);
    await check('.cr-track [data-insight=learning] small',d.youtube.transcribed);
    await check('.cr-track [data-insight=cards] strong',d.cards.wiki);
    await check('.cr-track [data-insight=cards] small',d.cards.indexed);
    await check('.cr-lab-context .cr-code',a.through);
    await p.goto(url+'#origins/agents',{waitUntil:'domcontentloaded'});
    await p.getByRole('link',{name:'Public data without JavaScript'}).waitFor();
    const plain=await browser.newPage({javaScriptEnabled:false});
    await isolate(plain);
    for(const hash of ['', '#origins','#protocol','#origins/agents']){
      await plain.goto(url+hash,{waitUntil:'domcontentloaded'});
      assert.equal(await plain.getByRole('link',{name:'Read current Constellations evidence and counts without JavaScript'}).count(),1);
    }
    const res=await plain.goto(new URL('agent-data.html',url).href);
    assert(res.ok());
    const plainReader=plain.getByRole('region',{name:'How to read this evidence'});
    const reread=await plainReader.locator('p').allTextContents();
    assert.deepEqual(reread.slice(0,2),copy.paragraphs);
    assert.deepEqual(await plainReader.locator('dd').allTextContents(),copy.countingNotes.map(x=>x[1]));
    assert.equal(await plainReader.getByRole('link',{name:copy.editionRole.archiveLabel}).getAttribute('href'),copy.editionRole.archiveUrl);
    await p.goto(url+'#origins',{waitUntil:'domcontentloaded'});
    const human=p.frameLocator('iframe').getByRole('region',{name:'How to read this evidence'});
    await human.waitFor();
    assert.equal(await human.getByRole('link',{name:copy.editionRole.archiveLabel}).getAttribute('href'),copy.editionRole.archiveUrl);
    assert.deepEqual(await human.locator('dd').allTextContents(),copy.countingNotes.map(x=>x[1]));

    assert(await plainReader.evaluate(e=>e.getBoundingClientRect().top < innerHeight));
    await p.goto(url+'#sky',{waitUntil:'domcontentloaded'});
    await p.getByRole('link',{name:'Hapa’s R&D lab: what these counts mean',exact:false}).first().waitFor();

    for(const label of ['Skill-Activity.json','ecosystem.json','daily aggregate','evidence policy']){
      assert.equal(await plain.getByRole('link',{name:label,exact:true}).count(),1,label);
    }
    console.log('Matched CLI source bytes, browser headline counts, both cutoff routes and no-JS discovery.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
