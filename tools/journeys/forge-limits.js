// Compare only results from the same trial and reader. Measuring a packet and
// asking the model are deliberately separate interactions.
function makeForgeLimits(tools){
  'use strict';
  const {c,e,fmt,role,get,num,btn,kicker,icon,portrait,answerStudy,sweeps}=tools;
  const key=n=>n?'B':'A';
  const name=(team,i)=>key(i)+' · '+team.members.map(m=>role(m.who)).join(' + ');
  function compare(run,at,mode){
    const {sides,cells,calls,anchor,requests}=run;
    const pick=cells[at],common=cells.find(x=>x.cap===anchor).observed.sides;
    const blend=sides.some(x=>x.combined),mixed=blend&&sides.some(x=>!x.combined);
    const scores=sides.map(x=>mode==='combined'&&x.combined||x.lead);
    const glyph=(m,i)=>portrait(common[i].team.members[0].who,'fg-mini');
    const show=mode==='combined'&&blend,stamp=run.recorded?'Recorded':'Imported';
    const lens=blend?`<div class="fg-row">
      ${btn('grade:combined',mixed?'Combine team answers':'Combined choices','fg-small',`aria-pressed="${show}"`)}
      ${btn('grade:lead','Lead answer','fg-small',`aria-pressed="${!show}"`)}
    </div>`:'';
    const head=scores.map((s,i)=>{
      const best=s.byCap.find(x=>x.cap===s.complete),kept=s.byCap.find(x=>x.cap===s.preserves);
      const ref=s.byCap.find(x=>x.cap===anchor),now=s.byCap[at];
      const rate=best?Math.round((ref.input-best.input)*100/ref.input):0;
      const chosen=best||kept;
      const job=best?'All '+s.total+' correct':kept?'Kept all '+s.reference+' original hits':
        s.reference?'No qualifying result':'No correct answers at the original limit';
      const delta=best&&s.smallest!==s.complete?'The smallest passing limit was '+fmt(s.smallest)+'.':
        rate>0?rate+'% fewer input tokens than at the original limit.':rate<0?-rate+'% more input tokens than at the original limit.':'';
      const tone=get(common[i].team.members[0].who).color;
      const list=(ids,title)=>ids?.length?`<span>${title} ${ids.map(id=>{
        const n=common[i].rows.findIndex(r=>r.id===id);
        return btn('inspect-part:'+n,'Task '+(n+1),'fg-link')
      }).join(' ')}</span>`:'';
      return `<div class="rc-budget" style="--tone:${tone}"><div>${glyph(s,i)}
        <div>${kicker(e(name(common[i].team,i)))}
          <h3>${chosen?fmt(chosen.cap):'No match'} <span>${e(job)}</span></h3>
          <p>${chosen?num(chosen.input)+' input tokens. '+delta:'No smaller limit recommended.'}</p>
        </div></div>
        <div class="rc-diff">${now.reason?'No scored answer at this limit.':
          `<b>${fmt(pick.cap)} · ${now.right}/${s.total}</b> ${list(now.lost,'Lost')}${list(now.gained,'Gained')}
            ${now.invalid?'Invalid or unsupported selections.':now.lost.length||now.gained.length?'':'Same correct tasks as the original.'}`}</div>
      </div>`
    }).join('');
    const graph=cells.map((x,i)=>{
      const winners=scores.map((s,j)=>s.complete===x.cap?key(j):'').filter(Boolean);
      const benefit=winners.length?'Best'+(scores.length>1?' '+winners.join(' + '):' cost'):'';
      const tip=x.reason?'No run':[x.cap===anchor?'Original':'',benefit].filter(Boolean).join(' · ');
      const row=scores.map((s,j)=>{
        const v=s.byCap[i],tone=get(common[j].team.members[0].who).color;
        if(v.reason)return '';
        return `<span class="rc-bar" style="--tone:${tone}"><b>${scores.length>1?key(j)+' ':''}${v.right}/${s.total}</b>
          <span class="ar-line" aria-hidden="true"><i style="width:${100*v.right/s.total}%"></i></span>
          <span>${num(v.input)} in</span></span>`
      });
      return `<button type="button" class="rc-limit" data-fg="limit:${i}" aria-pressed="${i===at}" ${x.reason?'disabled':''}>
        <span>${fmt(x.cap)}</span>${row.join('')}<small>${tip}</small></button>`
    }).join('');
    const advice=show?'All distinct choices by teammates must match the answer exactly. An extra choice fails the task.':
      blend?'Only the lead’s final answer counts. A teammate can find the right tool and the lead can still miss it.':
      'The answer must match the expected records exactly.';
    return `<section class="ar-report rc-grid">
      <div class="ar-heading"><div>${kicker(stamp+' · '+num(calls)+' model calls')}
        <h2 tabindex="-1" id="rc-compare">How much context paid off?</h2></div>${lens}</div>
      <p>${advice} ${mixed?'Solo scores stay the same.':''}</p>
      <div class="rc-budgets">${head}</div>
      <div class="rc-graph" style="--bars:${cells.length}" role="group" aria-label="Correct tasks and input tokens at each limit">${graph}</div>
      <p class="fg-muted">Choose a limit for the answers below. Each limit shows tasks correct and input tokens across the set. The first Avatar leads. The original limit was ${fmt(anchor)} per side. Individual ceilings stay fixed.</p>
      <div class="fg-between"><div class="fg-row">${btn('inspect-part:0','See choices at '+fmt(pick.cap)+' ↓','fg-line')}
        ${btn('tuned',icon('open')+' Export this trial','fg-small')}</div>
        ${pick.cap===anchor?'':btn('adopt-limit','Use '+fmt(pick.cap)+' in Trials','fg-link')}</div>
      <details><summary>How the choice is made${cells.some(x=>x.reason)?' and why some limits have no run':''}</summary>
        <p>We choose the fewest input tokens that answered every task, breaking ties by output tokens and then the byte limit. If none pass, we look for a limit at or below the original that keeps every original success. We skip invalid answers and never recommend a reduction from zero successes. This comparison applies only to these questions, these limits and this reader.</p>
        <p>${requests} unique requests. The totals charge each side for every question, even when both sides could reuse one response. Input tokens include task instructions. The byte limit applies to context and both copies of handoffs.</p>
        ${cells.filter(x=>x.reason).map(x=>`<p>${fmt(x.cap)} · ${e(x.reason)}. No run for either side.</p>`).join('')}
        <p>${run.recorded?'Bundled report for this edition.':'This matches the trial. File origin is unverified.'}</p>
        <code>Series ${run.digest}</code>
      </details>
    </section>`
  }
  function study(){
    const {report:r,questions}=answerStudy;
    if(r.edition!==c.revision)return '<p class="fg-refusal">The tool menu comparison uses a different edition.</p>';
    const panel=n=>`<section class="fg-surface rc-study">
        ${kicker(fmt(n)+' per team')}<p>Six pairs of tools, tested with each member leading.</p>
        <div class="rc-data rc-legend"><small>Choices</small><small>Reached lead</small><small>Lead correct</small><small>Combined</small></div>
        ${['tools','nodes','names'].map((k,i)=>{
          const x=r.summary['2-'+n+'-'+k];
          return `<div class="rc-data" style="--tone:${['#97cafa','#71e5b2','#f6ca87'][i]}">
            <div><b>${['All records','Tool ID first','Tool name first'][i]}</b><small>${num(x.input)} input tokens</small></div>
            ${['ready','lead','exact'].map(key=>`<span>${x[key]}/${x.n}<span class="ar-line"><i style="width:${100*x[key]/x.n}%"></i></span></span>`).join('')}
          </div>`
        }).join('')}</section>`;
    return `<section class="rc-lab"><div class="ar-heading">
      <div>${kicker('Answer choices &nbsp; / &nbsp; '+num(r.calls)+' calls')}
        <h2>Does the wording help?</h2>
        <p>We asked about 18 other Hapa tools. At each limit, the same records went to each member before the handoff. First the model could pick any record. Then it could pick only tools, with the ID or the name first.</p></div>
      ${btn('tool-data',icon('open')+' Tool study','fg-line')}</div>
      <p>All six solo questions passed in every menu at both 1,536 and 4,096 bytes. The team result changed with the limit. The lead still never returned both tools.</p>
      <div class="ar-columns">${panel(4096)}${panel(8192)}</div>
      <details><summary>Check each question and answer</summary>
        <p>The row shows the two choices the question needed, then what each team chose with 4,096 bytes. A dash means no selection. The data file includes the other limits and the solo runs.</p>
        ${questions.filter(t=>t.members.length===2).map(({task})=>`<div class="rc-examples">
          <h3>${e(task.q)}</h3><p>Expected · ${e(task.need.join(' + '))}</p>
          ${r.rows.filter(x=>x.id===task.id&&x.budget===4096).map(x=>`<p><b>${e({tools:'All records',names:'Name first',nodes:'ID first'}[x.focus])} · ${x.combined?'Exact':'Miss'}</b> ${e(x.selected.map(([who,ids],j)=>(j?'lead ':'')+role(who)+' picked '+(ids.join(' + ')||'—')).join(' → '))}</p>`).join('')}
        </div>`).join('')}
      </details>
      <div class="rc-links">${sweeps.map(({id,title,invite,spec})=>`<a href="#forge/trials?replay=${id}">
        ${portrait(spec.teams[0].members[0].who,'fg-mini')}<span>${kicker('Another set · seven limits')}
        <b>${e(title)}</b><small>${e(invite)}</small></span>${icon('arrow')}</a>`).join('')}</div>
    </section>`
  }
  return {compare,study}
}
