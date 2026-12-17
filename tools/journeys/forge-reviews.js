// Assessments stay in this tab. Explicit export is the only persistence.
function makeReviewShelf(tools){
  'use strict';
  const {c,e,num,kicker,portrait,get,fmt,btn,icon,say,paint,jump,open,again,visible,format}=tools;
  const R=ChakraReviews;
  let summary=null,ticket=0,show=false;
  const count=()=>summary?.kept||0;
  const read=async files=>{
    const request=++ticket;
    try{
      const picked=[...files];
      if(!picked.length)return;
      if(picked.length>R.max||picked.reduce((n,f)=>n+f.size,0)>R.limit+8192)throw Error('Open up to 24 assessments and 3 MiB at once.');
      say('Checking the question, evidence and grades…');
      const items=[];
      for(const file of picked){
        if(ticket!==request||!visible())return;
        items.push(JSON.parse(await file.text()))
      }
      if(ticket===request&&visible())await apply([...summary?.items||[],...items])
    }catch(err){if(ticket===request&&visible())say(err instanceof SyntaxError?'Open a valid assessment file.':err.message)}
  };
  async function apply(items){
    const request=++ticket;
    try{
      const result=items.length?await R.compare(c,items):null;
      if(ticket!==request||!visible())return;
      summary=result;
      const notice=result?.duplicates?num(result.duplicates)+(result.duplicates===1?' repeated assessment skipped.':' repeated assessments skipped.'):'';
      if(!notice&&show){paint('#qa-heading');return}
      if(show){paint('#qa-heading');say(notice)}
      else jump('#forge/ask?reviews=1',notice)
    }catch(err){if(ticket===request&&visible())say(err.message)}
  }
  function add(item){return apply([...(summary?.items||[]),item])}
  function summaryCard(x,i,g){
    const {team:t}=x;
    const name=t.members.map(b=>b.name).join(' + ');
    return `<section class="qa-config" style="--tone:${get(t.members[0].who).color}">
      <div class="qa-byline">
        <div class="qa-lineup">${t.members.map(b=>portrait(b.who,'fg-mini')).join('')}</div>
        <div>${kicker('Build '+(i?'B':'A'))}<h2>${e(name)}</h2></div>
      </div>
      <p>${t.members.map(b=>fmt(b.budget)).join(' + ')} ${t.members.length===1?'member limit':'per member'} · ${fmt(t.budget)} per side</p>
      <details><summary>Build settings and sources</summary>${t.members.map(m=>`<b>${e(m.name)} · ${e(ChakraContext.labels[m.mode])}</b>
        <p>${e(m.mission)}</p><small>${e([...m.skills,...m.pins].join(' · ')||'No equipped items')}</small>`).join('')}
        <code>${x.id}</code></details>
      ${!g.compared?'<p>Waiting for a complete comparison</p>':`<div class="qa-stats">
        <b>${num(x.wins)} ${x.wins===1?'win':'wins'} · ${num(x.ties)} ${x.ties===1?'tie':'ties'} · ${num(x.losses)} ${x.losses===1?'loss':'losses'}</b>
        <span>${num(x.points)} of ${num(g.pointsPossible)} points</span>
        <span class="qa-meter" aria-hidden="true" style="--max:${Math.max(1,...g.sides.map(y=>y.input+y.output))};--in:${x.input};--out:${x.output}"><i></i><i></i></span>
        <span>${num(x.input)} input + ${num(x.output)} output tokens</span>
        <span>${fmt(x.bytes)} total, including ${fmt(x.handoff)} in transfers</span></div>`}
      </section>`
  }
  function remaining(g){
    const identity=a=>tools.S.json(a.map(v=>tools.S.json(v)).sort());
    const settings=identity(g.sides.map(x=>x.team));
    const next=tools.fieldRuns.relay.filter(x=>x.spec.schema===g.program&&identity(x.spec.teams)===settings&&
      !g.rows.some(y=>y.question===x.spec.task));
    if(!next.length)return '';
    return `<div class="qa-continue">Next recorded question ${next.map(x=>`<a class="fg-link" href="#forge/ask?question=${x.id}&format=relay">${e(x.title)} ${icon('arrow')}</a>`).join('')}</div>`
  }
  function group(g,i){
    const winner=g.sides[g.candidate];
    const note=winner?`Build ${g.candidate?'B':'A'} is a lower cost option on these ${g.compared} questions. It matched or improved every rating and used ${num(g.sides[1-g.candidate].input-winner.input)} fewer input tokens. Try it on different work before adopting it.`:g.reason;
    return `<article class="fg-surface qa-board">
      <div class="fg-between"><div>${kicker('Set '+(i+1)+' · '+format(g.program))}<p>${g.compared} compared · ${g.held} set aside</p></div>
        ${btn('qa-reuse:'+i,'New question, same builds '+icon('arrow'),'fg-line')}</div>
      <div class="qa-answers">${g.sides.map((x,j)=>summaryCard(x,j,g)).join('')}</div>
      <p class="qa-recommend">${e(note)}</p>${remaining(g)}
      ${g.rows.map(x=>`<div class="qa-topic"><div>
        <h3>${e(x.question)}</h3>
        <p>${x.reason?e(x.reason):x.data.map((y,k)=>`${k?'B':'A'} · ${y.points}/${2*x.criteria.length} points · ${num(y.input+y.output)} tokens`).join(' &nbsp; / &nbsp; ')}</p>
        ${x.data?.map((d,i)=>!d.supportCut&&d.answer==='references found'?'':`<p class="qa-problem">Build ${i?'B':'A'} · ${d.answer==='references found'?'':e(d.answer)}${d.supportCut?' · partner cut off':''}</p>`).join('')||''}
        ${x.reason?'':`<details><summary>Compare each criterion</summary><dl>${x.criteria.map((text,j)=>`<dt>${e(text)}</dt>
          <dd>A · ${e(x.data[0].marks[j])} &nbsp; B · ${e(x.data[1].marks[j])}</dd>`).join('')}</dl></details>`}
      </div><div>${x.items.map((ix,j)=>`<div class="fg-row">${btn('qa-review:'+ix,'Review'+(x.items.length>1?' '+(j+1):'')+' '+icon('arrow'),'fg-link')}
        ${btn('qa-forget:'+ix,'Remove','fg-link')} </div>`).join('')}</div></div>`).join('')}
    </article>`
  }
  function render(){
    return `<section class="ar-page qa-page">
      <div class="ar-heading"><div>${kicker('Ask &nbsp; / &nbsp; Assessments')}
        <h1 id="qa-heading" tabindex="-1">Which build held up?</h1>
        <p>Compare what you found useful with the number of tokens it took. Each set uses the same builds, lineup, answering method and edition across different questions.</p></div>
        <a href="#forge/ask" class="fg-link">← Questions</a>
      </div>
      <div class="fg-row">
        ${btn('qa-files',icon('open')+' Add saved reviews','fg-solid')}
        ${summary?btn('qa-book','Save set','fg-line')+'<span>'+count()+' in this tab · '+summary.distinct+(summary.distinct===1?' question':' questions')+' across '+summary.groups.length+(summary.groups.length===1?' set':' sets')+'</span>':''}
      </div>
      <input type="file" multiple id="qa-files" data-ask="reviews" hidden accept=".json,application/json" aria-label="Open assessments">
      <p class="fg-muted">Assessments include your questions and answers. They stay in this tab until you remove them or reload. Save a set to return later.</p>
      ${summary?summary.groups.map(group).join(''):`<section class="fg-surface qa-first">
        <div class="qa-lineup">${['execution','soul','mind'].map(k=>portrait(k,'fg-mini')).join('')}</div>
        <div>${kicker('First comparison')}<h2>Rate two answers to the same question</h2>
        <p>After you reveal the lineups, choose <b>Add to comparisons</b>. Follow the next recorded question or write one of your own with the same builds. Add your next rating here.</p>
        <div class="qa-continue"><a href="#forge/ask?question=memory&format=relay" class="fg-link">Compare one specialist with three ${icon('arrow')}</a><a href="#forge/ask?question=progress&format=relay" class="fg-link">Compare two context limits ${icon('arrow')}</a></div></div></section>`}
      <details><summary>How a build qualifies for another trial</summary>
        <p>Only distinct fully rated questions with different model inputs count. A tie uses total points. A lower cost suggestion needs at least two questions with no unresolved reviews, missing citations or incomplete calls. Every rating for that build must be positive and at least as high as the other side. Each answer has to cost no more in input and total tokens. The sums for both must be lower.</p>
        <p>Repeated files count once. Ratings for the same question with different criteria, grades or answer records stay separate for inspection. Equivalent wording can still represent the same task. Decide which questions belong together. Imported reviews are unsigned. A linked source still needs a human check.</p>
      </details></section>`
  }
  function action(key,n){
    if(key==='qa-files')return document.getElementById('qa-files').click();
    if(key==='qa-book')return download('Forge-assessments.json',{schema:R.book,reviews:summary.items});
    if(key==='qa-forget')return apply(summary.items.filter((_,i)=>i!==n));
    if(key==='qa-review')return open(summary.items[n]);
    if(key==='qa-reuse'){
      const group=summary.groups[n];
      return again(group.sides.map(x=>x.team),group.program)
    }
  }
  return {render,read,add,action,count,visible:()=>show,route:params=>{ticket++;show=params.get('reviews')==='1'}}
}
