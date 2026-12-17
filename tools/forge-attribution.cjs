#!/usr/bin/env node
// Read only private, count-only reports. The model is a separate local operation.
'use strict';
const {load,input}=require('./selves.cjs'),{privateStat}=require('./forge-local.cjs');
const A=require('./journeys/chakra-attribution.js');
async function check(file,c){
  privateStat(file);
  return A.verify(c||await load(),input(file,A.limit))
}
async function run([file,area,...extra]){
  if(!file||extra.length)throw Error('Use REPORT [all|SELF].');
  return A.compare(await check(file),area)
}
module.exports={check,run};
if(require.main===module)run(process.argv.slice(2)).then(x=>console.log(JSON.stringify(x,null,2)))
  .catch(()=>{console.error('Use an owner-only, current attribution report and a known Self.');process.exitCode=1});
