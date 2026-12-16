// Offline browser acceptance against the generated app. One browser, one tab.
// Bounded export checks. Optional cards output goes to an existing folder, with no overwrite. No host UI, network or user data access.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const {readTree,compare,card}=require('./skill-tree.cjs');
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
  const checkTargets=async selector=>{
    const sizes=await inPage(selector).evaluateAll(rows=>rows.filter(n=>n.getClientRects().length)
      .map(n=>[n.className,n.offsetWidth,n.offsetHeight]));
    assert(sizes.length,'Expected controls for '+selector);
    assert.deepEqual(sizes.filter(([,w,h])=>w<38||h<38),[],'Small targets in '+selector);
  };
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
  const download=async (q,raw=false)=>{
    const [item]=await Promise.all([p.waitForEvent('download'),click(q)]);
    const stream=await item.createReadStream();
    const bytes=[];let n=0;
    for await(const part of stream){n+=part.length;assert(n<(raw?3145728:1048576));bytes.push(part)}
    return raw?Buffer.concat(bytes):Buffer.concat(bytes).toString('utf8')
  };
  await p.goto(root+'#origins',{waitUntil:'domcontentloaded',timeout:15000});
  await viewReady();
  const fromBrowser=await p.evaluate(()=>hapaOrigins.skillTree());
  assert.deepEqual(fromBrowser,tree);
  const scrub=inPage('.sk-range');
  const modal=inPage('.sk-catalog[open]'),query=modal.locator('.sk-input');
  if(process.argv[3]==='roles'){
    const read=async q=>Number((await inPage(q).first().textContent()).replaceAll(',',''));
    const {evidence,filterTree}=require('./skill-tree.cjs');
    const model=require('./journeys/talents.js');
    const expected=async options=>{
      const answer=evidence(tree,options);
      assert.deepEqual(await p.evaluate(q=>hapaOrigins.evidence(q),options),answer);
      return answer
    };
    stage='Human role is visible with the wheel and survives navigating into a subject';
    await p.setViewportSize({width:390,height:844});
    await route('#origins/tree?activity=research');await view('activity');
    const a=await expected({activity:'research',role:'d'});
    assert(await inPage('.sa-roles').evaluate(e=>e.getBoundingClientRect().bottom<innerHeight-50));
    assert.equal(await read('.he-gem b'),a.allInputs);
    await click('[data-role=d]');await waitHash('role=d');
    assert.equal(await read('.he-gem b'),a.selectedInputs);
    const s=a.subjects[0];await click('.sa-rank[data-topic="'+s.id.split('.')[0]+'"]');
    await waitHash(s.route);await view('skills');
    assert.equal(await read('.sk-stat b'),s.selectedInputs);
    assert.equal(await inPage('.sk-evidence .sa-token').first().inputValue(),evidence(tree,{skill:s.id,role:'d'}).turnFilter.token);
    done();
    stage='A zero keeps the same pair, with its requested inputs one click away';
    await route('#origins/tree?skill=identity.research&role=d');
    const identity=await expected({skill:'identity.research',role:'d'});
    assert.equal(await read('.sk-stat b'),identity.selectedInputs);
    await click('[data-role=q]');await waitHash('identity.research&role=q');
    assert.equal(await read('.sk-stat b'),identity.roles.q);
    done();
    stage='Same-input project, shareable skill, reload, saved JSON and Markdown agree';
    await p.setViewportSize({width:1440,height:900});
    const id='experience.decide';
    const decisions=await expected({role:'d',skill:id});
    await route(decisions.route);await view('skills');
    assert.equal(await read('.sk-stat b'),decisions.selectedInputs);
    assert.equal(await read('.sa-role[data-role=all] b'),decisions.allInputs);
    const item=decisions.projects[0];assert(item);
    await click('.sa-proof');await waitHash(item.route);await view('work');
    const project=await expected({role:'d',project:item.key});
    assert.equal(await inPage('.sk-learn').count(),project.links.length);
    await click('[data-role=all]');
    assert.equal(await inPage('.sk-learn').count(),evidence(tree,{project:item.key}).links.length);
    await route(decisions.route);await click('.sk-equip');await tab('loadout');await view('loadout');
    const doc=compare(filterTree(tree,'d'),[id]);
    await waitHash('role=d');await waitHash('set='+id);
    assert.equal(await read('.sk-outcome b'),doc.coverage.all);
    assert.deepEqual(await p.evaluate(id=>hapaOrigins.loadout([id],'d'),id),doc);
    assert.deepEqual(JSON.parse(await download('.sk-combo .sk-ctas button:nth-child(2)')),doc);
    const md=await download('.sk-combo .sk-ctas button:first-child');
    assert(md.includes('Demonstrated')&&md.includes(doc.route)&&md.includes(item.name));
    await p.reload({waitUntil:'domcontentloaded',timeout:15000});await view('loadout');
    assert.equal(await read('.sk-outcome b'),doc.coverage.all);
    await click('.sc-open');await inPage('.sc-stage[open]').waitFor();
    assert.deepEqual(JSON.parse(await download('.sc-buttons .sk-text')),model.card(doc));
    done();
    assert.deepEqual(report.errors,[]);assert.equal(report.requests,0);report.ok=true;return;
  }
  if(process.argv[3]==='activity'){
    const a=tree.activity;assert(a,'Install the current count edition');
    const read=async q=>Number((await inPage(q).first().textContent()).replaceAll(',',''));
    const m=a.measurements;
    stage='One denominator in the header, first-party skill API and calendar';
    assert.equal(await read('.cr-totals button strong'),m.textInputs);
    assert.equal(await read('.cr-totals [data-measure=sentWords] strong'),m.inputWords);
    assert.equal(await read('.cr-totals [data-measure=replyWords] strong'),m.textReplyWords);
    assert.equal(await read('.cr-track [data-insight=skills] strong'),tree.totals.personal);
    assert.deepEqual(await p.evaluate(()=>hapaOrigins.activity('research')),
      require('./journeys/talents.js').activity(tree,'research'));
    const activityPath='Skill-Activity.json';
    assert.deepEqual(await p.evaluate(k=>hapaOrigins.read(k,'/actions/research'),activityPath),a.actions.research);
    const searchResult=await p.evaluate(()=>hapaOrigins.search('Skill-Activity.json Research',{limit:500}));
    assert(searchResult.records.some(r=>r.document===activityPath&&r.route==='#origins/tree?activity=research'));
    const trial=tree.work.find(x=>x.star&&x.requests&&x.leading?.length);
    const reference=await p.evaluate(id=>hapaOrigins.star(id),trial.star);
    assert.equal(reference.activity.pointer,'/projects/'+trial.key);
    assert.equal(reference.activity.requests,trial.requests);
    await click('.cr-totals button');
    await inPage('#cr-year').waitFor();
    const totals=await inPage('#cr-by-year').innerText();
    assert(totals.includes(m.textInputs.toLocaleString('en-US')));
    const year=Object.keys(a.years).filter(k=>k!=='undated').at(-1);
    await inPage('#cr-year').selectOption(year);
    assert((await inPage('#cr-by-year').innerText()).includes(a.years[year].inputs.toLocaleString('en-US')));
    done();
    stage='Jump from a specific subject to the full activity and filter by role';
    const x=tree.skills.find(x=>x.id==='identity.research'&&x.inputs)||tree.skills.find(x=>x.action==='research'&&x.inputs);
    assert(x);
    await route(x.inspect);await view('skills');
    const selection=async(parent,action,opts)=>{
      const expected=require('./journeys/talents.js').turnFilter(tree,action,opts);
      assert.deepEqual(await p.evaluate(([k,v])=>hapaOrigins.turnFilter(k,v),[action,opts]),expected);
      const box=inPage(parent+' .sa-token').first();
      assert.equal(await box.inputValue(),expected.token);
      assert.equal(expected.token.split(':').length,8)
    };
    await selection('.sk-evidence','research',{subject:x.subject});
    await click('.sk-evidence .sa-recover summary');await click('.sk-evidence .sa-token');
    assert(await inPage('.sk-evidence .sa-token').first().evaluate(el=>el.selectionStart===0&&el.selectionEnd===el.value.length));
    const link=inPage('.sa-expand');
    assert((await link.textContent()).includes(a.actions.research.inputs.toLocaleString('en-US')));
    await link.click();await view('activity');await waitHash('activity=research');
    assert.equal(await read('.sa-role[data-role=all] b'),a.actions.research.inputs);
    assert.equal(await inPage('[data-activity]').count(),12);
    await checkTargets('.sa-role');
    stage='Distinguish same-input overlap, monthly share and later actions';
    const cross=require('./journeys/talents.js').activityPair(tree,'research','build');
    assert.deepEqual(await p.evaluate(()=>hapaOrigins.compareActivities('research','build')),cross);
    assert.equal(await read('.sa-meet strong'),cross.sameInput);
    await selection('.sa-subjects','research',{});
    if(cross.sameInput)await selection('.sa-joint','research',{also:'build'});
    await inPage('.sa-other').selectOption('explain');
    assert.equal(await read('.sa-meet strong'),a.actions.research.also.explain||0);
    if(cross.mentions){
      await click('.sa-sources summary');
      assert.equal(await read('tr[data-source=inputs] td:nth-child(3)'),cross.mentions.find(s=>s.key==='inputs').left);
      assert.equal(await inPage('.sa-table tbody tr').count(),cross.mentions.length+cross.channels.length)
    }
    await inPage('.sa-scale').selectOption('inputs');
    await inPage('.sa-range').press('Home');
    assert.match(await inPage('.sa-range').getAttribute('aria-valuetext'),/Research.*Explain/);
    assert.equal(await inPage('.sa-range').inputValue(),'0');
    await inPage('.sa-range').press('End');
    assert.equal(await inPage('.sa-range').inputValue(),String(cross.months.length-1));
    if(a.actions.research.followedBy){
      stage='Compare downstream activity and scoped source counts';
      for(const next of ['build','review','generate']){
        await inPage('.sa-destination').selectOption(next);
        assert.equal(await read('.sa-fraction strong'),a.actions.research.followedBy.all.activities[next]?.inputs||0);
        if(a.actions.research.followedBy.all.activities[next]?.inputs)await selection('.sa-trace','research',{then:next});
      }
    }
    await click('[data-activity=review]');await click('[data-role=d]');
    await waitHash('activity=review&role=d');
    if(a.actions.review.followedBy?.d.withNext){
      await inPage('.sa-destination').selectOption('build');
      assert.equal(await read('.sa-fraction strong'),a.actions.review.followedBy.d.activities.build?.inputs||0);
    }
    const selected=a.actions.review;
    assert.equal(await read('.he-gem b'),selected.roles.d);
    assert.equal(await inPage('.sa-rank').count(),tree.skills.filter(x=>x.action==='review'&&x.evidence?.roles.d>0).length);
    const area=tree.areas.find(g=>selected.areas[g.name].roles.d>0);
    assert(area);
    await click('[data-chakra="'+area.id+'"]');
    await waitHash('area='+area.name);
    assert.equal(await read('.he-gem b'),selected.areas[area.name].roles.d);
    await selection('.sa-subjects','review',{role:'d',area:area.name});
    const target=await inPage('.sa-rank').first().getAttribute('data-topic');
    await click('.sa-rank');await view('skills');await waitHash('skill='+target+'.review');
    done();
    stage='The record and its index use the same action, subject and count';
    await click('.sk-ctas .sk-text:has-text("Skill record")');await waitHash('skills/'+target+'.review');
    await p.locator('.or-build').waitFor();
    assert((await p.locator('.or-build').first().innerText()).includes(a.skills[target+'.review'].inputs.toLocaleString('en-US')+' human input'));
    await p.locator('.or-crumb a:has-text("Skill index")').first().click();
    await p.locator('[data-or-filter=action]').selectOption('research');
    await p.locator('[data-or-filter=role]').selectOption('q');
    assert(await p.locator('.or-results a').count());
    done();
    for(const width of [390,805,1190]){
      stage='Activity and subject at '+width+' px';
      await p.setViewportSize({width,height:825});
      await route('#origins/tree?activity=research&role=q');await view('activity');
      assert.equal(await read('.he-gem b'),a.actions.research.roles.q);
      const fits=async()=>assert(await inPage('#sk-stage').evaluate(e=>document.documentElement.scrollWidth<=innerWidth+1));
      await fits();
      await checkTargets('.sa-role,.sa-rank,.sa-actions .sk-action');
      await tab('skills');await view('skills');await fits();
      done()
    }
    report.ok=true;return
  }
  // The archived profile has short, curated project lists. Exercise the
  // complete human-input edition against its own links and denominators.
  if(tree.activity){
    const mode=process.argv[3],scope=m=>!mode||mode===m||mode==='compact';
    const w=tree.work.find(x=>x.key==='1305251097');
    const ids=['code.build','code.research','identity.review'],doc=compare(tree,ids);
    assert(w&&ids.every(id=>w.leading.some(hit=>hit.id===id)));
    assert(!mode||['finder','equip','paths','cards','compact'].includes(mode));
    if(scope('finder')){
      stage='All project skills across search pages, exact counts and focus return';
      const global=inPage('#global-search'),jump=inPage('#search-jump .sk-open-search');
      await global.fill(w.name);await jump.waitFor();
      assert.equal(await jump.textContent(),w.leading.length+' skills in the tree ↗');
      await jump.press('Enter');await modal.waitFor();
      const seen=new Map(),pages=Math.ceil(w.leading.length/20);
      for(let i=0;i<pages;i++){
        if(i)await modal.locator('.sk-summary button').last().click();
        for(const [id,text] of await modal.locator('[data-item]').evaluateAll(rows=>rows.map(row=>
          [row.dataset.item,row.querySelector('.sk-via')?.textContent]))){
          assert(!seen.has(id));seen.set(id,text)
        }
      }
      assert.equal(seen.size,w.leading.length);
      for(const hit of w.leading)assert.equal(seen.get(hit.id),w.name+' · '+hit.requests+' of '+w.requests+' requests');
      await query.press('Escape');await modal.waitFor({state:'hidden'});
      assert.equal(await jump.evaluate(b=>b===b.ownerDocument.activeElement),true);
      await global.fill('unknown-no-match-999889');assert.equal(await jump.count(),0);
      await global.press('Escape');done()
    }
    if(scope('paths')){
      stage='Dense project graph, every alternative, offscreen selection and demo playback';
      const via='#origins/tree?skill='+ids[0]+'&via='+w.key+'&pair=';
      await route(via+ids[2]);
      const graph=inPage('.sp-paths[open]'),pick=graph.locator('#sp-other');
      await graph.waitFor();
      assert.equal(await pick.inputValue(),ids[2]);
      const available=w.leading.filter(h=>h.id!==ids[0]).map(h=>h.id);
      assert.deepEqual(new Set(await pick.locator('option').evaluateAll(opts=>opts.map(o=>o.value))),new Set(available));
      assert.equal(await graph.locator('[data-link]').count(),4);
      assert.equal(await graph.locator('.sp-wires path.sp-flow').count(),2);
      assert(await graph.locator('.sp-tarot').evaluate(e=>e.getBoundingClientRect().bottom<innerHeight));
      const last=available.at(-1);
      await pick.selectOption(last);await waitHash(via+last);
      assert.equal(await graph.locator('.sp-current').getAttribute('data-link'),last);
      await pick.selectOption(ids[1]);await waitHash(via+ids[1]);
      assert.match(await graph.locator('.sp-pair b').innerText(),/build.*research/i);
      assert.equal(parseInt(await graph.locator('.sp-pair span').textContent()),compare(tree,ids.slice(0,2)).coverage.all);
      await click('.sp-tarot');
      await p.waitForFunction(()=>{const v=document.querySelector('.cinema[open] #bigClip');
        return v?.loop&&v.currentTime>0&&v.muted&&!v.paused&&v.videoWidth>0});
      await p.keyboard.press('Escape');await p.waitForSelector('.cinema[open]',{state:'hidden'});
      await graph.waitFor();await waitHash(via+ids[1]);
      await click('.sp-next');assert.notEqual(await graph.locator('#sp-work').inputValue(),w.key);
      await click('.sp-back');await waitHash(via+ids[1]);
      for(const width of [1024,768,390,320]){
        await p.setViewportSize({width,height:761});
        assert(await graph.evaluate(d=>d.scrollWidth-d.clientWidth<2));
        await checkTargets('.sp-paths[open] :is(select,button)')
      }
      await click('.sp-tools .sk-primary');await waitHash('set='+ids.slice(0,2).join(','));
      await p.setViewportSize({width:1470,height:960});done()
    }
    if(scope('equip')){
      stage='Equip a new third skill and download the live intersection';
      await route('#origins/tree?set='+ids.slice(0,2).join(',')+'&view=loadout');
      await click('.sk-edit .sk-slot:nth-child(3) button');
      await query.fill('review avatar identity');
      const choice=modal.locator('[data-item="identity.review"]');
      assert.equal(await choice.getAttribute('data-fit'),String(doc.coverage.all));
      await choice.click();await waitHash('set='+ids.join(','));
      assert.deepEqual(await p.evaluate(ids=>hapaOrigins.loadout(ids),ids),doc);
      assert.deepEqual(JSON.parse(await download('.sk-combo .sk-ctas button:nth-child(2)')),doc);
      assert((await download('.sk-combo .sk-ctas button:first-child')).includes(w.name));
      assert.equal(await inPage('.sk-outcome b').textContent(),String(doc.coverage.all));
      assert.equal(await inPage('.sk-edit .sk-remove').count(),3);done()
    }
    if(scope('cards')){
      stage='Exact counts, front and back pixels and JSON on the current edition';
      if(!scope('equip'))await route(doc.route);
      const dialog=inPage('.sc-stage[open]'),choice=inPage('#sc-project'),turn=inPage('.sc-turn');
      await click('.sc-open');await dialog.waitFor();
      const keys=doc.matches.filter(m=>m.all).map(m=>m.key);
      assert.deepEqual(await choice.locator('option').evaluateAll(opts=>opts.map(o=>o.value)),keys);
      await choice.selectOption(w.key);await waitHash('card='+w.key);
      const face=card(doc,w.key);
      assert.deepEqual(await p.evaluate(([ids,k])=>hapaOrigins.characterCard(ids,k),[ids,w.key]),face);
      const saved=[];
      for(const back of [false,true]){
        if(back){await turn.press('Enter');await waitHash('face=work')}
        assert.equal(new URL(p.url()).hash,back?face.reverse:face.route);
        assert.deepEqual(JSON.parse(await download('.sc-buttons .sk-text')),face);
        const png=await download('.sc-buttons .sk-primary',true);
        assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[960,1440]);
        const surface=back?inPage('.sc-reverse'):inPage('.sc-canvas:not([hidden])');
        assert(png.equals(Buffer.from(await surface.evaluate(c=>c.toDataURL('image/png').split(',')[1]),'base64')));
        saved.push(png)
      }
      assert(!saved[0].equals(saved[1]));
      assert.deepEqual(await dialog.locator('.sc-entry small').allInnerTexts(),ids.map(id=>
        w.leading.find(h=>h.id===id).requests+' requests here'));
      await p.reload({waitUntil:'domcontentloaded',timeout:12000});await inPage('.sc-flipped .sc-reverse').waitFor();
      await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});done()
    }
    report.ok=true;return
  }
  if(process.argv[3]==='finder'){
    const global=inPage('#global-search'),results=inPage('#search-jump'),treeLink=results.locator('.sk-open-search');
    stage='Enter the exact project from the original search and preserve its history';
    const name='Hapa Avatar Builder';
    const ids=tree.work.find(w=>w.key==='1305251097').leading.map(h=>h.id);
    await global.fill(name);
    await treeLink.waitFor();
    assert((await results.locator('a[href="#builds"]').count())>0);
    assert.equal(await treeLink.textContent(),ids.length+' skills in the tree ↗');
    const contrast=await global.evaluate(input=>{
      const linear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
      const light=rgb=>rgb.reduce((l,c,i)=>l+linear(c/255)*[.2126,.7152,.0722][i],0);
      const actual=getComputedStyle(input).color.match(/[\d.]+/g).slice(0,3).map(Number);
      return (light(actual)+.05)/(light([9,18,34])+.05)
    });
    assert(contrast>=7,'Search text on the reader header needs a light foreground');
    await treeLink.press('Enter');
    assert.equal(await query.inputValue(),name);
    assert.deepEqual(new Set(await modal.locator('[data-item]').evaluateAll(rows=>rows.map(r=>r.dataset.item))),new Set(ids));
    for(const hit of tree.work.find(w=>w.key==='1305251097').leading)
      assert.equal(await modal.locator('[data-item="'+hit.id+'"] .sk-via').textContent(),name+' · '+hit.requests+' of 164 requests');
    await query.press('Escape');
    await modal.waitFor({state:'hidden'});
    assert.equal(await global.inputValue(),name);
    assert.equal(await results.locator('.sk-open-search:focus').count(),1);
    await treeLink.click();
    await modal.locator('[data-item="experience.build"]').click();
    await waitHash('skill=experience.build');
    assert.equal(await global.inputValue(),'');
    assert(await results.isHidden());
    assert(!new URL(p.url()).hash.includes('Avatar'));
    done();
    stage='Follow a skill and preserve the previous loadout';
    await click('.sk-equip');
    await global.fill('responsive build');
    await treeLink.click();
    await modal.locator('[data-item="layout.build"]').click();
    await waitHash('skill=layout.build');
    await waitHash('set=experience.build');
    await global.fill('no-such-record-99991');
    assert.equal(await treeLink.count(),0);
    assert((await results.textContent()).includes('No matching'));
    await global.press('Escape');
    assert(await results.isHidden());
    done();
    stage='Search while reading on a phone and switch to the project itself';
    await p.setViewportSize({width:320,height:700});
    await global.evaluate(n=>n.ownerDocument.defaultView.scrollBy({top:820,behavior:'instant'}));
    await global.fill(name);
    await treeLink.waitFor();
    assert.equal(await global.getAttribute('placeholder'),'Search');
    assert((await global.getAttribute('aria-label')).includes('skills'));
    await checkTargets('#search-jump :is(a,button),.topbar .icon-btn');
    assert.equal(await inPage('#print-top').getAttribute('aria-label'),'Print');
    const size=await results.evaluate(el=>{
      const bar=document.querySelector('.topbar').getBoundingClientRect(),b=el.getBoundingClientRect();
      return [document.documentElement.scrollWidth-innerWidth,b.top-bar.bottom,b.bottom-innerHeight]
    });
    assert(size[0]<=1&&Math.abs(size[1])<=1&&size[2]<0,JSON.stringify(size));
    await treeLink.click();
    await modal.locator('select[aria-label="Browse"]').selectOption('work');
    await modal.locator('[data-item="1305251097"]').click();
    await view('work');
    assert.equal(await inPage('#he-select').inputValue(),'avatar-builder');
    await waitHash('set=experience.build');
    assert(await results.isHidden());
    done();
    report.ok=true;return
  }
  if(process.argv[3]==='equip'){
    stage='Find every linked skill by the exact project name and preview shared projects';
    const one=compare(tree,['experience.build']),pair=compare(tree,['experience.build','layout.build']);
    await route(one.route);await click('.sk-edit .sk-slot:nth-child(2) button');
    await query.fill('Hapa Avatar Builder');
    const rows=modal.locator('.sk-list-row');
    const listed=tree.work.find(w=>w.key==='1305251097').leading.map(h=>h.id).filter(id=>id!=='experience.build');
    assert.deepEqual(new Set(await rows.evaluateAll(all=>all.map(r=>r.dataset.item))),new Set(listed));
    assert.equal(await modal.locator('[data-item="layout.build"]').getAttribute('data-fit'),String(pair.coverage.all));
    assert.equal(await modal.locator('.sk-via').count(),listed.length);
    await query.fill('');
    await modal.locator('[aria-label="Filter by evidence"]').selectOption('together');
    assert((await modal.locator('.sk-summary').innerText()).startsWith(one.companions.length+' skill'));
    const expected=new Map(one.companions.map(p=>[p.id,p.projects.length]));
    const hits=await rows.evaluateAll(all=>all.map(r=>[r.dataset.item,Number(r.dataset.fit)]));
    assert(hits.every(([id,n],i)=>expected.get(id)===n&&(!i||n<=hits[i-1][1])));
    await query.fill('responsive');await query.press('Enter');await waitHash('set=experience.build,layout.build');
    assert.equal(await inPage('.sk-outcome b').textContent(),String(pair.coverage.all));
    done();
    stage='The third slot previews all three skills and keeps unrelated choices available';
    await click('.sk-edit .sk-slot:nth-child(3) button');
    assert.equal(await modal.locator('[data-item="runtime.build"]').getAttribute('data-fit'),'4');
    await query.fill('games simulation');
    assert.equal(await modal.locator('[data-item="games.build"]').getAttribute('data-fit'),'0');
    await p.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
    assert.equal(await inPage('.sk-edit .sk-remove').count(),2);
    done();
    stage='Recover a combination by changing one skill, then follow the exact returned project';
    const original=compare(tree,['games.build','graphs.build']);
    await route(original.route);
    await click('.sk-outcome button');
    const expectedCount=original.swaps.length;
    assert.equal(await inPage('.sk-revise').count(),expectedCount);
    const packet=JSON.parse(await download('.sk-combo .sk-ctas button:nth-child(2)'));
    assert.deepEqual(packet,original);
    const md=await download('.sk-combo .sk-ctas button:first-child');
    for(const option of packet.swaps)assert(md.includes(option.inspect));
    const change=packet.swaps.find(x=>x.add==='browser.build');
    await click('.sk-revise[data-add="browser.build"]');await waitHash(change.inspect.slice(1));
    const next=compare(tree,change.ids);
    assert.equal(await inPage('.sk-outcome b').textContent(),String(change.projects.length));
    assert.equal(await inPage('.sk-evidence .sk-card').first().getAttribute('data-project-key'),next.matches[0].key);
    assert.equal(await inPage('.sk-revise').count(),0);
    done();
    stage='Review additions and swaps at 320 px';
    await p.setViewportSize({width:320,height:700});
    await route(original.route);await click('.sk-outcome button');
    const fits=e=>e.scrollWidth<=e.clientWidth+2&&document.documentElement.scrollWidth<=innerWidth+1;
    assert(await inPage('.sk-swaps').evaluate(fits));
    await click('.sk-revise');
    await click('.sk-edit .sk-slot:nth-child(3) button');
    assert(await modal.evaluate(fits));
    await query.fill('Hapa Avatar Builder');
    assert(await modal.evaluate(fits));
    await modal.locator('.sk-dhead button').click();
    done();report.ok=true;return
  }
  if(process.argv[3]==='cards'){
    const ids=['experience.build','layout.build','runtime.build'];
    const doc=compare(tree,ids),dialog=inPage('.sc-stage[open]');
    const canvas=inPage('.sc-canvas:not([hidden])'),choice=inPage('#sc-project');
    const turn=inPage('.sc-turn');
    const read=async (key,back=false)=>{
      await waitHash('card='+key);await canvas.waitFor();
      const json=await download('.sc-buttons .sk-text');
      const packet=JSON.parse(json),expected=card(doc,key);
      assert.deepEqual(packet,expected);
      assert.equal(new URL(p.url()).hash,back?packet.reverse:packet.route);
      assert.deepEqual(await p.evaluate(({ids,key})=>hapaOrigins.characterCard(ids,key),{ids,key}),expected);
      const png=await download('.sc-buttons .sk-primary',true);
      assert.equal(png.subarray(1,4).toString(),'PNG');
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[960,1440]);
      assert.equal(await turn.getAttribute('data-side'),back?'work':'portrait');
      const surface=back?inPage('.sc-reverse'):canvas;
      const visible=await surface.evaluate(c=>c.toDataURL('image/png').split(',')[1]);
      assert(png.equals(Buffer.from(visible,'base64')),'The saved pixels must match the displayed card');
      return {png,json}
    };
    stage='Export a three-skill card and compare screen, PNG, JSON, offline and browser data';
    await route(doc.route);
    await click('.sc-open');await dialog.waitFor();
    assert.equal(await dialog.locator('.sc-entry').count(),3);
    assert.deepEqual(await choice.locator('option').evaluateAll(opts=>opts.map(o=>o.value)),doc.matches.filter(w=>w.all).map(w=>w.key));
    const avatar=await read('1305251097');
    done();
    stage='Flip to exact project requests, reopen that face and save its own pixels';
    await turn.focus();await turn.press('Enter');
    await waitHash('card=1305251097&face=work');
    const back=await read('1305251097',true);
    assert(!back.png.equals(avatar.png));assert.equal(back.json,avatar.json);
    assert((await dialog.locator('.sc-distribution').innerText()).includes('164 requests'));
    assert.deepEqual(await dialog.locator('.sc-entry small').allInnerTexts(),['48 requests here','50 requests here','38 requests here']);
    await p.reload({waitUntil:'domcontentloaded',timeout:12000});
    await inPage('.sc-flipped .sc-reverse').waitFor();await waitHash('face=work');
    assert((await dialog.locator('.sc-decision').innerText()).includes('Keep a character recognizable'));
    await click('.sc-decision');await inPage('#practice .sk-reveal[data-pattern="layout.build"]').waitFor();
    await click('#practice .sk-reveal[data-pattern="layout.build"]');
    await waitHash('skill=layout.build');await tab('loadout');await waitHash(doc.route);
    assert.equal(await inPage('.sk-edit .sk-remove').count(),3);
    await click('.sc-open');await canvas.waitFor();
    if(process.argv[4]){
      const out=path.resolve(process.argv[4]);
      for(const [suffix,content] of [['-Front.png',avatar.png],['-Work.png',back.png],['.json',avatar.json]]){
        require('node:fs').writeFileSync(path.join(out,'Calder-Avatar-Interface'+suffix),content,{flag:'wx',mode:0o600})
      }
    }
    done();
    stage='Change the featured project, reopen its permalink and return to the equipped portrait';
    await choice.selectOption('fleet-compiler');
    const fleet=await read('fleet-compiler');
    assert(!fleet.png.equals(avatar.png));
    await p.reload({waitUntil:'domcontentloaded',timeout:12000});await canvas.waitFor();
    assert.equal(await choice.inputValue(),'fleet-compiler');
    await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
    await p.waitForURL(u=>!u.hash.includes('card='));
    await click('#rail-nav a[href="#character-sheet-top"]');
    await inPage('.sc-set:not([hidden])').waitFor();
    assert.equal(await inPage('.sk-lights .sc-live').count(),3);
    await click('.sc-set .sc-profile');await canvas.waitFor();
    await click('.sc-entry');await waitHash('skill=experience.build');
    await dialog.waitFor({state:'hidden'});
    done();
    stage='Keep a non-matching project off the card';
    await route(doc.route+'&card=papas-island');
    await inPage('.sk-invalid').waitFor();
    assert.equal(await dialog.count(),0);
    done();
    stage='An unmatched combination has a card with no fabricated project';
    const none=card(compare(tree,['games.build','graphs.build']),'none');
    await route(none.route);await canvas.waitFor();
    assert.equal(await dialog.locator('.sc-choice:not([hidden])').count(),0);
    await turn.click();await waitHash('card=none&face=work');
    assert.equal(await dialog.locator('.sc-decision').count(),0);
    assert((await dialog.locator('.sc-entry small').allInnerTexts()).every(t=>t.startsWith('First seen ')));
    assert.deepEqual(JSON.parse(await download('.sc-buttons .sk-text')),none);
    done();
    stage='Card controls on touch widths, changing a project and exiting by keyboard';
    await route(card(doc,'1305251097').route);await canvas.waitFor();
    for(const width of [1024,768,390,320]){
      await p.setViewportSize({width,height:width>390?818:722});
      await choice.selectOption(width>390?'fleet-compiler':'1305251097');await canvas.waitFor();
      await turn.click();
      await dialog.locator('.sc-turn[data-side="'+([1024,390].includes(width)?'work':'portrait')+'"]').waitFor();
      const dims=await dialog.evaluate(d=>[d.scrollWidth-d.clientWidth,document.documentElement.scrollWidth-innerWidth,
        [...d.querySelectorAll('button')].filter(b=>b.scrollWidth>b.clientWidth+2).map(b=>b.className),
        d.querySelector('canvas').clientWidth]);
      assert(dims[0]<2&&dims[1]<2&&!dims[2].length&&dims[3]>199,JSON.stringify({width,dims}))
    }
    await click('.sc-header .sk-text');await dialog.waitFor({state:'hidden'});
    await inPage('.sc-open:focus').waitFor();
    done();
    report.ok=true;return
  }
  if(process.argv[3]==='paths'){
    stage='Open a skill path from the skill and inspect real branches';
    await route('#origins/tree?skill=experience.build');
    const graph=inPage('.sp-paths[open]');
    const trigger=inPage('.sk-caption .sk-trace');
    await trigger.click();await graph.waitFor();
    const pick=inPage('#sp-work'),start=inPage('#sp-root');
    const initial='skill=experience.build&via=1305251097&pair=layout.build';
    await waitHash(initial);
    assert.equal(await pick.inputValue(),'1305251097');
    const rootIds=await start.locator('option').evaluateAll(rows=>rows.map(o=>o.value));
    assert.deepEqual(new Set(rootIds),new Set(tree.work.filter(w=>w.leading?.length>1).flatMap(w=>w.leading.map(l=>l.id))));
    const w=tree.work.find(w=>w.key==='1305251097');
    assert.deepEqual(await pick.locator('option').evaluateAll(rows=>rows.map(o=>o.value)),compare(tree,['experience.build']).matches.map(m=>m.key));
    assert.deepEqual(await graph.locator('[data-link]').evaluateAll(rows=>rows.map(r=>[r.dataset.link,r.querySelector('small').textContent])),
      w.leading.filter(h=>h.id!=='experience.build').map(h=>[h.id,h.requests+' requests']));
    assert.equal(await graph.locator('.sp-wires path.sp-flow').count(),2);
    assert.equal(await graph.locator('.sp-pair span').textContent(),'23 projects list both skills');
    assert.equal(await graph.locator('.sp-tarot img').evaluate(async img=>{await img.decode();return img.naturalWidth>0}),true);
    assert((await graph.locator('.sp-decision').textContent()).includes('Keep a character recognizable'));
    await checkTargets('.sp-paths[open] :is(select,button)');
    done();
    stage='Card film playback and return to the exact skill path';
    await click('.sp-tarot');
    await p.waitForFunction(()=>{
      const v=document.querySelector('.cinema[open] #bigClip');
      return v?.currentTime>0&&v.loop&&v.muted&&v.videoWidth>0&&!v.paused
    });
    assert.equal(await p.locator('.cinema select').inputValue(),'stage');
    await p.keyboard.press('Escape');await p.waitForSelector('.cinema[open]',{state:'hidden'});
    await graph.waitFor();await waitHash(initial);
    assert.equal(await pick.inputValue(),'1305251097');
    done();
    stage='Follow a second skill across projects and retrace a step';
    await click('.sp-next');assert.notEqual(await pick.inputValue(),w.key);
    await click('.sp-back');await waitHash(initial);
    await click('[data-link="runtime.build"]');
    await waitHash('via=1305251097&pair=runtime.build');
    await click('.sp-follow');
    assert.equal(await start.inputValue(),'runtime.build');
    assert.notEqual(await pick.inputValue(),'1305251097');
    await click('.sp-back');
    await waitHash('skill=experience.build&via=1305251097&pair=runtime.build');
    await p.reload({waitUntil:'domcontentloaded',timeout:12000});await graph.waitFor();
    assert.equal(await graph.locator('.sp-current').getAttribute('data-link'),'runtime.build');
    assert.equal(await graph.locator('.sp-decision').count(),0);
    await click('.sp-summary .sk-primary');await view('loadout');
    await waitHash('set=experience.build,runtime.build');
    assert(!new URL(p.url()).hash.includes('via='));
    assert.equal(await inPage('.sk-outcome b').textContent(),String(compare(tree,['runtime.build','experience.build']).coverage.all));
    done();
    stage='Project entry and decision follow-through';
    await route('#origins/tree?node=avatar-builder');
    await click('.he-links .sk-trace');await graph.waitFor();
    assert.equal(await start.inputValue(),'layout.build');
    await click('[data-link="experience.build"]');
    await click('.sp-decision');
    await inPage('#practice .sk-reveal[data-pattern="layout.build"]').waitFor();
    await click('#practice .sk-reveal');
    await waitHash('skill=layout.build');
    done();
    stage='Unrelated link stays closed';
    await route('#origins/tree?skill=experience.build&via=1305251097&pair=lore.build');
    await inPage('.sk-invalid').waitFor();
    assert.equal(await graph.count(),0);
    done();
    stage='Project without a map star and mobile links';
    await route('#origins/tree?project=papas-island');
    await click('.sk-ctas .sk-trace');
    await graph.waitFor();
    assert.equal(await graph.locator('.sp-tarot img').count(),0);
    assert.equal(await pick.inputValue(),'papas-island');
    for(const width of [1024,768,390,320]){
      await p.setViewportSize({width,height:width>390?818:722});
      const read=await graph.evaluate(d=>[d.scrollWidth-d.clientWidth,d.getBoundingClientRect().width-innerWidth,
        [...d.querySelectorAll('button')].filter(b=>b.scrollWidth>b.clientWidth+2).map(x=>x.className)]);
      assert(read[0]<2&&read[1]<1&&!read[2].length,JSON.stringify([width,read]));
      await checkTargets('.sp-paths[open] :is(select,button)');
      await graph.locator('[data-link]').nth(width%3).click()
    }
    await click('.sp-tarot');await graph.waitFor({state:'hidden'});
    assert.equal(await inPage('.sk-record-title').textContent(),'Papa’s Island');
    done();
    report.ok=true;return
  }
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
  await click('.sk-when span');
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
  stage='Character portrait, tied leaders and recorded dates';
  await route('#origins/resume/character-sheet-top');
  const facets=inPage('#character-sheet-top .sk-facet'),flip=inPage('.sk-turn');
  await flip.waitFor();
  await checkTargets('#character-sheet-top :is(.sk-turn,.sk-filter,.sk-jump-skill)');
  const orientation=async()=>inPage('.sk-face').evaluate(e=>['.sk-obverse','.sk-reverse'].map(q=>{
    const side=e.querySelector(q);
    return [new DOMMatrix(getComputedStyle(side).transform).m11>.99,side.querySelector('img').naturalWidth>0]
  }));
  await flip.click();
  assert.equal(await flip.getAttribute('aria-pressed'),'true');
  assert.deepEqual(await orientation(),[[false,true],[true,true]]);
  await click('.sk-turn-area');
  assert.deepEqual(await orientation(),[[true,true],[false,true]]);
  for(const measure of ['conversations','projects','first']){
    await inPage('#character-sheet-top .sk-filter').selectOption(measure);
    const actual=await facets.evaluateAll(rows=>rows.map(r=>[...r.querySelectorAll('.sk-jump-skill')].map(b=>[b.firstChild.textContent,b.querySelector('b').textContent])));
    const expected=tree.areas.map(a=>{
      const leader=a.featured[measure];
      return (leader?.tied||[]).map(id=>{
        const v=leader.value;
        const expected=measure==='first'?new Date(v+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}):
          v.toLocaleString('en-US')+' '+(v===1?measure.slice(0,-1):measure);
        return [tree.skills.find(x=>x.id===id).name,expected]
      })
    });
    assert.deepEqual(actual,expected)
  }
  await facets.last().locator('.sk-jump-skill').first().click();
  await waitHash('skill='+tree.areas.at(-1).featured.first.id);
  const active=inPage('.sk-action[aria-pressed=true]');
  assert(await active.evaluate(e=>e.getBoundingClientRect().top>0&&e.getBoundingClientRect().bottom<innerHeight&&e.matches(':focus')));
  done();
  stage='Original project history from the broader portfolio';
  await route('#origins/tree?project=papas-island');
  await click('.sk-evidence>.sk-text');
  const original=inPage('#record-papas-island[open]');
  await original.waitFor();
  await original.locator('summary').first().evaluate(e=>new Promise((resolve,reject)=>{
    const start=performance.now();
    const step=()=>{
      const r=e.getBoundingClientRect();
      if(r.top>=0&&r.top<innerHeight)return resolve(true);
      if(performance.now()-start>1500)return reject(Error('Original project did not enter view'));
      requestAnimationFrame(step)
    };
    step()
  }));
  done();
  stage='Invalid and partial combinations';
  await route('#origins/tree?month=2030-98&area=Invalid');
  await view('growth');
  assert.equal(await inPage('.sk-invalid').count(),1);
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
    await checkTargets('#sk-stage :is(button.sk-text,button.sk-tab,button.sk-action)');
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
    await checkTargets('.sk-matrix[open] button.sk-point');
    await inPage('[data-point="games.build"]').click();
    await waitHash('skill=games.build');
    await tab('growth');
    await scrub.press('Home');
    await checkTargets('#sk-stage .sk-years button');
    await click('.sk-stat-row');
    assert(await inPage('.sk-history-list').evaluate(e=>document.documentElement.scrollWidth<=innerWidth+1));
    await tab('loadout');
    assert(await inPage('.sk-combo').evaluate(e=>document.documentElement.scrollWidth<=innerWidth+1));
    done()
  }
  report.ok=true
}
const cap=setTimeout(()=>{process.exitCode=1;browser?.close().catch(()=>{})},115000);
check().catch(e=>{process.exitCode=1;console.error(stage,e.message.slice(0,470),e.stack?.split('\n').find(v=>v.includes('check-skill-sheet.cjs'))||'')})
  .finally(async()=>{clearTimeout(cap);await browser?.close();console.log(JSON.stringify(report))});
