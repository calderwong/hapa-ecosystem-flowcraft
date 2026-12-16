// Real local reader, archive and deep links, one offline tab. Optional previews ≤ 3 MiB.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const root=path.resolve(process.argv[2]||'.'), folder=process.argv[3];
const site=path.join(root,'Hapa-Constellations');
const atlas=pathToFileURL(path.join(site,'index.html')).href;
const data=JSON.parse(fs.readFileSync(path.join(site,'ecosystem.json')));
const records=JSON.parse(fs.readFileSync(path.join(site,data.origins.file))).records;
const stats={errors:[],external:[],archives:{},bridges:[],examples:[],bytes:0};
process.umask(0o077);
let b,page,stage;
async function run(){
  b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
    args:['--constellations-proof','--no-first-run','--mute-audio','--disable-gpu','--disable-background-networking',
      '--disable-sync','--disable-component-update','--renderer-process-limit=3','--disk-cache-size=1048576','--media-cache-size=1048576']});
  page=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1366,height:850}});
  page.setDefaultTimeout(5500);
  page.on('pageerror',e=>stats.errors.push([stage,e.message.slice(0,130)]));
  page.on('request',r=>{if(/^https?:/.test(r.url()))stats.external.push(stage)});
  const snap=async name=>{
    if(!folder)return;
    const jpg=await page.screenshot({type:'jpeg',quality:85});
    stats.bytes+=jpg.length;
    assert(stats.bytes<=3*1024*1024);
    fs.writeFileSync(path.join(folder,'plate-'+name+'.jpg'),jpg)
  };
  for(const [name,total] of [['Demos',data.nodes.length+data.annotations.length+data.inventory.length],['Quests',179]]){
    stage=name;
    await page.goto(pathToFileURL(path.join(root,'Hapa-Constellations-'+name+'.html')).href);
    assert.equal(await page.locator('article').count(),total);
    stats.archives[name]=total;
    const filtered=page.locator('article:visible');
    for(const width of [1366,320,390,665,960]){
      await page.setViewportSize({width,height:850});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow at '+width);
      if([1366,390].includes(width))await snap(name+'-'+width)
    }
    await page.setViewportSize({width:1366,height:850});
    if(name==='Demos'){
      await page.locator('#verified').click();
      assert.equal(await filtered.count(),data.coverage.nodeDemos.action);
      await page.locator('#stage').selectOption('any');
      assert.equal(await filtered.count(),total);
      await page.locator('#reset').click();
    }
    await page.fill('#q','not-a-project-678abc');
    assert.equal(await filtered.count(),0);
    await page.fill('#q',name==='Quests'?'Quest Keeper':'Avatar Builder');
    const row=name==='Quests'?'#atlas-quest-keeper':'#film-avatar-builder';
    await page.waitForSelector(row);
    if(name==='Quests'){
      await page.locator(row+' summary').first().click();
      assert.equal(await page.locator(row+' details[open]').count(),1);
    }
    await page.fill('#q','');
    await page.locator('#lane').selectOption('Voice');
    assert(await filtered.count()>0&&await filtered.count()<total);
    await page.locator('.h-mast a').first().click();
    await page.waitForSelector('.h-quick')
  }
  stage='first encounter';
  await page.locator('.h-quick').click();
  await page.waitForSelector('.he-guide [data-chakra="6"][aria-pressed="true"]');
  for(const [i,c] of data.centers.entries()){
    const id=String(c.id);
    stage='cluster '+id;
    if(i===2)await page.setViewportSize({width:390,height:844});
    await page.evaluate(id=>{location.hash='#cluster/'+id},id);
    await page.locator('a[href="#guide/examples/'+id+'"]').first().click();
    await page.waitForSelector('.he-guide [data-chakra="'+id+'"][aria-pressed=true]');
    await page.waitForFunction(()=>{
      const r=document.querySelector('.he-guide .or-screen').getBoundingClientRect();
      return r.top>0&&r.top<innerHeight
    });
    assert(await page.locator('.he-guide .he-links a').first().evaluate(a=>a.hash.startsWith('#star/')));
    stats.examples.push(c.name)
  }
  const byRepo=new Map(),roster=new Set([...data.nodes,...data.annotations].map(n=>n.id));
  for(const [id,refs] of Object.entries(data.origins.byStar))if(roster.has(id))for(const r of refs){
    if(r.document!=='github-portfolio.json')continue;
    const idx=+r.pointer.split('/')[2],key=String(records[r.document].projects[idx].repoId);
    if(!byRepo.has(key))byRepo.set(key,new Set());byRepo.get(key).add(id)
  }
  stage='practice';
  await page.setViewportSize({width:1450,height:918});
  await page.goto(atlas+'#origins/resume/practice');
  await page.waitForSelector('.or-presented');
  const sheet=page.frames().find(f=>f!==page.mainFrame());
  await sheet.waitForSelector('#rail-nav a[href="#practice"][aria-current]');
  const opt=sheet.locator('#practice select').first();
  const choices=await opt.locator('option').evaluateAll(ls=>ls.map(o=>o.value));
  assert.equal(choices.length,records['contributions.json'].decisionTrail.length);
  for(const value of choices){
    await opt.selectOption(value);
    const row=sheet.locator('#practice .cr-left');
    const id=await row.locator('[data-project]').getAttribute('data-project');
    const expected=byRepo.get(id);
    assert.equal(await row.locator('.h-passage').count(),Number(expected?.size===1));
    if(expected?.size===1)stats.bridges.push([...expected][0])
  }
  const dest=stats.bridges.at(-1);
  await sheet.locator('#practice .h-passage').click();
  await page.waitForURL(u=>u.hash==='#origins/project/'+dest);
  await page.waitForSelector('.or-page');
  for(const [section,book] of [['knowledge','guide'],['skills','proof'],['archive','nodes'],['agent-interface','agents'],['proof','library']]){
    stage=section;
    await page.evaluate(key=>{location.hash='#origins/resume/'+key},section);
    await page.waitForSelector('.or-presented');
    const fr=page.frameLocator('.or-presentation iframe');
    await fr.locator('#'+section+' .h-passage').first().click();
    await page.waitForURL(u=>u.hash==='#origins/'+book);
    await page.waitForSelector('.or-doc[data-book="'+book+'"]')
  }
  assert.deepEqual(stats.errors,[]);assert.deepEqual(stats.external,[]);
  stats.ok=true
}
const guard=setTimeout(()=>{process.exitCode=1;b?.close().catch(()=>{})},65000);
run().catch(e=>{process.exitCode=1;console.error(stage,e.stack?.slice(0,530))})
.finally(async()=>{clearTimeout(guard);await b?.close();console.log(JSON.stringify(stats).slice(0,870))});
