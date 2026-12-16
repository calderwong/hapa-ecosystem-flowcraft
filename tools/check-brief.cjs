// Offline, one controlled browser. Use the installed edition directly.
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),ROOT=path.resolve(process.argv[2]||'.');
const local=pathToFileURL(path.join(ROOT,'Hapa-Constellations/index.html')).href;
let browser,p,errs=[];const tick=ms=>p.waitForTimeout(ms);const select=(s)=>p.locator(s).first();
const nav=async hash=>{await p.evaluate(h=>location.hash=h,hash);await tick(260)};
const start=async(opts={})=>{if(p)await p.close();p=await browser.newPage({viewport:{width:1440,height:900},offline:true,reducedMotion:'reduce',...opts});p.setDefaultTimeout(5100);p.on('pageerror',e=>{console.log('error',e.message.slice(0,177));errs.push(e.name)});p.on('request',r=>{if(/^https?:/.test(r.url())&&opts.offline!==false){console.log('external request');errs.push('http')}});p.on('console',m=>{if(m.type()==='error'&&!m.text().startsWith('Failed to load resource'))console.log('console',m.text().slice(0,100))})};
let alarm=setTimeout(()=>{console.log('budget expired');browser?.close();process.exitCode=1},110000);
(async()=>{browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,timeout:12000,args:['--constellations-proof','--mute-audio','--no-first-run','--disable-background-networking','--disable-sync','--renderer-process-limit=3','--disable-component-update','--disable-gpu','--disk-cache-size=2097152','--media-cache-size=2097152']});
const directory=path.join(ROOT,'Hapa-Constellations');
const source=JSON.parse(fs.readFileSync(path.join(directory,'ecosystem.json')));
const allIds=new Set([...source.nodes,...source.annotations].map(m=>m.id));
const sets=source.readingPaths.map(([, ...steps])=>steps.map(s=>s[0]).filter(id=>allIds.has(id)));
const cli=JSON.parse(require('node:child_process').execFileSync('python3',['-B','tools/atlas.py','origins','--trail',...sets[0]],{cwd:ROOT,encoding:'utf8',timeout:35000,maxBuffer:500000})).data;
const open=async hash=>{await p.goto(local+hash);await p.waitForSelector('.h-racks')};
const take=async (selector,filename)=>{
  const ready=p.waitForEvent('download');
  await select(selector).click();
  const file=await ready;
  assert.equal(file.suggestedFilename(),filename);
  const body=fs.readFileSync(await file.path());
  await file.delete();
  assert((await select(selector).textContent()).includes(body.length.toLocaleString('en-US')+' bytes'));
  return body.toString('utf8')
};
const phone={viewport:{width:390,height:844},hasTouch:true,isMobile:true};
const noOverflow=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await start(phone);
await open('#origins/agents');
assert.equal(await p.locator('[data-human]').count(),0);
assert.equal(await p.locator('[data-or-save="full"]').count(),1);
assert.equal(await p.locator('a[href="agent-data.html"]').count()>0,true);
assert((await select('#h-choose').boundingBox()).width>240);
let first;
for(const [i,ids] of sets.entries()){
  await select('[data-path="'+i+'"]').click();
  await noOverflow();console.log('Preset',i+1);
  // Exercise the real JSON file on the memory path. The map suite exports each preset.
  const json=i===0?await take('[data-pack]','Hapa-reading-brief.json'):
    await p.evaluate(ids=>JSON.stringify(hapaOrigins.trail(ids)),ids);
  const digest=JSON.parse(json);
  const html=await take('[data-human]','Hapa-reading-brief.html');
  const api=await p.evaluate(ids=>[hapaOrigins.trail(ids),hapaOrigins.readingPage(ids)],ids);
  assert.deepEqual(api,[digest,html]);
  const guide=digest.handoff;
  assert.equal(digest.readingPath,source.readingPaths[i][0]);
  assert(guide.question.endsWith('?')&&html.includes(guide.question));
  assert(ids.includes(guide.lead));
  assert(!guide.owner||ids.includes(guide.owner));
  assert.equal(Object.values(guide.counts).reduce((a,b)=>a+b,0),digest.connections.length);
  for(const note of digest.connectionNotes)assert(html.includes('ecosystem.json'+note.pointer));
  assert(!/<(?:script|iframe|object)\b/i.test(html));
  if(!i){
    assert.deepEqual(cli,digest);
    assert.deepEqual(guide.counts,{documented:2,proposed:7});
    assert.equal(guide.owner,'second-brain-node');
    const record=digest.members.find(m=>m.id===guide.owner);
    const [blank,kind,index]=record.source.pointer.split('/');
    assert.equal(source[kind][+index].name,'Second Brain');
    assert(guide.question.includes('who witnessed it'));
    first=html;
    console.log({title:digest.readingPath,html:Buffer.byteLength(html),json:Buffer.byteLength(json),statuses:guide.counts,record:record.source.pointer});
  }
}
await select('[data-empty]').click();
await p.selectOption('#h-choose','role-cards');
const custom=JSON.parse(await take('[data-pack]','Hapa-reading-brief.json'));
assert.equal(custom.handoff.owner,null);
assert.equal(custom.members[0].layer,'role');
assert.equal(custom.connections.length,0);
await start({...phone,javaScriptEnabled:false});
await p.setContent(first);
for(const width of [320,390,800,1440]){
  await p.setViewportSize({width,height:862});await noOverflow()
}
assert.equal(await p.locator('ol li').count(),5);
assert.equal(await p.locator('ul li').count(),9);
assert.match(await p.locator('body').innerText(),/Record owner · Second Brain/);
await p.emulateMedia({media:'print'});await noOverflow();
console.log(sets.length+' goals + custom role · offline HTML and JSON pairs · mobile and print');
assert.deepEqual(errs,[]);console.log('PASS')})().catch(e=>{console.error(e.stack.slice(0,592));process.exitCode=1}).finally(async()=>{clearTimeout(alarm);await browser?.close()})
