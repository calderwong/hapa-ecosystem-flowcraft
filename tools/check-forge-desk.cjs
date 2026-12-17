#!/usr/bin/env node
// Consent to --measure is explicit. The default checks the offline boundary
// and cannot start inference. A headless browser is always used here.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D=require('./forge-desk.cjs'),{parseArgs}=require('node:util');
async function check(){
  const {values:v}=parseArgs({options:{profile:{type:'string'},study:{type:'string'},attribution:{type:'string'},measure:{type:'boolean'},compare:{type:'boolean'},party:{type:'boolean'},'from-party':{type:'string'},'memory-profile':{type:'string'},'memory-python':{type:'string'},preview:{type:'string'}}});
  const cfg=D.config(v.profile),session=await D.open({profile:v.profile,studyFile:v.study,attributionFile:v.attribution,...(v.compare||v.party?
    {memoryProfile:v['memory-profile'],memoryPython:v['memory-python']}: {})});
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
    if(v.compare){
      if(await first('dialog').isVisible())await p.keyboard.press('Escape');
      const before=session.state().left;
      await first('.dg-memory').click();
      await first('#fg-budget').selectOption('8192');
      await hit('edit');
      const intent='How can we check an earlier design decision against its source?';
      await first('#fg-mission').fill(intent);await hit('apply');
      await hit('owner-live');await run.waitFor();
      assert.equal(await first('.dg-task').innerText(),intent);
      assert.equal(await first('.dg-host select').inputValue(),'inputs');
      await run.evaluate(b=>b.click());
      assert.equal(session.state().left,before);
      await press();await first('[data-private-stop]').click();
      await first('.dg-state').filter({hasText:/Stopped\./}).waitFor();
      assert(!session.state().active);assert(!await p.locator('#fg-proof-list').count());
      await first('.dg-host select').selectOption('notes');
      await press();await wait('#fg-proof-list');
      assert.equal(session.state().left,before-2);
      for(const key of ['standard','balance','protect']){
        await first('#fg-proof-policy').selectOption(key);
        assert.equal(await p.locator('#fg-proof-list tbody tr').count(),9)
      }
      const file=p.waitForEvent('download');
      await hit('owner-export');
      const f=await file;
      const report=JSON.parse(fs.readFileSync(await f.path(),'utf8'));
      assert.equal(report.trials.length,27);assert.equal(report.self,'soul');
      assert(report.replies&&report.notes);
      const serial=JSON.stringify(report);
      assert(!serial.includes(intent));assert(serial.length<24576);
      if(v.preview){
        const jpg=await p.screenshot({type:'jpeg',quality:80});
        assert(jpg.length<=500*1024);
        fs.writeFileSync(v.preview+'.compare.jpg',jpg,{flag:'wx',mode:0o600})
      }
      await p.keyboard.press('Escape');await hit('forget-owner');
      await first('#fg-proof').setInputFiles({name:'comparison.json',mimeType:'application/json',buffer:Buffer.from(serial)});
      await hit('owner-table');await first('#fg-proof-list').waitFor();
      await p.keyboard.press('Escape');
      await first('#fg-budget').selectOption('4096');
      assert(!await p.locator('[data-fg=owner-table]').count());
      console.log(JSON.stringify({edited:true,stopped:true,imported:true,verified:report.verified,comparisons:report.trials.length,digest:report.digest}))
    }
    if(v.party||v['from-party']){
      if(await first('dialog').isVisible())await p.keyboard.press('Escape');
      await first('a[href="#forge/team"]').click();await hit('fm-open');
      await first('.fm-missing').waitFor();
      if(v['from-party']){
        await first('#fm-open').setInputFiles(v['from-party']);await first('.fm-compare').waitFor()
      }else for(const i of [0,1]){
        await hit('fm-read:'+i);await run.waitFor();
        await first('.dg-host select').selectOption('notes');await press();
        await wait('.fm-members');assert.equal(await p.locator('.fm-member').count(),2)
      }
      const file=p.waitForEvent('download');
      await hit('fm-save');
      const data=JSON.parse(fs.readFileSync(await (await file).path(),'utf8'));
      assert.equal(data.result.status,'measured');
      const check=await p.evaluate(v=>window.hapaForge.readStudy(v),data);
      assert.deepEqual(check,data);
      const c=await require('./selves.cjs').load(),cli=require('./forge-formation.cjs');
      assert.deepEqual(await cli.run(c,['result',await (await file).path()]),{digest:data.digest,...data.result});
      const capture=async label=>{
        assert(await p.evaluate(()=>document.querySelector('.fm-box').clientWidth>=document.querySelector('.fm-box').scrollWidth-1));
        if(!v.preview)return;
        const jpg=await p.screenshot({type:'jpeg',quality:83});
        assert(jpg.length<524288);fs.writeFileSync(v.preview+'.'+label+'.jpg',jpg,{flag:'wx',mode:0o600})
      };
      console.log(JSON.stringify({party:data.digest,seats:data.reports.map(x=>x.verified),min:data.result.least.links?.minimum,
        valid:data.result.combinations,active:data.result.fits,base:data.result.baseline?.cues,retained:data.result.best?.cues}));
      await first('.fg-dialog-body').evaluate(el=>el.scrollTop=0);
      await capture('fit');
      await first('#fm-budget').selectOption('32768');
      await first('#fm-budget').waitFor();
      await first('[data-fg="fm-policy:best"]:enabled').waitFor();
      await first('#fm-budget').focus();await first('.fg-dialog-body').evaluate(el=>el.scrollTop=0);
      await capture('split');
      await p.setViewportSize({width:360,height:790});
      await capture('mobile');
      await hit('fm-change');await first('#fm-task').fill('Check a different memory.');await hit('fm-apply');
      await first('.fm-missing').waitFor();
      await first('#fm-open').setInputFiles({name:'party.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
      await first('.fm-compare').waitFor();
      assert.equal(await first('#fm-budget').inputValue(),String(data.result.budget));
      console.log('Party reopened after changing assignment. API and CLI equal.')
    }
    if(v.study){
      if(await first('dialog').isVisible())await p.keyboard.press('Escape');
      const H=require('./journeys/chakra-history.js'),data=await require('./forge-history.cjs').check(v.study);
      const checked=async(who,period='overall')=>{
        await first('.mg-chart').waitFor();
        const expected=H.compare(data,who,period);
        const api=await p.evaluate(async({data,who,period})=>window.hapaForge.history(data,who,period),{data,who,period});
        assert.deepEqual(api,expected);
        for(const k of H.readers){
          const n=await first('[data-check="'+k+'"] strong').innerText();
          assert.equal(n,expected.returning?expected.methods[k].top3+' / '+expected.returning:'No cases')
        }
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.mg-page a,.mg-page button,.mg-read')].every(x=>!x.clientWidth||x.getBoundingClientRect().right<=innerWidth+1)));
      };
      const preview=async(name)=>{
        if(!v.preview)return;
        const jpg=await p.screenshot({type:'jpeg',quality:80});
        assert(jpg.length<=500*1024);
        fs.writeFileSync(v.preview+'.'+name+'.jpg',jpg,{flag:'wx',mode:0o600})
      };
      await first('.dg-bar a[href*="memory="]').click();
      await checked('all');
      await preview('wide');
      for(const id of data.areas.map(x=>x.study.self)){
        await first('.mg-people a[href$="='+id+'"]').click();
        await first('.mg-people a[aria-current][href$="='+id+'"]').waitFor();
        await checked(id)
      }
      await first('[data-fg="mg-time:later"]').press('Space');await checked('world','later');
      await p.setViewportSize({width:360,height:790});
      await first('.mg-people a[href$="=all"]').click();await first('.mg-people a[aria-current][href$="=all"]').waitFor();
      await checked('all','later');await preview('small');
      console.log('Seven areas and aggregate in the private UI match the agent API and CLI. Desktop and phone widths.')
    }
    if(v.attribution){
      if(await first('dialog').isVisible())await p.keyboard.press('Escape');
      await p.setViewportSize({width:1380,height:955});
      const cli=require('./forge-attribution.cjs'),data=await cli.check(v.attribution);
      const capture=async name=>{
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
          [...document.querySelectorAll('.sp-page :is(a,button,table)')].every(el=>el.getBoundingClientRect().right<=innerWidth+1)));
        if(!v.preview)return;
        const jpg=await p.screenshot({type:'jpeg',quality:81});
        assert(jpg.length<=500*1024);
        fs.writeFileSync(v.preview+'.'+name+'.jpg',jpg,{flag:'wx',mode:0o600})
      };
      await first('.dg-bar a[href*="attribution="]').click();
      await first('.sp-choices').waitFor();
      await capture('sources');
      for(const area of ['all',...data.areas.map(r=>r.self)]){
        if(area!=='all'){
          await first('.mg-people a[href$="='+area+'"]').click();
          await first('.mg-people a[aria-current][href$="='+area+'"]').waitFor()
        }
        const result=await p.evaluate(({d,area})=>window.hapaForge.attribution(d,area),{d:data,area});
        const expected=await cli.run([v.attribution,area]);
        assert.deepEqual(result,expected);
        for(const k of Object.keys(expected.results)){
          const label=await p.locator('[data-fg="sp-arm:'+k+'"] span').nth(2).textContent();
          assert(label.endsWith(expected.results[k].correct+' / '+expected.cases))
        }
      }
      await first('[data-fg="sp-arm:full"]').press('Space');
      await first('[data-fg="sp-arm:full"][aria-pressed=true]').waitFor();
      await p.setViewportSize({width:360,height:790});
      await first('.mg-people a[href$="=all"]').click();await first('.mg-people a[aria-current][href$="=all"]').waitFor();
      await capture('phone');
      await first('.sp-readout table').scrollIntoViewIfNeeded();
      await capture('grid');
      const provide=async msg=>first('#mg-input').setInputFiles({name:'local.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(msg))});
      await provide({...data,text:'invalid'});await first('.mg-page .fg-alert:not(:empty)').waitFor();
      await provide(data);await first('[data-fg="sp-arm:directory"][aria-pressed=true]').waitFor();
      console.log('Attribution report and matrix, seven areas and total, phone, keyboard, rejected extra field, import and operator parity.')
    }
    assert.deepEqual(errors,[]);
    assert.equal(p.context().pages().length,1)
  }finally{await session.close()}
  assert(!session.state().active);assert(session.state().closed);
  console.log('One offline browser, one tab, guarded controls, clean shutdown.')
}
check().catch(e=>{console.error(e.message.slice(0,360));process.exitCode=1});
