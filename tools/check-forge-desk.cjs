#!/usr/bin/env node
// Consent to --measure is explicit. The default checks the offline boundary
// and cannot start inference. A headless browser is always used here.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D=require('./forge-desk.cjs'),{parseArgs}=require('node:util');
async function check(){
  const {values:v}=parseArgs({options:{profile:{type:'string'},measure:{type:'boolean'},preview:{type:'string'}}});
  const cfg=D.config(v.profile),session=await D.open({profile:v.profile});
  const errors=[],p=session.page;
  p.setDefaultTimeout(9000);
  const first=s=>p.locator(s).first(),hit=k=>first('[data-fg="'+k+'"]').click();
  const run=first('[data-private-run]'),press=async()=>run.press('Enter');
  const wait=async selector=>{
    await p.waitForFunction(s=>document.querySelector(s)||document.querySelector('[data-private-run]:enabled')
      &&document.querySelector('.dg-state')?.textContent,selector,{timeout:405000});
    if(!await p.locator(selector).count())throw Error('No model result. '+await first('.dg-state').textContent())
  };
  p.on('pageerror',e=>errors.push(e.name));
  try{
    assert.equal(await p.evaluate(()=>navigator.onLine),false);
    assert.deepEqual(await p.evaluate(()=>_forgeControl('wrong','run',{})),{error:'private'});
    assert.equal(await p.evaluate(()=>typeof forgeOperator.start),'function');
    await first('#qa-task').fill('Which Hapa tool preserves a memory and its source? Give one concrete next step.');
    await first('#qa-budget').selectOption('4096');
    await hit('qa-send');await run.waitFor();
    await run.evaluate(b=>b.click());
    assert.equal(session.state().left,8);
    assert.equal(await p.evaluate(()=>window.open('about:blank')),null);
    assert.equal(await p.evaluate(()=>window.forgeOperator.start(null,'ask',{},'answer').then(x=>x.error)),'gesture');
    assert(await p.evaluate(()=>[...document.querySelectorAll('.dg-host button')].filter(x=>x.clientWidth)
      .every(x=>x.getBoundingClientRect().right<innerWidth)));
    if(v.preview){
      const jpg=await p.screenshot({type:'jpeg',quality:77});
      assert(jpg.length<=500*1024);
      fs.writeFileSync(v.preview,jpg,{flag:'wx',mode:0o600})
    }
    if(v.measure){
      await press();await wait('.qa-answer');
      const note=await first('.qa-page .ar-heading').innerText();
      assert.match(note,/This computer/i);assert.equal(await p.locator('.qa-answer').count(),1);
      await hit('qa-skip');await first('.qa-cost').waitFor();
      await hit('qa-copy');await hit('qa-send');await press();await wait('.qa-answer');
      assert.match(await first('.qa-page .ar-heading').innerText(),/1 reused/i);
      await hit('qa-skip');await first('.qa-cost').waitFor();
      await first('a[href="#forge/trials"]').click();
      await hit('local-run');await run.waitFor();
      await first('.dg-host select').selectOption('tools');await press();await wait('#rc-result-title');
      assert.match(await first('.rc-result .ar-heading').innerText(),/This computer/i);
      assert.equal(session.state().left,5);
      await hit('local-run');await press();await first('[data-private-stop]').click();
      await first('.dg-state').filter({hasText:/Stopped\./}).waitFor();
      assert(!session.state().active);
      assert(fs.readdirSync(cfg.dir).every(n=>!(fs.statSync(path.join(cfg.dir,n)).mode&0o077)));
      console.log(JSON.stringify({question:true,shared:/1 reused/i.test(note),replay:true,trial:true,stopped:true}))
    }
    assert.deepEqual(errors,[]);
    assert.equal(p.context().pages().length,1)
  }finally{await session.close()}
  assert(!session.state().active);assert(session.state().closed);
  console.log('One offline browser, one tab, guarded controls, clean shutdown.')
}
check().catch(e=>{console.error(e.message.slice(0,360));process.exitCode=1});
