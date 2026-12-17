#!/usr/bin/env node
// This command checks files. Reading the underlying sources still requires
// the owner interface and a current grant for each seat.
'use strict';
const {parseArgs}=require('node:util'),{load,input}=require('./selves.cjs');
const F=require('./journeys/chakra-formation.js'),W=require('./journeys/chakra-workshop.js');
const {insist}=require('./journeys/chakra-source.js');
async function run(c,args){
  const {positionals:[cmd,file,...rest],values:v}=parseArgs({args,allowPositionals:true,options:{
    task:{type:'string'},report:{type:'string',multiple:true},budget:{type:'string'},seat:{type:'string'},choice:{type:'string'}
  }});
  insist(file&&!rest.length&&['start','update','result','build'].includes(cmd),'Use start TEAM --task TEXT, update STUDY --report FILE, result STUDY or build STUDY --seat ID [--choice best].');
  const allowed={start:['task'],update:['report','budget'],result:[],build:['seat','choice']};
  insist(Object.keys(v).every(k=>allowed[cmd].includes(k)),'Unexpected option.');
  const src=input(file,131072);
  if(cmd==='start'){
    const team=src.schema===W.format?W.setup(c,src).value:src;
    return F.study(c,team,v.task,Array(W.party(c,team).members.length).fill(null))
  }
  const checked=await F.verify(c,src);
  const {team,task,result,reports}=checked;
  if(cmd==='result')return {digest:checked.digest,...result};
  if(cmd==='update'){
    const used=new Set();
    for(const file of v.report||[]){
      const row=input(file,32768);
      const i=team.members.findIndex(b=>b.who===row.self);
      insist(i>=0&&!used.has(i),'Expected one comparison per named seat.');
      used.add(i);reports[i]=row
    }
    if(v.budget!==undefined)team.budget=Number(v.budget);
    return F.study(c,team,task,reports)
  }
  const i=team.members.findIndex(m=>m.who===v.seat);
  const key=v.choice,choice=key==='best'?result.best:F.goals.includes(key)?result.least?.[key]:null;
  insist(i>=0&&(key===undefined||choice?.seats[i]),'Select a measured setting or omit --choice for the reference build.');
  return F.seat(c,team,task,i,reports[i],choice?.seats[i])
}
if(require.main===module)load().then(c=>run(c,process.argv.slice(2))).then(r=>console.log(JSON.stringify(r)))
  .catch(e=>{console.error(e instanceof SyntaxError||e.code?'Unable to read a bounded Forge file.':e.message);process.exitCode=1});
module.exports={run};
