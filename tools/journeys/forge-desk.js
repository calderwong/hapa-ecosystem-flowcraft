// The ordinary map has no transport. The private launcher supplies a
// click-bound capability to one isolated copy of these same panels.
function forgeDesk(){
  'use strict';
  const session=location.origin==='https://forge.invalid'&&window.forgeOperator;
  if(!session)return {badge:'',hint:'',more:'',end:'',mount(){}};
  const until=new Date(session.expires).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
  document.documentElement.classList.add('private-forge');
  const badge=`<div class="dg-bar"><span>Offline · Qwen4</span> Closes at ${until}. Export builds before closing.${session.canCompare?' <a class="dg-memory" href="#forge/soul">Check Second Brain ↗</a>':''}${session.study?' <a href="#forge/context?memory=all">Memory study ↗</a>':''}${session.attribution?' <a href="#forge/context?attribution=all">Who named it? ↗</a>':''}</div>`;
  const hint=`<div class="dg-host"></div>`;
  function mount(kind,tools,spec,read){
    const {S,c,$q,fmt,e,role,kicker}=tools;
    const dialog=$q('dialog'),host=dialog?.querySelector('.dg-host');
    if(!host)return;
    const ask=kind==='ask',input=spec(),questions=ask?[{q:input.task}]:ChakraRun.check(c,input).questions;
    const members=input.teams.flatMap(t=>t.members);
    const n=members.length*questions.length;
    const toolsOnly=!ask&&questions.every(q=>q.need.every(k=>k.startsWith('node:')));
    const pairs=toolsOnly&&questions.every(q=>q.need.length===2);
    const readers=ask?[]:[['open','All evidence'],...toolsOnly?[['tools','Tool instructions'],['names','Tool menu · name first'],['nodes','Tool menu · ID first']]:[],
      ...pairs?[['paired','Two-tool example'],['council','Two tools from different members']]:[]];
    const label=stat=>stat.queued+' new '+(stat.queued===1?'request':'requests')+' · '+stat.reused+' reused';
    const fits=n<=8&&input.teams.every(t=>t.budget<=65536);
    host.innerHTML=`${kicker('Private session &nbsp; / &nbsp; Qwen4 · 4-bit')}
      ${questions.map(q=>`<p class="dg-task">${e(q.q)}</p>`).join('')}
      <p>${input.teams.map(t=>t.members.map(m=>e(role(m.who))).join(' + ')).join(' vs ')} · ${fmt(input.teams[0].budget)} ${input.teams.length===1?'limit':'per side'}</p>
      ${ask?'':`<label>Evidence to choose from<select>${readers.map(([value,name])=>`<option value="${value}">${name}</option>`).join('')}</select></label>`}
      ${fits?`<p>${n===1?'One model call':'Up to '+n+' model calls'} on the task and selected map evidence. Identical requests reuse saved answers. The setup and results stay on this computer.</p>
        <div class="fg-row"><button type="button" data-private-run class="fg-btn fg-solid">Run on this computer</button>
        <button type="button" data-private-stop class="fg-btn fg-line" hidden>Stop</button></div>
        <div class="dg-meter" hidden><i></i></div>
        <div class="dg-state" role="status"></div>`:
      '<p>Use the batch command below. Interactive runs allow eight calls and up to 64 KiB per side.</p>'}`;
    if(!fits)return;
    attach(kind,tools,spec,read,host,dialog,input,label)
  }
  function recall(tools,spec,read){
    const {W,c,$q,e,num,fmt,kicker}=tools;
    const input=spec(),plans=W.ownerPlan(c,input).plans;
    const dialog=$q('dialog'),host=dialog?.querySelector('.dg-host');
    if(!session.canCompare||!host)return;
    host.innerHTML=`${kicker('Second Brain &nbsp; / &nbsp; Read only')}
      <p class="dg-task">${e(input.mission)}</p>
      <p>${e(input.name)} · ${fmt(input.budget)}. Compare three ways to make room for the original wording at ${plans.length} limits. The same selection is checked twice.</p>
      <label>Which sources should the local reader check?<select>
        <option value="inputs">Human inputs only</option>
        <option value="replies">Inputs and replies</option>
        <option value="notes">Inputs, replies and earlier interpretations</option></select></label>
      <p>Up to three matches for this build. The reader returns counts and checksums here. No conversation text goes to the model or the page.</p>
      <div class="fg-row"><button type="button" data-private-run class="fg-btn fg-solid">Compare memory limits</button>
        <button type="button" data-private-stop class="fg-btn fg-line" hidden>Stop</button></div>
      <div class="dg-meter" hidden><i></i></div>
      <div class="dg-state" role="status"></div>`;
    attach('recall',tools,spec,read,host,dialog,input)
  }
  function attach(kind,{S},spec,read,host,dialog,input,label){
    const memory=kind==='recall',ask=kind==='ask';
    const get=sel=>host.querySelector(sel),start=get('[data-private-run]'),stop=get('[data-private-stop]'),
      state=get('.dg-state'),select=get('select'),meter=get('.dg-meter');
    const back=dialog.querySelector('[data-fg="fm-back"]');
    let active=false,stopping=false;
    const fresh=()=>dialog.open&&host.isConnected;
    const cancel=()=>{
      if(!active||stopping)return;
      stopping=true;stop.disabled=true;
      state.textContent=memory?'Stopping the read…':'Stopping. Completed requests stay in the local journal.';
      void session.stop().catch(()=>{})
    };
    const progress=stat=>{
      if(!active||stopping||!fresh())return;
      const total=stat.queued+stat.reused;
      state.textContent=!total?'Checking the request and local journal…':
        label(stat)+' · '+(stat.new+stat.reused)+' of '+total+' complete';
      meter.firstChild.style.width=(total?(stat.reused+stat.new)/total*100:4)+'%'
    };
    stop.addEventListener('click',cancel);
    start.addEventListener('click',async event=>{
      if(!event.isTrusted||active||!fresh())return;
      active=true;stopping=false;start.disabled=true;stop.hidden=false;stop.disabled=false;
      if(back)back.disabled=true;
      if(select)select.disabled=true;
      meter.hidden=false;
      dialog.addEventListener('close',cancel);
      window.addEventListener('hashchange',cancel);
      state.textContent=memory?'Checking access and reopening the matching records…':'Preparing the local reader…';
      try{
        const r=await session.start(event,kind,input,ask?'answer':select.value,progress);
        if(!fresh())return;
        if(stopping||r.error==='stopped'){state.textContent=memory?'Stopped. No comparison applied.':'Stopped. Completed requests can be reused.';return}
        if(r.error){
          state.textContent=({busy:'Session busy or eight jobs reached. Let the current run finish or open another session later.',
            space:'The private desk folder is full. Move earlier files before continuing.',
            no_match:'No original matched these filters. Try a broader skill or project.',
            invalid:memory?'No verified comparison. Check the profile, source edition and registration in the operator guide.':null,
            paused:'The operator paused this runner or its profile changed.'})[r.error]||
            'The local reader could not finish. Check the operator setup or try a smaller packet. The journal is intact.';
          return
        }
        if(S.json(spec())!==S.json(input)||(!memory&&await ChakraRun.keyOf(input)!==r.trial))
          throw Error();
        if(!fresh()||stopping)return;
        active=false;
        const origin=(memory?'Originals checked':label(r.stats))+' · '+r.left+' runs left';
        await read(r.data,origin)
      }catch{state.textContent=memory?'The comparison did not match this build. No result applied.':'No result was applied. Check the saved files in the desk folder.'}
      finally{
        active=false;
        dialog.removeEventListener('close',cancel);
        window.removeEventListener('hashchange',cancel);
        if(fresh()){
          start.disabled=false;stop.hidden=true;meter.hidden=true;
          if(back)back.disabled=false;
          if(select)select.disabled=false
        }
      }
    })
  }
  return {badge,hint,mount,recall,canCompare:session.canCompare,more:'<details class="dg-files"><summary>Use files or the batch command instead</summary>',end:'</details>'}
}
const privateDesk=forgeDesk();
