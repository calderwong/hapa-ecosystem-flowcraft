// A party comparison can be resumed from counts without copying memories.
function makeForgeFormation(dependencies){
  'use strict';
  const {c,S,W,get,e,num,fmt,opt,btn,portrait,kicker,pop,voice,
    $q,val,ownerReports,retainOwner}=dependencies;
  const F=ChakraFormation;
  let reading,version=0,choice='best';
  const headings={best:'Protect each member',links:'Keep each source',cues:'Keep possible conditions',whole:'Keep whole inputs'};
  const status=v=>v.notes?'Inputs, replies and notes':v.replies?'Inputs and replies':'Inputs only';
  const presets=[8192,12288,16384,24576,32768,49152,65536,98304,131072,262144,409600];
  function open(team,task){
    const builds=F.plan(c,team,task).builds;
    const reports=builds.map(b=>ownerReports.get(S.json(b))).map(v=>W.isSweep(v)?v:null);
    choice='best';
    pop('Fit original memories','<p class="fm-wait" role="status">Checking these settings…</p>','','fg-proof-window');
    void refresh(F.study(c,team,task,reports))
  }
  function failure(message){
    const warning=$q('dialog[open] .fg-alert');
    if(warning){warning.textContent=message;warning.scrollIntoView({block:'nearest'})}
  }
  async function refresh(pending){
    const id=++version,d=$q('dialog');
    const fresh=()=>d.isConnected&&d.open&&id===version;
    try{
      const result=await pending;
      if(!fresh())return;
      reading=result;
      const {builds}=F.plan(c,result.team,result.task);
      result.reports.forEach((r,i)=>{if(r)retainOwner(builds[i],r)});
      if(!(chosen()||choice==='best'))choice='best';
      show()
    }catch(err){if(fresh())failure(err.message||'Could not verify those settings.')}
  }
  function chosen(){
    const r=reading.result;
    return choice==='best'?r.best:r.least?.[choice]
  }
  function display(v){
    const r=v.result;
    if(r.status==='unmeasured')return `<p class="fm-missing">Waiting for ${r.missing.map(x=>get(x).name).join(' and ')}. A missing run tells us nothing about what fits.</p>`;
    if(r.status==='incompatible')return `<p class="fm-missing">${r.reason==='search'?'Check every seat with the same search version.':r.reason==='layers'?'Use the same source layers and selection limit for every member.':'A standard packet could not fit. Give that member more room in Craft.'}</p>`;
    const fit=chosen();
    const equal=r.even;
    const selected=fit||r.least.links;
    const counts=m=>`${m.whole}/${r.selected} whole inputs · ${num(m.cues)}/${num(r.cues)} cue sentences`;
    return `<div class="fm-compare">
      ${kicker('Source retention &nbsp; / &nbsp; '+num(r.fits)+' of '+num(r.combinations)+' combinations fit')}
      <div class="fm-choices">${Object.entries(headings).map(([id,name])=>{
        const plan=id==='best'?r.best:r.least[id];
        return btn('fm-policy:'+id,'<span>'+e(name)+'</span><b>'+(plan?fmt(plan.minimum):id==='best'?'Too small':'No fit')+'</b>',
          'fg-line','aria-pressed="'+(id===choice)+'"'+(plan?'':' disabled'))
      }).join('')}</div>
      <p class="fg-muted">${fit&&choice==='best'?'Protect the lowest share of cue sentences kept by any member, then favor whole inputs.':'The smallest combined limit includes overhead for handoffs.'} Each plan keeps all selected source links and at least the original counts of replies and notes for each member.</p>
      ${selected?`<h3>${fit?e(headings[choice]):'Increase the shared limit'} · ${fmt(selected.minimum)} minimum</h3>
      ${!selected.fits?`<p>Add ${fmt(selected.minimum-r.budget)} to try this split. ${btn('fm-raise','Preview that limit','fg-link')}</p>`:''}
      <div class="fm-gauge" aria-hidden="true">${selected.seats.map(s=>`<i style="background:${get(s.who).color};width:${100*s.budget/selected.minimum}%"></i>`).join('')}<i style="width:${100*selected.reserveAtMinimum/selected.minimum}%"></i></div>
      <p><b>Suggested split</b> &nbsp; ${counts(selected)}.</p>
      ${selected.fits?`<p><b>Even split</b> &nbsp; ${equal?counts(equal)+'.':'No qualifying settings within equal shares.'}</p>
      <p class="fg-muted">Both can change saved limits. The even split caps each member at ${fmt(Math.min(...r.shares))}${r.shares[0]>r.shares.at(-1)?' plus any remainder for the lead':''}. Both can use all three strategies.</p>`:''}
      <p class="fg-muted">${fmt(selected.used)} packed across ${fmt(selected.reserved)} of seat limits. Reserve ${fmt(selected.reserveAtMinimum)} at the suggested minimum.</p>`:
        '<p>No tested combination preserves every source and the reply and note counts. Open the original inputs separately or revise the assignment.</p>'}
      </div>`
  }
  function card(b,i){
    const r=reading.reports[i],who=b.who;
    const s=get(who),chosenRow=(chosen()||reading.result.least?.links)?.seats[i];
    return `<article class="fm-member" style="--tone:${s.color}">
      <div>${portrait(who,'fg-mini')}<div>${kicker((i===0?'Lead':'Seat '+(i+1))+' · '+s.name)}
      <h3>${e(b.name)}</h3>
      <p>${r?num(r.verified)+' inputs · '+status(r):'No measurement'} · ${fmt(b.budget)} reference</p></div></div>
      ${chosenRow?`<p><b>${fmt(chosenRow.budget)} · ${W.policyNames[chosenRow.strategy]}</b>${chosenRow.aboveSaved?' · above saved limit':''}</p>
        <p>${num(chosenRow.whole)}/${r.verified} whole · ${num(chosenRow.cues)}/${num(r.cueSentences)} cues · ${chosenRow.replies} replies · ${chosenRow.notes} notes</p>`:''}
      <div class="fg-row">${privateDesk.canCompare?btn('fm-read:'+i,r?'Check again':'Check originals','fg-small'):''}
        ${btn('fm-import:'+i,'Load report','fg-link')}${btn('fm-build:'+i,'Reference build','fg-link')}
        ${chosenRow?btn('fm-fit:'+i,'Get this setting','fg-link'):''}${r?btn('fm-remove:'+i,'Clear report','fg-link'):''}</div>
      <input id="fm-file-${i}" type="file" hidden accept=".json,application/json" aria-label="Open count report for ${s.name}"></article>`
  }
  function show(){
    const {team,task,result}=reading;
    const has=reading.reports.some(Boolean),measured=result.status==='measured';
    const amounts=[...new Set([...presets,team.budget,result.least?.links?.minimum].filter(Boolean))].sort((a,b)=>a-b);
    pop('Fit original memories',`<div class="fm-box">
      <div class="fm-set"><div>${kicker('Second Brain &nbsp; / &nbsp; Same task for each member')}
      <p>${e(task)} ${btn('fm-change','Edit task','fg-link')}</p></div>
      <label>Shared limit<select id="fm-budget">${amounts.map(n=>opt(n,fmt(n),team.budget)).join('')}</select></label></div>
      ${!measured?`<p>Find out how much of each source survives after setting aside ${fmt(result.reserve)} for handoffs. ${privateDesk.canCompare?'Check each member separately.':'Export each reference build. Load a count report from the owner’s local reader.'} No original is shared between members.</p>`:''}
      ${reading.reports.some(W.legacy)?'<p class="fm-missing">This study includes a report from the earlier search. To compare current settings, check each member again.</p>':''}
      ${display(reading)}
      <div class="fm-members">${team.members.map(card).join('')}</div>
      <div class="fg-row">${btn('fm-save',has?'Save study':'Save setup','fg-small')+btn('fm-open-file','Reopen study','fg-link')+btn('fm-guide','How to read this','fg-link')}</div>
      <input id="fm-open" type="file" hidden accept=".json,application/json" aria-label="Open a party study">
      <p class="fg-muted">This is a separate memory plan. It leaves the party and its model trials unchanged. A cue is a sentence that may set a condition. Counts measure wording retained per member. They cannot tell us if the answer will be right.</p>
      </div>`,'','fg-proof-window');
    $q('#fm-budget').onchange=ev=>resize(+ev.target.value);
    $q('#fm-open').onchange=ev=>void readFile(ev.target);
    team.members.forEach((_,i)=>{$q('#fm-file-'+i).onchange=ev=>void readFile(ev.target,i)})
  }
  async function readFile(el,i){
    const file=el.files[0];el.value='';if(!file)return;
    try{
      S.insist(file.size<=(i===undefined?131072:32768),'Use a count report or a saved study.');
      const data=JSON.parse(await file.text());
      if(!el.isConnected||!el.closest('dialog')?.open)return;
      if(i===undefined)return refresh(F.verify(c,data));
      S.insist(W.isSweep(data),'Choose a count comparison from this assignment.');
      return update(i,data)
    }catch{if(el.isConnected)failure('Choose a Forge count report or a saved study.')}
  }
  function resize(budget){
    const {team,task,reports}=reading;
    void refresh(F.study(c,{...team,budget},task,reports))
  }
  function update(i,report){
    const {team,task,reports}=reading;
    const list=reports.slice();list[i]=report;
    if(!report)ownerReports.delete(S.json(F.seat(c,team,task,i)));
    return refresh(F.study(c,team,task,list))
  }
  function command(key,arg){
    const {team,task,reports,result,digest}=reading,i=+arg;
    const spec=()=>F.seat(c,team,task,i);
    const saveBuild=b=>download('Hapa-'+b.who+'-reference.json',b);
    switch(key){
      case 'fm-back':return show();
      case 'fm-change':return pop('Shared assignment',`<label>Task for every member<textarea id="fm-task" maxlength="600" rows="4">${e(task)}</textarea></label>
        <p>Each member keeps their own skills and sources. A different task requires matching reports.</p>${btn('fm-apply','Use this task','fg-solid')}${btn('fm-back','Cancel','fg-link')}`,'#fm-task');
      case 'fm-apply':return open(team,val('#fm-task'));
      case 'fm-policy':choice=arg;show();return $q('[data-fg="fm-policy:'+arg+'"]')?.focus({preventScroll:true});
      case 'fm-raise':return resize((chosen()||result.least.links).minimum);
      case 'fm-open-file':return $q('#fm-open').click();
      case 'fm-import':return $q('#fm-file-'+i).click();
      case 'fm-remove':return void update(i,null);
      case 'fm-build':return saveBuild(spec());
      case 'fm-save':return download('Hapa-memory-party-'+digest.slice(0,8)+'.json',reading);
      case 'fm-read':{
        if(!privateDesk.canCompare)return;
        pop(get(spec().who).name+' · Check the source',privateDesk.hint+btn('fm-back','Return to party','fg-link'));
        const host=$q('.dg-host');
        privateDesk.recall({c,W,S,$q,e,num,fmt,kicker},spec,async report=>{
          if(!host.isConnected||!host.closest('dialog')?.open)return;
          await update(i,report);voice()
        });
        return
      }
      case 'fm-fit':{
        const row=(chosen()||result.least.links).seats[i],r=reports[i];
        const b=F.seat(c,team,task,i,r,row),name='Hapa-'+r.self+'-'+row.budget+'-'+row.strategy+'.json';
        download(name,b);
        const flags=[r.replies?'--replies':'',r.notes?'--notes':'',row.strategy==='standard'?'':'--'+row.strategy].filter(Boolean);
        return pop('Reopen one seat',`<p>Move these settings to the owner’s configured folder. The reader checks current access again. ${W.legacy(r)?'The earlier ranking selected the records behind this checksum. The current search may select different records at this limit.':'Run the command there and compare its packet checksum with the one below.'}</p>
          <pre>./forge-owner --self ${r.self} --build ${name} --limit ${r.limit} ${flags.join(' ')} --prove --report</pre>
          <pre>${row.packet}</pre>${btn('fm-back','Return to party','fg-line')}`)
      }
      case 'fm-guide':return pop('What survives?',`<p>The reference build uses the same task for every seat. In the owner’s folder, run this once per seat, changing the Self and filenames for each.</p>
        <pre>./forge-owner --self ${team.members[0].who} --build Hapa-${team.members[0].who}-reference.json --limit 3 --sweep --prove --report &gt; counts.json</pre>
        <p>To include replies, add <b>--replies</b>. To include earlier interpretations too, add <b>--notes</b> as well. Match these choices across the party.</p>
        <p>Compare the original setting to two alternatives. Balanced spends remaining space on more exact wording. Originals first gives human inputs room before replies and notes. The selected source IDs stay fixed for each member.</p>
        <p>Each total counts inputs once per reader, so a source used by two members counts twice. A preserved count does not guarantee the same excerpts. The browser checks consistency. It cannot authenticate a saved report or renew access. A saved study includes your task, roster, count reports and checksums. Keep it private.</p>
        ${btn('fm-back','Back to the study','fg-line')}`)
    }
  }
  return {open,command}
}
