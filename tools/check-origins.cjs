// One bounded browser, one tab, no service or external request. All navigation is local.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
process.umask(0o077);
const dir=path.join(path.resolve(process.argv[2]||'.'),'Hapa-Constellations');
const proof=process.argv[3]&&path.resolve(process.argv[3]),mode=process.argv[4]||'check';
const entry=path.join(dir,'index.html'),url=pathToFileURL(entry).href;
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const edition=JSON.parse(fs.readFileSync(path.join(dir,'ecosystem.json')));
const source=JSON.parse(fs.readFileSync(path.join(dir,'Living-Resume.json')));
const result={html:hash(entry),packet:hash(path.join(dir,'Living-Resume.json')),revision:source.source.revision,mode,routes:[],errors:[],overflow:[]};
const start=Date.now();
let browser,bytes=0;
async function run(){
  if(proof)fs.mkdirSync(proof,{recursive:true,mode:0o700});
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
    args:['--mute-audio','--disable-background-networking','--disable-component-update','--disable-sync',
      '--no-first-run','--disable-gpu','--disk-cache-size=1048576','--media-cache-size=1048576']});
  const p=await browser.newPage({offline:true,viewport:{width:1410,height:900},reducedMotion:'reduce'});
  p.setDefaultTimeout(4200);
  p.on('pageerror',e=>{result.errors.push(e.message);console.error(e.stack?.slice(0,380))});
  p.on('console',m=>{if(m.type()==='error'){result.errors.push(m.text().slice(0,165));console.error(m.text().slice(0,165))}});
  p.on('request',r=>{if(/^https?:/.test(r.url()))result.errors.push('Unexpected network request')});
  const snap=async name=>{
    if(!proof||mode==='readback')return;
    const b=await p.screenshot({type:'jpeg',quality:86});bytes+=b.length;assert(bytes<5*1024**2);
    fs.writeFileSync(path.join(proof,name+'.jpg'),b)
  };
  const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  async function observe(name,pic=true){
    await settle();
    const [w,dx,title,bad]=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth-innerWidth,document.querySelector('#app h1')?.textContent||document.title,/\b(?:undefined|NaN|Invalid Date)\b|\[object Object\]/.test(document.querySelector('.or-doc')?.innerText||'')]);
    result.routes.push([name,w,title]);
    if(dx>1)result.overflow.push([name,w,dx]);
    if(bad)result.errors.push('Missing rendered values on '+name);
    if(pic)await snap(name)
  }
  const go=async (route,sel,selector='.or-doc h1')=>{
    if(sel)await p.locator(sel).first().click();
    else await p.evaluate(route=>{location.hash=route},route);
    await p.waitForFunction(([part,s])=>location.hash===part&&document.querySelector(s),[route,selector]);
    await settle();
    if(result.errors.length)throw Error(result.errors.join(', '))
  };
  await p.goto(url+'#sky',{waitUntil:'domcontentloaded',timeout:12500});
  await p.locator('#panel .or-door').waitFor();
  await observe('home');
  const contribution=source.records['contributions.json'],tree=require('./skill-tree.cjs').readTree(dir);
  const latest=tree.activity,raw=edition.origins.contributions.byStar;
  const activity=latest?Object.fromEntries(tree.work.filter(p=>p.star&&raw[p.star]).map(p=>[p.star,p])):raw;
  const values=Object.values(activity);
  const figures=latest?{exchanges:latest.measurements.textInputs,sentWords:latest.measurements.inputWords,
    replyWords:latest.measurements.textReplyWords}:contribution.conversations.totals;
  const profile=async()=>{
    await p.locator('.or-presented iframe').waitFor();
    const frame=p.frames().find(f=>f.parentFrame()===p.mainFrame());
    assert(frame&&frame.url().startsWith('about:srcdoc'));
    await frame.locator('#cr-chart button').first().waitFor();
    assert.equal(await frame.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    const area=await frame.locator('#contribution').innerText();
    for(const n of [figures.exchanges,figures.sentWords,figures.replyWords,contribution.cards.wikiCards,
      tree.totals.personal,contribution.ecosystem.nodes])assert(area.includes(n.toLocaleString('en-US')),String(n));
    return frame
  };
  await go('#origins','#panel .or-door');
  const frame=await profile();
  await observe('sheet');
  const directory=source.records['github-portfolio.json'];
  const expectedKeys=directory.projects.map(p=>p.projectKey);
  const matched=await frame.evaluate(()=>{
    const rows=CalderResume.readResource('profile://calder/project-directory').projects;
    return {all:rows.map(p=>p.projectKey),map:window.hapaAtlasProjects,mentions:CalderResume.readResource('profile://calder/project-mentions').map(p=>p.projectKey)}
  });
  assert.deepEqual(matched.all,expectedKeys);
  assert.deepEqual([...matched.mentions].sort(),[...expectedKeys].sort());
  const mapped=new Set([...edition.nodes,...edition.annotations].map(n=>n.id));
  const pointers=new Set(Object.entries(edition.origins.byStar).filter(([sid])=>mapped.has(sid)).flatMap(([,v])=>
      v.filter(x=>x.document==='github-portfolio.json').map(r=>r.pointer)));
  assert.deepEqual(matched.map,expectedKeys.filter((_,i)=>pointers.has('/projects/'+i)));
  const example='1305251138';
  const anchor='#record-'+example;
  const samples=source.records['profile.json'].practice.examples;
  const selected=samples.find(c=>String(c.repoId)===example&&c.date==='2026-05-26');
  assert.equal(samples.length,contribution.decisionTrail.length);
  assert.equal(await frame.locator('#reading-paths [data-book]').count(),samples.length);
  await frame.locator('#reading-paths button[data-book="'+selected.book.id+'"]').click();
  await frame.locator('#media-catalog-rows tr').first().waitFor();
  assert.equal(await frame.locator('#media-catalog-rows tr').count(),1);
  assert((await frame.locator('#media-catalog-rows').innerText()).includes(selected.book.title));
  await frame.locator('#media-catalog [data-to-step]').click();
  assert.equal(await frame.locator('#cr-trail .cr-left h3').textContent(),selected.title);
  await frame.locator('#cr-trail button[data-find-pattern]').click();
  await frame.locator('#skill-codex-grid .skill-line[open]').waitFor();
  assert.equal(await frame.locator('#skill-codex-filter').inputValue(),selected.pattern);
  await frame.fill('#cr-search',example);
  await frame.locator('#cr-grid-mode').click();
  assert.equal(await frame.locator('#portfolio .project-card:visible').count(),1);
  await frame.locator('#portfolio .project-card[data-repo-id="'+example+'"] a[href="'+anchor+'"]').click();
  await frame.locator(anchor+'[open]').waitFor();
  await frame.locator('#media-catalog').evaluate(el=>el.scrollIntoView());
  const total=edition.origins.counts.media.toLocaleString('en-US');
  await frame.locator('#media-catalog-summary').filter({hasText:total}).waitFor();
  await frame.locator('[data-atlas="repo"][data-repo="'+example+'"]').first().click();
  await p.waitForFunction(()=>location.hash==='#origins/project/second-brain-node'&&document.querySelector('.or-activity'));
  assert((await p.locator('.or-activity').first().innerText()).includes(activity['second-brain-node'].requests.toLocaleString('en-US')));
  await go('#origins/nodes','.or-activity a[href="#origins/nodes"]');
  await observe('node-list');
  for(const [trace,key] of [['input','asked'],['reply','replyOnly'],['source','noText']]){
    await p.selectOption('[data-or-filter=trace]',trace);
    const expected=latest?values.filter(x=>(x.requests?'asked':x.replies?'replyOnly':'noText')===key).length:contribution.ecosystem.nodeNames[key];
    assert((await p.locator('.or-activity-tally a[href$="trace='+trace+'"] strong').textContent()).includes(String(expected)));
    await p.locator('.or-status').filter({hasText:expected?'of '+expected+' nodes':'No matching records'}).waitFor();
  }
  await p.locator('.or-reset').click();
  await p.locator('#or-query').fill('second-brain-node');
  await p.locator('.or-entry[href="#origins/project/second-brain-node"]').waitFor();
  await go('#origins/guide','.or-tabs a[href="#origins/guide"]');
  assert.equal(await p.locator('.or-hero h1').innerText(),'Calder Wong');
  assert.equal(await p.locator('.or-reading section').count(),new Set(samples.map(x=>x.shelf)).size);
  assert.equal(await p.locator('.or-paths:not(.or-reading) section').count(),3);
  assert.equal(await p.locator('.or-reading li a').count(),samples.length);
  const dated='#origins/resume/practice-'+selected.date;
  await go(dated,'.or-reading a[href="'+dated+'"]');
  const datedPage=await profile();
  await datedPage.locator('#cr-trail .cr-left h3').filter({hasText:selected.title}).waitFor();
  await observe('decision');
  await go('#origins/guide','.or-tabs a[href="#origins/guide"]');
  await p.locator('[data-or-art]').click();
  assert(await p.locator('.or-dialog').isVisible());
  await p.keyboard.press('Escape');
  assert(!(await p.locator('.or-dialog').isVisible()));
  if(mode==='cover'){
    await p.setViewportSize({width:390,height:844});
    await observe('phone');return
  }
  await p.locator('#or-everywhere').fill('second brain');
  await p.keyboard.press('Enter');
  await p.locator('.or-browser').waitFor();
  assert.equal(await p.locator('#or-query').inputValue(),'second brain');
  result.crossSearch=await p.evaluate(async()=>{
    const r=await hapaOrigins.search('second brain',{limit:500});
    const layers=new Set(r.records.map(x=>x.document));
    return [r.total,...['ecosystem.json','hapa-primer','atlas-data','hapa-architecture-timeline.json'].map(k=>layers.has(k))]
  });
  assert(result.crossSearch[0]>4&&result.crossSearch.slice(1).every(Boolean));
  await go('#origins/work','.or-tabs a[href="#origins/work"]');
  assert.equal(await p.locator('.or-job').count(),source.records['index.html#calder-profile-data'].experience.length);
  await observe('career');
  await go('#origins/work/becu','.or-pick a[href="#origins/work/becu"]');
  const becu=await p.locator('.or-job').innerText();
  assert.match(becu,/Financial Data Exchange|FDX/i);
  assert.doesNotMatch(becu,/flagged for confirmation|before quot/i);
  assert(await p.locator('.or-job .or-cite').count());
  await go('#origins/builds/1','.or-job .or-bridge a[href="#origins/builds/1"]');
  await observe('build');
  await go('#origins/project/cardappprototype','.or-build .or-mini a[href="#origins/project/cardappprototype"]');
  await observe('project');
  await go('#origins/record/journal-cardapp-prototype.json','.or-event a[href="#origins/record/journal-cardapp-prototype.json"]');
  await observe('journal');
  assert.match(await p.locator('.or-reading').textContent(),/mock/i);
  assert.match(await p.locator('.or-reading').innerText(),/prototype/i);
  await go('#origins/record/case-studies%2Fcardapp-prototype%2Findex.html');
  await observe('case',false);
  assert.match(await p.locator('.or-transcript').innerText(),/should not be presented as employer work, a production financial service/i);
  await go('#origins/builds');
  assert.equal(await p.locator('.or-sequence a').count(),source.records['hapa-architecture-timeline.json'].entries.length);
  await go('#origins/builds/5','.or-sequence a[href="#origins/builds/5"]');
  await observe('catalog');
  await p.locator('.or-screen').first().click();
  await p.waitForFunction(()=>document.querySelector('dialog[open] video')?.readyState>1);
  await p.keyboard.press('Escape');
  await go('#origins/builds/14');
  const lineage=edition.origins.chapters[13].apps.map(i=>source.records['hapa-app-turn-skill-layer.json'].entries[i]);
  assert.equal(await p.locator('.or-linkage').count(),lineage.length);
  for(const [i,r] of lineage.entries()){
    const text=await p.locator('.or-linkage').nth(i).innerText();
    assert(text.includes(r.app)&&text.includes((latest?latest.projects[r.projectKey].inputs:r.requests).toLocaleString('en-US')+' request'))
  }
  await go('#origins/projects');
  await observe('projects');
  const status=total=>p.locator('.or-status').filter({hasText:'of '+total+' projects'}).waitFor();
  await status(expectedKeys.length);
  const accessCounts={...directory.coverage.byAccess};
  const self=directory.projects.find(x=>String(x.repoId)==='1477367327');
  const atlas=edition.inventory.find(x=>String(x.githubId)==='1477367327');
  if(self?.access==='private' && atlas?.visibility==='public'){
    accessCounts.private--;accessCounts.public++;
    await p.selectOption('[data-or-filter=access]','public');
    await p.fill('#or-query',self.name);
    const selector='.or-results a[href="#origins/project/'+atlas.id+'"]';
    await p.locator(selector).filter({hasText:'Public source'}).waitFor();
    await go('#origins/project/'+atlas.id,selector);
    await p.locator('.or-build a[href="'+atlas.repoLink+'"]').first().waitFor();
    await go('#origins/projects');
    await status(expectedKeys.length)
  }
  for (const [state,total] of Object.entries(accessCounts)){
    await p.selectOption('[data-or-filter=access]',state);
    await status(total)
  }
  await p.locator('.or-reset').click();
  await p.selectOption('[data-or-filter=group]','node');await status(edition.nodes.length);
  await p.locator('.or-reset').click();
  await p.fill('#or-query',"Papa's Island");
  await p.locator('a[href="#origins/project/papas-island-godot"]').waitFor();
  await p.locator('a[href="#origins/project/papas-island-progress-viewer"]').waitFor();
  await p.locator('a[href="#origins/project/role-island"]').waitFor();
  await p.locator('.hd-more summary').click();
  await go('#origins/resume/directory','a[href="#origins/resume/directory"]');
  const indexPage=await profile();
  await indexPage.locator('#cr-index a').first().waitFor();
  assert.equal(await indexPage.locator('#cr-index a').count(),expectedKeys.length);
  const routes=[];
  for(const [key,sid] of [['mana-arts','ref-531e9f82c48e2fc1'],['1473894319','flowcraft'],['foundation-deck','role-cards'],['game-convergence',null]]){
    const hash='#origins/resume/record-'+key;
    await go(hash,null,'.or-presented iframe');
    const card=await profile(), rec=card.locator('#record-'+key+'[open]');
    await rec.waitFor();
    const button=rec.locator('button[data-atlas="repo"]');
    assert.equal(await button.count(),sid?1:0);
    assert.equal(await rec.locator('a[href^="https://github.com/"]').count(),0);
    if(sid){
      await button.click();
      await p.waitForFunction(s=>location.hash==='#origins/project/'+s&&document.querySelector('.or-build'),sid);
      await p.locator('a[href="'+hash+'"]').first().waitFor();
      assert.equal(await p.locator('a[href="#origins/resume/record-null"]').count(),0)
    }
    routes.push(key);
  }
  result.projects={all:matched.all.length,map:matched.map.length,directoryOnly:edition.origins.directoryOnly.length,examples:routes};
  await go('#origins/projects');
  await p.fill('#or-query','verseus');
  await p.waitForFunction(()=>document.querySelector('.or-results').textContent.includes('Hapa Versus')&&document.querySelectorAll('.or-entry').length<5);
  await go('#origins/project/verseus-prototype','.or-results a[href="#origins/project/verseus-prototype"]');
  assert.match(await p.locator('.or-build').innerText(),/replay/i);
  await observe('versus');
  await go('#origins/skills');
  await observe('skills');
  if(latest){
    for(const role of ['q','r','d','']){
      await p.selectOption('[data-or-filter=role]',role);
      const total=Object.values(latest.skills).filter(r=>!role||r.roles[role]).length;
      await p.locator('.or-status').filter({hasText:'of '+total+' skills'}).waitFor()
    }
    const link=await p.locator('.or-results a').first().getAttribute('href');
    assert(/^#origins\/skills\/[a-z0-9-]+\.[a-z]+$/.test(link));
    await go(link,'.or-results a')
  }else{
  for(const [value,total] of [['',contribution.skills.personal],['multi',contribution.skills.crossConversation],['archive',contribution.skills.archive],['',contribution.skills.personal]]){
    await p.selectOption('[data-or-filter=scope]',value)
    await p.locator('.or-status').filter({hasText:'of '+total+' skill patterns'}).waitFor()
  }
  await go('#origins/skills/1','.or-results a');
  }
  await observe('pattern',false);
  await go('#origins/proof');
  await observe('proof');
  await p.locator('.or-dot').last().click();
  await p.waitForFunction(()=>location.hash.includes('&app=')&&document.activeElement.matches('.or-focus'));
  await observe('trail');
  assert.equal(await p.locator('.or-dot[aria-current]').textContent(),await p.locator('.or-dot').last().textContent());
  const chosen='Knowledge Graph Modeling',topic=edition.origins.topics.labels[chosen];
  await p.selectOption('select[data-or-move]',{label:chosen});
  await p.waitForFunction(()=>document.querySelector('.or-proof h2').textContent.includes(window.hapaOrigins.index().topics.labels['Knowledge Graph Modeling'].mediaCount.toLocaleString('en-US')));
  const graph=await p.evaluate(async key=>{const v=await hapaOrigins.topic(key);return [v.apps.length,v.media.length,v.skills.length]},chosen);
  assert.deepEqual(graph,[topic.apps.length,topic.mediaCount,topic.skills.length]);
  await go('#origins/learning?skill=Knowledge%20Graph%20Modeling','.or-proof a[href*="learning?skill"]');
  assert((await p.locator('.or-status').innerText()).includes(topic.mediaCount.toLocaleString('en-US')));
  await p.locator('.or-reset').click();
  assert((await p.locator('.or-status').innerText()).includes(edition.origins.counts.media.toLocaleString('en-US')));
  await p.locator('[data-or-page="2"]').click();
  await p.waitForFunction(()=>location.hash.includes('page=2'));
  await observe('learning');
  const last=source.records['public-media-catalog.json'].items.at(-1);
  await p.fill('#or-query',last.id);
  const lastLink='.or-results a[href$="'+(edition.origins.counts.media-1)+'"]';
  await p.locator(lastLink).first().click();
  await p.locator('.or-reading').waitFor();
  assert((await p.locator('.or-reading').innerText()).includes(last.id));
  await go('#origins/library');
  await p.fill('#or-query','wibble-no-such-record');
  await p.locator('.or-status').filter({hasText:/No matching/}).waitFor();
  await p.fill('#or-query','hapa-verseus-evidence');
  await p.locator('.or-results a[href*="claims.json"]').first().waitFor();
  await observe('search');
  await go('#origins/library?tab=documents');
  assert.equal(await p.locator('.or-books a').count(),Object.keys(source.records).length);
  await observe('sources');
  await go('#origins/library?tab=claims');
  assert.equal(await p.locator('.or-claim').count(),source.records['claims.json'].claims.length);
  assert.equal(await p.locator('.or-claim .or-warn').count(),0);
  assert.equal(await p.locator('.or-claim .or-cite').count(),source.records['claims.json'].claims.reduce((n,c)=>n+c.sources.length,0));
  await observe('claims');
  await go('#origins/agents');
  await observe('agents');
  const stats=await p.evaluate(async()=>{
    const complete=await hapaOrigins.context();
    const r=await hapaOrigins.star('verseus-prototype');
    const slice=await hapaOrigins.read('hapa-skill-codex.json','/skills/296');
    const roster=await hapaOrigins.files();
    return [complete.map.sky.nodes.length,complete.map.sky.edges.length,complete.map.contracts.length,complete.protocol.chapters.length,
      Object.keys(complete.work.records).length,complete.work.records['public-media-catalog.json'].items.length,
      r.records.length,!!r.readings['journal-hapa-verseus.json'],slice.label,roster.documents.length];
  });
  assert.deepEqual(stats,[edition.nodes.length,edition.edges.length,32,7,Object.keys(source.records).length,edition.origins.counts.media,edition.origins.byStar['verseus-prototype'].length,true,source.records['hapa-skill-codex.json'].skills[296].label,Object.keys(source.records).length]);
  result.agent=stats;
  if(mode==='check'){
    for(const kind of ['packet','full']){
      const promise=p.waitForEvent('download');
      await p.locator('[data-or-save="'+kind+'"]').click();
      const file=await promise,where=await file.path();
      assert(fs.statSync(where).size<21*1024**2);
      const size=fs.statSync(where).size.toLocaleString('en-US')+' bytes';
      assert((await p.locator('[data-or-save="'+kind+'"]').textContent()).includes(size));
      if(kind==='packet')assert.equal(hash(where),result.packet);
      else{
        const d=JSON.parse(fs.readFileSync(where));assert.deepEqual(d.map.sky,edition);assert.deepEqual(d.work,source);
        assert.deepEqual(d.protocol,JSON.parse(fs.readFileSync(path.join(__dirname,'journeys/primer.json'))));
      }
      await file.delete();
    }
    result.downloads=true
  }
  await go('#star/living-resume',null,'.starData .or-door');
  await observe('star');
  assert(await p.locator('.or-plate').count());
  await go('#origins','.starData .or-door');
  await go('#index',null,'.directory .or-door');
  await observe('directory',false);
  await p.fill('#query','Calder Wong');
  assert(await p.locator('#app a[href="#star/living-resume"]').count());
  for (const sel of ['.hd-fold','.h-routes']){
    const toggle=p.locator('.directory '+sel+':not([open])>summary');
    if(await toggle.isVisible())await toggle.click()
  }
  await go('#origins','.directory .or-door');
  await go('#protocol',null,'.pr-doc');
  assert.equal(await p.locator('.or-practice').count(),7);
  await go('#origins/builds/19','.or-practice a[href="#origins/builds/19"]');
  await observe('protocol',false);
  if(mode!=='readback'){
    for(const width of [375,820,1030]){
      await p.setViewportSize({width,height:828});
      for(const id of ['','/nodes','/proof','/work','/projects','/builds/5','/project/catalog-node','/skills','/learning','/library','/record/claims.json','/agents']){
        await go('#origins'+id);
        if(!id)await profile();
        const n=id.slice(1).replaceAll('/','-')||'sheet';
        await observe(n+width,width===375&&['sheet','proof','builds-5','learning'].includes(n))
      }
    }
  }
  result.agentTopic=graph;
  if(mode==='check'){
    // Start directly at a saved hash without interacting with the home page.
    await p.setViewportSize({width:1320,height:825});
    await go('#origins/project/second-brain-node');
    await p.reload({waitUntil:'domcontentloaded'});
    await p.locator('.or-event').first().waitFor();
    assert((await p.locator('.or-build h1').innerText()).includes('Second Brain'));
    const checked=await p.evaluate(async()=>{
      const index=hapaOrigins.index(),source=await hapaOrigins.files();
      const projects=source.activity?await hapaOrigins.read('Skill-Activity.json','/projects'):null;
      let citations=0;
      for(const [sid,rows] of Object.entries(index.byStar)){
        const record=await hapaOrigins.star(sid);
        if(record.star.id!==sid||record.records.length!==rows.length)throw Error('Wrong ID or sources');
        for(const r of rows){const value=await hapaOrigins.read(r.document,r.pointer);if(!value)throw Error('Unresolved evidence');citations++}
      }
      const measured=Object.entries(index.contributions.byStar);
      for (const [id,activity] of measured){
        const entry=await hapaOrigins.star(id);
        if(entry.star.layer!=='capability')throw Error('Unexpected activity owner '+id);
        if(projects){
          const ref=entry.records.find(r=>r.document==='hapa-app-turn-skill-layer.json');
          const project=projects[ref.record.projectKey],v=entry.activity;
          const brief=hapaOrigins.trail([id]).members[0].activity;
          if(v.edition!==source.activity.edition||v.requests!==project.inputs||v.replyOnly!==project.responseOnly||
            v.firstRequest!==project.first||v.lastRequest!==project.last||v.revision!==activity.revision||
            v.pointer!=='/projects/'+ref.record.projectKey||brief.document!=='Skill-Activity.json'||
            brief.pointer!==v.pointer||brief.requestsNamingProject!==v.requests||brief.replyOnly!==v.replyOnly)
              throw Error('Current activity drift in '+id);
        }else if(JSON.stringify(entry.activity)!==JSON.stringify(activity))throw Error('Activity drift in '+id)
      }
      return {citations,documents:source.documents.length,measured:measured.length};
    });
    result.links=checked;
    assert.equal(checked.measured,contribution.ecosystem.nodes);
    assert.equal(checked.citations,Object.values(edition.origins.byStar).flat().length)
  }
}
const clock=setTimeout(()=>{process.exitCode=1;browser?.close().catch(()=>{})},85000);
run().then(()=>{
  assert.deepEqual(result.overflow,[]);assert.deepEqual(result.errors,[]);assert.equal(result.html,hash(entry));
  result.ok=true;result.elapsed=Date.now()-start;
  if(proof)fs.writeFileSync(path.join(proof,mode+'.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify({...result,routes:result.routes.length}))
}).catch(e=>{console.error(String(e.stack).slice(0,670),result.routes.slice(-2),result.overflow.slice(0,10),result.errors.slice(0,4));process.exitCode=1}).finally(async()=>{clearTimeout(clock);await browser?.close()})
