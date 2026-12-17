#!/usr/bin/env node
// One offline browser and one temporary score directory. The evidence and
// model totals are invented here. No owner profile, model, DB or worker.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict'),cp=require('node:child_process');
const desk=require('./forge-desk.cjs'),owner=require('./forge-compare.cjs'),reader=require('./forge-consult.cjs');
const text='Synthetic record 421',task='Which fixture contains synthetic reference 421?';
async function check(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'forge-score-'));
  let s;
  try{
    const profile=path.join(dir,'settings.json'),home=path.join(dir,'desk');
    fs.writeFileSync(profile,JSON.stringify({python:process.execPath,harness:dir,working:dir}),{mode:0o600});
    owner.config=async()=>({pin:'test-only'});
    reader.session=async c=>({home:desk.config(profile),memory:{pin:'test-only'}});
    reader.run=async(c,ctx,mode,body)=>{
      assert(['answer','read'].includes(mode));
      return {detailed:true,mode,overlap:1,teams:body.teams.map(t=>({budget:t.budget,widen:t.widen,
        bytes:220*t.members.length,distinct:t.members.length,members:t.members.map(m=>({
          who:m.who,budget:m.budget,bytes:220,checked:1,returned:1,status:'packed',whole:1,replies:0,notes:0,
          quotes:[{label:'H1',text,ref:{who:m.who,letter:'H',id:'test-record',start:0,size:text.length,length:text.length}}],
          run:mode==='answer'?{text:'Synthetic result [H1]',labels:['H1'],citations:1,input:88,output:9,ms:28,
            runtime:'test',unmatched:0,status:'referenced'}:null
        }))}))}
    };
    s=await desk.open({profile,consult:true});
    const p=s.page,errors=[];
    p.setDefaultTimeout(5300);
    p.on('pageerror',err=>{
      if(err.name==='SecurityError'&&err.message==="Failed to read the 'serviceWorker' property from 'Navigator': Service worker is disabled because the context is sandboxed and lacks the 'allow-same-origin' flag."&&err.stack?.includes('at <anonymous>:3:15'))return;
      errors.push(err.name)
    });
    assert.equal(await p.evaluate(()=>navigator.onLine),false);
    const el=x=>p.locator(x).first(),press=x=>el(x).press('Enter');
    const choose=x=>press('[data-fg="qa-'+x+'"]'),control=x=>press('[data-consult="'+x+'"]');
    const close=async()=>{await p.keyboard.press('Escape');await p.locator('dialog[open]').waitFor({state:'detached'})};
    const fit=async()=>assert(await p.evaluate(()=>[...document.querySelectorAll('dialog,.fg-dialog-body,.rq-panel,.rq-group,.rq-side,.qa-page')].every(x=>x.scrollWidth<=x.clientWidth+1)));
    const saves=()=>fs.readdirSync(home).filter(f=>f.endsWith('.json'));
    await choose('scores');await control('scores');
    await el('.rq-totals h3').waitFor();
    assert.match(await el('.rq-totals').innerText(),/No saved measurements/);
    assert.deepEqual(fs.readdirSync(home),[]);
    await close();
    await el('#qa-task').fill(task);await el('#qa-rules').fill('Name the test\nSupport it\nLimit the answer');
    await choose('preset:matched');
    const trial=async(run,n)=>{
      await choose('consult');await control(run);
      await el('.rq-review').waitFor();
      assert.equal(await p.locator('[data-consult="save"]').count(),0);
      await p.locator('[data-rq-mark="0"]').selectOption('a');
      await p.locator('[data-rq-mark="1"]').selectOption('both');
      await control('reveal');
      await el('.rq-save').waitFor();
      assert.equal(saves().length,n);
      assert.equal(await p.locator('[data-rq-mark]:disabled').count(),3);
      await fit()
    };
    await trial('read',0);await close();assert.deepEqual(fs.readdirSync(home),[]);
    for(let i=0;i<3;i++){
      if(i===2)await el('#qa-task').fill(task+' Compare with 12.');
      await trial('answer',i);
      if(!i){
        await p.evaluate(()=>document.querySelector('[data-consult="save"]').click());
        await p.waitForFunction(()=>document.querySelector('.rq-state').textContent.includes('button'));
        assert.deepEqual(saves(),[])
      }
      await control('save');await el('.rq-save [data-consult="scores"]').waitFor();
      assert.equal(saves().length,i+1);
      await control('scores');await el('.rq-group').waitFor();await fit();
      assert.equal(await p.locator('.rq-group').count(),1);
      assert.equal(await p.locator('dialog iframe').count(),0);
      assert.match(await el('.rq-group summary').innerText(),i===2?/2 questions/:/1 question/);
      if(i===2){
        assert.match(await el('.rq-saving').innerText(),/A used 176 fewer input tokens \(50.0% less\)/);
        assert.deepEqual(await p.locator('.rq-weight b').allTextContents(),['176 input tokens','352 input tokens']);
        assert.match(await el('.rq-group').innerText(),/2 both\s*·\s*0 neither\s*·\s*2 unscored/);
      }
      await close()
    }
    await choose('preset:widen');await trial('read',3);
    assert.match(await el('.rq-cost').innerText(),/Lineup B/i);
    await control('save');await el('.rq-save [data-consult="scores"]').waitFor();await close();
    await p.setViewportSize({width:375,height:790});
    await choose('scores');await control('scores');await el('.rq-group').waitFor();
    assert.equal(await p.locator('.rq-group').count(),2);
    await press('.rq-group:last-child summary');await fit();
    assert.match(await el('.rq-totals h3').innerText(),/4 measurements · 2 setups/);
    for(const f of saves()){
      assert.doesNotMatch(fs.readFileSync(path.join(home,f),'utf8'),/Synthetic|fixture|reference 421|test-record|Name the test|H1|Support it/);
    }
    const cli=JSON.parse(cp.execFileSync(process.execPath,[path.join(__dirname,'forge-scores.cjs'),'--profile',profile]));
    assert.equal(cli.attempts,4);assert.equal(cli.groups.length,2);
    assert.deepEqual(cli.groups.find(g=>g.layout.mode==='answer').results.map(r=>r.input),[176,352]);
    assert(!s.state().active);assert.deepEqual(errors,[]);
    console.log(JSON.stringify({offline:true,fixture:true,attempts:cli.attempts,setups:cli.groups.length,
      display:[375,1344],cli:true,unsavedLeftNoTrace:true,syntheticClickBlocked:true}))
  }finally{
    try{await s?.close()}finally{fs.rmSync(dir,{recursive:true,force:true})}
  }
}
if(require.main===module)check().catch(e=>{console.error(e.stack);process.exitCode=1});
