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
const ownerPlan=S.ownerPlan;
const C=require('./journeys/chakra-context.js');
const T=require('./journeys/chakra-trials.js');
const W=require('./journeys/chakra-workshop.js');
const D=require('./journeys/chakra-draft.js');
function input(pathname,limit=1024*1024){
  const f=fs.openSync(pathname,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
  try{
    const st=fs.fstatSync(f);
    S.insist(st.isFile()&&st.size<=limit,'Provide a regular, bounded configuration');
    return JSON.parse(fs.readFileSync(f,'utf8'))
  }finally{fs.closeSync(f)}
}
async function run([command='catalog',...args]){
  const c=await load();
  if(command==='cases'&&!args.length)return {revision:c.revision,questions:T.all(c)};
  if(command==='decisions'&&!args.length){
    const data={first:require('./journeys/chakra-decisions.json'),repeat:require('./journeys/chakra-settings-repeat.json'),
      transfer:require('./journeys/chakra-settings-transfer.json')};
    return {current:Object.values(data).every(v=>v.edition===c.revision),data}
  }
  if(['setting','setting-source'].includes(command)&&args.length===1){
    const v=input(args[0]),state=require('./journeys/chakra-state.js');
    return command==='setting'?state.settings(v.rows,v.query,v.cap):state.reopen(v.rows,v.packet)
  }
  if(command==='controls'&&!args.length)return {kind:'synthetic policy probes',checks:T.policyTests()};
  if(command==='draft'&&args.length>=1&&args.length<=2)return D.run(c,D.request(c,'draft',args[0],Number(args[1]||8192)));
  if(command==='league'&&args.length>=1&&args.length<=2)return D.run(c,D.request(c,'league',args[0].split(','),Number(args[1]||8192)));
  if(command==='lineups'&&args.length===1)return D.run(c,input(args[0]));
  if(command==='ranking-questions'&&!args.length){
    const areas={};
    for(const s of c.selves){
      const base=W.request(c,C.build(c,s.id),undefined,1);
      base.front.evidence=[];
      const titles=Object.fromEntries(c.view(s.id).filter(r=>r.kind==='project'&&r.primary===s.id)
        .map(r=>[r.id.slice(8),r.name]));
      areas[s.id]={base,titles}
    }
    return {revision:c.revision,edition:c.edition.activity,areas}
  }
  if(command==='filters'&&args.length===1)return W.filters(c,args[0]);
  if(command==='lookup'&&args.length===2)return W.lookup(c,...args);
  if(command==='match'&&args.length>=2&&args.length<=3)return D.trial(c,input(args[0]),args.slice(1).map(Number));
  if(command==='trial'&&args.length===1)return W.run(c,input(args[0]));
  if(command==='sweep'&&args.length===1)return W.sweep(c,input(args[0]),[1024,1536,2048,3072,4096,8192,16384,32768,65536]);
  if(['owner-budgets','owner-budgets-v1'].includes(command)&&args.length===1){
    const entry=W.parse(c,JSON.stringify(input(args[0])));
    S.insist(entry.kind==='build','Owner recall requires one build.');
    return W.ownerPlan(c,entry.value,command.endsWith('-v1')?1:2)
  }
  if(['owner-request','owner-request-v1'].includes(command)&&args.length>=1&&args.length<=2){
    const entry=W.parse(c,JSON.stringify(input(args[0])));
    S.insist(entry.kind==='build','Owner recall is scoped to one Self at a time.');
    return W.request(c,entry.value,args[1],command.endsWith('-v1')?1:2)
  }
  if(command==='setup'&&args.length===1)return W.parse(c,JSON.stringify(input(args[0])));
  if(command==='council'&&!args.length){
    const report=require('./journeys/chakra-council-results.json');
    return {current:report.edition===c.revision,questions:[...require('./journeys/chakra-council.json'),...require('./journeys/chakra-answers.json')],report}
  }
  if(command==='tool-study'&&!args.length){
    const report=require('./journeys/chakra-answer-results.json');
    return {current:report.edition===c.revision,questions:require('./journeys/chakra-answers.json'),report}
  }
  if(command==='study'&&!args.length)return study(c);
  if(command==='build'&&args.length>=1&&args.length<=2)return C.build(c,args[0],args[1]?input(args[1]):{});
  if(command==='pack'&&args.length>=1&&args.length<=2)return C.pack(c,input(args[0]),args[1]);
  if(command==='search'&&args.length===2)return C.lookup(c,input(args[0]),args[1]);
  if(command==='open'&&args.length===3)return C.expand(c,input(args[0]),args[1],args[2]);
  if(command==='owner-plan'&&!args.length)return ownerPlan(c);
  if(command==='catalog'&&!args.length)return S.summary(c);
  if(command==='self'&&args.length===1)return S.choose(c,args[0]);
  if(command==='records'&&args.length===1)return {revision:c.revision,rows:c.view(args[0])};
  if(command==='resolve'&&args.length===3)return c.resolve({who:args[0],id:args[1],atRevision:args[2]});
  throw Error('Use catalog | cases | controls | draft GOAL [BYTES] | league TASK_IDS [BYTES] | lineups INPUT | match INPUT A [B] | trial JSON | sweep JSON | setup JSON | study | council | tool-study | build ID [CONFIG] | pack BUILD [QUERY] | search BUILD QUERY | filters SELF | lookup SELF RECORD | open BUILD RECORD REVISION | owner-plan | owner-budgets BUILD | owner-request BUILD [QUERY] | self ID | records ID | resolve ID RECORD REVISION')
}
function study(c){
  const qs=T.cases(c).filter(q=>q.split==='practice'),rows=[];
  for(const mode of C.modes){
    for(const budget of mode==='full'?[C.maxBytes]:mode==='bare'?[4096]:[1024,1536,2048,3072,4096,8192]){
      const parts=qs.map(q=>{
        const member=C.build(c,q.home,{mode,budget});
        return T.run(c,[T.party(c,[member],budget)],[q]).sides[0].rows[0]
      });
      const {cases,completed,refused,completeSupport,bytes}=T.summarize(parts);
      rows.push({mode,budget,cases,completed,refused,completeSupport,bytes,
        detail:parts.map(p=>({id:p.id,status:p.status,found:p.found,bytes:p.bytes}))})
    }
  }
  return {kind:'evidence-delivery',revision:c.revision,split:'practice',unit:'UTF-8 bytes',rows}
}
if(require.main===module)run(process.argv.slice(2)).then(result=>console.log(JSON.stringify(result,null,2)))
  .catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={load,run,ownerPlan,input,study};
