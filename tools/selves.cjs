#!/usr/bin/env node
// Offline adapter for the same readers embedded in the Constellations app.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const S=require('./journeys/chakra-source.js'),{readTree}=require('./skill-tree.cjs');
const {turnFilter}=require('./journeys/talents.js');
async function load(dir=path.join(__dirname,'..','Hapa-Constellations')){
  const sky=JSON.parse(fs.readFileSync(path.join(dir,'ecosystem.json'),'utf8'));
  const data=fs.readFileSync(path.join(dir,'Living-Resume.json'));
  S.insist(crypto.createHash('sha256').update(data).digest('hex')===sky.origins.digest,'Résumé bytes differ from the current map');
  return S.collect({sky,packet:JSON.parse(data),tree:readTree(dir),
    primer:require('./journeys/primer.json'),turnFilter})
}
async function run([command='catalog',...args]){
  const c=await load();
  if(command==='catalog'&&!args.length)return S.summary(c);
  if(command==='self'&&args.length===1)return S.choose(c,args[0]);
  if(command==='records'&&args.length===1)return {revision:c.revision,rows:c.view(args[0])};
  if(command==='resolve'&&args.length===3)return c.resolve({who:args[0],id:args[1],atRevision:args[2]});
  throw Error('Use catalog | self ID | records ID | resolve ID RECORD REVISION')
}
if(require.main===module)run(process.argv.slice(2)).then(result=>console.log(JSON.stringify(result,null,2)))
  .catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={load,run};
