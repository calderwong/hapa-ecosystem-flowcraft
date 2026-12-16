// One offline page and its own sandbox. No microphone, device audio or network.
// The Playwright-owned browser closes on completion or at the time limit.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const root=path.resolve(process.argv[2]||'.'),site=path.join(root,'Hapa-Constellations'),
  file=pathToFileURL(path.join(site,'index.html')).href,
  sky=JSON.parse(fs.readFileSync(path.join(site,'ecosystem.json')));
const report={errors:[],external:[],overflow:[],actions:[]};
let browser,where='';
process.umask(0o077);
// Tap the UI gain only, inside the headless test. Record levels, never audio.
function meter(){
  const connect=AudioNode.prototype.connect;
  window.levels=[];
  AudioNode.prototype.connect=function(dest,...args){
    if(this instanceof GainNode&&this.context.destination===dest&&!window.readMeter){
      const tap=window.readMeter=this.context.createScriptProcessor(1024,2,1);
      tap.onaudioprocess=ev=>{
        const a=ev.inputBuffer.getChannelData(0);let peak=0;
        for(let i=0;i<a.length;i++)peak=Math.max(peak,Math.abs(a[i]));
        if(window.levels.length<2000)window.levels.push([performance.now(),peak])
      };
      connect.call(this,tap);connect.call(tap,dest)
    }
    return connect.call(this,dest,...args)
  }
}
async function check(){
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
    args:['--constellations-proof','--no-first-run','--mute-audio','--disable-gpu','--disable-background-networking',
      '--disable-sync','--disable-component-update','--renderer-process-limit=3','--disk-cache-size=1048576','--media-cache-size=1048576']});
  const p=await browser.newPage({offline:true,reducedMotion:'no-preference',viewport:{width:1440,height:900}});
  p.setDefaultTimeout(4100);
  p.on('pageerror',e=>report.errors.push([where,e.message.slice(0,240)]));
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.external.push(where)});
  await p.addInitScript(meter);
  const mark=x=>{where=x;report.actions.push(x)};
  const go=async(hash,selector)=>{
    await p.evaluate(h=>{location.hash=h},hash);
    await p.waitForFunction(v=>location.hash===v,hash);
    await p.waitForSelector(selector,{state:'attached'});
  };
  const eq=async(key,attr,expected)=>assert.equal(await p.locator(key).getAttribute(attr),expected,key+' '+attr);
  const click=key=>p.locator(key).first().click();
  const find=()=>p.locator('.h-find');
  const width=async(target,key)=>{
    const amount=await target.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    if(amount>1)report.overflow.push([key,amount])
  };
  mark('lookup');
  await p.goto(file+'#sky',{waitUntil:'domcontentloaded',timeout:12000});
  await p.waitForSelector('.orrery .h-ring');
  if(process.argv[3]!=='layout'){
    await p.keyboard.press('/');
    assert(await find().isVisible());
    await p.keyboard.type('avatar builder');
    await p.keyboard.press('Enter');
    await p.waitForSelector('.h-pin[data-key="avatar-builder"]');
    assert.equal(await find().isVisible(),false);
    await click('[data-save-star]');
    await click('.h-pin a');
    await p.waitForSelector('.h-gather');
    assert.equal(await p.locator('.h-gather li').count(),1);
    mark('brief');
    const sample=['second-brain-node','avatar-builder','role-cards'];
    const sizes=await p.evaluate(ids=>{
      const api=window.hapaOrigins;
      const star=api.trail(ids);
      star.members[0].name='Changed';
      if(api.trail(ids).members[0].name==='Changed')throw Error('State leaked');
      const data=JSON.parse(document.getElementById('atlas-data').textContent).sky;
      for(const bad of [null,{},[null],[],new Array(2),['__proto__'],['constructor'],[ids[0],ids[0]],
          [data.inventory[0].id],data.nodes.slice(0,8).map(n=>n.id)]){
        let threw=false;try{api.trail(bad)}catch{threw=true}
        if(!threw)throw Error('Accepted invalid selection')
      }
      let max=0;
      for(const n of [...data.nodes,...data.annotations]){
        const x=api.trail([n.id]);
        const a=x.members[0], [,type,i]=a.source.pointer.split('/');
        if(data[type][i].id!==n.id||a.chakra!==data.centers.find(c=>c.id===n.center).name||
           a.layer!==n.layer||a.route!==n.href||x.principles.length!==7||x.edition.resumeSHA256!==data.origins.digest||
           a.demo.recordings.some(d=>data.clips[d.id]?.digest!==d.sha256||!d.classification))throw Error('Incorrect trail '+n.id);
        max=Math.max(max,new TextEncoder().encode(JSON.stringify(x)).length)
      }
      return {maxSingle:max,cards:api.cardExamples().cards.length}
    },sample);
    assert.equal(sizes.cards,4);report.sizes=sizes;
    // One fixed, read-only Python child, no shell. Independently assemble the
    // same documents through the CLI reader, including groups of seven.
    const corpus=JSON.parse(require('node:child_process').execFileSync('python3',
      ['-I','-B',path.join(__dirname,'test_illuminated.py'),'--contracts'],
      {maxBuffer:4*1024*1024,timeout:12000,encoding:'utf-8'}));
    const diff=await p.evaluate(rows=>{
      const compare=(a,b,key)=>{
        if(a===b)return '';
        if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return key;
        for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
          const d=compare(a[k],b[k],key+'/'+k);if(d)return d
        }
        return ''
      };
      for(const row of rows){
        const key=row.members.map(m=>m.id);
        const answer=hapaOrigins.trail(key);
        const problem=compare(row,answer,key.join(','));
        if(problem)return problem
      }
      return ''
    },corpus);
    assert.equal(diff,'','Browser/CLI mismatch '+diff);
    report.contracts=corpus.length;
    await click('[data-path="0"]');
    const expected=await p.evaluate(()=>window.hapaOrigins.trail([...document.querySelectorAll('.h-gather li a')].map(a=>a.hash.split('/')[1])));
    const ids=expected.members.map(n=>n.id);
    assert.deepEqual(ids,sky.readingPaths[0].slice(1).map(r=>r[0]));
    assert.equal(expected.route,new URL(p.url()).hash);
    assert.deepEqual(expected.connections,sky.edges.filter(e=>ids.includes(e.source)&&ids.includes(e.target)));
    const download=p.waitForEvent('download');await click('[data-pack]');
    const artifact=await download;
    assert.equal(artifact.suggestedFilename(),'Hapa-reading-brief.json');
    const buffer=fs.readFileSync(await artifact.path());await artifact.delete();
    assert.deepEqual(JSON.parse(buffer),expected);
    assert.equal(await p.locator('.h-send span').innerText(),'JSON · '+buffer.length.toLocaleString('en-US')+' bytes');
    report.bytes=buffer.length;
    await click('[data-read-pack]');
    assert.deepEqual(JSON.parse(await p.locator('.h-payload pre').innerText()),expected);
    await click('[data-empty]');
    for(const row of sky.nodes.slice(0,7))await p.selectOption('#h-choose',row.id);
    assert(await p.locator('#h-choose').isDisabled());
    await click('[data-unpin]');
    assert.equal(await p.locator('.h-gather li').count(),6);
    await go('#origins/agents?stars=____invalid','.h-status:not(:empty)');
    assert.equal(await p.locator('.h-gather li').count(),6);
    await go('#origins/agents?stars=role-cards','.h-gather [data-unpin="role-cards"]');
    assert.equal(await p.locator('.h-gather li').count(),1);
    mark('directory');
    await go('#index','.h-chakras');
    for(const c of sky.centers){
      await click('.h-chakras [data-pick="'+c.id+'"]');
      await eq('.h-chakras [data-pick="'+c.id+'"]','aria-pressed','true');
      assert.equal(await p.locator('#resultList article').count(),sky.nodes.filter(n=>n.center===c.id).length)
    }
    mark('contributions');
    await go('#origins/nodes','.h-origins');
    assert.equal(await p.locator('.h-stitches i').count(),sky.nodes.length);
    for(const c of sky.centers){
      await click('[data-or-band="'+c.id+'"]');
      await eq('[data-or-band="'+c.id+'"]','aria-pressed','true');
      assert.equal(new URLSearchParams(p.url().split('?')[1]).get('area'),String(c.id));
      const got=await p.locator('.or-results a.or-entry').evaluateAll(links=>links.map(a=>a.hash.split('/').at(-1)));
      assert(got.length&&got.every(id=>sky.nodes.some(n=>n.id===id&&n.center===c.id)))
    }
    mark('cards and sound');
    await p.mouse.move(5,5);await p.waitForTimeout(360);
    await p.evaluate(()=>window.levels=[]);
    await click('header nav a[href="#cards"]');
    await p.waitForSelector('.h-read-hand');
    await p.waitForTimeout(670);
    const tail=await p.evaluate(()=>{
      const first=levels.find(r=>r[1]>.0003);
      return first?Math.max(0,...levels.filter(r=>r[0]>first[0]+90).map(r=>r[1])):0
    });
    report.chime=tail;assert(tail>.0001&&tail<1,'Lost navigation cue');
    await click('.h-read-hand');
    await p.waitForTimeout(580);
    for(let i=1;i<=3;i++){
      await click('[data-plate="'+i+'"]');
      await eq('[data-plate="'+i+'"]','aria-pressed','true');
      const expected=await p.evaluate(i=>window.hapaOrigins.cardExamples().cards[i].purpose,i);
      assert.equal(await p.locator('#h-caption h3').innerText(),expected);
    }
    await click('#j-cues');await eq('#j-cues','aria-pressed','false');
    await p.waitForTimeout(460);await p.evaluate(()=>window.levels=[]);
    await click('[data-plate="0"]');await p.waitForTimeout(350);
    assert((await p.evaluate(()=>Math.max(0,...levels.map(r=>r[1]))))<.0001,'Muted selection made a sound');
  }
  mark('motion');
  await click('#atlas-motion');
  await eq('#atlas-motion','aria-pressed','false');
  await go('#sound/0','#motion');await eq('#motion','aria-pressed','false');
  await click('#motion');await eq('#atlas-motion','aria-pressed','true');
  await go('#sky','.orrery');
  await click('#atlas-motion');await eq('#atlas-motion','aria-pressed','false');
  assert.equal(await p.locator('#quiet').innerText(),'Motion off');
  await click('.skyHeart[href="#cluster/7"]');
  await p.waitForSelector('[data-j="motion"]');
  await eq('[data-j="motion"]','aria-pressed','false');
  await go('#flow/7/2','svg.diagram .h-etch');
  assert(await p.locator('svg .h-tracer').count()>0);
  // A straight SVG path can have a zero-height bounding box even when drawn.
  const wire=()=>p.locator('svg .h-tracer').evaluateAll(paths=>paths.every(x=>
    getComputedStyle(x).display!=='none'&&x.getTotalLength()>0&&x.getAnimations().some(a=>a.playState==='running')));
  assert.equal(await wire(),false);
  await click('#atlas-motion');
  await eq('#atlas-motion','aria-pressed','true');
  assert.equal(await wire(),true);
  await go('#io/recall','.exchange a svg');
  assert(await p.locator('.h-paths a[href^="#trace/"]').count()>0);
  await click('.h-paths a[href^="#trace/"]');
  await p.waitForSelector('.exchangeRow[aria-current=step] .h-trace-light',{state:'attached'});
  mark('embedded profile');
  await go('#origins','.or-presented iframe');
  const profile=p.frames().at(-1);
  await profile.waitForSelector('.cr-head .h-ring');
  await profile.locator('.cr-portrait').focus();
  await p.keyboard.press('/');
  await p.waitForSelector('.h-find[open]');
  await p.keyboard.press('Escape');
  assert.equal(await find().isVisible(),false);
  await click('#atlas-motion');
  await profile.waitForSelector('html[data-still]');
  for(const w of [320,375,390,640,700,768,820,920,1024,1170,1280,1440]){
    await p.setViewportSize({width:w,height:830});await p.waitForTimeout(80);
    await width(profile,'profile '+w);await width(p,'host '+w)
  }
  mark('phone layout');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.setViewportSize({width:320,height:720});
  for(const [route,key] of [['sky','.orrery'],['index','.h-chakras'],['map/7','.art'],['flow/13/0','.flowTools'],
      ['io/recall','.exchange'],['trace/0/0','.seqgrid'],['loop/avatar/0','#ride'],['cards','.h-hand'],
      ['origins/nodes','.h-braid'],['origins/agents?stars=avatar-builder,second-brain-node','.h-gather'],
      ['origins/project/avatar-builder','.h-sigil'],['guide','.guide']]){
    await go('#'+route,key);await p.waitForTimeout(60);await width(p,route)
  }
  await p.keyboard.press('/');
  await p.waitForSelector('.h-find[open]');
  await p.keyboard.type('no result @./');
  assert((await p.locator('.h-found').innerText()).includes('No matching'));
  await p.keyboard.press('Escape');
  assert.deepEqual(report.overflow,[]);
  assert.deepEqual(report.errors,[]);
  assert.deepEqual(report.external,[]);
  report.ok=true
}
const guard=setTimeout(()=>{process.exitCode=1;browser?.close().catch(()=>{})},95000);
check().catch(e=>{
  console.error(where,e.message.slice(0,330),String(e.stack).split('\n').filter(v=>v.includes('check-illuminated.cjs')).join(' ').slice(0,230));process.exitCode=1
}).finally(async()=>{clearTimeout(guard);await browser?.close();console.log(JSON.stringify(report).slice(0,1300))});
