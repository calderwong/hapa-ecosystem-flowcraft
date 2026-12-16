#!/usr/bin/env node
// Offline interface. Use the same matching and ranking rules as the résumé.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {model,compare,card,activity,activityPair,turnFilter,filterTree,evidence}=require('./journeys/talents.js');
const disciplines=require('./journeys/disciplines.json');
function readTree(dir=path.join(__dirname,'..','Hapa-Constellations'),{legacy=false}={}){
  const read=file=>JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'));
  const sky=read('ecosystem.json'),packet=read('Living-Resume.json');
  if(sky.origins.source.revision!==packet.source.revision)throw Error('Source revision mismatch');
  const name='Skill-Activity.json';
  const activity=!legacy&&fs.existsSync(path.join(dir,name))?read(name):null;
  return model(sky,packet.records,disciplines,activity,require('./journeys/activity-subjects.json'),require('./journeys/project-roles.json'))
}
if(require.main===module){
  const [cmd,...args]=process.argv.slice(2);
  try{
    const source=readTree();
    const role=args[0]==='--role'?args.splice(0,2):null;
    if(role&&(role.length!==2||!['--card','--loadout'].includes(cmd)))throw Error('Use --role q, d or r with --card or --loadout.');
    const t=role?filterTree(source,role[1]):source;
    let result;
    if(cmd==='--all'&&!args.length)result=t;
    else if(cmd==='--evidence'&&args.length===1)result=evidence(t,JSON.parse(args[0]));
    else if(cmd==='--turn-filter'&&(args.length===1||args.length===2))
      result=turnFilter(t,args[0],args.length===2?JSON.parse(args[1]):{});
    else if(cmd==='--compare'&&args.length===2)result=activityPair(t,...args);
    else if(cmd==='--activity'&&args.length<=1)result=activity(t,args[0]);
    else if(cmd==='--loadout')result=compare(t,args);
    else if(cmd==='--card')result=card(compare(t,args.slice(1)),args[0]);
    else if(!cmd)result={schema:t.schema,asOf:t.asOf,source:t.source,totals:t.totals,areas:t.areas,builds:t.builds};
    else throw Error('Use node tools/skill-tree.cjs [--all | --evidence OPTIONS_JSON | --activity [NAME] | --compare START OTHER | --turn-filter ACTIVITY [OPTIONS_JSON] | --loadout [--role ROLE] ID [ID [ID]] | --card [--role ROLE] KEY ID [ID [ID]]]');
    process.stdout.write(JSON.stringify(result,null,2)+'\n')
  }catch(e){console.error(e.message);process.exitCode=1}
}
module.exports={readTree,compare,card,filterTree,evidence};
