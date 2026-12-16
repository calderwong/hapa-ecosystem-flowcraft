// Exercise the actual offline atlas in one screenless browser, one tab, no server.
'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');
const base = path.resolve(process.argv[2]);
const mode = process.argv[3] || 'verify';
if(mode==='local')assert(process.argv[4],'Choose the checkout to inspect, e.g. local .');
const target = path.resolve(process.argv[4] || path.join(base,'staged'));
const file = path.join(target, 'Hapa-Constellations/index.html');
const url = pathToFileURL(file).href;
const sky = JSON.parse(fs.readFileSync(path.join(target, 'Hapa-Constellations/ecosystem.json')));
const sha = x=>crypto.createHash('sha256').update(x).digest('hex');
const html = sha(fs.readFileSync(file));
const preview = path.join(base,'previews');
process.umask(0o077);
fs.mkdirSync(preview,{recursive:true});
let browser;
async function shot(p, label, options={}) {
  assert.match(label,/^[a-z0-9-]+$/);
  const name = label+'.jpg';
  const budget = 11.5*1024**2;
  const used = fs.readdirSync(preview).filter(f=>f!==name)
    .reduce((n,f)=>n+fs.statSync(path.join(preview,f)).size,0);
  const jpg = await p.screenshot({type:'jpeg', quality:88, ...options});
  assert(used + jpg.length < budget,'Preview cap');
  fs.writeFileSync(path.join(preview,name),jpg);
}
async function run() {
  const errors=[];
  const result = {mode,html};
  if(mode==='local')result.scope='checkout only';
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:13000,
    args:['--mute-audio','--disable-background-networking','--disable-component-update','--disable-sync',
          '--no-first-run','--disable-gpu','--disk-cache-size=1048576','--media-cache-size=1048576']});
  const p=await browser.newPage({viewport:{width:1440,height:900},offline:true,reducedMotion:'no-preference'});
  p.setDefaultTimeout(5500);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,380))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('External request')});
  await p.goto(url+'#sky');
  await p.waitForSelector('.orrery .skyHeart');
  assert.equal(await p.locator('.speck[data-star]').count(),sky.nodes.length);
  assert.equal(await p.locator('.skyHeart').count(),7);
  if(mode==='baseline'){
    await shot(p,'opening');
    await p.click('.skyHeart[href="#cluster/7"]');
    await p.waitForSelector('.houseNav .current');
    await p.waitForTimeout(590);
    await shot(p,'before');
  }else{
    await require('./journey-checks.cjs')({base,mode,url,p,shot:(name,options)=>shot(p,name,options),
      sky,assert,fs,path,sha,result});
  }
  assert.deepEqual(errors,[]);
  assert.equal(sha(fs.readFileSync(file)),html);
  return result;
}
const deadline = setTimeout(()=>{console.error('Browser time cap'); process.exitCode=1; browser?.close().catch(()=>{});},mode==='watch'?245000:115000);
run().then(result=>{
  const name=mode==='verify'?'visual':mode;
  assert.match(name,/^[a-z0-9-]+$/);
  if(mode!=='baseline'){
    const f=path.join(base,name+'.json');
    fs.writeFileSync(f+'.tmp',JSON.stringify(result,null,2));
    fs.renameSync(f+'.tmp',f);
  }
  console.log(JSON.stringify(result).slice(0,1350));
}).catch(e=>{console.error(String(e.stack).slice(0,1300));process.exitCode=1})
  .finally(async()=>{clearTimeout(deadline);await browser?.close()});
