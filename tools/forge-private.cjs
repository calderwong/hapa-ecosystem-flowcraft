// A short-lived display for the explicit local operator. Source text never
// enters map JavaScript, a page URL, the download service or an answer log.
'use strict';
const {randomBytes,randomInt}=require('node:crypto');
const fs=require('node:fs'),scores=require('./forge-scores.cjs');
const Q=require('./forge-consult.cjs'),S=require('./journeys/chakra-source.js');
const {insist}=S;
const origin='https://reading.invalid/';
const headers=Object.freeze({'Content-Security-Policy':"sandbox; default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors https://forge.invalid",
  'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
const text=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const styles=`
  *{box-sizing:border-box}
  :root{color-scheme:dark;--sand:#ffda93;--aqua:#92eee0}
  body{margin:0;background:#08101f;color:#dbe7fa;font:16px/1.54 system-ui,sans-serif;overflow-wrap:anywhere}
  main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(315px,100%),1fr));gap:18px;padding:17px}
  section{min-width:0}
  h1,h2{color:#fff3d7;font:normal 1.68rem/1.15 Georgia,serif;text-wrap:balance;margin:4px 0 12px}
  h2{font-size:1.35rem;color:var(--aqua)}
  small,.sub{font:600 .78rem/1.55 ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase;color:var(--sand)}
  p{margin:8px 0}
  .dim{font-size:.86rem;color:#b6c7df}
  article{border:1px solid #2c435c;border-top-color:#746344;padding:16px;margin-bottom:12px;
    background:radial-gradient(ellipse at 100% 0%,#19334b80,transparent 60%),#0e192b}
  summary{cursor:pointer;padding:10px 0;color:var(--sand);font-size:.91rem}
  summary:focus-visible{outline:2px solid var(--aqua);outline-offset:2px}
  details{border-top:1px solid #2c435c}
  details p{border-left:2px solid var(--aqua);padding-left:12px;margin:4px 0 14px}
  .passage{white-space:pre-wrap;unicode-bidi:plaintext}
  .warn{color:#ffb095}
  strong{color:var(--aqua)}
  mark{background:#284951;color:#f3fefb;padding:1px 0}
  .answer{color:#f5f7fb;white-space:pre-wrap;unicode-bidi:plaintext}
  @media(max-width:420px){body{font-size:15px}main{padding:10px;gap:10px}article{padding:12px}}
`;
const documentFor=(title,body)=>'<!doctype html><html lang="en"><head><meta charset="utf-8">'+
  '<meta name="viewport" content="width=device-width,initial-scale=1"><title>'+text(title)+'</title><style>'+styles+
  '</style></head><body><main>'+body+'</main></body></html>';
const groups={H:'Human input',R:'Assistant reply',N:'Earlier interpretation'};
const note={
  no_match:'No linked original matched these settings. For an exact project name, check that the selected side actually named it.',
  no_original_fits:'Matching originals were too large for this limit. Try Distill or give this member more room.',
  increase_context:'No room for a passage. Raise this member’s allowance.',
  referenced:'All cited labels were in this prompt. Check what the words support.',
  unknown_reference:'A citation could not be matched. Check each statement before using it.',
  empty:'The model returned no readable words.',unreferenced:'No matching source was cited. Check the originals.',
  truncated:'The model ran out of output tokens. Treat this answer as incomplete.',
  outside_profile:'The input did not fit the configured model profile.',
  byte_limit:'The model copy did not fit the byte limit. Sources below remain available.',
  token_limit:'The model copy exceeded 10,000 input tokens. Choose a smaller build.'
};
function section(row,i,number,answer,refs){
  if(row.status!=='packed')return '<article><h2>Reader '+(i+1)+'</h2><p>'+text(note[row.status])+'</p></article>';
  const {run}=row;
  insist(answer===!!run&&Array.isArray(row.quotes),'Inconsistent private answer.');
  const labels=new Set(run?.labels||[]);
  const quotes=row.quotes.slice().sort((a,b)=>Number(labels.has(b.label))-Number(labels.has(a.label)));
  const render=q=>{
    const r=q.ref;
    insist(r.who===row.who&&Object.hasOwn(groups,r.letter)&&Number.isSafeInteger(r.start)&&
      [...q.text].length===r.size&&r.size+r.start<=r.length,'Different excerpt.');
    const quoted=labels.has(q.label);
    const at=q.at?.slice(0,10)||'Undated';
    const label='Side '+number+' · Reader '+(i+1)+' · '+q.label+' · '+groups[r.letter];
    refs.push({label,ref:r});
    return '<details'+(quoted||!answer&&r.letter==='H'&&!q.label.includes('.')?' open':'')+'><summary>'+
      (quoted?'<strong>Cited</strong> · ':'')+'['+text(q.label)+'] '+groups[r.letter]+' · '+text(at)+
      (r.length===r.size?' · Whole':' · Characters '+(r.start+1)+'–'+(r.start+r.size)+' of '+r.length)+
      '</summary><p class="passage" dir="auto">'+text(q.text)+'</p></details>'
  };
  return '<article><h2>Reader '+(i+1)+'</h2>'+
    (run?'<p class="answer" dir="auto">'+text(run.text)+'</p><p class="dim '+(run.status==='referenced'?'':'warn')+'">'+
      text(note[run.status]||'No verified response.')+'</p>'+
      (run.masked?'<p class="dim">Some paths, identifiers or other patterns were masked in '+run.masked+' passages for the model.</p>':''):'')+
    '<p class="sub">'+row.returned+' input'+(row.returned===1?'':'s')+' · '+row.whole+' whole · '+row.replies+
    ' replies · '+row.notes+' interpretations</p>'+quotes.map(render).join('')+'</article>'
}
function reading(data,order){
  const refs=[],answer=data.mode==='answer',sides=[];
  const doc=documentFor('Owner reading',order.map((i,index)=>{
    const t=data.teams[i];
    const members=t.members.map(m=>{
      const {who,budget,bytes,status,checked,kept,cues,whole}=m;
      let run;
      if(m.run){
        const {input,output,ms,status,citations,unmatched}=m.run;
        run={input,output,ms,status,citations,unmatched}
      }
      return {who,budget,bytes,status,checked,kept,cues,whole,run,...m.projectLinks?{projectLinks:m.projectLinks}:{}}
    });
    sides.push({position:i,budget:t.budget,widen:!!t.widen,bytes:t.bytes,distinct:t.distinct,members});
    return '<section><small>Side '+(index+1)+'</small><h1>'+(answer?'Answers and sources':'Original passages')+'</h1>'+
      t.members.map((row,j)=>section(row,j,index+1,answer,refs)).join('')+'</section>'
  }).join(''));
  return {doc,refs,sides,overlap:data.overlap}
}
function passage(item,r){
  const {label,ref}=item;
  const textLength=[...r.text].length;
  insist(textLength===r.characters&&r.length===ref.length&&r.checked,'Incomplete window.');
  const start=r.position,end=start+textLength;
  const a=Math.max(start,Math.min(end,ref.start))-start,b=Math.max(start,Math.min(end,ref.start+ref.size))-start;
  const chars=[...r.text],out=(i,j)=>text(chars.slice(i,j).join(''));
  return documentFor('Original source','<section><small>Source verified again</small><h1>'+text(label)+'</h1>'+
    '<p class="dim">Characters '+(start+1)+'–'+end+' of '+r.length+' · '+
    (a<b?'Highlight marks the earlier passage.':'Outside the earlier passage.')+'</p>'+
    '<article class="passage" dir="auto">'+out(0,a)+(a<b?'<mark>'+out(a,b)+'</mark>':'')+out(b)+'</article></section>')
}
const code=()=>randomBytes(24).toString('hex');
function view(c,session,invoke=(cmd,body,signal)=>Q.run(c,session,cmd,body,signal,Q.processOne,true)){
  let pending=new Map(),record=null,version=0;
  function clear(){record=null;version++;pending.clear()}
  function issue(doc){
    const url=origin+code();
    pending.set(url,{doc,until:Date.now()+12000});
    if(pending.size>3)pending.delete(pending.keys().next().value);
    return url
  }
  function take(url){
    const held=pending.get(url);
    pending.delete(url);
    return held&&Date.now()<held.until&&record&&Date.now()<record.until&&!fs.existsSync(session.home.stop)?held.doc:null
  }
  const current=id=>record&&id===record.id&&Date.now()<record.until&&!fs.existsSync(session.home.stop);
  async function run(spec,mode,signal){
    const before=version;
    const active=()=>!signal.aborted&&before===version;
    if(mode==='source'){
      insist(spec&&Object.keys(spec).sort().join(',')==='id,index,position'&&current(spec.id)&&
        Number.isInteger(spec.index)&&spec.index>=0&&spec.index<record.refs.length,'Invalid request.');
      const {ref}=record.refs[spec.index],position=spec.position;
      insist(Number.isSafeInteger(position)&&position>=0&&position<ref.length,'Outside source.');
      const msg={schema:Q.schema,edition:c.edition.activity,revision:c.revision,ref,position};
      const r=await invoke(mode,msg,signal);
      insist(active()&&current(spec.id),'Reading closed.');
      return {url:issue(passage(record.refs[spec.index],r)),start:r.position,end:position+r.characters}
    }
    insist(['answer','read'].includes(mode)&&spec&&Object.keys(spec).sort().join(',')==='options,question','Invalid operation.');
    const req=Q.prepare(c,spec.question,spec.options);
    clear();
    const serial=version;
    const data=await invoke(mode,req,signal);
    insist(serial===version&&!signal.aborted&&data.mode===mode&&data.detailed,'Reading closed.');
    const order=data.teams.map((_,i)=>i);
    if(order.length===2&&randomInt(2))order.reverse();
    const {doc,refs,sides,overlap}=reading(data,order);
    record={id:code(),until:Date.now()+12*60*1000,refs,sides,overlap,order,
      point:scores.observe(c,session,spec,req,data)};
    return {url:issue(doc),id:record.id,until:record.until,
      sources:refs.map(({label,ref:r})=>({label,start:r.start,length:r.length})),sides:sides.length}
  }
  const reveal=(id,marks=[])=>{
    insist(current(id),'Reading closed.');
    if(!record.judged)record.judged=scores.judge(record.point,record.order,marks);
    return {sides:record.sides,overlap:record.overlap}
  };
  const save=(id,book)=>{
    insist(current(id)&&record.judged,'Reveal this reading first.');
    return record.saved??=book.add(record.judged)
  };
  return {take,run,clear,reveal,save}
}
module.exports={view,origin,headers,reading,passage};
