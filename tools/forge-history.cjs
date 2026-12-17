#!/usr/bin/env node
// Combine named owner aggregate receipts only. No source traversal here.
'use strict';
const path=require('node:path'),{load,input}=require('./selves.cjs');
const H=require('./journeys/chakra-history.js'),{privateStat,exclusive}=require('./forge-local.cjs');
const read=file=>{privateStat(file);return input(file,H.limit)};
async function check(file,c){
  return H.verify(c||await load(),read(file))
}
async function run([action,source,target,period,...other]){
  process.umask(0o077);
  if(action==='join'&&source&&target&&!period){
    const c=await load();
    privateStat(source,true);privateStat(path.dirname(target),true);
    const rows=(key,id)=>read(path.join(source,key+'-'+id+'.private.json'));
    const value=await H.verify(c,{schema:H.schema,areas:c.selves.map(s=>({
      study:rows('study',s.id),route:rows('route',s.id)
    }))});
    exclusive(target,JSON.stringify(value)+'\n');
    return H.compare(await check(target,c))
  }
  if(action==='compare'&&source&&!other.length)return H.compare(await check(source),target,period);
  throw Error('Use join PRIVATE_FOLDER NEW_REPORT or compare REPORT [all|SELF] [overall|earlier|later].')
}
module.exports={check,run};
if(require.main===module)run(process.argv.slice(2)).then(v=>console.log(JSON.stringify(v,null,2)))
  .catch(e=>{console.error(e.message);process.exitCode=1});
