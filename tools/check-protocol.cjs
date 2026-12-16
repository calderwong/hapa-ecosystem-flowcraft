// One offline Chromium session on the actual file entry. No service or account access.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const base=path.resolve(process.argv[2]||'.'),proof=process.argv[3]&&path.resolve(process.argv[3]);
const entry=path.join(base,'Hapa-Constellations/index.html'),url=pathToFileURL(entry).href;
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const source=JSON.parse(fs.readFileSync(path.join(__dirname,'journeys/primer.json')));
const result={html:hash(entry),errors:[],widths:[],reading:[],issues:[],mode:process.argv[4]||'check'};
const start=Date.now();
process.umask(0o077);
if(proof)fs.mkdirSync(proof,{recursive:true});
let browser;
async function run(){
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
    args:['--mute-audio','--disable-background-networking','--disable-component-update','--disable-sync',
      '--no-first-run','--disable-gpu','--disk-cache-size=1048576','--media-cache-size=1048576']});
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:900},reducedMotion:'no-preference'});
  p.setDefaultTimeout(5200);
  p.on('pageerror',e=>{result.errors.push(e.message);console.error(e.stack?.slice(0,400))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))result.errors.push('Unexpected network request')});
  let bytes=0;
  const snap=async name=>{
    if(!proof||result.mode==='readback')return;
    const buffer=await p.screenshot({type:'jpeg',quality:87});
    bytes+=buffer.length;assert(bytes<7*1024**2);
    fs.writeFileSync(path.join(proof,name+'.jpg'),buffer)
  };
  const settled=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const route=async(hash,sel)=>{
    if(sel)await p.locator(sel).first().click();else await p.evaluate(h=>location.hash=h,hash);
    await p.waitForFunction(h=>location.hash===h&&document.querySelector('.pr-doc')&&
      document.title===((h==='#protocol'?'Hapa Protocol':h==='#cards/words'?'Hapa Cards':h==='#protocol/sources'?'Sources and agent edition':
        window.hapaPrimer.read().chapters.find(c=>c.route===h).name)+' · Hapa'),hash);
    await settled()
  };
  const resize=async(width,height)=>{await p.setViewportSize({width,height});await settled()};
  const section=async (hash,pic)=>{
    await route(hash);
    const metrics=await p.evaluate(h=>{
      const box=s=>s.getBoundingClientRect(),bar=box(document.querySelector('.pr-track'));
      const root=document.querySelector('[data-pr-section="'+h+'"]');
      return [innerWidth,h,Math.round(box(root).top),Math.round(bar.bottom),
        Math.round(box(root).height),document.documentElement.scrollWidth-innerWidth,
        document.activeElement.nodeName,
        document.querySelector('.pr-track [aria-current]')?.hash];
    },hash);
    if(Math.abs(metrics[2]-metrics[3])>2||metrics[5]>0||metrics[6]!=='H2'||(hash!=='#protocol/sources'&&hash!==metrics[7]))result.issues.push(metrics);
    result.reading.push(metrics);
    if(hash!=='#protocol/sources'){
      const chapter=source.chapters.find(c=>c.route===hash);
      const reading=await p.evaluate(id=>{
        const entry=document.querySelector('#pr-'+id);
        const heading=entry.querySelector('.pr-principle');
        const why=heading.querySelector('.pr-reason');
        const lead=heading.querySelector('.pr-lead');
        const example=entry.querySelector('.pr-illustration,.pr-library');
        const displayed=el=>el.getClientRects().length&&getComputedStyle(el).visibility==='visible';
        return [lead.textContent,why.querySelector('p').textContent,
          Boolean(displayed(lead)&&displayed(why)&&displayed(example)),
          Math.round(heading.getBoundingClientRect().bottom-example.getBoundingClientRect().top),
          getComputedStyle(heading.querySelector('.pr-premise')).gridTemplateColumns,
          lead.getBoundingClientRect().bottom-why.getBoundingClientRect().top]
      },chapter.id);
      assert.equal(reading[0],chapter.lead);assert.equal(reading[1],chapter.why);
      assert(reading[2]&&reading[3]<=0,chapter.id+' example precedes explanation');
      if(!reading[4].includes(' '))assert(reading[5]<=1,chapter.id+' narrow reading order')
    }
    if(pic)await snap(pic)
  };
  const header=async width=>{
    await resize(width,Math.min(900,width+445));
    const m=await p.evaluate(()=>{
      const box=sel=>document.querySelector(sel).getBoundingClientRect();
      const all=[...document.querySelectorAll('header nav a,header nav #h-all-pages')];
      const row=all.filter(el=>el.getClientRects().length),last=row.at(-1);
      const pages=[...document.querySelectorAll('.h-find .h-index a')].map(el=>el.hash.split('/')[0]);
      const unreachable=all.some(link=>link.hash&&!row.includes(link)&&
        !(row.some(el=>el.id==='h-all-pages')&&pages.includes(link.hash.split('/')[0])));
      const a=box('header .brand'),b=box('header nav'),c=box('.j-head-tools'),d=box('header');
      const collide=(x,y)=>x.right>y.left+1&&x.bottom>y.top+1&&y.right>x.left+1&&y.bottom>x.top+1;
      const bad=!last||unreachable||row.some(r=>{
        const v=r.getBoundingClientRect();
        return r.scrollWidth>r.clientWidth+1||v.right>Math.min(b.right,innerWidth)+1||v.left<b.left-1||v.bottom>d.bottom+1
      });
      return [innerWidth,Math.round(d.height),document.documentElement.scrollWidth-innerWidth,
        collide(a,c)||collide(a,b)||collide(c,b),bad,Math.round(last.getBoundingClientRect().bottom-d.bottom)];
    });
    result.widths.push(m);if(m[2]>0||m[3]||m[4]||m[5]>1)result.issues.push(m);
  };
  await p.goto(url+'#sky',{waitUntil:'load'});
  await p.waitForSelector('.welcome .pr-doors');
  const navigation=await p.locator('header nav a').evaluateAll(links=>links.map(a=>a.hash.split('/')[0]));
  assert.deepEqual(navigation,['#sky','#protocol','#cards','#loop','#index','#origins','#map','#flow','#guide']);
  const entries=await p.locator('.welcome .ribbon a').evaluateAll(a=>a.map(e=>[e.hash,getStar(e.hash.slice(6))?.name,e.querySelector('strong').textContent]));
  assert.equal(entries.length,5);assert.equal(new Set(entries.map(e=>e[0])).size,5);
  for(const [href,tool,text] of entries)assert(tool&&tool===text,href);
  result.welcomeLinks=entries.map(e=>e[0]);
  await snap('home');
  await p.click('.welcome .ribbon a[href="#star/second-brain-node"]');
  await p.waitForSelector('.starData');
  assert.equal(await p.evaluate(()=>location.hash),'#star/second-brain-node');
  await p.keyboard.press('Escape');await p.waitForSelector('.welcome');
  await p.click('.welcome a.primary');
  await p.waitForFunction(()=>location.hash==='#index');
  await p.click('header nav a[href="#sky"]');await p.waitForSelector('.welcome');
  await route('#protocol','.welcome .pr-doors a[href="#protocol"]');
  const sample=await p.evaluate(()=>window.hapaPrimer.read());
  assert.deepEqual(sample,source);
  result.agentMatches=true;
  await snap('protocol');
  const content=await p.locator('.pr-doc').innerText();
  assert(!('westPier' in source));
  for(const c of source.chapters){
    assert.ok(content.includes(c.title),c.id+' missing heading');
    const copy=await p.locator('#pr-'+c.id).innerText();
    for(const str of [c.lead,c.why,c.how,...c.paragraphs,c.figure.text,...(c.stages||[]).map(s=>s[1])]){
      assert(copy.includes(str),'Missing text in '+c.id+' '+str.slice(0,33));
    }
    assert(copy.indexOf(c.lead)<copy.indexOf(c.why)&&copy.indexOf(c.why)<copy.indexOf(c.figure.text));
  }
  assert.equal(await p.locator('.pr-doc form,.pr-doc input,.pr-doc textarea').count(),0);
  for(const c of source.chapters){
    await section(c.route,c.id);
    if(c.id==='sharpening'){
      await p.waitForFunction(()=>document.querySelector('.pr-live .tinyFilm')?.motion?.playState==='running');
      await p.click('.pr-live');
      await p.waitForFunction(()=>document.querySelector('#bigClip')?.currentTime>.06);
      assert(await p.evaluate(()=>document.querySelector('#bigClip').loop));
      await p.keyboard.press('Escape');await p.waitForSelector('#bigClip',{state:'detached'})
    }
    if(c.id==='cards'||c.id==='nodes'){
      await p.evaluate(id=>{document.querySelector('#pr-'+id+' .pr-examples').scrollIntoView();window.scrollBy(0,-80)},c.id);
      await settled();await snap(c.id+'-examples')
    }
  }
  await section('#protocol/sources','source-notes');
  for(const width of [1536,1421,1350,1261,1181,1180,1070,1041,940,871,870,768,682,681,510,480,430,390,375,360,320]){
    await header(width)
  }
  // Closed responsive menus must still expose every destination on demand.
  await p.locator('#h-all-pages').click();
  const exposed=await p.locator('.h-find[open] .h-index a').evaluateAll(links=>
    links.filter(el=>el.getClientRects().length).map(el=>el.hash.split('/')[0]));
  assert(navigation.every(route=>exposed.includes(route)),'Missing route in compact menu');
  await p.keyboard.press('Escape');
  await resize(390,844);await route('#protocol');await snap('intro-phone');
  for(const c of source.chapters)await section(c.route,['cards','campfires','nodes','passes'].includes(c.id)?c.id+'-phone':null);
  await p.evaluate(()=>document.querySelector('.pr-card-head .pr-plate').scrollIntoView({block:'center'}));
  await settled();await snap('record-phone');
  result.bytes=bytes;

  if(result.mode!=='layout'){
    // Narrow reader navigation, actual file downloads and the three read surfaces.
    await p.evaluate(()=>scrollTo(0,document.querySelector('#pr-cards').offsetTop));await settled();
    await p.locator('.pr-toggle').click();assert(await p.locator('.pr-menu').isVisible());
    await p.keyboard.press('Escape');assert(!(await p.locator('.pr-menu').isVisible()));
    await p.locator('.pr-toggle').click();
    await route('#protocol/memory','.pr-menu a[href="#protocol/memory"]');
    await p.click('#pr-memory summary');
    await route('#protocol/sources','#pr-memory [data-ref="card-SHARPEN"]');
    assert(await p.locator('#pr-ref-card-SHARPEN').getAttribute('open')!==null);
    assert(await p.locator('#pr-ref-card-SHARPEN summary').evaluate(e=>e===document.activeElement));
    assert(await p.locator('#pr-ref-card-SHARPEN').evaluate(el=>el.getBoundingClientRect().top>=50));
    await snap('card-reference-phone');
    const readDownload=async sel=>{
      const [file]=await Promise.all([p.waitForEvent('download'),p.locator(sel).click()]);
      const parsed=JSON.parse(fs.readFileSync(await file.path(),'utf8'));await file.delete();
      return parsed
    };
    assert.deepEqual(await readDownload('.pr-download'),source);
    await resize(1366,820);await route('#protocol/nodes');
    const focusNetwork=async()=>{
      await p.evaluate(()=>document.querySelector('.pr-service').scrollIntoView({block:'center'}));
      await settled()
    };
    await focusNetwork();await snap('shared-memory');
    await p.click('#pr-nodes .pr-note summary');
    const part=await readDownload('#pr-nodes .pr-extract');
    assert.deepEqual(part,await p.evaluate(()=>hapaPrimer.read('nodes')));
    result.chapterHash={};
    for(const c of source.chapters){
      const edition=await p.evaluate(k=>window.hapaPrimer.read(k),c.id);
      assert.deepEqual(edition.chapters,[c]);
      assert.deepEqual(Object.keys(edition.sources),c.sources);
      assert.deepEqual(Object.keys(edition.protocolCards),c.cards);
      const keys=[...(c.figure.movies||[]),...(c.showcases||[]).map(row=>row[0])];
      assert.deepEqual(Object.keys(edition.footage),keys);
      result.chapterHash[c.id]=crypto.createHash('sha256').update(JSON.stringify(edition)).digest('hex')
    }
    assert(await p.evaluate(()=>{try{window.hapaPrimer.read('missing');return false}catch(e){return e.name==='RangeError'}}));
    assert.deepEqual(await p.evaluate(()=>{hapaPrimer.read().chapters[6].id='wrong';return hapaPrimer.read()}),source);
    result.chapterDownload=true;
    // Click an app link, use the atlas's existing return route, then visit the Card role.
    await p.click('.pr-sharing a[href="#star/overwind-node"]');await p.waitForSelector('.starData');
    assert.equal(await p.locator('.returnView').first().getAttribute('href'),'#protocol/nodes');
    await p.keyboard.press('Escape');await p.waitForSelector('.pr-doc');await settled();
    assert.equal(await p.evaluate(()=>location.hash),'#protocol/nodes');
    await route('#cards','.pr-menu a[href="#cards"]');
    await p.click('.pr-card-context a[href="#star/role-cards"]');await p.waitForSelector('.starData');
    assert.equal(await p.locator('.starData a[href="#cards"]').count()>0,true);
    await route('#cards','.starData a[href="#cards"]');
    await p.focus('.pr-record');await p.keyboard.press('Enter');
    await p.waitForSelector('#pr-ref-card-RECORD[open]');
    assert(await p.locator('#pr-ref-card-RECORD summary').evaluate(el=>el===document.activeElement));
    const record=await p.locator('#pr-ref-card-RECORD').innerText();
    for(const field of ['id','title','function','sha256','path'])assert(record.includes(source.protocolCards.RECORD[field]),field);
    await snap('record-source');
    await route('#cards/words');await settled();
    assert.equal(await p.evaluate(()=>document.activeElement.closest('section').id),'pr-cards');
    await route('#cards');
    await p.evaluate(()=>document.querySelector('.pr-features .pr-types').scrollIntoView({block:'center'}));
    await settled();await snap('cards-carry');
    const appKeys=await p.locator('.pr-doc [data-show]').evaluateAll(els=>els.map(e=>e.dataset.show));
    assert.deepEqual(new Set(appKeys),new Set(Object.keys(source.footage)));
    result.clips=[];
    for(const k of appKeys.filter(k=>k!=='closeup')){
      await p.click('.pr-doc [data-show="'+k+'"]');
      await p.waitForFunction(()=>document.querySelector('#bigClip')?.currentTime>.05);
      const played=await p.evaluate(()=>{const v=document.querySelector('#bigClip');return{muted:v.muted,loop:v.loop,width:v.videoWidth,title:document.querySelector('#filmTitle').textContent}});
      assert(played.width>0&&played.muted&&played.loop);
      assert.equal(played.title,source.footage[k].title);
      result.clips.push(k);
      await p.keyboard.press('Escape');await p.waitForSelector('#bigClip',{state:'detached'})
    }
    await route('#protocol');await route('#cards','header nav a[href="#cards"]');
    await route('#protocol/history','.pr-menu a[href="#protocol/history"]');
    await route('#protocol/sources','#pr-history [data-ref="journeyStart"]');
    assert(await p.locator('#pr-ref-journeyStart').getAttribute('open')!==null);
    for(const key of ['journeyStart','journeyContinuity']){
      const info=await p.locator('#pr-ref-'+key).textContent();
      assert(info.includes(source.sources[key].revision)&&info.includes(source.sources[key].sha256));
    }
    result.recordAndRevisions=true;
    await p.click('.pr-home');await p.waitForSelector('.welcome');
    assert.equal(await p.locator('.pr-doc').count(),0);
    await p.click('header nav a[href="#guide"]');await p.waitForSelector('.guide .pr-doors');
    await route('#protocol','.guide a[href="#protocol"]');
    await p.click('.pr-home');await p.waitForSelector('.welcome');
    await p.click('#quiet');
    await route('#cards','.welcome .pr-doors a[href="#cards"]');
    assert(await p.locator('.pr-still').count());
    // Direct entry, including browser settings without any click.
    await p.emulateMedia({reducedMotion:'reduce'});await p.reload({waitUntil:'load'});await settled();
    assert(await p.locator('.pr-still').count());
    assert.equal(await p.evaluate(()=>document.querySelector('.pr-doc').getAnimations({subtree:true}).filter(a=>a.playState==='running').length),0);
    await p.evaluate(()=>location.hash='#protocol/sharpening');await p.reload({waitUntil:'load'});await settled();
    assert(await p.evaluate(()=>document.querySelector('.pr-live .tinyFilm')?.motion?.playState!=='running'));
    await p.emulateMedia({reducedMotion:'no-preference'});await p.reload({waitUntil:'load'});await settled();
    await p.waitForFunction(()=>document.querySelector('.pr-live .tinyFilm')?.motion?.playState==='running');
    const routes=await p.evaluate(()=>[...new Set(Array.from(document.querySelectorAll('.pr-doc a[href^="#"]'),t=>t.hash))]);
    for(const route of routes){
      if(route.startsWith('#star/'))assert(await p.evaluate(id=>getStar(id)?.href==='#star/'+id,route.slice(6)),route);
      else if(route.startsWith('#origins/')){
        const expected=await p.evaluate(async()=>{
          const index=hapaOrigins.index(),records=await hapaOrigins.read('hapa-architecture-timeline.json','/entries');
          return Object.values(index.principles).flatMap(a=>a.steps.map(name=>{
            const step=records.find(r=>r.name===name);
            if(!step||index.chapters[step.order-1]?.name!==step.name)throw Error('Missing linked build');
            return '#origins/builds/'+step.order
          }))
        });
        assert(expected.includes(route),route)
      }
      else assert(['#protocol','#protocol/sources','#cards/words','#map/4','#sky','#loop/avatar/0',...source.chapters.map(c=>c.route)].includes(route),route)
    }
    result.links=routes.length;
    await resize(320,660);await route('#protocol/nodes');await focusNetwork();await snap('small-network');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    result.calm=true;result.buttons=true;
  }
  assert.deepEqual(result.errors,[]);assert.deepEqual(result.issues,[]);
  result.ok=true;
}
const bail=setTimeout(async()=>{await browser?.close().catch(()=>{});process.exit(1)},102000);
run().catch(e=>{console.error(e.stack?.slice(0,800));process.exitCode=1}).finally(async()=>{
  await browser?.close();clearTimeout(bail);
  result.durationMs=Date.now()-start;
  if(proof)fs.writeFileSync(path.join(proof,result.mode+'.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({ok:result.ok,issues:result.issues.slice(0,10),durationMs:result.durationMs,bytes:result.bytes,errors:result.errors}))
});
