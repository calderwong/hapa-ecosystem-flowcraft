// Explicit local measurements. The renderer can submit grader choices only,
// never a score, a filename, an ID to retrieve, a cost or a prompt to store.
'use strict';
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const {privateStat,exclusive}=require('./forge-local.cjs'),{input}=require('./selves.cjs');
const selfIds=['world','creation','self','execution','voice','mind','soul'];
const {json,insist}=require('./journeys/chakra-source.js');
const {modes}=require('./journeys/chakra-context.js');
const schema='hapa.chakra-local-score/1';
const stem=/^memory-score-([a-f0-9]{32})\.json$/;
const digest=v=>crypto.createHash('sha256').update(json(v)).digest('hex');
const stamp=(salt,v)=>crypto.createHmac('sha256',salt).update(json(v)).digest('hex');
const method=digest(['chakra_recall.py','forge_consult.py','chakra_consult_model.py','journeys/chakra-consult.js','journeys/chakra-workshop.js','journeys/chakra-field.js','forge-scores.cjs']
  .map(file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,file))).digest('hex')));
const sum=(items,f)=>items.reduce((n,i)=>n+f(i),0);
const options=['','a','b','both','neither'];

// Produce an inert measurement immediately, then discard the question and
// individual run objects. No raw answer, quote, ID or label is needed later.
function observe(c,ctx,spec,req,data){
  const models=new Set();
  const sides=data.teams.map((t,i)=>{
    const initial=spec.question.teams[i]||spec.question.teams[0];
    const targets=req.teams[i].members.map(m=>m.target);
    const members=t.members.map((m,j)=>{
      const b=initial.members[j],run=m.run;
      if(run?.runtime)models.add(run.runtime);
      return {who:b.who,mode:b.mode,cap:m.budget,...targets[j]?{focused:true}:{}}
    });
    const used=t.members.map(m=>m.run).filter(r=>Number.isSafeInteger(r?.input));
    const links=t.members.flatMap(m=>m.projectLinks||[]);
    const settings={members,cap:t.budget,wider:!!t.widen};
    const result={
      probed:links.length,direct:links.filter(x=>x==='input').length,
      responder:links.filter(x=>x.startsWith('reply')).length,omitted:links.filter(x=>x==='reply_not_packed').length,
      bytes:t.bytes,distinct:t.distinct,selected:sum(t.members,m=>m.checked),
      missing:t.members.filter(m=>m.status!=='packed').length,
      measured:used.length,input:sum(used,r=>r.input),output:sum(used,r=>r.output),
      ms:sum(used,r=>r.ms),cut:used.filter(r=>r.status==='truncated').length,
      unknown:sum(used,r=>r.unmatched)
    };
    return {settings,result,configuration:digest([initial,settings,targets])}
  });
  insist(models.size<=1,'Inconsistent models.');
  const layout={mode:data.mode,layers:req.layers,policy:req.policy,limit:req.limit,sides:sides.map(x=>x.settings)};
  const setup=digest([schema,c.revision,c.edition.activity,method,ctx.memory?.pin,ctx.home.pin,[...models],
    layout,sides.map(x=>x.configuration),spec.question.criteria]);
  return {schema,setup,layout,question:digest(spec.question.task),dimensions:spec.question.criteria.length,
    run:crypto.randomBytes(16).toString('hex'),at:Date.now(),overlap:data.overlap,results:sides.map(x=>x.result)}
}

function judge(point,order,choices){
  const n=point.results.length;
  insist(Array.isArray(choices)&&choices.length===(n===1?0:point.dimensions)&&
    choices.every(v=>options.includes(v))&&order.length===n&&order.slice().sort().every((k,i)=>i===k),
    'Unknown assessment.');
  // Map hidden 1/2 back to the original A/B order. No selection stays empty.
  const marks=choices.map(v=>v==='a'||v==='b'?['a','b'][order[v==='a'?0:1]]:v);
  return {...point,marks}
}
const fields=['probed','direct','responder','omitted','bytes','distinct','selected','missing','measured','input','output','ms','cut','unknown'];
// A bounded count-only schema on both sides of persistence. Even an
// unexpected value from a local adapter must not become a free-text field.
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(' ')===[...keys].sort().join(' ');
const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=2**31;
function checked(point){
  const {layout:l,results,overlap,marks}=point;
  insist(exact(point,['schema','setup','layout','question','dimensions','run','at','overlap','results','marks'])&&
    point.schema===schema&&typeof point.run==='string'&&/^[a-f0-9]{32}$/.test(point.run)&&
    [point.question,point.setup].every(k=>typeof k==='string'&&/^[a-f0-9]{64}$/.test(k))&&
    Number.isSafeInteger(point.at)&&point.at>0&&point.at<=8640000000000000&&
    count(point.dimensions)&&point.dimensions<=20&&
    exact(l,['mode','layers','policy','limit','sides'])&&['read','answer'].includes(l.mode)&&
    ['inputs','replies','notes'].includes(l.layers)&&['standard','balance','protect'].includes(l.policy)&&
    [1,2,3,4,'six'].includes(l.limit)&&Array.isArray(l.sides)&&[1,2].includes(l.sides.length)&&
    Array.isArray(results)&&results.length===l.sides.length&&
    (results.length===2?count(overlap)&&results.every(r=>overlap<=r.distinct):overlap===null),'Invalid score.');
  judge(point,results.map((_,i)=>i),marks);
  l.sides.forEach((s,i)=>{
    const r=results[i];
    insist(exact(s,['members','cap','wider'])&&count(s.cap)&&typeof s.wider==='boolean'&&
      Array.isArray(s.members)&&s.members.length>=1&&s.members.length<=3&&
      s.members.every(m=>(exact(m,['who','mode','cap'])||m.focused===true&&exact(m,['who','mode','cap','focused']))&&m.who&&selfIds.includes(m.who)&&modes.includes(m.mode)&&count(m.cap))&&
      ((exact(r,fields)&&fields.every(f=>count(r[f]))&&r.omitted<=r.responder&&
        r.direct+r.responder<=r.probed&&r.probed<=r.selected)||
        (exact(r,fields.slice(4))&&fields.slice(4).every(f=>count(r[f]))))&&
      r.bytes<=s.cap&&r.distinct<=r.selected&&
      r.missing+r.measured<=s.members.length&&r.cut<=r.measured&&
      (l.mode==='answer'||!r.measured),'Invalid measurement.')
  });
  return point
}
function aggregate(points){
  const rows=new Map();
  for(const item of points){
    if(!rows.has(item.setup))rows.set(item.setup,[]);
    rows.get(item.setup).push(item)
  }
  const groups=[];
  for(const list of rows.values()){
    const ordered=list.sort((a,b)=>a.at-b.at||a.run.localeCompare(b.run));
    const selected=new Map();
    for(const p of ordered)selected.set(p.question,p);
    const unique=[...selected.values()],latest=ordered.at(-1);
    const votes={a:0,b:0,both:0,neither:0,unrated:0};
    for(const p of unique)for(const m of p.marks)votes[m||'unrated']++;
    const results=latest.results.map((_,i)=>Object.fromEntries(fields.map(k=>[k,unique.every(p=>Number.isFinite(p.results[i][k]))?sum(unique,p=>p.results[i][k]):null])));
    groups.push({key:latest.setup.slice(0,10),layout:latest.layout,attempts:list.length,questions:unique.length,
      latest:latest.at,votes,overlap:results.length===2?sum(unique,p=>p.overlap):null,results})
  }
  return {attempts:points.length,groups:groups.sort((a,b)=>b.latest-a.latest||a.key.localeCompare(b.key))}
}

// Files use a per-desk random salt. Keyed digests permit equality tests and
// catch changed files here. They are not signatures or proof of who judged.
function book(cfg,space){
  const dir=cfg.dir,keyfile=path.join(dir,'.memory-score-key');
  const scan=()=>{
    privateStat(dir,true);
    const names=fs.readdirSync(dir).filter(f=>f.startsWith('memory-score-'));
    insist(names.every(f=>stem.test(f)),'Unrecognized score file.');
    insist(names.length<=512,'Score file limit.');
    return names
  };
  function key(create){
    if(!fs.existsSync(keyfile)){
      insist(create&&scan().length===0,'Keep the score key with the measurements.');
      exclusive(keyfile,crypto.randomBytes(32))
    }
    insist(privateStat(keyfile).size===32,'Invalid score key.');
    const fd=fs.openSync(keyfile,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
    try{
      const bytes=fs.readFileSync(fd);
      insist(bytes.length===32,'Invalid key length.');
      return bytes
    }finally{fs.closeSync(fd)}
  }
  function add(point){
    insist(!fs.existsSync(cfg.stop)&&space(dir)>720*1024,'Desk paused or full.');
    checked(point);
    const salt=key(true);
    const score={...point,question:stamp(salt,['task',point.question]),setup:stamp(salt,['settings',point.setup])};
    const body=json({score,check:stamp(salt,score)})+'\n';
    insist(Buffer.byteLength(body)<4096,'Measurement too large.');
    const name='memory-score-'+score.run+'.json';
    exclusive(path.join(dir,name),body);
    return {key:score.setup.slice(0,10),saved:true}
  }
  function read(){
    insist(!fs.existsSync(cfg.stop),'Desk paused.');
    const names=scan();
    if(!names.length)return aggregate([]);
    const salt=key(false),points=[];
    for(const name of names){
      const file=path.join(dir,name);
      privateStat(file);
      const v=input(file,4096);
      insist(exact(v,['score','check'])&&v.score?.schema===schema&&v.score.run===name.match(stem)[1]&&v.check===stamp(salt,v.score),
        'A measurement has changed. Check the original local files.');
      points.push(checked(v.score))
    }
    return aggregate(points)
  }
  return {add,read}
}
module.exports={book,observe,judge,aggregate};
if(require.main===module){
  try{
    insist(process.argv.length===4&&process.argv[2]==='--profile','Specify --profile.');
    const cfg=require('./forge-desk.cjs').config(process.argv[3]);
    process.stdout.write(JSON.stringify(book(cfg).read())+'\n')
  }catch{console.error('Check the desk profile, score files, access and STOP status.');process.exitCode=1}
}
