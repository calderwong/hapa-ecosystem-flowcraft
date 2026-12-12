// Offline readback of the candidate through both original entry points.
const {chromium}=require('playwright-core')
const fs=require('fs'), path=require('path'),assert=require('assert/strict')
const {pathToFileURL}=require('url')
const root=path.resolve(process.argv[2])
const read=name=>JSON.parse(fs.readFileSync(path.join(root,name)))
const {rows,counts}=read('crosswalk.json')
const sky=read('Hapa-Constellations/ecosystem.json')
const url=name=>pathToFileURL(path.join(root,name)).href
const atlas=url('Hapa-Constellations/index.html')
const demo=url('Hapa-Constellations-Demos.html')
async function main(){
 let browser
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:15000,
   args:['--disable-background-networking','--disable-component-update','--disable-sync','--disable-gpu','--mute-audio','--no-first-run','--disk-cache-size=1048576']})
  const p=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1280,height:850}})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')})
  await p.goto(atlas+'#sky')
  for(const c of sky.centers){
   await p.goto(atlas+'#cluster/'+c.id)
   await p.locator('.houseNav .current').filter({hasText:c.name}).waitFor()
   assert.equal(await p.locator('.houseNav a').count(),7)
  }
  await p.goto(atlas+'#index')
  await p.waitForSelector('#resultList article')
  const all=async(sel)=>assert.deepEqual(await p.locator(sel).evaluateAll(a=>a.map(x=>x.dataset.uid).sort()),rows.map(r=>r.uid).sort())
  await all('#resultList article')
  const owners=rows.filter(r=>r.ownerSource)
  const targets=rows.filter(r=>r.targets?.length)
  assert.equal(targets.length,6)
  assert.equal(new Set(targets.flatMap(r=>r.targets.map(t=>t.id))).size,7)
  const mana=targets.filter(r=>r.boards.includes('hapa-app-hapa-mana-arts'))
  assert.equal(mana.length,1)
  assert.equal(mana[0].center,2)
  const focus=[...new Set(['language','role-raw',...targets.map(r=>r.star),...owners.map(r=>r.star),...rows.filter(r=>r.group==='play'||r.repos.some(k=>['1494390722','1494337005'].includes(k))).map(r=>r.star)])]
  for(const key of focus){
   const n=sky.nodes.find(n=>n.id===key)
   await p.goto(atlas+'#index')
   await p.fill('#query',n.stable)
   await p.locator('#resultList a.sname[href="#star/'+key+'"]').click()
   await p.locator('.starData').filter({hasText:n.stable}).waitFor()
   if(owners.some(r=>r.star===key)) assert.equal(await p.locator('.starData a').filter({hasText:'Local source ·'}).count(),1)
   for(const t of n.targets){
    const action=p.locator('.starData .demoTarget').filter({hasText:t.id})
    assert.ok(await action.isVisible())
    assert.ok((await action.textContent()).includes('not recorded'))
   }
   if(key==='language'){
    assert.equal(n.center,1)
    assert.equal(await p.locator('.starData a').filter({hasText:'WikiDict · wikidict-'}).count(),5)
   }
  }
  await p.goto(atlas+'#index')
  await p.fill('#query','hapa-image-forge')
  if(process.env.PREVIEW_DIR)await p.screenshot({path:path.join(process.env.PREVIEW_DIR,'directory.png')})
  await p.goto(demo)
  await all('#quests article')
  assert.equal(await p.locator('#quests article a').filter({hasText:'Local source ·'}).count(),owners.length)
  for(const row of targets){
   for(const t of row.targets){
    await p.fill('#q',t.id)
    const el=p.locator('#'+row.queue+' .demoTarget').filter({hasText:t.id})
    assert.ok(await el.isVisible())
    assert.ok((await el.textContent()).includes(t.action))
    assert.ok((await el.textContent()).includes('not recorded'))
   }
  }
  await p.fill('#q','')
  await p.selectOption('#stage','staged')
  assert.equal(await p.locator('#quests article:visible').count(),counts.staged)
  await p.click('#verified')
  assert.equal(await p.locator('#quests article:visible').count(),counts.before.done)
  await p.locator('#quests article:visible a[href*="index.html#star/"]').first().click()
  await p.waitForSelector('.starData .strip')
  await p.click('.starData .strip')
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('video')).some(v=>v.readyState>=2&&v.currentTime>0),null,{timeout:8000})
  await p.goto(demo)
  await p.fill('#q','hapa-puppet-pipeline')
  assert.ok(await p.locator('#quests article:visible').count())
  await p.locator('#quests article:visible').first().scrollIntoViewIfNeeded()
  if(process.env.PREVIEW_DIR)await p.screenshot({path:path.join(process.env.PREVIEW_DIR,'queue.png')})
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({ok:true,atlas:rows.length,queue:rows.length,centers:7,cards:focus,targets:counts.targets,playback:true}))
 }finally{await browser?.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
