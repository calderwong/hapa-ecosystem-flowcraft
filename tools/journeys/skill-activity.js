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
  const compareJump=button('Compare over time ↓','sk-text',()=>{
    const dest=journal.querySelector('.sa-pair');
    dest.scrollIntoView({block:'start',behavior:'instant'});focus(dest.querySelector('.sa-other'))
  });
  const narrow=button('View subjects ↓','sk-text',()=>{
    const dest=journal.querySelector('.sa-subjects');
    dest.tabIndex=-1;dest.scrollIntoView({block:'start',behavior:'instant'});focus(dest)
  });
  summary.append(menu,body(meaning[role],'sa-meaning'),div('sk-split sa-jumps',narrow,compareJump,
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
  if(sizeOf(entry))details.append(sourceSelection(activity,{role,area:scopeArea?c.term:'all'}));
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
  const follow=rec.followedBy?.[role];
  if(follow){
    const wrap=div('sa-follow',tag(name+' / '+(role==='all'?'All roles':filterName(role))+' / All areas'),
      el('h3','','What happened next?'));
    const n=sizeOf(rec),observed=follow.withNext;
    if(!observed)wrap.append(body('There is no later input on a recorded path for this selection.'));
    else{
      wrap.append(body('Of '+how(n,'input')+' tagged '+name+', '+count(observed)+' have a later human input on the same conversation path.'));
      const chooser=el('select','sa-destination');
      label(chooser,'Choose a later activity');
      const choice=div('sa-connection',div('sa-from',glyph(activity),el('b','',name)),el('span','','→'),chooser);
      const specimen=div('sa-trace');specimen.setAttribute('aria-live','polite');
      for(const k of actions)chooser.add(new Option(cap(k),k));
      const values=follow.activities;
      const defaultKey=({research:'build',explain:'decide',build:'review',review:'build',decide:'build',
         debug:'build',design:'build',plan:'build',apply:'review',generate:'review',sync:'map',map:'research'})[activity];
      chooser.value=values[defaultKey]?defaultKey:Object.keys(values).sort((a,b)=>values[b].inputs-values[a].inputs)[0]||defaultKey;
      function trace(){
        const dest=chooser.value,link=values[dest],value=link?.inputs||0;
        const arc=div('sa-plot',el('i','sa-fade'),el('i','sa-overlap'));
        arc.setAttribute('aria-hidden','true');
        arc.style.setProperty('--portion',(100*value/observed).toFixed(2)+'%');
        arc.style.setProperty('--common',(100*(link?.sameSubject||0)/observed).toFixed(2)+'%');
        specimen.replaceChildren(div('sa-fraction',el('strong','',count(value)),el('span','','of '+count(observed))),arc,
          body(link?cap(dest)+' followed within '+follow.steps+' inputs in '+how(link.conversations,'conversation')+'.':'No '+cap(dest)+' activity appeared within the next '+follow.steps+' inputs.'));
        if(value){
          const overlap=body('Both inputs have the same named subject in '+how(link.sameSubject,'case')+'.','sa-common');
          specimen.append(overlap,sourceSelection(activity,{role,then:dest},'Find starting inputs'),
            button('Explore '+cap(dest)+' across all inputs ↗','sk-text',()=>{changeActivity(dest,'all',false,'activity');frame(true)}))
        }
      }
      chooser.addEventListener('change',trace);trace();
      wrap.append(choice,specimen,body('Each starting input counts once. The sequence shows what came later, without assuming why.','sa-note'))
    }
    details.append(wrap)
  }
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
    body('The human text and the conversation reading agreed on '+name+' for '+how(rec.bothReads,'input')+'. The second reading also used available replies and earlier notes.'+
      (rec.followedBy?' A separate read checked who acted and who was asked.':'')));
  if(overlap.childElementCount)reading.append(body('Other activities on the same inputs'),overlap);
  const more=el('details','sa-counts');const m=edition.measurements;
  more.append(el('summary','','How the collection fits together'),
    body(how(m.textInputs,'human text input')+' across '+how(m.textConversations,'conversation')+
      '. '+count(edition.active.inputs)+' have an activity. '+count(edition.context.inputs)+' add context or have no clear action.'),
    body(count(m.nontext)+' other records have no human text and stay outside these counts. A reply is optional. Multiple replies or summaries cannot raise the number of inputs.'),
    body('An activity can have a known subject, a role and one more precise label. The subject links open all roles for that skill. Selecting an activity above starts a new comparison.'),
    body('Latest dated input · '+fmt(edition.through)+'   /   Collection · '+fmt(edition.snapshot)));
  reading.append(more);
  function comparison(){
    const section=div('sa-pair',tag('All roles  /  All subjects  /  Human inputs'));
    const select=label(el('select','sa-other'),'Compare '+name+' with another activity');
    for(const key of actions)if(key!==activity)select.add(new Option(cap(key),key));
    select.value=activity==='build'?'research':'build';
    const title=div('sa-connection',div('sa-from',glyph(activity),el('h3','',name)),el('span','','and'),select);
    const facts=div('sa-facts'),plot=div('sa-timeline'),legend=div('sa-legend');
    const series=label(el('select','sa-scale'),'Vertical scale');
    series.add(new Option('Share of monthly inputs','share'));
    series.add(new Option('Number of inputs','inputs'));
    const caption=body('','sa-clarify'),intersection=div('sa-joint');
    const sources=el('details','sa-counts sa-sources');
    const groups=div('sa-splits');
    sources.append(el('summary','','Compare by app and project mentions'),groups);
    section.append(title,facts,caption,intersection,div('sk-split',legend,series),plot);
    if(rec.bySource)section.append(sources);
    function table(title,series,other){
      const labels={inputs:'In human text',responses:'Only in a reply',other:'No name matched',
        chatgpt:'ChatGPT',notebooklm:'NotebookLM',hermes:'Hermes',bionic:'Bionic',pi:'Pi',grok:'Grok',codex:'Codex',windsurf:'Windsurf'};
      const t=el('table','sa-table');
      t.append(el('caption','',title));
      const head=t.createTHead().insertRow();
      for(const title of ['Group','Inputs',name,other]){
        const cell=el('th','',title);cell.scope='col';head.append(cell)
      }
      const tbody=t.createTBody();
      for(const item of series){
        const r=tbody.insertRow(),first=el('th','',labels[item.key]||item.key);first.scope='row';
        r.dataset.source=item.key;
        r.append(first);
        for(const key of ['inputs','left','right'])r.insertCell().textContent=count(item[key])
      }
      return t
    }
    let current=null;
    function draw(){
      const data=activityPair(tree,activity,select.value),other=cap(data.right.key),months=data.months;
      const share=series.value==='share';
      if(data.channels){
        groups.replaceChildren(div('',table('Where a project name appears',data.mentions,other),
          body('Each input belongs to one row. A match in human text takes priority. A project can come up in discussion without being named.','sa-note')),
          table('App that recorded the input',data.channels.sort((x,y)=>y.inputs-x.inputs),other))
      }
      const describe=(obj,side)=>{
        const box=div('sa-stat '+side,tag(cap(obj.key)),div('sa-volume',el('strong','',count(obj.inputs)),el('span','',obj.inputs===1?'input':'inputs')),
          el('span','',how(obj.conversations,'conversation')));
        return box
      };
      facts.replaceChildren(describe(data.left,'sa-a'),
        div('sa-stat sa-meet',tag('Both'),el('strong','',count(data.sameInput)),el('span','','shared inputs')),
        describe(data.right,'sa-b'));
      caption.textContent=how(data.either,'input')+' involved '+name+' or '+other+'. '+count(data.sameInput)+' included both activities.';
      if(!data.sameInput)caption.textContent=how(data.either,'input')+' involved one activity. No input involved both.';
      intersection.replaceChildren();
      if(data.sameInput)intersection.append(sourceSelection(activity,{also:select.value},'Find shared inputs'));
      legend.replaceChildren(el('span','sa-a',name),el('span','sa-b',other));
      plot.replaceChildren();
      const missing=data.undated;
      const tail=missing.inputs?how(missing.inputs,'undated input')+' stay outside the timeline, including '+count(missing.left)+' for '+name+' and '+count(missing.right)+' for '+other+'.':'';
      series.disabled=!months.length;
      if(!months.length){plot.append(body('No date is recorded for this collection. '+tail));return}
      const n=months.length;
      const value=(m,k)=>share?100*m[k]/m.inputs:m[k];
      const actual=months.filter(m=>m.inputs);
      const top=Math.max(0,...actual.flatMap(m=>[value(m,'left'),value(m,'right')]));
      const step=share?5:Math.pow(10,Math.floor(Math.log10(Math.max(top,1))));
      const scale=Math.max(step,Math.ceil(top/step)*step);
      const x=i=>n===1?50:i*100/(n-1),y=(m,k)=>98-94*value(m,k)/scale;
      const frame=div('sa-field'),cursor=div('sa-cursor');
      const svg=(parent,kind,attrs)=>{
        const s=document.createElementNS('http://www.w3.org/2000/svg',kind);
        for(const [k,v] of Object.entries(attrs))s.setAttribute(k,v);
        parent.append(s);return s
      };
      const grid=svg(frame,'svg',{viewBox:'0 0 1000 100',preserveAspectRatio:'none','aria-hidden':'true'});
      for(const h of [4,51,98])svg(grid,'line',{x1:0,y1:h,x2:1000,y2:h,class:'sa-gridline'});
      const stops=[];
      for(const [k,klass] of [['left','sa-a'],['right','sa-b']]){
        let path='',connect=false;
        months.forEach((m,i)=>{
          if(!m.inputs){connect=false;return}
          if(!connect&&!months[i+1]?.inputs)path+='M'+(10*x(i)-1.5)+' '+y(m,k)+'h3 ';
          path+=(connect?'L':'M')+(10*x(i))+' '+y(m,k)+' ';
          connect=true
        });
        svg(grid,'path',{d:path,class:klass,'vector-effect':'non-scaling-stroke'});
        const mark=el('i',klass);cursor.append(mark);stops.push(mark)
      }
      const axis=div('sa-axis',el('span','',count(scale)+(share?'%':'')),el('span','','0'));
      frame.append(cursor);
      const rail=label(el('input','sa-range'),'Explore by month');
      rail.type='range';rail.min='0';rail.max=String(n-1);rail.step='1';
      rail.value=String(current??n-1);rail.disabled=n===1;
      const stamp=el('strong',''),num=el('span',''),tick=div('sa-current',stamp,num);
      const readout=div('sa-reading',tick);
      for(const k of ['sa-a','sa-b'])readout.append(div('sa-sample '+k));
      function detail(){
        current=Number(rail.value);
        const m=months[current],date=fmt(m.month+'-01').replace(' 1,','');
        const voice=[date];
        stamp.textContent=date;
        num.textContent=m.inputs?how(m.inputs,'total input'):'No recorded inputs';
        voice.push(num.textContent);
        cursor.style.left=x(current)+'%';
        for(const [i,key] of ['left','right'].entries()){
          const word=i?other:name;
          const text=m.inputs?how(m[key],'input')+' · '+(100*m[key]/m.inputs).toFixed(1)+'%':'—';
          stops[i].hidden=!m.inputs;
          if(m.inputs)stops[i].style.top=y(m,key)+'%';
          readout.children[i+1].replaceChildren(tag(word),el('b','',text));
          if(m.inputs)voice.push(word+', '+text)
        }
        rail.setAttribute('aria-valuetext',voice.join(', '))
      }
      function monthText(k){return fmt(k+'-01').replace(' 1,','')}
      const labels=div('sa-labels',el('span','',monthText(months[0].month)));
      if(n>1)labels.append(el('span','',monthText(months.at(-1).month)));
      rail.addEventListener('input',detail);detail();
      const note=share?'Each line shows the share of that month’s human inputs tagged with the activity.':
        'The lines count human inputs for each activity by month.';
      plot.append(div('sa-chart',axis,frame),labels,rail,readout,
        body(note+' Move the slider to inspect a month. '+(actual.length<n?'Gaps mark months without recorded inputs. ':'')+tail,'sa-note'))
    }
    select.addEventListener('change',draw);series.addEventListener('change',draw);draw();
    return section
  }
  journal.replaceChildren(div('sa-breakdown',details,div('sa-column',types,reading),comparison()))
}
