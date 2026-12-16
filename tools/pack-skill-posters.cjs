#!/usr/bin/env node
// Build small inline display copies of selected posters for the isolated reader.
// One offline tab with no page script, no external resource or file:// access.
// One JPEG at a time, pinned by the same digest used in the main map.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const base=path.resolve(__dirname,'../Hapa-Constellations');
const sky=require('../Hapa-Constellations/ecosystem.json');
const out=path.join(__dirname,'journeys/skill-posters.json');
const prior=fs.existsSync(out)?JSON.parse(fs.readFileSync(out,'utf8')):{};
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const members=Object.keys(sky.clips).flatMap(id=>{
  const clip=sky.clips[id];
  if(clip.delivery!=='relative'||clip.classification!=='verified')return [];
  const key=clip.posterDigest;
  assert.match(key,/^[a-f0-9]{64}$/);
  return [key]
});
const keys=[...new Set(members)].sort();
const mode=process.argv[2];
const profile='hapa.skill-posters/1',goal=54*1024;
let browser;
async function main(){
  assert(!process.env.NODE_OPTIONS&&process.execArgv.length===0,'clean invocation required');
  assert(['--probe','--write','--check'].includes(mode),'use --probe, --write or --check');
  assert(keys.length&&keys.length<=80);
  const records={};
  let page,bytes=0,fresh=0;
  const old=prior.schema===profile?prior.members:{};
  for(const key of keys){
    const file=path.join(base,'Clips',key+'.jpg'),f=fs.lstatSync(file);
    assert(f.isFile()&&f.size<=262144,'Expected a bounded JPEG');
    const jpeg=fs.readFileSync(file);
    assert(jpeg[0]===255&&jpeg[1]===216&&digest(jpeg)===key,'Poster digest mismatch');
    let candidate=old[key];
    if(!candidate){
      assert(mode!=='--check','New poster. Run --write, engrave and review.');
      if(!page){
        const {chromium}=require('playwright-core');
        browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:12000,
          args:['--constellations-proof','--no-first-run','--mute-audio','--disable-gpu','--disable-background-networking',
           '--disable-sync','--disable-component-update','--renderer-process-limit=3','--disk-cache-size=1048576','--media-cache-size=1048576']});
        page=await browser.newPage({offline:true});
      }
      // Never re-encode a retained preview. Choose the largest candidate inside
      // the per-entry ceiling, with one decode and at most eight size attempts.
      const item=await page.evaluate(async data=>{
        const img=new Image();
        img.src='data:image/jpeg;base64,'+data;
        await img.decode();
        if(img.width*img.height>2400000)throw Error('Unexpected source dimensions');
        const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
        for(const [width,q] of [[216,.64],[192,.51],[170,.42],[154,.34],[136,.29],[116,.22],[102,.2],[96,.14]]){
          canvas.width=Math.min(img.width,width);
          canvas.height=Math.round(canvas.width*img.height/img.width);
          ctx.imageSmoothingQuality='high';
          ctx.drawImage(img,0,0,canvas.width,canvas.height);
          const url=canvas.toDataURL('image/webp',q);
          const [prefix,payload]=url.split(',');
          if(prefix!=='data:image/webp;base64')throw Error('WebP unavailable');
          if(atob(payload).length<=1380)return {width:canvas.width,height:canvas.height,q,payload}
        }
        throw Error('Review density for poster')
      },jpeg.toString('base64'));
      candidate={...item,digest:digest(Buffer.from(item.payload,'base64'))};
      fresh++
    }
    const blob=Buffer.from(candidate.payload,'base64');
    assert(blob.length<=1380&&blob.toString('ascii',8,12)==='WEBP'&&digest(blob)===candidate.digest);
    records[key]=candidate;
    bytes+=blob.length;
    if(mode==='--probe')break
  }
  const buf=Buffer.from(JSON.stringify({schema:profile,members:records})+'\n');
  console.log(JSON.stringify({count:Object.keys(records).length,bytes,limit:goal,fresh,
    widths:Object.values(records).map(r=>r.width),serialized:buf.length}));
  assert(bytes<=goal&&buf.length<=85000,'Check inline display budget.');
  if(mode==='--check')assert.deepEqual(prior,{schema:profile,members:records});
  if(mode==='--write'&&(!fs.existsSync(out)||!fs.readFileSync(out).equals(buf))){
    const tmp=out+'.rendering';
    fs.writeFileSync(tmp,buf,{flag:'wx'});fs.renameSync(tmp,out)
  }
}
const stop=setTimeout(()=>{process.exitCode=1;browser?.close().catch(()=>{})},45000);
main().catch(e=>{process.exitCode=1;console.error(e.message.slice(0,190))})
.finally(async()=>{clearTimeout(stop);await browser?.close()});
