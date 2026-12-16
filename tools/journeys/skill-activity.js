// Mounted inside the skill sheet. Each family contributes once per input.
// A role applies to that activity and never to all tags on the same turn.
function activityPanel(){
  const rec=edition.actions[activity], name=cap(activity);
  const card=div('sa-view he-entrance');
  const tabs=label(div('sk-actions sa-actions'),'All activities');
  const definitions={
    research:'Learning how something works, looking for evidence or weighing possible explanations.',
    review:'Assessing a result, catching an omission or checking whether a change worked.',
    explain:'Making an idea understandable through a summary, an explanation or a worked example.',
    decide:'Choosing a direction, setting a requirement or changing a previous decision.',
    generate:'Creating or revising material such as a text, recording, illustration or dataset.',
    design:'Choosing how an experience, system or process should work and fit together.',
    build:'Implementing, connecting or delivering working software and infrastructure.',
    debug:'Finding the cause of a failure and working through a repair.',
    apply:'Using a tool, procedure or technique to carry out a task.',
    sync:'Gathering, transferring or reconciling records across sources.',
    map:'Organizing information and tracing relationships between ideas or artifacts.',
    plan:'Breaking a goal into steps, ordering dependencies or coordinating the work.'
  };
  for(const key of actions){
    const n=edition.actions[key].inputs;
    const b=pressed(button('','sk-action',()=>changeActivity(key,'all',false,'activity')),key===activity);
    b.dataset.activity=key;
    b.append(glyph(key),el('b','',cap(key)),el('small','',count(n)));
    b.title=definitions[key];label(b,cap(key)+' · '+how(n,'input')+' across all subjects');tabs.append(b)
  }
  const intro=div('sa-intro',tag('All subjects  /  '+how(totals.inputs,'human input')),tabs);
  const summary=div('sa-focus',div('sa-heading',glyph(activity),el('h3','',name),tag(how(rec.conversations,'conversation'))),
    body(definitions[activity]));
  const menu=label(div('sa-roles'),'Filter by the human role in '+activity);menu.setAttribute('role','group');
  const filterName=k=>k==='all'?'All':cap(edition.roles[k]);
  const meaning={all:'Each input counts once here. Choose a role to narrow the breakdown.',
    q:'Calder asked the AI to help with this activity.',
    d:'The human message itself shows the action, such as making a comparison or pointing out an error.',
    r:'Calder described an action already taken. This is a first-person account.'};
  for(const k of ['all','q','d','r']){
    const n=k==='all'?rec.inputs:rec.roles[k];
    const b=pressed(button('','sa-role',()=>changeActivity(activity,k,false,'role')),role===k);
    b.dataset.role=k;
    b.append(el('b','',count(n)),el('span','',filterName(k)));
    b.title=meaning[k];label(b,filterName(k)+' · '+how(n,'input'));menu.append(b)
  }
  const narrow=button('View subjects ↓','sk-text',()=>{
    const dest=journal.querySelector('.sa-subjects');
    dest.tabIndex=-1;dest.scrollIntoView({block:'start',behavior:'instant'});focus(dest)
  });
  summary.append(menu,body(meaning[role],'sa-meaning'),div('sk-split',narrow,
    button('How this is counted ↓','sk-text',()=>{help.open=true;help.scrollIntoView({block:'center'});focus(help.querySelector('summary'))})));
  card.append(intro,summary);
  panel.replaceChildren(card);

  const all=personal.filter(x=>x.action===activity&&sizeOf(x.evidence)>0)
    .sort((a,b)=>sizeOf(b.evidence)-sizeOf(a.evidence)||a.name.localeCompare(b.name,'en'));
  const skills=scopeArea?all.filter(x=>x.chakra===c.term):all;
  const entry=scopeArea?rec.areas[c.term]:rec;
  const scope=scopeArea?c.term:'All areas';
  const heading=div('sk-split',div('',tag(name+' / '+(role==='all'?'All roles':filterName(role))),
    el('h3','',how(skills.length,'subject')+' · '+scope)));
  if(scopeArea)heading.append(button('All areas ↗','sk-text',()=>changeActivity(activity,role,false,'area')));
  const mapped=skills.reduce((sum,x)=>sum+sizeOf(x.evidence),0),remaining=sizeOf(entry)-mapped;
  const details=div('sa-subjects',heading,
    body(how(mapped,'input')+' with a known subject.'+(remaining?' '+count(remaining)+' more count toward '+name+' without a clear subject.':'')));
  const list=div('sa-ranking');
  const meter=(n,max)=>{
    const mark=el('i','sa-gauge');mark.setAttribute('aria-hidden','true');
    mark.style.setProperty('--fill',Math.min(100,100*n/Math.max(1,max)).toFixed(2)+'%');
    return mark
  };
  for(const s of skills){
    const n=sizeOf(s.evidence),g=groupFor(s.chakra);
    const b=button('','sa-rank',()=>openSkill(s.id));b.dataset.topic=s.subject;
    b.style.setProperty('--signal',g.tone);
    b.append(symbol(g.id),div('',el('span','',subjectOf(s).name),meter(n,sizeOf(skills[0].evidence))),
      el('b','',count(n)),el('span','','↗'));
    label(b,subjectOf(s).name+' · '+how(n,'input')+' · Open '+s.name+' for all roles');list.append(b)
  }
  if(!skills.length)list.append(body('No subject matches these filters. Select another role or show all areas.'));
  if(skills.length>8){
    const rest=el('details','sa-counts sa-more'),title=el('summary','','All '+count(skills.length)+' subjects');
    const extra=div('sa-ranking',...Array.from(list.children).slice(8));
    rest.append(title,extra);
    rest.addEventListener('toggle',()=>{title.textContent=rest.open?'Show the first eight':'All '+count(skills.length)+' subjects'});
    details.append(list,rest)
  }else details.append(list);
  const kinds=Object.entries(rec.kinds).sort((a,b)=>sizeOf(b[1])-sizeOf(a[1])||a[0].localeCompare(b[0]));
  const types=div('sa-types',tag(name+' / '+(role==='all'?'All roles':filterName(role))+' / All areas'),el('h3','','What the activity involved'));
  for(const [key,kind] of kinds){
    const n=sizeOf(kind);
    types.append(div('sa-kind',el('span','',edition.codes[key][1]),el('b','',count(n)),meter(n,sizeOf(rec))))
  }
  const overlap=div('sa-also');
  for(const [key,n] of Object.entries(rec.also).sort(([,a],[,b])=>b-a)){
    if(n)overlap.append(button(cap(key)+' · '+count(n)+' ↗','sk-text',()=>{changeActivity(key,'all',false,'activity');frame(true)}))
  }
  const reading=div('sa-reads',tag(name+' / All roles / All areas'),
    el('h3','','What else was in these inputs?'),
    body('Of '+how(rec.inputs,'input')+', '+count(rec.paired)+' have a linked reply. '+count(rec.readings)+
      ' connect to earlier analyses and '+count(rec.cards)+' have a matching Turn Card.'),
    body('Both classification passes identified '+name+' on '+how(rec.bothReads,'input')+'. One used the human text. The other included available conversation context and prior notes.'));
  if(overlap.childElementCount)reading.append(body('Other activities on the same inputs'),overlap);
  const more=el('details','sa-counts');const m=edition.measurements;
  more.append(el('summary','','How the collection fits together'),
    body(how(m.textInputs,'human text input')+' across '+how(m.textConversations,'conversation')+
      '. '+count(edition.active.inputs)+' have an activity. '+count(edition.context.inputs)+' add context or have no clear action.'),
    body(count(m.nontext)+' other records have no human text and stay outside these counts. A reply is optional. Multiple replies or summaries cannot raise the number of inputs.'),
    body('An activity can have a known subject, a role and one more precise label. The subject links open all roles for that skill. Selecting an activity above starts a new comparison.'),
    body('Latest dated input · '+fmt(edition.through)+'   /   Collection · '+fmt(edition.snapshot)));
  reading.append(more);
  journal.replaceChildren(div('sa-breakdown',details,div('sa-column',types,reading)))
}
