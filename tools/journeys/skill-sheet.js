// Mounted inside the original Living Résumé. No network, storage, new records,
// character scores or access to the parent document. Only trusted glyphs are SVG.
function mountSkillSheet(options){
  'use strict';
  const {el,stage,note,slot,link,sky,send,compare,navigate,trace}=options;
  const {tree,selected:initial}=sky, {totals}=tree;
  const count=n=>n==null?'—':n.toLocaleString('en-US');
  const how=(n,name,plural=name+'s')=>count(n)+' '+(n===1?name:plural);
  const cap=s=>s[0].toUpperCase()+s.slice(1);
  const fmt=value=>value?new Date(value+'T00:00:00Z').toLocaleDateString('en-US',
    {month:'short',year:'numeric',day:'numeric',timeZone:'UTC'}):'Undated';
  const body=(s,cls='')=>el('p','sk-body '+cls,s);
  const tag=(s,cls='')=>el('span','sk-tag '+cls,s);
  const div=(cls,...children)=>{const node=el('div',cls);node.append(...children);return node};
  function button(name,cls,fn){
    const b=el('button','sk-btn '+cls,name);b.type='button';
    b.addEventListener('click',e=>{e.preventDefault();fn(e)});
    return b
  }
  function label(node,name){node.setAttribute('aria-label',name);return node}
  function pressed(node,val){node.setAttribute('aria-pressed',String(val));return node}
  function focus(node){node?.focus({preventScroll:true})}
  function symbol(i){
    const ico=el('span','sk-seal');ico.setAttribute('aria-hidden','true');ico.innerHTML=sky.glyphs[i];return ico
  }
  const areaBy=name=>tree.areas.find(a=>a.name===name);
  const groups=sky.examples,groupFor=name=>groups.find(g=>g.term===name);
  const nodeFor=id=>groups.flatMap(g=>g.rows).find(x=>x.id===id);
  const workFor=id=>tree.work.find(x=>x.star&&x.star===id);
  const subjectOf=x=>tree.subjects.find(t=>t.id===x.subject);
  const personal=tree.skills.filter(x=>x.exchanges>0);
  const lookup=new Map(personal.map(x=>[x.id,x]));
  const projectBy=new Map(tree.work.map(p=>[p.key,p]));
  const topics=t=>tree.subjects.filter(s=>s.personal&&s.chakra===t);
  const skillsAt=id=>personal.filter(x=>x.subject===id).sort((x,y)=>y.exchanges-x.exchanges||x.id.localeCompare(y.id));
  const best=t=>skillsAt(t.id)[0];
  const actions=['build','design','debug','review','research','plan','map','explain','generate','apply','decide','sync'];
  let record=projectBy.get(initial.project);
  const fromId=initial.skill&&lookup.get(initial.skill);
  const fromNode=groups.find(g=>g.rows.some(x=>x.id===(record?.star||initial.node)));
  if(record?.star)record=null;
  let equipped=[],invalid=false;
  if(initial.set){
    try{compare(tree,initial.set);equipped=initial.set.slice()}catch{invalid=true}
  }
  if((initial.skill&&!fromId)||(initial.node&&!fromNode)||(initial.project&&!projectBy.has(initial.project)))invalid=true;
  let skill=fromId||lookup.get(equipped[0])||best(topics('Mind')[0]);
  const remembered=new Map([[skill.chakra,skill.id]]);
  let mode=fromNode||record||initial.original?'work':fromId?'skills':initial.set||initial.view==='loadout'?'loadout':'skills';
  const opening=fromNode?.id||groupFor(record?.area)?.id||groupFor(skill.chakra).id;
  let c=groups.find(g=>g.id===opening),panel,control;
  let node=fromNode?projectBy.get(initial.project)?.star||initial.node:null;
  const entry=el('a','sk-locate','Skill tree ↓');
  entry.href='#he-history';
  slot.querySelector('.cr-nav')?.prepend(entry);
  const navTree=el('a','sk-rail');navTree.href='#he-history';
  navTree.append(el('span','nav-num','✧'),el('span','','Skill tree'),el('span','nav-meta',''));
  document.querySelector('#rail-nav a[href="#contribution"]')?.after(navTree);
  navTree.addEventListener('click',e=>{e.preventDefault();switchTo('skills',false);navigate(note.id)});
  const title=el('h2','','Calder’s skill tree');
  const nav=label(div('sk-switch'),'Character sheet views');nav.setAttribute('role','group');
  const tabs={};
  const help=el('details','sk-help');
  help.append(el('summary','','How to read this sheet'),body('Each skill pairs an action with a subject. Build and Review count separately even when they concern the same project. One exchange can involve several skills.'),
    body(how(totals.recurring,'pattern')+' appear in several conversations. A brighter mark shows a recurring action. Counts describe activity and give no score for ability. The dates show the first and latest recorded examples.'),
    body('Skills belong to the Chakra that best describes their purpose. The same skills can appear in work from several Chakras. A project lists up to five leading patterns in Calder’s requests.'),
    button('See the full archive, including '+count(totals.archiveOnly)+' other patterns ↗','sk-text',()=>send('skillGo',{target:'archive'})));
  const head=div('sk-heading',div('sk-name',el('div','he-brow','Character sheet   /   Second Brain'),title),nav);
  const hint=el('p','sk-hint');
  const prompt=label(button('Find a skill','sk-search',()=>find(mode==='work'?'work':'skills')),'Find a skill or project');
  const meta=div('sk-tools',help,prompt);
  const announce=el('div','sk-announce');announce.setAttribute('role','status');announce.setAttribute('aria-live','polite');
  note.append(head,hint,announce);
  if(invalid)note.append(body('This link includes an unknown selection. Choose a skill or a build below.','sk-invalid'));
  for(const [key,name,val] of [['skills','Skills',totals.personal],['work','Work',totals.projects],['loadout','Loadout','0/3']]){
    const b=button(name,'sk-tab',()=>switchTo(key,true));b.append(el('span','',String(val)));
    b.dataset.view=key;b.setAttribute('aria-controls','sk-stage');tabs[key]=b;nav.append(b)
  }
  stage.id='sk-stage';
  const rack=div('sk-rack'),journal=div('sk-evidence');
  const under=div('sk-under',rack,journal,meta);
  stage.after(under);
  const dialog=el('dialog','sk-catalog');
  dialog.setAttribute('aria-labelledby','sk-dialog-title');
  document.body.append(dialog);
  const lead=el('h3','','');lead.id='sk-dialog-title';
  const search=label(el('input','sk-input'),'Search by action, subject or project');
  search.type='search';search.autocomplete='off';search.placeholder='Search skills and projects';
  const filters=div('sk-options'),list=div('sk-list'),summary=el('div','sk-summary');
  summary.setAttribute('role','status');
  const close=button('Close  ×','sk-text',()=>dialog.close());
  dialog.append(div('sk-dhead',lead,close),search,filters,summary,list);
  dialog.addEventListener('click',e=>{if(e.target===dialog){
    const box=dialog.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close()
  }});
  for(const key of ['skills','work']){
    const a=key==='skills'?entry:link;
    a.textContent=key==='skills'?'Skill tree ↓':'Explore by Chakra ↓';
    a.addEventListener('click',e=>{e.preventDefault();switchTo(key,false);navigate(note.id)})
  }
  const heroLinks=document.querySelector('#character-sheet-top .sheet-loadout');
  if(heroLinks)for(const [name,view] of [['Skill loadout','loadout'],['Skill tree','skills']]){
    const b=el('a','sk-locate',name);b.href='#he-history';
    b.onclick=e=>{e.preventDefault();switchTo(view,false);navigate(note.id)};
    heroLinks.prepend(b)
  }
  for(const id of ['skills','agent-interface']){
    const dest=document.getElementById(id);
    const place=dest?.querySelector('.section-title');
    if(place)place.append(button(id==='agent-interface'?'Build a skill loadout ↗':'Open skill tree ↗','sk-jump',
      ()=>{switchTo(id==='agent-interface'?'loadout':'skills',false);navigate(note.id)}))
  }
  const sync=()=>send('skillView',{view:mode,set:equipped,skill:skill.id,node,project:record?.key});
  const sound=()=>send('picked',{id:c.start});
  const compact=()=>matchMedia('(max-width:780px)').matches;
  function frame(move=true){
    if(move){
      const bar=document.querySelector('.topbar');
      const h=bar&&['sticky','fixed'].includes(getComputedStyle(bar).position)?bar.offsetHeight:0;
      const y=note.getBoundingClientRect().top-h;
      if(y<0||y>40)window.scrollBy({top:y-6,behavior:'instant'})
    }
  }
  function goToView(name,move,compactMode=false){
    if(name!=='work')record=null;
    mode=name;
    control.select(c.id);
    sync();sound();
    if(compactMode&&compact())control.read();
    else frame(move)
  }
  function switchTo(name,move){
    if(name==='skills')skill=lookup.get(remembered.get(c.term))||best(topics(c.term)[0]);
    control.reset();goToView(name,move);
    if(move)focus(tabs[mode])
  }
  function openSkill(id,move=true){
    const x=lookup.get(id);
    if(!x)return;
    skill=x;c=groupFor(x.chakra);remembered.set(c.term,id);
    goToView('skills',move,move);
    const chosen=panel.querySelector('.sk-action[aria-pressed=true]');
    focus(chosen)
  }
  function openWork(key){
    const p=projectBy.get(key);
    if(!p)return;
    record=p.star?null:p;
    c=groups.find(g=>g.rows.some(n=>n.id===p.star))||groupFor(p.area)||c;
    node=p.star;goToView('work',true,true);
    focus(panel.querySelector('#he-select,.sk-record-title'))
  }
  function brief(data,text){
    const json=typeof data==='object';
    const url=URL.createObjectURL(new Blob([json?JSON.stringify(data,null,2)+'\n':data],
      {type:json?'application/json':'text/plain;charset=utf-8'}));
    const a=el('a','');a.href=url;a.download='Hapa-'+text+(json?'.json':'.md');
    a.click();setTimeout(()=>URL.revokeObjectURL(url),4000)
  }
  function markdown(doc){
    const names=new Map(doc.skills.map(x=>[x.id,x.name]));
    return ['# Calder Wong · Hapa skill loadout','',...doc.skills.map(x=>
      '• '+x.name+' ('+x.chakra+') · '+how(x.exchanges,'exchange')+' in '+how(x.conversations,'conversation')+' · '+x.route),
      '','## Projects with matching patterns','',
      ...doc.matches.map(w=>'- '+w.name+' ('+w.hits.length+'/'+doc.skills.length+') · '+w.hits.map(h=>names.get(h.id)+' × '+h.requests).join(', ')+' · '+w.route),
      ...(doc.matches.length?[]:['No match among the listed leading patterns.']),
      ...doc.decisions.flatMap(d=>['',d.date+' · '+d.title,d.example,d.route]),'',
      '## Coverage','',how(doc.coverage.projectsWithLeading,'project')+' list leading patterns out of '+doc.coverage.projects+' records.',
      ...doc.rules,'','Source · '+doc.source.owner+' @ '+doc.source.revision,
      'Open in Constellations · '+doc.route,''].join('\n')
  }

  // One search covers every personal subject, action and project, including
  // portfolio records with no star. Only the chosen results are rendered.
  let catalogMode='skills',region='',facet='',page=0;
  const matches=(query,...terms)=>{
    const text=terms.join(' ').toLocaleLowerCase('en').replace(/[’']/g,'');
    return query.toLocaleLowerCase('en').replace(/[’']/g,'').split(/\s+/).every(q=>text.includes(q))
  };
  function find(kind,local=false,filter=''){
    catalogMode=kind;region=local?c.term:'';facet=filter;search.value='';page=0;
    updateCatalog();dialog.showModal();search.focus({preventScroll:true})
  }
  function updateCatalog(){
    filters.replaceChildren();
    const first=label(el('select','sk-filter'),'Browse');
    for(const [id,title] of [['skills','Skills'],['work','Projects']])first.add(new Option(title,id));
    first.value=catalogMode;first.onchange=()=>{catalogMode=first.value;facet='';page=0;updateCatalog();focus(filters.children[0])};
    const places=label(el('select','sk-filter'),'Filter by Chakra');
    places.add(new Option('All Chakras',''));
    for(const a of tree.areas)places.add(new Option(a.name,a.name));
    if(catalogMode==='work')places.add(new Option('Other projects','Other'));
    if(catalogMode==='skills'&&region==='Other')region='';
    places.value=region;places.onchange=()=>{region=places.value;page=0;renderCatalog()};
    const evidence=label(el('select','sk-filter'),'Filter by evidence');
    evidence.add(new Option('All records',''));
    for(const [id,title] of [['linked','Project matches'],['decision','Decisions'],...(catalogMode==='skills'?
      [['recur','Multiple conversations'],['single','One conversation']]:[['demo','Has a demo'],['node','Mapped nodes']])])evidence.add(new Option(title,id));
    evidence.value=facet;evidence.onchange=()=>{facet=evidence.value;page=0;renderCatalog()};
    filters.append(first,places,evidence);renderCatalog()
  }
  function renderCatalog(){
    const q=search.value.trim(),works=catalogMode==='work';
    lead.textContent=works?'Find a project':'Find a skill';
    search.placeholder=works?'Search for a project or a listed skill':'Try “review”, “world” or “music”';
    const hasMatch=new Set(tree.work.flatMap(p=>p.leading?.map(l=>l.id)||[]));
    const found=works?tree.work.filter(p=>(!region||region===p.area)&&
      matches(q,p.name,p.area,p.description,p.leading?.map(l=>lookup.get(l.id)?.name).join(' '))&&
      (!facet||(facet==='linked'&&p.leading?.length)||(facet==='decision'&&tree.decisions.some(d=>d.key===p.key))||
        (facet==='node'&&p.star)||(facet==='demo'&&nodeFor(p.star)?.action))):
      personal.filter(x=>(!region||region===x.chakra)&&matches(q,x.name,x.label,x.chakra,subjectOf(x).purpose)&&
        (!facet||(facet==='linked'&&hasMatch.has(x.id))||(facet==='decision'&&tree.decisions.some(d=>d.id===x.id))||
          (facet==='recur'&&x.conversations>1)||(facet==='single'&&x.conversations===1)));
    const limit=20,pages=Math.ceil(found.length/limit);
    page=Math.max(0,Math.min(pages-1,page));
    list.replaceChildren();list.scrollTop=0;
    summary.replaceChildren(el('span','',how(found.length,works?'project':'skill')+(pages>1?' · '+(page+1)+' / '+pages:'')));
    if(pages>1)for(const [title,d] of [['Previous',-1],['Next',1]]){
      const b=button(title,'sk-text',()=>{page+=d;renderCatalog();focus(list.firstElementChild)});
      b.disabled=page+d<0||page+d>=pages;summary.append(b)
    }
    if(!found.length)list.append(body('No matches here. Search all Chakras or clear a filter.'),
      button('Clear filters','sk-primary',()=>{region=facet='';search.value='';updateCatalog();search.focus()}));
    for(const item of found.slice(page*limit,page*limit+limit)){
      const area=areaBy(works?item.area:item.chakra);
      const row=button('','sk-list-row',()=>{
        dialog.close();
        if(works)openWork(item.key);else openSkill(item.id)
      });
      row.style.setProperty('--hue',area?.color||'var(--gilt)');
      const text=item.name;
      const desc=works?(item.star?'Mapped node':'Project record')+(item.leading?.length?' · '+how(item.leading.length,'leading pattern'):''):
        how(item.exchanges,'exchange')+' · '+how(item.conversations,'conversation')+(hasMatch.has(item.id)?' · Linked work':'');
      row.append(area?symbol(area.id):tag('◇'),div('',tag(area?.name||'Other'),el('b','',text),el('small','',desc)),el('span','','↗'));
      list.append(row)
    }
  }
  search.oninput=()=>{page=0;renderCatalog()};
  search.onkeydown=e=>{if(e.key==='Enter'&&list.firstElementChild?.tagName==='BUTTON'){e.preventDefault();list.firstElementChild.click()}};
  const actionsFor=(list,x)=>list.filter(d=>d.id===x.id);
  const withEvidence=id=>tree.work.filter(p=>p.leading?.some(l=>l.id===id));
  function equip(id){
    const x=lookup.get(id);if(!x)return;
    const at=equipped.indexOf(id);
    if(at>=0)equipped.splice(at,1);
    else if(equipped.length<3)equipped.push(id);
    else return;
    displaySlots();paintDial();sync();sound();
    announce.textContent=x.name+(at>=0?' removed.':' equipped.')+' '+equipped.length+' of 3 skills selected.';
    for(const control of stage.querySelectorAll('[data-equip]'))styleEquip(control,control.dataset.equip);
    for(const b of stage.querySelectorAll('[data-ability]'))b.classList.toggle('sk-equipped',equipped.includes(b.dataset.ability));
    if(mode==='loadout'){
      const i=Math.max(0,Math.min(equipped.length-1,at));
      showLoadout();focus(panel.querySelectorAll('.sk-remove')[i]||panel.querySelector('.sk-plan'))
    }
  }
  function styleEquip(b,id){
    const set=equipped.includes(id),full=equipped.length===3&&!set;
    b.textContent=set?'✓  Equipped':full?'Swap a skill':'+  Equip skill';
    label(b,set?'Unequip '+lookup.get(id).name:full?'Choose a skill to replace':'Equip '+lookup.get(id).name);
    b.classList.toggle('sk-full',full);pressed(b,set)
  }
  function equipButton(id){
    const control=button('','sk-primary sk-equip',()=>{
      if(equipped.length===3&&!equipped.includes(id))return swap(id);
      equip(id)
    });
    control.dataset.equip=id;styleEquip(control,id);return control
  }
  function swap(id){
    const menu=el('dialog','sk-catalog sk-replace');
    label(menu,'Swap a skill');menu.append(el('h3','','Equip '+lookup.get(id).name),body('Choose the skill to replace.'));
    equipped.forEach((old,i)=>{
      const x=lookup.get(old),area=areaBy(x.chakra);
      const b=button('','sk-list-row',()=>{
        equipped[i]=id;menu.close();displaySlots();paintDial();sync();sound();
        for(const button of stage.querySelectorAll('[data-equip]'))styleEquip(button,button.dataset.equip);
        for(const b of stage.querySelectorAll('[data-ability]'))b.classList.toggle('sk-equipped',equipped.includes(b.dataset.ability));
        announce.textContent=x.name+' replaced by '+lookup.get(id).name
      });
      b.style.setProperty('--hue',area.color);b.append(symbol(area.id),el('b','',x.name),tag('Swap'));menu.append(b)
    });
    menu.append(button('Cancel','sk-text',()=>menu.close()));
    menu.addEventListener('close',()=>menu.remove(),{once:true});
    document.body.append(menu);menu.showModal()
  }
  function socket(id,i,edit){
    const x=lookup.get(id),area=x&&areaBy(x.chakra);
    const row=div('sk-slot');
    row.style.setProperty('--hue',area?.color||'var(--mist)');
    const hit=button('','sk-socket',()=>x?openSkill(id):find('skills'));
    if(x){
      hit.append(symbol(area.id),div('',tag(x.chakra+'  /  '+cap(x.action)),el('b','',subjectOf(x).name)));
      hit.title='View '+x.name;
      row.append(hit,label(button('×','sk-remove',()=>{equip(id);if(!edit)focus(rack.querySelectorAll('.sk-socket')[i])}),'Remove '+x.name))
    }else{
      hit.append(el('i','','＋'),el('span','','Add a skill'));label(hit,'Add a skill to slot '+(i+1));row.append(hit)
    }
    return row
  }
  function displaySlots(){
    tabs.loadout.lastElementChild.textContent=equipped.length+'/3';
    rack.replaceChildren();rack.hidden=mode==='loadout';
    if(rack.hidden)return;
    const slots=div('sk-slots');slots.setAttribute('aria-label','Loadout');
    for(let i=0;i<3;i++)slots.append(socket(equipped[i],i,false));
    const matching=equipped.length?compare(tree,equipped).coverage:null;
    const go=button('','sk-to-loadout',()=>switchTo('loadout',true));
    go.append(el('b','',matching?'View loadout →':'Explore builds →'),el('small','',
      matching?how(matching.all,'project')+' with '+(equipped.length===1?'this skill':'all '+equipped.length):how(tree.builds.length,'combination')));
    rack.append(slots,go)
  }

  // The inner ring is an index. One stroke per action in the active Chakra,
  // arranged in subject order with a break at each branch. No score or XP scale.
  function paintDial(){
    const dial=stage.querySelector('.he-dial'),gem=dial.querySelector('.he-gem');
    const area=areaBy(c.term);
    const inArea=topics(c.term),set=equipped.map(id=>lookup.get(id));
    const svg=(name,props={})=>{
      const item=document.createElementNS('http://www.w3.org/2000/svg',name);
      for(const [k,v] of Object.entries(props))item.setAttribute(k,v);
      return item
    };
    dial.querySelector('.sk-orbit')?.remove();
    const skyRing=svg('svg',{'class':'sk-orbit',viewBox:'0 0 500 500','aria-hidden':'true'});
    const ticks=svg('g',{'class':'sk-ticks'});
    const marks={quiet:'',bright:'',focus:'',gear:''};
    const pie=(px,r)=>[250+r*Math.sin(px),250-r*Math.cos(px)].map(v=>v.toFixed(2)).join(' ');
    const step=2*Math.PI/(area.personal+inArea.length*1.35);
    let i=0;
    for(const t of inArea){
      for(const x of skillsAt(t.id)){
        const theta=(i++ + .7)*step;
        const type=equipped.includes(x.id)?'gear':mode==='skills'&&skill.id===x.id?'focus':x.conversations>1?'bright':'quiet';
        const end=type==='gear'||type==='focus'?132:type==='bright'?122:117;
        marks[type]+='M'+pie(theta,111)+'L'+pie(theta,end)
      }
      i+=1.35
    }
    for(const [key,d] of Object.entries(marks))if(d)ticks.append(svg('path',{d,'class':'sk-'+key}));
    if(mode!=='work')skyRing.append(ticks);
    const points=[];
    for(const [j,g] of groups.entries()){
      const b=dial.querySelector('[data-chakra="'+g.id+'"]'),a=areaBy(g.term);
      const equippedHere=set.filter(x=>x.chakra===g.term);
      label(b,g.term+' · '+how(a.personal,'skill')+' · '+how(g.total,'node')+(equippedHere.length?' · '+equippedHere.length+' equipped':''));
      if(equippedHere.length){
        b.dataset.slots=equippedHere.length;
        const theta=j*2*Math.PI/7;
        points.push(pie(theta,149));
        skyRing.append(svg('path',{d:'M'+pie(theta,101)+'L'+pie(theta,159),stroke:g.tone,'class':'sk-spoke'}));
        const [cx,cy]=pie(theta,143).split(' ');
        skyRing.append(svg('circle',{cx,cy,r:4.5,fill:g.tone,stroke:'#fff3bf'}))
      }else delete b.dataset.slots
    }
    if(points.length>1)skyRing.append(svg('path',{d:'M'+points.join('L')+(points.length===3?'Z':''),'class':'sk-cord'}));
    dial.insertBefore(skyRing,gem);
    const center=el('b','',c.term),stat=el('small','',mode==='work'?how(c.total,'node'):how(area.personal,'skill'));
    gem.replaceChildren(center,stat);
    if(mode!=='work'){
      const avatar=el('img','sk-avatar');avatar.src=sky.portrait;avatar.alt='';
      gem.prepend(avatar)
    }
    let caption=stage.querySelector('.sk-caption');
    if(!caption){caption=div('sk-caption');stage.append(caption)}
    caption.replaceChildren();
    if(mode==='work'){
      caption.append(button('Browse all '+count(totals.projects)+' projects ↗','sk-text',()=>find('work')))
    }else{
      const ringTip=el('span','',count(area.recurring)+' of '+how(area.personal,'skill')+' recur across conversations');
      const key=el('i','');key.setAttribute('aria-hidden','true');
      caption.append(div('sk-ratio',key,ringTip))
    }
  }
  // Purpose-drawn monoline ability icons. The verb and counts are always text.
  const sigils={
    build:'M3 8L12 3L21 8L12 13ZM3 8V17L12 22L21 17V8M12 13V22M7.5 5.5L16.5 10.5',
    debug:'M3 3L10 10M21 3L14 10M4 21L10 14M20 21L14 14M12 5L19 12L12 19L5 12ZM11 12H13',
    design:'M12 2L20 9L16 19H8L4 9ZM12 2V10M12 10A2 2 0 1 0 12.1 10M9 22H15',
    sync:'M3 9A9 9 0 0 1 19 6L21 9M21 4V9H16M21 15A9 9 0 0 1 5 18L3 15M3 20V15H8',
    review:'M2 12Q12 -3 22 12Q12 27 2 12ZM8 12L11 15L16 9',
    research:'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10ZM15 15L21 21M7 10H13M10 7V13',
    generate:'M10 2L12 9L19 11L12 13L10 20L8 13L1 11L8 9ZM18 2V6M16 4H20M19 16V22M16 19H22',
    explain:'M3 4H21V17H11L6 21V17H3ZM7 9H17M7 13H13',
    plan:'M3 20L8 15L12 18L20 10M15 10H20V15M4 12V3H14L11 6L14 9H4',
    apply:'M6 18L18 6M11 6H18V13M8 4H3V21H20V16',
    decide:'M12 2V21M7 21H17M4 6H20M5 6L2 14Q5 17 8 14ZM19 6L16 14Q19 17 22 14Z',
    map:'M3 6L9 3L15 6L21 3V18L15 21L9 18L3 21ZM9 3V18M15 6V21'
  };
  function glyph(action){
    const s=el('i','sk-rune');
    s.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55"><path d="'+(sigils[action]||sigils.build)+'"/></svg>';
    return s
  }
  function showSkills(){
    const subject=subjectOf(skill),items=topics(c.term);
    const choose=el('select','he-choice sk-choose');choose.id='sk-topic';
    const brow=el('label','he-brow',c.term+'  /  '+items.length+' subjects');brow.htmlFor='sk-topic';
    for(const t of items)choose.add(new Option(t.name,t.id));
    choose.value=subject.id;
    choose.onchange=()=>{
      const next=items.find(t=>t.id===choose.value);
      const sibling=lookup.get(next.id+'.'+skill.action);
      openSkill((sibling||best(next)).id,false);focus(panel.querySelector('#sk-topic'))
    };
    const inspect=button('Browse all  ↗','sk-text',()=>find('skills'));
    const buttons=div('sk-actions');buttons.setAttribute('role','group');label(buttons,'Choose an action for '+subject.name);
    const itemsHere=skillsAt(subject.id).sort((x,y)=>actions.indexOf(x.action)-actions.indexOf(y.action));
    const detail=div('sk-inspect');
    const keys=[];
    function chooseAction(x,manual){
      skill=x;remembered.set(c.term,x.id);
      keys.forEach((b,i)=>{const on=x.id===itemsHere[i].id;pressed(b,on);b.tabIndex=on?0:-1});
      const stats=div('sk-stats');
      for(const [number,txt] of [[x.exchanges,'Exchange'],[x.conversations,'Conversation']]){
        stats.append(div('sk-stat',el('b','',count(number)),el('span','',txt+(number===1?'':'s'))))
      }
      const trail=x.first&&x.last&&x.first!==x.last?fmt(x.first)+' – '+fmt(x.last):fmt(x.first||x.last);
      const dates=div('sk-age',tag('Recorded'),el('span','',trail));
      stats.append(dates);
      const desc=div('sk-move',glyph(x.action),el('b','',cap(x.action)),tag(x.coverage));
      const info=label(div('sk-inside',desc,stats),'Record for '+x.name);
      const record=button('Skill record ↗','sk-text',()=>send('skillGo',{target:'record',skill:x.id}));
      const links=withEvidence(x.id).length;
      const linked=button(links?how(links,'project')+' ↓':'Related work ↓','sk-text',()=>{
        journal.tabIndex=-1;journal.scrollIntoView({block:'start',behavior:'instant'});focus(journal)
      });
      const foot=div('sk-ctas',equipButton(x.id),linked,record);
      if(subject.reading)foot.append(button(how(subject.reading,'title')+' ↗','sk-text',()=>send('skillGo',{target:'reading',skill:x.id})));
      info.append(foot);
      detail.replaceChildren(info);
      showSkillEvidence(x);
      if(manual){
        paintDial();sync();sound();announce.textContent=x.name+', '+how(x.exchanges,'exchange')+' across '+how(x.conversations,'conversation')
      }
    }
    for(const [i,x] of itemsHere.entries()){
      const b=button('','sk-action',()=>chooseAction(x,true));
      b.append(glyph(x.action),el('b','',cap(x.action)),el('small','',count(x.exchanges)));
      b.dataset.ability=x.id;
      label(b,cap(x.action)+', '+how(x.exchanges,'exchange')+', '+how(x.conversations,'conversation'));
      b.title=cap(x.action)+' · '+how(x.exchanges,'exchange')+' · '+x.coverage;
      b.classList.toggle('sk-once',x.conversations<2);
      b.classList.toggle('sk-equipped',equipped.includes(x.id));
      b.onkeydown=e=>{
        const cols=Math.round(buttons.clientWidth/b.offsetWidth);
        const dx={ArrowUp:-cols,ArrowDown:cols,ArrowLeft:-1,ArrowRight:1,Home:-i,End:keys.length-1-i}[e.key];
        if(dx==null||e.altKey||e.metaKey||e.ctrlKey)return;
        e.preventDefault();e.stopPropagation();
        const next=((i+dx)%keys.length+keys.length)%keys.length;
        focus(keys[next]);chooseAction(itemsHere[next],true)
      };
      keys.push(b);buttons.append(b)
    }
    const intro=div('sk-intro',div('sk-split',brow,inspect),choose,body(subject.purpose));
    const branch=div('sk-branch',div('sk-split',tag('Choose an action'),tag('Exchanges')),buttons);
    panel.replaceChildren(div('sk-leaf he-entrance',intro,branch,detail));
    chooseAction(skill,false)
  }

  function leadIn(eyebrow,name,buttonNode){
    const section=div('sk-section',tag(eyebrow),el('h3','',name));
    if(buttonNode)section.append(buttonNode);
    return section
  }
  function recount(items,display,step=6){
    const box=div('sk-pages'),container=div('sk-projects');
    let at=0;
    const more=button('','sk-text sk-more',()=>draw(true));
    function draw(jump){
      const start=at;
      while(at<items.length&&at<start+step)container.append(display(items[at++]));
      more.textContent='Show '+Math.min(step,items.length-at)+' more  ↓';
      more.hidden=at>=items.length;
      if(jump){
        const hit=container.children[start];
        focus(hit.matches('button')?hit:hit.querySelector('button'));hit.scrollIntoView({block:'nearest',behavior:'instant'})
      }
    }
    draw(false);box.append(container,more);return box
  }
  function projectCard(p,hits){
    const area=areaBy(p.area);
    const main=button('','sk-card',()=>openWork(p.key));
    main.dataset.projectKey=p.key;
    main.style.setProperty('--hue',area?.color||'var(--gilt)');
    const icon=area?symbol(area.id):el('span','sk-other','◇');
    const type=p.star?'Work':'Project record';
    const score=mode==='loadout'?hits.length+'/'+equipped.length:how(hits[0].requests,'request');
    const title=div('sk-project-top',icon,div('',tag(p.area+' / '+type),el('b','',p.name)),el('span','sk-score',score));
    main.append(title);
    if(mode==='loadout'){
      const list=div('sk-match-list');
      for(const h of hits){
        const x=lookup.get(h.id);
        const row=div('sk-match',el('span','',x.name),el('b','',how(h.requests,'request')));
        row.style.setProperty('--ink',areaBy(x.chakra).color);list.append(row)
      }
      main.append(list)
    }else if(p.description)main.append(el('span','sk-desc',p.description));
    main.append(el('span','sk-visit',p.star?'Inspect work  →':'Open project record  →'));
    return main
  }
  function decisions(rows){
    if(!rows.length)return;
    journal.append(leadIn('Skills in practice',rows.length>1?'Decisions in the record':'A decision in context'));
    for(const d of rows){
      const ref=projectBy.get(d.key),card=div('sk-decision',tag(fmt(d.date)+(ref?'   /   '+ref.name:'')),el('h4','',d.title),
        body(d.example),button(d.book?'Read the decision & related book →':'Read the decision →','sk-text',()=>navigate('practice-'+d.date)));
      if(mode!=='skills')card.append(button(lookup.get(d.id).name+' ↗','sk-text',()=>openSkill(d.id)));
      journal.append(card)
    }
  }
  function showSkillEvidence(x){
    journal.replaceChildren();
    const data=withEvidence(x.id).map(p=>[p,p.leading.find(l=>l.id===x.id)]).sort((a,b)=>b[1].requests-a[1].requests||a[0].name.localeCompare(b[0].name,'en'));
    const chosen=actionsFor(tree.decisions,x);
    if(data.length){
      journal.append(leadIn('Work  /  '+x.name,how(data.length,'linked project'),
        button('All projects ↗','sk-text',()=>find('work'))),
        body('Each count shows requests naming the project that also involved this action. One request can mention several projects.'),
        recount(data,([p,h])=>projectCard(p,[h])))
    }else{
      const related=skillsAt(x.subject).filter(y=>withEvidence(y.id).length);
      const t=subjectOf(x);
      const other=div('sk-ctas');
      if(t.reading)other.append(button('Explore '+how(t.reading,'related title')+' ↗','sk-text',()=>send('skillGo',{target:'reading',skill:x.id})));
      related.forEach(y=>other.append(button('See '+how(withEvidence(y.id).length,'project')+' for '+cap(y.action)+' →','sk-text',()=>openSkill(y.id))));
      if(!related.length)other.append(button('Find skills linked to projects →','sk-text',()=>find('skills',false,'linked')));
      journal.append(leadIn('Evidence  /  '+x.name,'Explore the subject'),
        body('The project index lists only the leading patterns for each project. This action has a conversation record and no match in those short lists.'),other)
    }
    decisions(chosen)
  }
  function skillRow(id,detail){
    const x=lookup.get(id),a=areaBy(x.chakra);
    const row=button('','sk-row',()=>openSkill(id));row.dataset.skillId=id;row.style.setProperty('--hue',a.color);
    row.append(symbol(a.id),div('',tag(x.chakra+'  /  '+cap(x.action)),el('b','',subjectOf(x).name)),
      el('span','sk-score',detail),el('span','sk-arrow','→'));return row
  }
  let image=null;
  window.addEventListener('message',e=>{
    const m=e.data;
    if(e.source!==parent||m?.type!=='atlas-poster'||m.id!==node||mode!=='work'||!image||typeof m.img!=='string'||!m.img.startsWith('data:image/jpeg;base64,'))return;
    image.src=m.img;image.hidden=false
  });
  function work(n,index,manual){
    node=n.id;
    image=null;
    const p=workFor(node);journal.replaceChildren();
    const route=p&&tree.families.find(f=>f.links.some(([id])=>id===p.key));
    if(route){
      const connections=div('sk-cousins',tag(route.name+'  /  Separate records'));
      for(const [key,caption] of route.links){
        if(key===p.key)continue;
        const other=projectBy.get(key);
        const suffix=other.leading?.length?' · '+how(other.leading.length,'linked skill'):'';
        connections.append(button(caption+suffix+' →','sk-text',()=>openWork(key)))
      }
      index.append(connections)
    }
    if(n.action){
      const play=label(button('','sk-film',e=>{
        if(e.isTrusted)send('watch',{id:n.id})
      }),'Watch '+n.name+' demonstration');
      image=el('img','');image.alt='';image.hidden=true;
      const marker=el('span','','▶');marker.setAttribute('aria-hidden','true');
      const title=sky.captions[n.id];
      play.append(image,marker);
      const panelFilm=div('sk-demo',play,div('',tag('Demo  /  '+n.name),el('span','',title||'Watch this tool in use.')));
      index.append(panelFilm);
      send('workPoster',{id:n.id})
    }
    if(p)projectSkills(p);
    else journal.append(body('See project history for the source of this map entry.'));
    if(manual)sync()
  }
  function projectSkills(p){
    journal.replaceChildren();
    const top=leadIn('Work  /  '+p.name,p.leading?.length?how(p.leading.length,'leading skill'):'Project evidence',
      button('All '+count(totals.projects)+' projects ↗','sk-text',()=>find('work')));
    journal.append(top);
    if(p.leading?.length){
      journal.append(body('Open a skill to see where else it appears. The counts refer to requests naming this project. A single request can involve several skills.'));
      const list=div('sk-projects');
      for(const link of p.leading)list.append(skillRow(link.id,how(link.requests,'request')));
      journal.append(list)
    }else{
      const other=tree.families.find(f=>f.links.some(([id])=>id===p.key))?.links.map(([id])=>projectBy.get(id)).find(w=>w.leading?.length);
      if(other)journal.append(body('The original project has its own design and testing record. You can follow those decisions separately from this edition.'),
        button('See '+how(other.leading.length,'skill')+' for '+other.name+' →','sk-text',()=>openWork(other.key)));
      else journal.append(body('The conversation index lists no leading skills for this entry. Follow the project record for the work itself.'))
    }
    journal.append(button('Read the project record  ↗','sk-text',()=>navigate('record-'+p.key)));
    decisions(tree.decisions.filter(d=>d.key===p.key))
  }
  function showRecord(p){
    const off=!groupFor(p.area);
    stage.dataset.record=off?'other':'portfolio';
    if(off){
      const gem=stage.querySelector('.he-gem');
      gem.replaceChildren(el('b','','Other'),el('small','','Portfolio'));
      stage.querySelectorAll('.he-mark').forEach(b=>pressed(b,false))
    }
    const title=el('h3','sk-record-title',p.name);title.tabIndex=-1;
    const label=el('span','he-brow',p.area+'  /  Project record');
    const box=div('sk-leaf sk-combo he-entrance',div('sk-split',label,
      button('All projects  ↗','sk-text',()=>find('work'))),title,body(p.description));
    const original=tree.families.find(f=>f.links.some(([id])=>id===p.key));
    if(original){
      const adjacent=div('sk-cousins',tag(original.name+'  /  Separate records'));
      for(const [id,name] of original.links)if(id!==p.key)adjacent.append(button(name+' →','sk-text',()=>openWork(id)));
      box.append(adjacent)
    }
    const layer=sky.details[p.key];
    trace({months:layer,requests:p.requests,replies:p.replies},box);
    box.append(div('sk-ctas',
      button(p.leading?.length?'View skills ↓':'View evidence ↓','sk-primary',()=>{journal.tabIndex=-1;journal.scrollIntoView({block:'start',behavior:'instant'});focus(journal)}),
      button('Project record ↗','sk-text',()=>navigate('record-'+p.key)),
      button('Back to tools','sk-text',()=>{record=null;switchTo('work',true)})));
    panel.replaceChildren(box);projectSkills(p)
  }
  function starter(b){
    const choose=button('','sk-plan',()=>{
      equipped=b.ids.slice();skill=lookup.get(equipped[0]);remembered.set(skill.chakra,skill.id);
      c=groupFor(skill.chakra);
      goToView('loadout',true,true);focus(panel.querySelector('.sk-socket'));
      announce.textContent=b.name+' equipped. '+how(compare(tree,equipped).coverage.all,'matching project')+'.'
    });
    const seals=div('sk-seals');
    for(const id of b.ids){
      const x=lookup.get(id),a=areaBy(x.chakra),g=symbol(a.id);
      g.style.setProperty('--hue',a.color);seals.append(g)
    }
    choose.append(seals,div('',el('b','',b.name),el('small','',b.ids.map(id=>subjectOf(lookup.get(id)).name).join('  ·  '))),el('span','','→'));
    choose.title=b.description;return choose
  }
  function showLoadout(){
    journal.replaceChildren();panel.replaceChildren();
    const group=div('sk-leaf sk-combo he-entrance');
    const which=tree.builds.find(b=>b.ids.every(id=>equipped.includes(id)));
    const head=el('h3','',which?.name||(equipped.length?'Your loadout':'Combine skills'));
    const browse=button('Browse '+c.term+'  ↗','sk-text',()=>find('skills',true));
    const hi=div('sk-split',tag('Loadout  /  '+equipped.length+' of 3'),browse);
    group.append(hi,head);
    if(!equipped.length){
      group.append(body('Start with a combination found in the work. You can swap any skill or build your own.'),
        div('sk-plans',...tree.builds.map(starter)),button('Choose your own skills  →','sk-primary',()=>find('skills')));
      journal.append(leadIn('Matching method','What counts as a match?'),body('A project matches when the skills are among its leading patterns. They can come from different requests. The index lists leading skills for '+totals.projectsWithLeading+' of '+totals.projects+' projects.'))
    }else{
      const doc=compare(tree,equipped);
      const slots=div('sk-edit');
      for(let i=0;i<3;i++)slots.append(socket(equipped[i],i,true));
      const tools=div('sk-ctas',button('Download brief','sk-primary',()=>brief(markdown(doc),'Loadout')),
        button('Agent JSON ↓','sk-text',()=>brief(doc,'Loadout')),
        button('Clear','sk-text',()=>{equipped=[];goToView('loadout',true,true);focus(panel.querySelector('.sk-plan'))}));
      group.append(body(which?.description||'Choose a skill to read its record or remove it to free a slot.'),slots,
        div('sk-outcome',el('b','',count(doc.coverage.all)),el('span','',doc.coverage.all===1?'project lists every selected skill':'projects list every selected skill'),
          button('View matches ↓','sk-text',()=>{journal.tabIndex=-1;journal.scrollIntoView({block:'start',behavior:'instant'});focus(journal)})),tools);
      const matched=doc.matches.filter(w=>w.all),rest=doc.matches.filter(w=>!w.all);
      journal.append(leadIn('Across the portfolio','Projects with all selected skills'),
        body('The index lists leading skills for '+doc.coverage.projectsWithLeading+' of '+doc.coverage.projects+' projects. A match means the skills appear in the same project, possibly in different requests.'));
      const cards=w=>projectCard(projectBy.get(w.key),w.hits);
      if(matched.length)journal.append(recount(matched,cards));
      else journal.append(body('No project lists this exact combination. Remove a skill or try a combination from the records below.','sk-absent'));
      if(equipped.length<3&&matched.length){
        const together=new Map();
        matched.forEach(w=>projectBy.get(w.key).leading.forEach(({id})=>{
          if(!equipped.includes(id))together.set(id,(together.get(id)||0)+1)
        }));
        if(together.size){
          const add=div('sk-complements');
          for(const [id,n] of [...together].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'en')).slice(0,4)){
            const x=lookup.get(id);
            const b=button('','sk-pair',()=>{equipped.push(id);goToView('loadout',true,true);focus(panel.querySelector('.sk-socket'))});
            b.style.setProperty('--hue',areaBy(x.chakra).color);
            b.append(el('span','','＋ '+x.name),el('b','',how(n,'project')));add.append(b)
          }
          journal.append(leadIn('Add a skill','Also listed in matching work'),add)
        }
      }
      if(rest.length)journal.append(leadIn('Partial matches',how(rest.length,'project')+' with some selected skills'),recount(rest,cards,3));
      decisions(doc.decisions);
      journal.append(leadIn('Start again','Combinations from the record'),body('Choosing a build replaces all three slots.'),div('sk-plans sk-another',...tree.builds.map(starter)))
    }
    panel.append(group)
  }
  function enter(group,container,manual){
    c=group;panel=container;
    delete stage.dataset.record;
    if(manual)record=null;
    if(manual&&mode==='loadout')mode='skills';
    if(mode==='skills')skill=lookup.get(remembered.get(c.term))||best(topics(c.term)[0]);
    stage.dataset.mode=mode;
    stage.setAttribute('aria-label','Chakra '+(mode==='skills'?'skills':mode==='work'?'work':'loadout'));
    note.style.setProperty('--accent',c.tone);under.style.setProperty('--accent',c.tone);
    for(const [key,b] of Object.entries(tabs))pressed(b,key===mode);
    hint.textContent=mode==='skills'?'A skill pairs an action with a subject. Pick a Chakra and equip up to three skills to see where they appear together.':
      mode==='work'?'Explore '+totals.nodes+' mapped tools by Chakra or browse all '+totals.projects+' project records. Each bar counts requests that named the project.':
      'Compare skills across projects. Select a Chakra to return to its skills with your loadout intact.';
    title.textContent=mode==='work'?'Work by Chakra':mode==='loadout'?'Skill loadout':'Calder’s skill tree';
    prompt.textContent=mode==='work'?'Search projects ↗':'Search all skills ↗';
    paintDial();displaySlots();
    if(mode==='work'&&record){showRecord(record);return true}
    if(mode==='work')return false;
    if(mode==='skills')showSkills();else showLoadout();
    if(manual){sound();sync()}
    return true
  }
  return {opening,enter,work,chosen:current=>current.rows.some(n=>n.id===node)?node:null,
    ready:nav=>{control=nav}}
}
