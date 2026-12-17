// Scores from the same model and prompts. Display the lead, union and actual
// constrained lead separately rather than silently substituting a team vote.
function makeForgeCouncil(tools){
  'use strict';
  const {c,council,answerStudy,S,role,record,get,num,e,fmt,icon,btn,kicker,portrait,opt,paint,say}=tools;
  const {report:r}=council;
  const tasks=new Map([...council.questions,...answerStudy.questions].map(x=>[x.task.id,x]));
  const sets=[
    ['new-8192','New pairs · 8,192 B'],['new-4096','New pairs · 4,096 B'],
    ['empty-8192','Partner has no records'],['wrong-8192','Partner has unrelated records'],
    ['known-8192','Earlier pairs · 8,192 B'],['known-4096','Earlier pairs · 4,096 B'],['solo-1536','Solo control · 1,536 B']
  ];
  let group=null,active=0;
  const rows=()=>r.rows.filter(x=>x.group+'-'+x.budget===group);
  function open(params){
    group=params.get('council');
    if(!sets.some(t=>t[0]===group))group=null;
    const n=Number(params.get('row'));
    active=Number.isSafeInteger(n)&&n>=0&&n<rows().length?n:0
  }
  const same=(need,ids)=>S.json(need.slice().sort())===S.json([...new Set(ids)].sort());
  const names=keys=>keys.map(id=>c.selves.map(s=>record(s.id,id)).find(Boolean)?.name||id).join(' + ');
  function render(){
    if(!group)return '';
    const q=rows(),row=q[active],{task}=tasks.get(row.task),{order,lead,joint}=row;
    const member=order[1],two=!!member,held=['wrong','empty'].includes(row.group);
    const other=row.support.flat(),both=[...new Set([...lead,...other])],x=r.grouped[group];
    const label=held?'Correct decline':'Exact answer';
    const score=(caption,n,ids,subtitle)=>`<section class="co-answer">
      ${kicker(caption)}<strong>${num(n)}/${num(x.n)} <span>${held?'declined':'correct'}</span></strong>
      <div class="ar-line"><i style="width:${100*n/x.n}%"></i></div>
      <p>${e(subtitle)}</p><p>${e(names(ids)||'No selection')}</p>
      <b class="${held?!ids.length?'is-yes':'is-no':same(task.need,ids)?'is-yes':'is-no'}">${held?(ids.length?'Answered with incomplete evidence':label):!ids.length?'Declined':same(task.need,ids)?label:ids.length<task.need.length?'Incomplete':'Wrong selection'}</b></section>`;
    const person=(id,position,message)=>`<div class="co-member" style="--tone:${get(id).color}">
        ${portrait(id,'fg-mini')}<div>${kicker(position+' · '+get(id).name)}
        <h2>${role(id)}</h2><p>${e(message)}</p></div>
      </div>`;
    const source=two?row.received?'The lead saw both required records.':row.available?'One record was lost during the handoff.':'The team never received both required records.':
      row.received?'The record was available.':'The needed record was missing.';
    const plain=q.filter(v=>!v.lead.length).length,combined=q.filter(v=>!v.lead.length&&!v.support.flat().length).length;
    const status=held?`One required tool is outside this team’s evidence. A complete answer is impossible. The two-source reader offered ${x.wrong} wrong pairs in ${x.n} attempts.`:
      two?`${x.available} of ${x.n} attempts had both records. Both reached the lead on ${x.reached}. The two-source reader declined ${x.declined} and returned ${x.wrong} wrong pairs.`:'One tool was needed. The two-source rule stays off for solo answers.';
    return `<section class="ar-page co-page">
      <div class="ar-heading"><div>${kicker('Model lab &nbsp; / &nbsp; Team answers')}
        <h1>Can two voices answer together?</h1>
        <p>Each specialist reads its own evidence. The partner speaks first. We kept the messages fixed and changed what the lead could return. Two sources can still support a wrong guess.</p></div>
        <a class="fg-link" href="#forge/lab">← Model lab</a>
      </div>
      ${r.edition===c.revision?'':'<p class="fg-refusal">This uses an earlier source edition.</p>'}
      <div class="co-controls"><label>Study<select id="co-set" data-arena="co-set">${sets.map(v=>opt(...v,group)).join('')}</select></label>
        <p>${e(status)}</p>${btn('co-data',icon('open')+' Get data','fg-line')}</div>
      <div class="fg-surface co-plate"><div class="ar-browse" aria-label="Choose an attempt">
        ${q.map((v,i)=>btn('co-row:'+i,String(i+1),'fg-small',`aria-label="Attempt ${i+1}" aria-pressed="${i===active}"`)).join('')}
        </div>
        <p class="ar-quote">${e(task.q)}</p><p>Expected · <b>${e(names(task.need))}</b></p>
        <div class="co-line">
          ${member?person(member,'Partner',row.group==='empty'?'No records allowed.':'Sent '+(names(other)||'no selection'))+icon('arrow'):''}
          ${person(order[0],two?'Lead':'Solo',source)}
        </div>
        <p>Each score covers the whole set. The selections below it are for attempt ${active+1}.</p>
        <div class="co-answers">
          ${score('Original reader',held?plain:x.lead,lead,'The model can stop after a single choice.')}
          ${score('Combined choices',held?combined:x.combined,both,'Keep every distinct choice made by the original team.')}
          ${score('Two sources',held?x.declined:x.joint,joint,two?'The lead chooses two tools from separate members or declines.':'A solo answer uses the original menu.')}
        </div>
        <p class="fg-muted">${num(row.input)} input tokens in each run. Original output ${row.output[0]} tokens, two-source output ${row.output[1]}. Combining choices uses no extra call.</p>
      </div>
      <details class="co-how"><summary>What changed between the runs?</summary>
        <p>Both runs use the same Qwen4 weights, tool names first, a fixed reader and the same task, role and packet limits. The decoder restricts which tokens the lead can choose. A complete team answer must cite two distinct tools that can be traced to different members. A match does not prove that the selections are relevant. Empty brackets mean a decline.</p>
        <p>With missing evidence we score declines separately. Even one supported choice is a partial answer and counts as an answer here. It is different from returning a wrong complete pair. These are retrieval experiments, never authority to open a private record.</p>
        <code>${row.key}</code></details>
      <div class="rc-links">${r.replays.map(({id,title,spec})=>`<a href="#forge/trials?replay=${id}">
        ${portrait(spec.teams[0].members.at(-1).who,'fg-mini')}<span>${kicker('Replay the exact choices')}
        <b>${e(title)}</b><small>Both lead orders in Trials</small></span>${icon('arrow')}</a>`).join('')}</div>
    </section>`
  }
  function change(set,i,fromList){
    S.insist(sets.some(s=>s[0]===set),'Unknown study.');
    group=set;active=i;
    S.insist(rows()[active],'Unknown attempt.');
    try{history.replaceState(history.state,'','#forge/lab?council='+group+'&row='+i)}catch{}
    paint(fromList?'#co-set':'[data-fg="co-row:'+i+'"]');
    const v=rows()[i];
    say('Attempt '+(i+1)+'. '+(v.joint.length?'Two-source answer '+names(v.joint):'The two-source reader declined.'))
  }
  return {open,render,select:k=>change(k,0,true),step:i=>change(group,i)}
}
