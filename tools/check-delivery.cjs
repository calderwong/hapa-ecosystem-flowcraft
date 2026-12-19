// Serve only the installed entry and its reviewed data blocks on loopback.
// The file: pass uses no network and exercises the actual recorded video.
const fs=require('node:fs'),http=require('node:http'),zlib=require('node:zlib'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const root=path.resolve(process.argv[2]||'.','Hapa-Constellations'),entry=path.join(root,'index.html');
const html=fs.readFileSync(entry),compressed=zlib.gzipSync(html,{level:6});
const limit=3000000,transfer=[],failures=[];
assert(compressed.length<limit);
let failure=false,browser,server;
const local=pathToFileURL(entry).href;
const report={decoded:html.length,gzip:compressed.length};
const abort=setTimeout(()=>{browser?.close();server?.close();process.exitCode=1},45000);
async function check(){
  browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,timeout:12000,
    args:['--constellations-proof','--mute-audio','--no-first-run','--disable-background-networking',
      '--disable-sync','--renderer-process-limit=3','--disable-component-update','--disable-gpu',
      '--disk-cache-size=2097152','--media-cache-size=2097152']});
  const p=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  p.setDefaultTimeout(6500);
  p.on('pageerror',err=>failures.push(err.message.slice(0,120)));
  p.on('request',r=>{if(!/^(file:|data:|blob:|http:\/\/127\.0\.0\.1:)/.test(r.url()))failures.push('external dependency')});
  const archive=JSON.parse(html.toString().match(/id="hapa-records"[^>]*>([^<]+)/)[1]);
  let blocks=0;
  p.on('request',r=>{
    if(r.url().includes('/Blocks/'))blocks++;
    if(r.url().includes(archive.block)||r.url().endsWith('/Living-Resume.json'))failures.push('offline archive request')
  });
  await p.goto(local+'#sky');
  await p.waitForSelector('.hs-doors');
  assert.equal(blocks,0);
  await p.goto(local+'#star/papas-island-godot');
  await p.waitForSelector('[data-show="lantern"]',{state:'attached'});
  await p.locator('[data-show="lantern"]:visible').first().click();
  await p.waitForFunction(()=>[...document.querySelectorAll('video')].some(v=>v.currentTime>0.08&&v.videoWidth>0&&!v.paused));
  assert.equal(blocks,0);
  report.directClip=true;
  await p.goto(local+'#origins');
  await p.frameLocator('.or-presentation iframe').locator('body').waitFor();
  await p.waitForFunction(()=>document.querySelector('.or-presentation iframe')?.srcdoc.length>10000);
  assert.equal(blocks,2);
  report.offlineRecord=true;
  assert(await p.evaluate(async()=>{
    const audio=new AudioContext();
    try{
      const song=await readSong(audio);
      return song.buffer.duration>30&&song.buffer.numberOfChannels===2
    }finally{await audio.close()}
  }));
  assert.equal(blocks,3);
  report.soundtrack=true;
  await p.close();
  server=http.createServer((req,res)=>{
    const open=req.url==='/index.html';
    if(!open&&!/^\/Blocks\/[0-9a-f]{64}\.css$/.test(req.url)){res.writeHead(404);res.end();return}
    let buf=open?compressed:fs.readFileSync(path.join(root,req.url));
    if(!open&&failure)buf=Buffer.from('/* corrupt */');
    transfer.push(buf.length);
    res.writeHead(200,{'content-type':open?'text/html; charset=utf-8':'text/css','cache-control':'no-store',
      'content-length':buf.length,...(open?{'content-encoding':'gzip'}:{})});
    res.end(buf)
  });
  await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
  const base='http://127.0.0.1:'+server.address().port+'/index.html';
  const q=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  q.setDefaultTimeout(12500);
  q.on('pageerror',e=>failures.push(e.message.slice(0,120)));
  await q.route('**/*',r=>r.request().url().startsWith(base.split('index.html')[0])?r.continue():r.abort());
  const cdp=await q.context().newCDPSession(q);
  const speed=(bytes,latency)=>cdp.send('Network.emulateNetworkConditions',{offline:false,latency,downloadThroughput:bytes,uploadThroughput:bytes});
  await cdp.send('Network.enable');
  await speed(500000,100);
  await q.goto(base+'#sky',{waitUntil:'domcontentloaded'});
  await q.waitForSelector('.hs-doors');
  await q.locator('[data-stars]').first().click();
  await q.waitForSelector('.hs-pick[open]');
  report.firstListAt4MbpsMs=Math.round(await q.evaluate(()=>performance.now()));
  assert.deepEqual(transfer,[compressed.length]);
  await speed(-1,0);
  failure=true;
  await q.evaluate(()=>location.hash='#origins/agents');
  await q.locator('[data-retry]').waitFor();
  assert.equal(await q.locator('a[href="Living-Resume.json"]').count()>0,true);
  failure=false;
  await q.locator('[data-retry]').click();
  await q.locator('[data-or-save="full"]').first().waitFor({state:'attached'});
  assert.equal(transfer.length,3);
  assert.equal(await q.locator('[id^="hp-"],link[href^="Blocks/"]').count(),0);
  assert.deepEqual(failures,[]);
  report.corruptRecordRetry=true;
  console.log(JSON.stringify(report))
}
check().catch(e=>{console.error(e.stack.slice(0,800));process.exitCode=1})
  .finally(async()=>{clearTimeout(abort);await browser?.close();server?.close()});
