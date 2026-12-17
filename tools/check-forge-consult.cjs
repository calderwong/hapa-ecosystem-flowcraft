#!/usr/bin/env node
// One offline, disposable window. --read checks owner passages. --answer
// additionally runs the local model. No bodies, locators or screenshots of
// readings are returned to the caller. Requires two-sided owner question.
'use strict';
const assert=require('node:assert/strict'),{parseArgs}=require('node:util');
const desk=require('./forge-desk.cjs'),{input,load}=require('./selves.cjs');
const Q=require('./journeys/chakra-consult.js');
const file={type:'string'},flag={type:'boolean'};
let gate='operator';
async function check(){
  const {values:o}=parseArgs({options:{profile:file,'memory-profile':file,'memory-python':file,question:file,answer:flag,read:flag,compare:flag,matched:flag,project:file}});
  assert.equal(+!!o.answer + +!!o.read,1);
  assert([o.compare,o.matched,o.project].filter(Boolean).length<=1);
  const options=o.compare?{partners:'compare'}:o.matched?{limit:'six'}:o.project?{project:o.project,compareProject:true}:{};
  const q=input(o.question,260*1024),plan=Q.plan(Q.prepare(await load(),q,options));
  assert.equal(plan.teams.length,2);
  const session=await desk.open({profile:o.profile,memoryProfile:o['memory-profile'],memoryPython:o['memory-python'],consult:true});
  const p=session.page,errors=[];
  p.setDefaultTimeout(9000);
  // Playwright's serviceWorkers: 'block' init script probes the property
  // on each frame. Chromium denies this probe on opaque sandbox origins.
  // Retain both protections, count only that exact denial during navigation.
  let deniedProbes=0;
  p.on('pageerror',err=>{
    if(['answer','read','presentation','original'].includes(gate)&&err.name==='SecurityError'&&
      err.message==="Failed to read the 'serviceWorker' property from 'Navigator': Service worker is disabled because the context is sandboxed and lacks the 'allow-same-origin' flag."&&
      err.stack?.includes('at <anonymous>:3:15'))deniedProbes++;
    else errors.push(err.name)
  });
  const at=s=>p.locator(s).first(),control=mode=>at('[data-consult="'+mode+'"]');
  const fit=async()=>assert(await p.evaluate(()=>[...document.querySelectorAll('dialog,.fg-dialog-body,.rq-panel')].every(x=>x.scrollWidth<=x.clientWidth+1)));
  const selfContained=async n=>{
    const panel=p.locator('.rq-panel iframe').nth(n);
    await panel.contentFrame().locator('article').first().waitFor();
    assert(await panel.evaluate(f=>{
      try{if(f.contentDocument)return false;return !f.contentWindow.document}
      catch(e){return e.name==='SecurityError'&&f.getAttribute('sandbox')===''}
    }));
    assert(await panel.contentFrame().locator('body').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&!el.querySelector('script,img,a,form,input,iframe')));
    assert.match(await panel.getAttribute('src'),/^https:\/\/reading\.invalid\/[a-f0-9]{48}$/)
  };
  try{
    gate='desk';
    assert.equal(await p.evaluate(()=>navigator.onLine),false);
    assert.equal(await p.evaluate(()=>window.forgeOperator.canConsult),true);
    if(o.matched){
      const tap=key=>at('[data-fg="qa-'+key+'"]').press('Enter');
      await at('#qa-task').fill('Keep the draft.');
      await tap('example');assert.equal(await at('#qa-task').inputValue(),'Keep the draft.');
      await at('#qa-task').fill('');
      await tap('example');
      await tap('preset:limits');await tap('consult');
      assert.deepEqual(await p.locator('.rq-seat strong').allTextContents(),['4,096 B','16,384 B']);
      await p.keyboard.press('Escape');
      await tap('preset:widen');await tap('consult');
      assert.equal(await at('#rq-partners').inputValue(),'compare');
      await p.keyboard.press('Escape');await tap('revert');
      assert.equal(await p.locator('.qa-crew').count(),1);
      assert.equal(await at('#qa-task').inputValue(),q.task);
      assert.equal(session.state().left,8);
      await tap('preset:matched');
    }else await at('#qa-in').setInputFiles(o.question);
    await p.waitForFunction(task=>document.querySelector('#qa-task')?.value===task,q.task);
    assert.equal(await at('#qa-task').inputValue(),q.task);
    assert.deepEqual(await p.evaluate(([spec,opts])=>window.hapaForge.memoryPlan(spec,opts),[q,options]),plan);
    gate='plan';
    await at('[data-fg="qa-consult"]').press('Enter');
    await at('.rq-controls').waitFor();
    assert.equal(await p.locator('.rq-seat').count(),q.teams.reduce((n,k)=>n+k.members.length,0));
    if(o.project){
      await at('#rq-scope').selectOption(o.project);
      await at('#rq-methods').selectOption('compare');
      assert.match(await at('#rq-summary').innerText(),/usual search/);
      assert.match(await at('#rq-calls').textContent(),new RegExp(String(2*q.teams[0].members.length)))
    }
    if(o.compare){
      await at('#rq-limit').selectOption('1');assert(await at('#rq-partners').isDisabled());
      await at('#rq-limit').selectOption('3');await at('#rq-partners').selectOption('compare');
      assert.match(await at('#rq-method').textContent(),/same party/);
      assert.match(await at('#rq-calls').textContent(),new RegExp(String(2*q.teams[0].members.length)))
    }
    if(o.matched){
      assert.equal(await at('#rq-limit').inputValue(),'six');
      assert.deepEqual(await p.locator('.rq-max').allTextContents(),['Up to 6 originals','Up to 6 originals · 3 per reader']);
      assert.deepEqual(await p.locator('.rq-seat strong').allTextContents(),['16,384 B','8,192 B','8,192 B'])
    }
    await fit();
    await p.setViewportSize({width:375,height:775});await fit();
    gate='gesture';
    // Reuse of a dialog can deliver the previous queued close after showModal.
    await p.evaluate(()=>document.querySelector('.rq-window').dispatchEvent(new Event('close')));
    await control('read').evaluate(b=>b.click());
    await p.waitForFunction(()=>document.querySelector('.rq-wait').hidden&&document.querySelector('.rq-state').textContent.includes('button'));
    assert.equal(session.state().left,8);
    assert.equal(await p.locator('.rq-panel iframe').count(),0);
    gate=o.answer?'answer':'read';
    const began=Date.now();
    await control(gate).press('Enter');
    await p.waitForFunction(()=>!document.querySelector('.rq-wait').hidden||document.querySelector('.rq-result iframe'),null,{timeout:3000});
    await p.waitForFunction(()=>document.querySelector('.rq-wait').hidden&&document.querySelector('.rq-result iframe,.rq-state:not(:empty)'),null,{timeout:405000});
    const ms=Date.now()-began;
    gate='presentation';
    assert.equal(session.state().left,7);
    assert.equal(await p.locator('.rq-panel iframe').count(),1);
    await selfContained(0);await fit();
    const view=p.frameLocator('iframe[title="Private readings"]');
    const count=await view.locator('article').count();
    assert.equal(count,plan.teams.flatMap(t=>t.members).length);
    const hits=await view.locator('details').count(),answers=await view.locator('.answer').count();
    assert(hits>0);assert.equal(answers,o.answer?count:0);
    assert.equal(hits,await p.locator('#rq-pick option').count());
    assert.equal(await p.locator('.rq-cost .rq-seat').count(),0);
    gate='original';
    await control('source').press('Enter');
    await at('.rq-original iframe').waitFor({timeout:60000});
    await selfContained(1);await fit();
    assert.equal(await p.frameLocator('iframe[title="Original passage in context"]').locator('mark').count(),1);
    assert.equal(session.state().left,6);
    await at('#rq-hide').click();
    await p.setViewportSize({width:1344,height:886});await fit();
    gate='verdict';
    // No subjective grades are submitted by this automated check.
    assert(await p.locator('[data-rq-mark]').evaluateAll(items=>items.length>0&&items.every(i=>i.value==='')));
    await control('reveal').press('Enter');
    await at('.rq-cost .rq-seat').waitFor();await fit();
    assert.equal(await p.locator('.rq-cost .rq-seat').count(),count);
    assert.equal(await p.locator('.rq-cost .rq-side').count(),2);
    const widened=await p.locator('.rq-cost .rq-side').evaluateAll(rows=>rows.map(r=>r.textContent.includes('Look for different sources')));
    assert.equal(widened.filter(Boolean).length,Number(!!o.compare));
    if(o.project)assert.equal(await p.locator('.rq-cost small').filter({hasText:'Project filter'}).count(),1);
    const linked=await p.locator('.rq-links b').evaluateAll(nodes=>nodes.map(node=>node.textContent.match(/^([0-9]+) of ([0-9]+)/).slice(1).map(Number)));
    if(o.project){
      assert.equal(linked.length,2);
      assert(linked.some(([x,n])=>n===x&&x>0))
    }
    const costs=await p.locator('.rq-cost .rq-side').evaluateAll(rows=>rows.map(row=>
      [...row.querySelectorAll('p')].map(p=>p.textContent.replaceAll(',','').match(/\d+/g)?.map(Number)||[])));
    const overlap=Number((await at('.rq-cost>p').textContent()).match(/^\d+/)[0]);
    assert.equal(session.state().left,6);
    gate='dispose';
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!document.querySelector('.rq-panel iframe,dialog[open]'));
    const focus=await p.evaluate(()=>document.activeElement.dataset.fg==='qa-consult');
    const frames=p.frames().length;
    assert(Number.isFinite(overlap));
    gate='dispose focus:'+focus+', frames:'+frames+', page errors:'+errors.length;
    assert(focus&&frames===1&&!errors.length&&deniedProbes<=2);
    assert.equal(p.context().serviceWorkers().length,0);
    console.log(JSON.stringify({mode:o.answer?'answer':'read',edition:plan.revision,readers:count,answers,passages:hits,
      checkedOriginal:true,deniedProbes,ms,costs,widened,overlap,linked,filtered:!!o.project,matched:!!o.matched,privateBodiesReturned:false,marked:0,closed:true}))
  }finally{await session.close()}
}
check().catch(e=>{console.error('Check stopped at '+gate+' ('+e.name+'). No private source or stack trace emitted.');process.exitCode=1});
