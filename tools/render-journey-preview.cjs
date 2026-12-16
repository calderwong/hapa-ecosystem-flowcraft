// Stream a small motion study from the reviewed atlas. No frame files or score copies.
'use strict';
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {once}=require('node:events');
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
process.umask(0o077);
const base=path.resolve(process.argv[2]);
const proof=process.argv[3]==='--probe';
assert(proof||process.argv[3]==='--preview');
const sky=process.argv[4]==='--sky';
assert(!process.argv[4]||sky);
const cap=(sky?7:10.5)*1024**2;
const source=path.join(base,'staged','Hapa-Constellations','index.html');
const filename=sky?'Hapa-Constellations-Breath.mp4':'Hapa-Constellations-Motion.mp4';
const label=sky?'sky-preview':'preview';
const pending=path.join(base,label+'.pending.mp4');
const destination=path.join(base,filename);
const previews=path.join(base,'previews');
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const hash=sha(fs.readFileSync(source));
assert.equal(hash,JSON.parse(fs.readFileSync(path.join(base,'staging.json'))).html);
assert(fs.readdirSync(previews).reduce((a,f)=>a+fs.statSync(path.join(previews,f)).size,0)+cap<=22*1024**2);
const master=process.env.ATLAS_VOLUME;
assert(master&&fs.statSync(master).dev!==fs.statSync(path.dirname(master)).dev,'Media store offline');
const volumeId=fs.statSync(master).dev;
assert(proof||(!fs.existsSync(pending)&&!fs.existsSync(destination)),'Preserve the prior render');
assert(path.isAbsolute(process.env.FFMPEG_BIN));
const w=sky?1840:1280,h=sky?1120:800,fps=30,seconds=48,total=fps*seconds,offset=6.28;
const cuts=[
  [7,'second-brain-node',2.56],
  [6,'avatar-builder',1.23],
  [5,'roomlet',5.38],
  [4,'harness',4.76],
  [3,'tables',1.77],
  [2,'anvil-node',5.91],
  [1,'verseus-prototype',1.44]
];
function sample(i){
  const block=Math.min(6,Math.floor(i*7/total));
  const t=i/fps-block*seconds/7;
  const [c,id,start]=cuts[block];
  const phase=t<.11?0:t<1.17?.404*(t-.11)/1.06:
    t<2.09?.404+.171*(t-1.17)/.92:t<3.36?.575+.425*(t-2.09)/1.27:
    t<5.41?1:Math.max(0,1-(t-5.41)/1.345);
  const hold=Math.max(0,Math.min(t,5.41)-3.36);
  const clipTime=phase>.79?start+(t-2.72):null;
  return {c,id,phase,hold,clipTime,scoreTime:offset+i/fps,reverse:t>=5.41};
}
let browser,encoder,timeout,done;
// One silent cycle of the actual interactive map, framed without the sidebar.
// Keep the camera fixed and leave the duplicate endpoint out of the movie.
async function skyShot(p,url){
  await p.goto(url+'#sky');
  await p.waitForFunction(()=>window.hapaJourney?.sky?.playing);
  const period=await p.evaluate(async()=>{await document.fonts.ready;return window.hapaJourney.sky.duration});
  const count=Math.round(period*fps);
  assert(count>0&&count<=450&&Math.abs(count/fps-period)<1e-6);
  const b=await p.locator('.orrery').boundingBox();
  const width=1230,height=820;
  const clip={x:Math.round(b.x+(b.width-width)/2),y:Math.round(b.y+(b.height-height)/2),width,height};
  assert(b.width<=width&&b.height<=height&&clip.x>=0&&clip.y>=0&&clip.x+width<=w&&clip.y+height<=h);
  const frames=proof?[0,1,Math.round(count*.38),Math.round(count*.68),count-1]:
    Array.from({length:count},(_,i)=>i);
  return {frames,period,clip};
}
async function main(){
  const url=pathToFileURL(source).href;
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:13000,
    args:['--mute-audio','--disable-background-networking','--disable-component-update','--disable-sync',
          '--no-first-run','--disable-gpu','--disk-cache-size=1048576','--media-cache-size=1048576']});
  const p=await browser.newPage({offline:true,viewport:{width:w,height:h},reducedMotion:'no-preference'});
  const bugs=[];
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>bugs.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))bugs.push('Unplanned network request')});
  const still=sky?await skyShot(p,url):null;
  let score,audio;
  if(!sky){
    const bytes=fs.readFileSync(source,'utf8');
    const at=bytes.indexOf('const fiddle=');
    assert(at>0);
    score=JSON.parse(bytes.slice(at+'const fiddle='.length,bytes.indexOf('\n',at)).trim().replace(/;$/, ''));
    if(score.audio.block){
      const id=score.audio.block;
      assert.match(id,/^[a-f0-9]{64}$/);
      const css=fs.readFileSync(path.join(path.dirname(source),'Blocks',id+'.css'),'ascii');
      audio=Buffer.from([...css.matchAll(/--b\d+:"([A-Za-z0-9+/=]+)";/g)].map(m=>m[1]).join(''),'base64');
      assert.equal(sha(audio),id);
    }else audio=Buffer.from(score.audio,'base64');
    assert.equal(sha(audio),score.encodedSha256);
  }
  const frames=sky?still.frames:proof?cuts.flatMap((_,j)=>[0,54,132,168,198].map(k=>Math.ceil(j*total/7)+k)):Array.from({length:total},(_,i)=>i);
  const duration=frames.length/fps;
  const args=['-nostdin','-hide_banner','-v','error','-n','-nostats','-progress','pipe:1',
    '-filter_threads','1','-f','image2pipe','-framerate',String(fps),
    '-threads','1','-c:v',sky?'png':'mjpeg','-i','pipe:0',
    ...(sky?['-an']:['-f','mp3','-i','pipe:3','-map','0:v:0','-map','1:a:0']),
    '-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    ...(sky?[]:['-af','atrim=start='+offset+':duration='+duration+',asetpts=PTS-STARTPTS,afade=in:st=0:d=0.52,afade=out:st='+Math.max(0,duration-1.45)+':d=1.45','-c:a','aac','-b:a','112k']),
    '-c:v','libx264','-preset','fast','-threads','2',
    // Match quantization across picture types to keep very faint stars and
    // dark gradient detail stable as playback returns to the first frame.
    ...(sky?['-qp','6','-g',String(frames.length),'-x264-params','ipratio=1:pbratio=1:psy=0:aq-mode=0']:
      ['-b:v','1470k','-maxrate','1600k','-bufsize','2100k']),
    '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-t',String(duration),
    ...(proof?['-f','null','-']:['-movflags','+faststart','-fs',String(cap-65536),pending])];
  encoder=spawn(process.env.FFMPEG_BIN,args,{env:{LANG:'C'},stdio:['pipe','pipe','pipe',sky?'ignore':'pipe']});
  done=once(encoder,'close');
  let log='',progress='';
  encoder.stdout.on('data',data=>{progress=(progress+data).slice(-3000)});
  encoder.stderr.on('data',data=>{log=(log+data).slice(-1800)});
  encoder.stdio[3]?.on('error',e=>{if(e.code!=='EPIPE')bugs.push(e.code)});
  encoder.stdin.on('error',e=>bugs.push(e.code));
  if(!sky)encoder.stdio[3].end(audio);
  let current=0;
  const chapterShots=[];
  for(const i of frames){
    if(sky){
      if(i%fps===0)assert.equal(fs.statSync(master).dev,volumeId);
      assert.equal(await p.evaluate(t=>window.hapaJourney.sky.sample(t),i/fps),i/fps);
      assert.deepEqual(bugs,[]);
      const png=await p.screenshot({type:'png',clip:still.clip,timeout:5200});
      assert(png.length<3*1024**2);
      if(!encoder.stdin.write(png))await once(encoder.stdin,'drain');
      continue;
    }
    const spec=sample(i);
    if(spec.c!==current){
      assert.equal(fs.statSync(master).dev,volumeId);
      current=spec.c;
      await p.goto(url+'#cluster/'+current);
      await p.waitForFunction(id=>window.hapaJourney?.shot===id,current);
      const key=await p.evaluate(()=>window.hapaJourney.selection);
      assert.equal(key,spec.id);
      chapterShots.push([i,current,key]);
      console.log('Chakra',current,'at',i);
    }
    const result=await p.evaluate(spec=>window.hapaJourney.renderFrame(spec),spec);
    assert.equal(result.id,spec.id);assert(result.media);
    assert.deepEqual(bugs,[]);
    const jpg=await p.screenshot({type:'jpeg',quality:92,timeout:5200});
    assert(jpg.length<1048576);
    if(!encoder.stdin.write(jpg))await once(encoder.stdin,'drain');
  }
  encoder.stdin.end();
  const [code]=await done;
  assert.equal(code,0,log);
  assert.match(progress,/progress=end/);
  assert.equal(Number([...progress.matchAll(/^frame=(\d+)$/gm)].at(-1)?.[1]),frames.length,'incomplete export');
  assert.deepEqual(bugs,[]);
  assert.equal(hash,sha(fs.readFileSync(source)));
  const report={html:hash,generator:sha(fs.readFileSync(__filename)),w,h,fps,frames:frames.length,duration,probe:proof,
    ...(sky?{clip:still.clip,period:still.period,silent:true}:
      {score:score.encodedSha256,cues:cuts.map(([c,id,t])=>({c,id,t})),chapterShots,offset})};
  if(!proof){
    const length=fs.statSync(pending).size;
    assert(length>(sky?65536:1048576)&&length<=cap);
    report.media={filename,bytes:length,digest:sha(fs.readFileSync(pending))};
    fs.renameSync(pending,destination);
  }
  fs.writeFileSync(path.join(base,label+(proof?'-probe':'')+'.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report.media||{probe:report.frames}));
}
timeout=setTimeout(()=>{process.exitCode=1;encoder?.kill('SIGTERM');browser?.close().catch(()=>{})},proof?65000:sky?150000:420000);
main().catch(e=>{console.error(String(e.stack).slice(0,1100));process.exitCode=1})
  .finally(async()=>{
    clearTimeout(timeout);
    if(encoder&&encoder.exitCode==null&&encoder.signalCode==null)encoder.kill('SIGTERM');
    await browser?.close();
  });
