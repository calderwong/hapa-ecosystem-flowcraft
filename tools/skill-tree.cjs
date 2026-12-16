#!/usr/bin/env node
// Offline interface. Use the same matching and ranking rules as the résumé.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {model,compare,card}=require('./journeys/talents.js');
const disciplines=require('./journeys/disciplines.json');
function readTree(dir=path.join(__dirname,'..','Hapa-Constellations')){
  const read=file=>JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'));
  const sky=read('ecosystem.json'),packet=read('Living-Resume.json');
  if(sky.origins.source.revision!==packet.source.revision)throw Error('Source revision mismatch');
  return model(sky,packet.records,disciplines)
}
if(require.main===module){
  const [cmd,...args]=process.argv.slice(2);
  try{
    const t=readTree();
    let result;
    if(cmd==='--all'&&!args.length)result=t;
    else if(cmd==='--loadout')result=compare(t,args);
    else if(cmd==='--card')result=card(compare(t,args.slice(1)),args[0]);
    else if(!cmd)result={schema:t.schema,asOf:t.asOf,source:t.source,totals:t.totals,areas:t.areas,builds:t.builds};
    else throw Error('Use node tools/skill-tree.cjs [--all | --loadout ID [ID [ID]] | --card KEY ID [ID [ID]]]');
    process.stdout.write(JSON.stringify(result,null,2)+'\n')
  }catch(e){console.error(e.message);process.exitCode=1}
}
module.exports={readTree,compare,card};
