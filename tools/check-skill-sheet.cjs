// Offline browser acceptance against the generated app. One browser, one tab.
// Bounded in-memory export checks. No host UI, network or user data access.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const {readTree,compare}=require('./skill-tree.cjs');
const dir=path.resolve(process.argv[2]||'.','Hapa-Constellations');
const root=pathToFileURL(path.join(dir,'index.html')).href;
const tree=readTree(dir),report={passed:[],errors:[],requests:0,ok:false};
let browser,stage='load';
async function check(){
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
    args:['--constellations-proof','--no-first-run','--mute-audio','--disable-gpu','--disable-background-networking',
      '--disable-sync','--disable-component-update','--renderer-process-limit=3','--disk-cache-size=1048576','--media-cache-size=1048576']});
  const p=await browser.newPage({offline:true,acceptDownloads:true,reducedMotion:'reduce',viewport:{width:1470,height:960}});
  p.setDefaultTimeout(4100);
  p.on('pageerror',e=>report.errors.push([stage,e.message.slice(0,138)]));
  p.on('request',r=>{if(/^https?:/i.test(r.url()))report.requests++});
  const done=()=>{assert.deepEqual(report.errors,[]);assert.equal(report.requests,0);report.passed.push(stage)};
  const frame=p.frameLocator('.or-presentation iframe');
  const inPage=q=>frame.locator(q);
  const click=q=>inPage(q).first().click();
  const tab=name=>click('.sk-tab[data-view="'+name+'"]');
  const view=name=>inPage('#sk-stage[data-mode="'+name+'"]').waitFor();
  const waitHash=async part=>{
    try{await p.waitForURL(u=>u.hash.includes(part))}catch{throw Error('Expected '+part+' in '+new URL(p.url()).hash)}
  };
  const route=async dest=>{
    const prev=p.frames()[1];
    await p.evaluate(dest=>location.hash=dest,dest);
    await p.waitForSelector('.or-presented');
    if(prev&&p.frames()[1]===prev)throw Error('Stale reader');
    await viewReady()
  };
  const viewReady=async()=>{await inPage('#sk-stage .he-mark').first().waitFor()};
  const download=async q=>{
    const [item]=await Promise.all([p.waitForEvent('download'),click(q)]);
    const stream=await item.createReadStream();
    const bytes=[];let n=0;
    for await(const part of stream){n+=part.length;assert(n<1048576);bytes.push(part)}
    return Buffer.concat(bytes).toString('utf8')
  };
  await p.goto(root+'#origins',{waitUntil:'domcontentloaded',timeout:15000});
  await viewReady();
  const fromBrowser=await p.evaluate(()=>hapaOrigins.skillTree());
  assert.deepEqual(fromBrowser,tree);
  const scrub=inPage('.sk-range');
  const modal=inPage('.sk-catalog[open]'),query=modal.locator('.sk-input');
  if(process.argv[3]!=='compact'){
  await click('.cr-nav .sk-locate');
  await view('skills');await waitHash('origins/tree?skill=');
  assert.equal(await inPage('.sk-rail').getAttribute('aria-current'),'location');
  done();
  stage='All skill comparisons';
  await click('.sk-compare');
  const matrix=inPage('.sk-matrix');
  await matrix.waitFor();
  const points=new Set();
  for(const [i,a] of tree.areas.entries()){
    await matrix.locator('.sk-cluster').nth(i).click();
    const actual=await matrix.locator('.sk-point').evaluateAll(rows=>rows.map(r=>[r.dataset.point,r.querySelector('b').textContent]));
    assert.equal(actual.length,a.personal);
    for(const [id,value] of actual){
      const x=tree.skills.find(x=>x.id===id);
      assert.equal(x.chakra,a.name);assert.equal(value,x.conversations.toLocaleString('en-US'));
      assert(!points.has(id));points.add(id)
    }
  }
  assert.equal(points.size,tree.totals.personal);
  await matrix.locator('select').last().selectOption('projects');
  const gameCell=matrix.locator('[data-point="games.build"]');
  assert.equal(await gameCell.locator('b').textContent(),String(compare(tree,['games.build']).coverage.all));
  await gameCell.press('ArrowRight');
  assert.equal(await matrix.locator('.sk-point:focus').getAttribute('data-point'),'games.design');
  await matrix.locator('select').first().selectOption('build');
  await gameCell.click();
  await waitHash('skill=games.build');
  done();
  stage='Seven Chakras and actions';
  for(const a of tree.areas){
    await click('#sk-stage [data-chakra="'+a.id+'"]');
    const data=await inPage('#sk-stage').evaluate(e=>({
      subjects:[...e.querySelectorAll('#sk-topic option')].map(n=>n.value),
      text:e.querySelector('.he-gem small').textContent,
      current:e.querySelector('#sk-topic').value,
      items:[...e.querySelectorAll('[data-ability]')].map(n=>[n.dataset.ability,n.querySelector('small').textContent]),
      detail:e.querySelector('.sk-inspect').textContent
    }));
    assert.deepEqual(data.subjects,tree.subjects.filter(t=>t.chakra===a.name&&t.personal).map(t=>t.id));
    assert.equal(data.text,a.personal+' skills');
    const expected=tree.skills.filter(x=>x.subject===data.current&&x.exchanges);
    assert.equal(data.items.length,expected.length);
    for(const [id,value] of data.items)assert.equal(value,expected.find(x=>x.id===id).exchanges.toLocaleString('en-US'));
    const target=inPage('.sk-action[aria-pressed=true]');
    const initial=await target.getAttribute('data-ability');
    await target.press('ArrowRight');
    const next=await target.getAttribute('data-ability');
    assert.notEqual(initial,next);
    assert.equal(await inPage('.sk-action:focus').getAttribute('data-ability'),next);
    await waitHash('skill='+next)
  }
  done();
  stage='Play and follow Papa’s Island';
  await tab('work');await view('work');
  assert.equal(await inPage('#he-select').inputValue(),'papas-island-godot');
  const poster=inPage('.sk-film img');
  await poster.waitFor();
  assert((await poster.evaluate(img=>img.naturalWidth))>100);
  await click('.sk-film');
  await p.waitForSelector('.cinema[open]');
  assert.equal(await p.locator('.cinema select').inputValue(),'lantern');
  await p.keyboard.press('Escape');await p.waitForSelector('.cinema[open]',{state:'hidden'});
  assert.equal(await inPage('.sk-evidence .sk-row').count(),0);
  await click('.sk-cousins button');
  await waitHash('project=papas-island');
  assert.equal(await inPage('.sk-record-title').textContent(),'Papa’s Island');
  assert.equal(await inPage('.he-total b').textContent(),'20');
  assert.equal(await inPage('.sk-evidence .sk-row').count(),5);
  await click('.sk-learn:has([data-skill-id="experience.build"]) .sk-equip');
  assert.equal(await inPage('.sk-work-bar .sk-tag').textContent(),'1 of 3 equipped  ·  48 exact matches');
  await click('.sk-learn:has([data-skill-id="experience.build"]) .sk-equip');
  await click('[data-skill-id="experience.build"]');
  await waitHash('skill=experience.build');
  await view('skills');
  assert.equal(await inPage('[data-chakra="2"]').getAttribute('aria-pressed'),'true');
  done();
  stage='Search, filtering and a mixed loadout';
  await click('.sk-equip');
  await click('.sk-rack .sk-slot:nth-child(2) button');
  await query.fill('unfindable topic here');
  assert.equal(await modal.locator('.sk-list-row').count(),0);
  await modal.locator('.sk-list button').click();
  await modal.locator('[aria-label="Filter by Chakra"]').selectOption('Voice');
  await query.fill('responsive build');
  await modal.locator('.sk-list-row').first().click();
  await click('.sk-rack .sk-slot:nth-child(3) button');
  await query.fill('local runtime build');
  await query.press('Enter');
  const ids=['experience.build','layout.build','runtime.build'];
  await waitHash('set='+ids.join(','));
  stage='Download Markdown and JSON';
  await tab('loadout');
  const expected=compare(tree,ids);
  assert.equal(expected.matches[0].name,'Hapa Avatar Builder');
  assert.equal(await inPage('.sk-evidence .sk-card').first().getAttribute('data-project-key'),expected.matches[0].key);
  assert.equal(await inPage('.sk-outcome b').textContent(),String(expected.coverage.all));
  assert.deepEqual(await p.evaluate(ids=>hapaOrigins.loadout(ids),ids),expected);
  assert.deepEqual(JSON.parse(await download('.sk-combo .sk-ctas button:nth-child(2)')),expected);
  const markdown=await download('.sk-combo .sk-ctas button:first-child');
  assert(markdown.includes(tree.source.revision)&&markdown.includes('Hapa Avatar Builder'));
  const hash=new URL(p.url()).hash;
  await p.reload({waitUntil:'domcontentloaded',timeout:11000});
  await view('loadout');
  assert.equal(new URL(p.url()).hash,hash);
  assert.equal(await inPage('.sk-edit .sk-remove').count(),3);
  done();
  stage='Replace and remove skills';
  await click('#sk-stage [data-chakra="7"]');
  await view('skills');
  await click('.sk-equip');
  await inPage('.sk-replace .sk-list-row').first().click();
  await waitHash('set=memory.build,layout.build,runtime.build');
  await tab('loadout');await click('.sk-edit .sk-remove');
  assert.equal(await inPage('.sk-edit .sk-remove').count(),2);
  await click('.sk-pair');
  assert.equal(await inPage('.sk-edit .sk-remove').count(),3);
  await click('.sk-combo .sk-ctas button:last-child');
  assert.equal(await inPage('.sk-edit .sk-remove').count(),0);
  assert.equal(await inPage('.sk-plan').count(),tree.builds.length);
  await click('.sk-plan:nth-child(4)');await click('.sk-evidence .sk-card');
  await view('work');assert.equal(await inPage('#he-select').inputValue(),tree.work.find(p=>p.key==='1477827710').star);
  done();

  stage='Growth and dated decisions';
  await tab('growth');await view('growth');
  await scrub.press('Home');
  assert.equal(await inPage('.he-gem b').textContent(),String(tree.growth.months[0].through));
  await scrub.press('End');
  assert.equal(await inPage('.he-gem b').textContent(),String(tree.growth.months.at(-1).through));
  await click('.sk-peak button');
  const peak=tree.growth.months.slice().sort((a,b)=>b.added.length-a.added.length)[0];
  await waitHash('month='+peak.month);
  assert((await inPage('.sk-time-total').textContent()).includes(String(peak.added.length)));
  const values=await inPage('.sk-stat-row b').allTextContents();
  assert.deepEqual(values,tree.areas.map(a=>String(peak.byArea[a.name])));
  await click('.sk-period:nth-child(3)');
  assert.equal(await inPage('.sk-evidence .sk-row').count(),tree.growth.undated.length);
  await click('.sk-period:nth-child(1)');
  await click('.sk-decision button');
  await inPage('#practice .sk-reveal').waitFor();
  await click('#practice .sk-reveal');
  await waitHash('skill=architecture.build');
  await click('.sk-when');
  await waitHash('scope=chakra');await view('growth');
  assert((await inPage('.sk-section .sk-tag').first().textContent()).includes('Execution'));
  done();
  stage='Original index and exact skill return';
  await route('#origins/resume/skills');
  await click('.skill-line summary');
  const entry=await inPage('.skill-line[open] .sk-reveal').getAttribute('data-pattern');
  assert(entry);
  await click('.skill-line[open] .sk-reveal');await waitHash('skill='+entry);
  await click('.sk-inspect .sk-ctas .sk-text:nth-child(3)');
  await waitHash('origins/skills/');await p.locator('.or-crumb').waitFor();
  await p.locator('.or-build [href^="#origins/tree?skill="]').click();
  await view('skills');assert.equal(await inPage('.sk-action[aria-pressed=true]').getAttribute('data-ability'),entry);
  done();
  stage='Invalid and partial combinations';
  await route('#origins/tree?set=games.build,games.build');
  assert.equal(await inPage('.sk-invalid').count(),1);
  assert.equal(await inPage('.sk-remove').count(),0);
  await route('#origins/tree?set=games.build,graphs.build');
  assert.equal(await inPage('.sk-outcome b').textContent(),'0');
  assert.equal(await inPage('.sk-absent').count(),1);
  assert(await inPage('.sk-evidence .sk-card').count()>0);
  done();
  }else await route('#origins/tree?set=games.build,graphs.build');
  for(const width of [1024,768,390,320]){
    stage='Viewport '+width;
    await p.setViewportSize({width,height:width>390?830:715});
    await tab('skills');
    await click('[data-chakra="1"]');
    await inPage('#sk-topic').selectOption('story');
    const sizes=await inPage('#sk-stage').evaluate(e=>{
      const measure=selector=>Math.min(...[...e.querySelectorAll(selector)].map(n=>n.getBoundingClientRect().width));
      return {min:measure('.he-mark'),fold:e.classList.contains('he-fold'),
        extra:document.documentElement.scrollWidth-innerWidth,wide:[...document.querySelectorAll('#he-history button,#sk-stage button,.sk-rack button')].filter(b=>b.scrollWidth>b.clientWidth+2).map(x=>x.className)}
    });
    assert(sizes.min>=42&&sizes.extra<=1,JSON.stringify(sizes));
    assert.deepEqual(sizes.wide,[]);
    if(width<=390)assert(sizes.fold);
    await click('.sk-intro .sk-text');
    await query.fill('test automation');
    assert((await modal.locator('.sk-list-row').count())>0);
    await p.keyboard.press('Escape');
    await modal.waitFor({state:'hidden'});
    assert.equal(await inPage('.sk-intro .sk-text:focus').count(),1,'Restore focus after Escape');
    await click(width>780?'.sk-compare':'.sk-compare-small');
    await inPage('.sk-matrix').waitFor();
    assert(await inPage('.sk-matrix').evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.querySelector('table').scrollWidth<=d.clientWidth+1),'matrix overflow');
    await inPage('[data-point="games.build"]').click();
    await waitHash('skill=games.build');
    await tab('growth');
    await scrub.press('Home');
    await click('.sk-stat-row');
    assert(await inPage('.sk-history-list').evaluate(e=>document.documentElement.scrollWidth<=innerWidth+1));
    await tab('loadout');
    assert(await inPage('.sk-combo').evaluate(e=>document.documentElement.scrollWidth<=innerWidth+1));
    done()
  }
  report.ok=true
}
const cap=setTimeout(()=>{process.exitCode=1;browser?.close().catch(()=>{})},85000);
check().catch(e=>{process.exitCode=1;console.error(stage,e.message.slice(0,470),e.stack?.split('\n').find(v=>v.includes('check-skill-sheet.cjs'))||'')})
  .finally(async()=>{clearTimeout(cap);await browser?.close();console.log(JSON.stringify(report))});
