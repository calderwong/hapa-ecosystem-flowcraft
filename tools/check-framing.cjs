// A rapid chapter change and a dial selection should leave both controls and results visible.
// One offline, headless Chromium tab. Optional output is limited to four small JPEGs.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const dir=path.resolve(process.argv[2]||'.','Hapa-Constellations');
const file=pathToFileURL(path.join(dir,'index.html')).href;
const out=process.argv[3]&&path.resolve(process.argv[3]);
const report={checked:[],errors:[],requests:0};
let browser,page,stage='',bytes=0;
const visual=async name=>{
  if(!out)return;
  const jpg=await page.screenshot({type:'jpeg',quality:86});
  bytes+=jpg.length;assert(bytes<=1.35*1024**2);
  fs.writeFileSync(path.join(out,'frame-'+name+'.jpg'),jpg,{mode:0o600})
};
async function test(){
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
    args:['--constellations-proof','--no-first-run','--mute-audio','--disable-gpu','--disable-background-networking',
      '--disable-sync','--disable-component-update','--renderer-process-limit=3','--disk-cache-size=1048576','--media-cache-size=1048576']});
  page=await browser.newPage({offline:true,reducedMotion:'no-preference',viewport:{width:1512,height:982}});
  page.setDefaultTimeout(4800);
  page.on('pageerror',e=>report.errors.push([stage,e.message.slice(0,150)]));
  page.on('request',r=>{if(/^https?:/.test(r.url()))report.requests++});
  const jump=async route=>page.evaluate(s=>{location.hash=s},route);
  stage='leave Card while moving';
  await page.goto(file+'#cards');
  await page.locator('.h-read-hand').click();
  await page.waitForTimeout(180);
  await jump('sky/brief?stars=avatar-builder,role-npc,harness,second-brain-node,dreamer');
  await page.waitForSelector('.hc-view');
  await page.waitForTimeout(715);
  report.top=await page.evaluate(()=>scrollY);
  await visual('map');
  assert.equal(report.top,0);
  const check=async (context,where)=>{
    await context.waitForFunction(()=>!document.querySelector('.he-entrance').getAnimations().length);
    const state=await context.evaluate(()=>{
      const pick=document.querySelector('.he-mark[aria-pressed=true]');
      const result=document.querySelector('.he-guide .or-screen,.he-profile .he-total,.he-profile p.he-history');
      const panel=document.querySelector('.he-panel');
      const visible=(el)=>{
        if(!el)return false;
        const r=el.getBoundingClientRect(),x=(r.left+r.right)/2;
        return r.top>=0&&r.bottom<=innerHeight&&[r.top+2,r.bottom-2].every(y=>el.contains(document.elementFromPoint(x,y)))
      };
      return {picked:pick.dataset.chakra,active:pick===document.activeElement,
        label:panel.querySelector('.he-brow').textContent.split('/')[0].trim(),
        choice:pick.getAttribute('aria-label').split(' · ')[0],fold:!!pick.closest('.he-fold'),
        target:pick.getBoundingClientRect().width,visible:[visible(pick),visible(result)],extra:document.documentElement.scrollWidth-innerWidth,
        positions:[pick,result].map(e=>e&&[e.getBoundingClientRect().top,e.getBoundingClientRect().bottom].map(Math.round)),
        height:innerHeight}
    });
    assert(state.active);
    assert.equal(state.label.toLowerCase(),state.choice.toLowerCase());
    assert.deepEqual(state.visible,[true,true],JSON.stringify(state));
    assert.equal(state.extra,0);
    assert(state.target>=42,JSON.stringify(state));
    report.checked.push(where+' '+state.picked+(state.fold?' compact':' dial'));
    return state
  };
  for(const [width,height] of [[390,844],[320,645],[768,940]]){
    await page.setViewportSize({width,height});
    for(const kind of ['guide','profile']){
      stage=kind+' '+width;
      const profile=kind==='profile';
      await jump(profile?'origins/resume/he-history':'guide/examples/6');
      await page.waitForSelector(profile?'.or-presented':'.he-guide');
      const context=profile?page.frames().at(-1):page;
      const control=context.locator('.he-mark[data-chakra="7"]');
      await control.waitFor();
      await control.click();
      await page.waitForTimeout(550);
      if(width===390)await visual(kind);
      const s=await check(context,stage);
      assert.equal(s.picked,'7');
      await page.keyboard.press('ArrowRight');
      const next=await check(context,stage);
      assert.equal(next.picked,'6');
      if(next.fold){
        await context.locator('.he-restore').click();
        assert.equal(await context.locator('.he-fold').count(),0);
        assert.equal(await context.evaluate(()=>document.activeElement?.dataset.chakra),'6')
      }
    }
  }
  await page.setViewportSize({width:1512,height:982});
  await page.emulateMedia({reducedMotion:'reduce'});
  await jump('cards');
  await page.locator('.h-read-hand').click();
  await page.waitForFunction(()=>document.querySelector('.h-cabinet')?.getBoundingClientRect().top>=0&&
    document.querySelector('.h-cabinet').getBoundingClientRect().top<200);
  await visual('cards');
  assert.equal(report.requests,0);assert.deepEqual(report.errors,[]);report.ok=true
}
const cap=setTimeout(()=>{process.exitCode=1;browser?.close().catch(()=>{})},56000);
test().catch(e=>{console.error(stage,e.stack?.slice(0,650));process.exitCode=1})
  .finally(async()=>{clearTimeout(cap);await browser?.close();console.log(JSON.stringify(report).slice(0,640))});
