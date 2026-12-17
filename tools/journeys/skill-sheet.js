// Mounted inside the original Living Résumé. No network, storage, new records,
// character scores or access to the parent document. Only trusted glyphs are SVG.
function mountSkillSheet(options){
  'use strict';
  const {el,stage,note,slot,link,sky,send,compare,navigate,card,activityPair,turnFilter,filterTree,trace}=options;
  const {tree:source,selected:initial}=sky,{totals,activity:edition}=source;
  let role=edition&&['q','r','d'].includes(initial.role)?initial.role:'all';
  const tree={...filterTree(source,role)};
  const input=edition?'input':'exchange';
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
  for(const x of personal)if(!actions.includes(x.action))actions.push(x.action);
  let equipped=[],invalid=false;
  let record=projectBy.get(initial.project);
  const {months,undated}=tree.growth;
  const firstToLast=months.flatMap(m=>m.added);
  let dateIndex=months.findIndex(m=>m.month===initial.month);
  const showTime=months.length&&(initial.month||initial.view==='growth');
  if((initial.month&&dateIndex<0)||(initial.area&&!areaBy(initial.area))||
     (initial.period&&!['through','added','undated'].includes(initial.period))||
     (initial.scope&&!['all','chakra'].includes(initial.scope)))invalid=true;
  if(dateIndex<0)dateIndex=months.length-1;
  let period=['through','undated'].includes(initial.period)?initial.period:'added',allAreas=initial.scope!=='chakra';
  const fromId=initial.skill&&lookup.get(initial.skill);
  const fromNode=groups.find(g=>g.rows.some(x=>x.id===(record?.star||initial.node)));
  if(record?.star)record=null;
  if(initial.set){
    try{compare(tree,initial.set);equipped=initial.set.slice()}catch{invalid=true}
  }
  if((initial.skill&&!fromId)||(initial.node&&!fromNode)||(initial.project&&!projectBy.has(initial.project)))invalid=true;
  let skill=fromId||lookup.get(equipped[0])||best(topics('Mind')[0]);
  const remembered=new Map([[skill.chakra,skill.id]]);
  const activityStart=edition&&initial.activity&&Object.hasOwn(edition.actions,initial.activity);
  let activity=activityStart?initial.activity:skill.action;
  let scopeArea=!!(activityStart&&areaBy(initial.area));
  if((initial.activity&&!activityStart)||(initial.role&&initial.role!=='all'&&role==='all'))invalid=true;
  let mode=activityStart?'activity':showTime?'growth':fromNode||record||initial.original?'work':fromId?'skills':initial.set||initial.view==='loadout'?'loadout':'skills';
  const opening=((showTime||scopeArea)&&groupFor(initial.area)?.id)||fromNode?.id||groupFor(record?.area)?.id||groupFor(skill.chakra).id;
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
  if(edition)help.append(el('summary','','How to read this sheet'),...tree.rules.map(line=>body(line)),
    button('Open the original skill records ↗','sk-text',()=>send('skillGo',{target:'archive'})));
  else help.append(el('summary','','How to read this sheet'),body('Each skill pairs an action with a subject. Build and Review count separately even when they concern the same project. One exchange can involve several skills.'),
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
  for(const [key,name,val] of [['skills','Skills',totals.personal],...(edition?[['activity','Activity','']]:[]),['work','Work',totals.projects],...(months.length?[['growth','Growth','']]:[]),['loadout','Loadout','0/3']]){
    const b=button(name,'sk-tab',()=>switchTo(key,true));if(val)b.append(el('span','',String(val)));
    b.dataset.view=key;b.setAttribute('aria-controls','sk-stage');tabs[key]=b;nav.append(b)
  }
  // The same choice follows the visitor through the wheel, a project, a
  // skill set and the saved brief. Work and Growth keep their own timelines.
  const rolePanel=div('sa-evidence');
  const roleTitle=el('span','sa-context'),roleInfo=el('span','sa-meaning');
  const roleMenu=label(div('sa-roles'),'Which human inputs should count?');
  const roleNames={all:'All',d:'Demonstrated',q:'Asked',r:'Reported'};
  const meaning={all:'One input can describe up to three activities.',
    d:'Calder’s own words show the action, such as comparing two designs.',
    q:'Calder asked for help with the action.',r:'Calder described something he had already done.'};
  const amount=x=>role==='all'||!x.evidence?x.exchanges:x.evidence.roles[role];
  const unit=()=>role==='all'?input:edition.roles[role]+' input';
  const sizeIn=(x,k)=>k==='all'?x.inputs:x.roles[k];
  const scopeName=()=>role==='all'?'All roles':roleNames[role];
  const numberOf=t=>role==='all'?areaBy(t).personal:personal.filter(s=>s.chakra===t&&amount(s)>0).length;
  if(edition){
    roleMenu.setAttribute('role','group');
    for(const k of ['all','d','q','r']){
      const b=button('','sa-role',()=>selectRole(k));b.dataset.role=k;b.title=meaning[k];
      b.append(el('b',''),el('span','',roleNames[k]));roleMenu.append(b)
    }
    rolePanel.append(div('sa-words',roleTitle,roleInfo),roleMenu);
    hint.after(rolePanel)
  }
  function roleBar(){
    if(!edition)return;
    rolePanel.hidden=mode==='growth';
    const hasAction=mode==='activity',hasSkill=mode==='skills';
    const act=edition.actions[activity],row=hasAction?(scopeArea?act.areas[c.term]:act):hasSkill?skill.evidence:null;
    const subject=hasAction?cap(activity)+' · '+(scopeArea?c.term:'All subjects'):hasSkill?cap(skill.action)+' · '+subjectOf(skill).name:'Across all subjects';
    roleTitle.textContent=subject+' · '+(row?'Human inputs':'Activity and subject pairs');
    roleInfo.textContent=role!=='all'&&!tree.projectRoles?'Activity counts available. Project links by role require the same edition.':(row?meaning[role]:'A pair may appear in several roles. '+(role==='all'?'Choose a role to filter skill links.':meaning[role]));
    for(const b of roleMenu.children){
      const k=b.dataset.role;
      const n=row?sizeIn(row,k):personal.filter(s=>sizeIn(s.evidence,k)>0).length;
      b.firstElementChild.textContent=count(n);
      pressed(b,k===role);label(b,roleNames[k]+' · '+how(n,row?'input':'pair')+' · '+subject)
    }
    const skills=personal.filter(s=>amount(s)>0).length;
    tabs.skills.lastElementChild.textContent=count(skills);
    tabs.skills.title=how(skills,'activity and subject pair')+' · '+scopeName();
  }
  function selectRole(k){
    if(k===role)return;
    role=k;
    const next=filterTree(source,k);
    // Preserve the identity of the tree referenced by the path and card views.
    delete tree.evidenceScope;
    Object.assign(tree,next);
    listed.clear();projectCounts.clear();
    for(const w of tree.work){
      projectBy.set(w.key,w);
      for(const hit of w.leading||[]){
        if(!listed.has(hit.id))listed.set(hit.id,[]);
        listed.get(hit.id).push(w);projectCounts.set(hit.id,listed.get(hit.id).length)
      }
    }
    if(record)record=projectBy.get(record.key);
    paths.refresh();
    if(mode==='work')control.select(c.id);
    else enter(c,panel,false);
    sync();sound();focus(roleMenu.querySelector('[aria-pressed=true]'));
    announce.textContent=roleTitle.textContent+' · '+scopeName()+' · '+roleMenu.querySelector('[aria-pressed=true] b').textContent;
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
  dialog.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.isComposing){e.preventDefault();e.stopPropagation();dialog.close()}
  });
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
  if(heroLinks)for(const [name,view] of [['Skill loadout','loadout'],['Skill growth','growth'],['Skill tree','skills']]){
    if(!tabs[view])continue;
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

  // The original Avatar Builder card and knowledge loop remain here. Bind the
  // character's seven attributes to the very same IDs as the explorer.
  let dress=()=>{};
  function showCharacter(){
    const profile=document.getElementById('character-sheet-top');
    const left=profile?.querySelector('.sheet-avatar'),old=left?.querySelector('.operator-card-shell');
    if(!heroLinks||!old)return;
    const book=div('sk-person'),face=div('sk-face'),obverse=div('sk-obverse');
    const portrait=el('img','');portrait.alt='';portrait.src=sky.portrait;
    const engraving=div('sk-aureole');engraving.innerHTML=sky.ring;engraving.setAttribute('aria-hidden','true');
    const signals=div('sk-lights');
    for(const a of tree.areas){
      const g=symbol(a.id);g.style.setProperty('--hue',a.color);signals.append(g)
    }
    const crest=div('sk-actor',tag('Hapa   /   Human'),el('b','','Calder Wong'),signals);
    obverse.append(engraving,div('sk-window',portrait),crest);
    const reverse=div('sk-reverse',old);
    const flip=button('','sk-turn',()=>{
      const back=!book.hasAttribute('data-back');
      book.toggleAttribute('data-back',back);
      pressed(flip,back);
      reverse.setAttribute('aria-hidden',String(!back));
      obverse.setAttribute('aria-hidden',String(back));
      status.textContent=back?'See portrait':'See source card';
      send('picked',{id:groupFor('Mind').start})
    });
    const status=el('span','','See source card');
    flip.append(status,el('span','','⟳'));
    reverse.setAttribute('aria-hidden','true');
    pressed(flip,false);face.append(obverse,reverse);
    const operator=label(button('','sk-turn-area',()=>flip.click()),'Turn Calder’s portrait card over');
    operator.tabIndex=-1;face.append(operator);
    book.append(face,flip);
    const personalStat=div('sk-totals',div('',el('b','',count(totals.personal)),el('small','','Skill patterns')),
      div('',el('b','',count(totals.recurring)),el('small','','In multiple conversations')));
    left.append(book,personalStat);
    const copy=profile.querySelector('.sheet-main>p');
    if(copy)copy.textContent='Each skill pairs an action with a subject from Calder’s conversations with AI. Choose one to trace it to a project or combine it with skills from other Chakras.';
    const select=label(el('select','sk-filter'),'Featured skill per Chakra');
    for(const [key,title] of [['conversations','Most conversations'],['projects','Most linked projects'],['first','Newest first appearance']])
      select.add(new Option(title,key));
    const caption=el('p','sk-note'),rows=div('sk-facets');
    const holder=div('sk-signatures',div('sk-split',tag('Skills by Chakra'),select),caption,rows);
    const setBox=div('sc-set');setBox.hidden=true;
    heroLinks.before(setBox,holder);
    dress=()=>{
      const kit=equipped.map(id=>lookup.get(id));
      [...signals.children].forEach((g,i)=>g.classList.toggle('sc-live',kit.some(s=>s.chakra===tree.areas[i].name)));
      setBox.hidden=!kit.length;
      setBox.replaceChildren();
      if(kit.length)setBox.append(div('',tag('Equipped   /   '+kit.length+' of 3'),
        el('b','',kit.map(s=>subjectOf(s).name).join('  ·  '))),button('View card ↗','sc-profile',e=>openCard(undefined,e.currentTarget)))
    };
    const chooseColor=a=>{
      book.style.setProperty('--signature',a.color);
      [...signals.children].forEach((g,i)=>g.classList.toggle('sk-accented',tree.areas[i].id===a.id))
    };
    function drawSignatures(){
      const metric=select.value,dated=metric==='first';
      rows.replaceChildren();
      caption.textContent=dated?'Each date marks the first recorded '+input+' for that skill.':
        metric==='projects'?'These skills appear in the most project records for their Chakra.':'These skills appear in the most conversations for their Chakra.';
      const maximum=dated?1:Math.max(1,...tree.areas.map(a=>a.featured[metric]?.value||0));
      for(const a of tree.areas){
        const leader=a.featured[metric];
        const name=div('sk-area',symbol(a.id),el('strong','',a.name)),item=div('sk-facet',name);
        item.style.setProperty('--hue',a.color);
        const feats=div('sk-feats');
        for(const id of leader?.tied||[]){
          const x=lookup.get(id);
          const hit=button('','sk-jump-skill',()=>openSkill(id));
          const display=dated?fmt(leader.value):how(leader.value,metric==='projects'?'project':'conversation');
          hit.append(el('span','',x.name),el('b','',display),el('i','','↗'));
          hit.setAttribute('aria-label',a.name+' · '+x.name+' · '+display);
          hit.addEventListener('focus',()=>chooseColor(a));
          if(!dated)hit.style.setProperty('--score',100*leader.value/maximum+'%');
          feats.append(hit)
        }
        if(!leader)feats.append(el('span','','No record for this measure'));
        item.onpointerenter=()=>chooseColor(a);
        item.append(feats);rows.append(item)
      }
      chooseColor(areaBy(c.term))
    }
    select.addEventListener('change',()=>{drawSignatures();sound()});
    drawSignatures()
  }
  showCharacter();

  // Respect the résumé's own filtering and paging. Only exact published labels
  // or a decision's exact project-and-title pair may lead back to a skill.
  const underIndex=document.getElementById('complete-skill-codex');
  const indexOfLabel=new Map(personal.map(x=>[x.label,x]));
  underIndex?.addEventListener('toggle',event=>{
    const row=event.target;
    if(!row.open||!row.matches('details.skill-line')||row.querySelector('.sk-reveal'))return;
    const name=row.querySelector('summary>span')?.lastChild;
    const x=name?.nodeType===3&&indexOfLabel.get(name.textContent.trim());
    if(!x)return;
    const b=button('Open in '+x.chakra+' →','sk-reveal',()=>openSkill(x.id));
    b.dataset.pattern=x.id;row.querySelector(':scope>div')?.prepend(b)
  },true);
  const practice=document.getElementById('practice');
  function linkDecision(){
    const box=practice.querySelector('.cr-left');
    if(!box||box.querySelector('.sk-reveal'))return;
    const title=box.querySelector('h3')?.textContent,key=box.querySelector('[data-project]')?.dataset.project;
    const found=tree.decisions.filter(d=>d.key===key&&d.title===title);
    if(found.length!==1||!lookup.has(found[0].id))return;
    const x=lookup.get(found[0].id);
    const b=button(x.chakra+'  /  '+x.name+' →','sk-reveal',()=>openSkill(x.id));
    b.dataset.pattern=x.id;box.append(b)
  }
  if(practice){
    linkDecision();
    new MutationObserver(linkDecision).observe(practice,{subtree:true,childList:true})
  }
  const sync=path=>send('skillView',{view:path?.card?'loadout':path?'skills':mode,set:equipped,skill:path?.skill||skill.id,card:path?.card,face:path?.face,
    via:path?.via,pair:path?.pair,activity,role,node,project:record?.key,month:months[dateIndex]?.month,area:mode==='activity'&&!scopeArea?null:c.term,scope:allAreas?'all':'chakra',period});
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
    if(name==='activity'&&mode!=='activity'){
      activity=skill.action;scopeArea=false
    }
    if(name==='growth'){allAreas=true;period='added'}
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
    const link=(s,route)=>'['+s.replace(/([\\\[\]*_`])/g,'\\$1')+'](index.html'+route+')';
    const complete=doc.matches.filter(w=>w.all),partial=doc.matches.filter(w=>!w.all);
    const alternatives=doc.swaps.length?['','## Other combinations in the record','',
      'Each link changes one selected skill. The new selection is a different question.','',
      ...doc.swaps.map(w=>'- '+link('Replace '+names.get(w.remove)+' with '+lookup.get(w.add).name,w.inspect)+' · '+how(w.projects.length,'project'))]:[];
    const explain=w=>w.hits.map(h=>names.get(h.id)+' · '+how(h.requests,unit())).join(' / ');
    return ['# '+(doc.preset?.name||'Calder Wong · Skill loadout'),'',
      'Hapa Constellations · '+doc.asOf+' · '+link('Open this loadout',doc.route),'',
      ...(doc.preset?[doc.preset.description,'']:[]),
      ...(doc.evidenceScope?['Human role · '+scopeName()+'. '+doc.evidenceScope.description,'Activity edition `'+edition.edition+'`','']:[]),
      how(complete.length,'project')+(complete.length===1?' lists':' list')+' every selected skill.'+(partial.length?' '+how(partial.length,'other project')+(partial.length===1?' lists':' list')+' some of them.':''),
      '','## Selected skills','',...doc.skills.flatMap(x=>[
        '- '+link(x.name,x.inspect)+' · '+x.chakra+' · '+how(amount(x),unit())+' · '+how(x.conversations,'conversation')+(role==='all'?'':' across all roles'),
        '  '+doc.subjects.find(t=>t.id===x.subject).purpose]),
      '','## Projects with every selected skill','',
      ...complete.flatMap(w=>['### '+link(w.name,w.inspect),'',w.description,'',explain(w),'']),
      ...(complete.length?[]:['No listed project has all the selected skills.']),...alternatives,
      ...(doc.decisions.length?['','## Decisions involving these skills',...doc.decisions.flatMap(d=>['','### '+link(d.title,d.route),'',d.date+' · '+names.get(d.id),'',d.example])]:[]),
      ...(partial.length?['','## Partial matches','',...partial.map(w=>'- '+link(w.name,w.inspect)+' ('+w.hits.length+'/'+doc.skills.length+') · '+explain(w))]:[]),'',
      '## Coverage','',how(doc.coverage.projectsWithLeading,'project')+' have skill links out of '+doc.coverage.projects+' records.',
      '',doc.ordering,'',...doc.rules.map(s=>'- '+s),'','Source · '+doc.source.owner+' @ '+doc.source.revision,
      '','Links use the index.html file in Hapa-Constellations. Open the brief beside that file for offline navigation.',''].join('\n')
  }

  // One search covers every personal subject, action and project, including
  // portfolio records with no star. Only the chosen results are rendered.
  let catalogMode='skills',region='',facet='',page=0,adding=false;
  const matches=(query,...terms)=>{
    const text=terms.join(' ').toLocaleLowerCase('en').replace(/[’']/g,'');
    return query.toLocaleLowerCase('en').replace(/[’']/g,'').split(/\s+/).every(q=>text.includes(q))
  };
  // Skills and projects belong to different Chakras. Resolve projects by key.
  const listed=new Map();
  for(const w of tree.work)for(const link of w.leading||[]){
    if(!listed.has(link.id))listed.set(link.id,[]);
    listed.get(link.id).push(w)
  }
  const resultHint=el('p','sk-fit-note');
  resultHint.id='sk-fit-note';
  let pairing=new Map();
  function previewFit(){
    resultHint.hidden=!adding;
    dialog.classList.toggle('sk-adding',adding);
    pairing.clear();
    if(!adding){dialog.removeAttribute('aria-describedby');return}
    dialog.setAttribute('aria-describedby',resultHint.id);
    if(equipped.length){
      const doc=compare(tree,equipped);
      pairing=new Map(doc.companions.map(p=>[p.id,p.projects.length]));
      const active=doc.skills.map(s=>s.name).join(' + ');
      resultHint.replaceChildren(tag('Equipped'),el('b','',active),el('span','',
        pairing.size?'Counts show how many projects would list the whole selection.':'No listed project joins an additional skill to this selection. You can still collect the skills together.'))
    }else{
      pairing=new Map([...listed].map(([id,work])=>[id,work.length]));
      resultHint.replaceChildren(el('span','','Choose a first skill. Counts show how many projects have a link to that skill.'))
    }
  }
  search.before(resultHint);
  const skillProject=(q,x)=>q&&listed.get(x.id)?.find(p=>matches(q,p.name));
  const skillHit=(q,x)=>matches(q,x.name,x.label,x.chakra,subjectOf(x).purpose)||skillProject(q,x);
  const workHit=(q,p)=>matches(q,p.name,p.area,p.description,p.leading?.map(l=>lookup.get(l.id)?.name).join(' '));
  // Keep the original index destinations. A project name can also bring up
  // the actions associated with it, even if the old index only lists titles.
  const headerSearch=document.querySelector('#global-search');
  const headerResults=document.querySelector('#search-jump');
  let fromHeader=false;
  if(headerSearch&&headerResults){
    const longHint=headerSearch.placeholder,bar=headerSearch.closest('.topbar');
    const fit=()=>{
      if(bar)headerResults.style.setProperty('--reader-bar',bar.offsetHeight+'px');
      const w=headerSearch.clientWidth;
      const hint=w<225?'Search':w<370?'Search the record':longHint;
      if(headerSearch.placeholder!==hint)headerSearch.placeholder=hint
    };
    fit();
    if(window.ResizeObserver){
      const resize=new ResizeObserver(fit);
      resize.observe(headerSearch);
      if(bar)resize.observe(bar)
    }
    headerSearch.addEventListener('input',()=>{
      const q=headerSearch.value.trim();
      if(!q)return;
      const n=personal.filter(x=>skillHit(q,x)).length;
      if(!n&&!tree.work.some(p=>workHit(q,p)))return;
      const b=button(n?how(n,'skill')+' in the tree ↗':'Find in Work ↗','sk-open-search',
        ()=>find(n?'skills':'work',false,'',false,q));
      b.setAttribute('aria-haspopup','dialog');
      if(!headerResults.children.length)headerResults.replaceChildren();
      headerResults.prepend(b)
    })
  }
  function find(kind,local=false,filter='',toSlot=false,query=''){
    fromHeader=!!query;
    adding=toSlot&&equipped.length<3;
    catalogMode=kind;region=local?c.term:'';facet=filter;search.value=query;page=0;
    previewFit();updateCatalog();dialog.showModal();search.focus({preventScroll:true})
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
    evidence.add(new Option(adding?'All skills':'All records',''));
    if(adding&&equipped.length)evidence.add(new Option('Shared work','together'));
    for(const [id,title] of [['linked','Project matches'],['decision','Decisions'],...(catalogMode==='skills'?
      [['recur','Multiple conversations'],['single','One conversation']]:[['demo','Has a demo'],['node','Mapped nodes']])])evidence.add(new Option(title,id));
    evidence.value=facet;evidence.onchange=()=>{facet=evidence.value;page=0;renderCatalog()};
    if(!adding)filters.append(first);
    filters.append(places,evidence);renderCatalog()
  }
  function renderCatalog(){
    const q=search.value.trim(),works=catalogMode==='work';
    lead.textContent=works?'Find a project':adding?'Equip a skill':'Find a skill';
    search.placeholder=works?'Search projects or skills':'Search skills or projects';
    const hasMatch=listed;
    const found=works?tree.work.filter(p=>(!region||region===p.area)&&
      workHit(q,p)&&
      (!facet||(facet==='linked'&&p.leading?.length)||(facet==='decision'&&tree.decisions.some(d=>d.key===p.key))||
        (facet==='node'&&p.star)||(facet==='demo'&&nodeFor(p.star)?.action))):
      personal.filter(x=>amount(x)>0&&(!adding||!equipped.includes(x.id))&&(!region||region===x.chakra)&&skillHit(q,x)&&
        (!facet||(facet==='together'&&pairing.has(x.id))||(facet==='linked'&&hasMatch.has(x.id))||(facet==='decision'&&tree.decisions.some(d=>d.id===x.id))||
          (facet==='recur'&&x.conversations>1)||(facet==='single'&&x.conversations===1)));
    if(adding)found.sort((a,b)=>(pairing.get(b.id)||0)-(pairing.get(a.id)||0));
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
        if(fromHeader){
          headerSearch.value='';
          headerSearch.dispatchEvent(new Event('input',{bubbles:true}))
        }
        if(works)openWork(item.key);
        else if(adding){
          equip(item.id);
          const position=equipped.indexOf(item.id);
          const dest=(mode==='loadout'?panel:rack).querySelectorAll('.sk-socket')[position];
          focus(dest);dest?.scrollIntoView({block:'nearest',behavior:'instant'})
        }else openSkill(item.id)
      });
      row.style.setProperty('--hue',area?.color||'var(--gilt)');
      const text=item.name;
      row.dataset.item=works?item.key:item.id;
      const projects=!works&&q?listed.get(item.id)?.filter(p=>matches(q,p.name)):[];
      const desc=works?(item.star?'Mapped node':'Project record')+(item.leading?.length?' · '+how(item.leading.length,'linked skill'):''):
        (projects?.length?'Overall · ':'')+how(amount(item),unit())+' · '+how(item.conversations,'conversation')+(role==='all'?'':' (all roles)')+
        (!projects?.length&&hasMatch.has(item.id)?' · Linked work':'');
      const info=div('',tag(area?.name||'Other'),el('b','',text),el('small','',desc));
      if(projects?.length===1){
        const project=projects[0],hit=project.leading.find(h=>h.id===item.id);
        info.append(el('span','sk-via',project.name+' · '+count(hit.requests)+' of '+how(project.requests,edition?'input across all roles':'request',edition?'inputs across all roles':'requests')))
      }else if(projects?.length)info.append(el('span','sk-via','Listed in '+how(projects.length,'matching project')));
      const more=el('span','sk-start',adding?'+ Equip':'↗');
      if(adding){
        const n=pairing.get(item.id);
        const caption=n?how(n,'project'):(equipped.length?'No listed match':'No listed project');
        row.dataset.fit=String(n||0);
        more.prepend(el('strong','',caption))
      }
      row.append(area?symbol(area.id):tag('◇'),info,more);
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
    for(const control of slot.querySelectorAll('[data-equip]'))styleEquip(control,control.dataset.equip);
    for(const b of stage.querySelectorAll('[data-ability]'))b.classList.toggle('sk-equipped',equipped.includes(b.dataset.ability));
    updateWorkBar();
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
        for(const button of slot.querySelectorAll('[data-equip]'))styleEquip(button,button.dataset.equip);
        for(const b of stage.querySelectorAll('[data-ability]'))b.classList.toggle('sk-equipped',equipped.includes(b.dataset.ability));
        updateWorkBar();
        announce.textContent=x.name+' replaced by '+lookup.get(id).name
      });
      const n=compare(tree,equipped.map(v=>v===old?id:v)).coverage.all;
      b.style.setProperty('--hue',area.color);b.dataset.fit=String(n);
      b.append(symbol(area.id),div('',el('b','',x.name),
        el('small','',n?how(n,'project')+' would list all three':'No project lists that combination')),tag('Swap'));menu.append(b)
    });
    menu.append(button('Cancel','sk-text',()=>menu.close()));
    menu.addEventListener('close',()=>menu.remove(),{once:true});
    document.body.append(menu);menu.showModal()
  }
  function socket(id,i,edit){
    const x=lookup.get(id),area=x&&areaBy(x.chakra);
    const row=div('sk-slot');
    row.style.setProperty('--hue',area?.color||'var(--mist)');
    const hit=button('','sk-socket',()=>x?openSkill(id):find('skills',false,'',true));
    if(x){
      hit.append(symbol(area.id),div('',tag(x.chakra+'  /  '+cap(x.action)),el('b','',subjectOf(x).name)));
      hit.title='View '+x.name+' · '+how(amount(x),unit());
      if(role!=='all')hit.querySelector('div').append(el('small','sa-socket-count',how(amount(x),unit())));
      row.append(hit,label(button('×','sk-remove',()=>{equip(id);if(!edit)focus(rack.querySelectorAll('.sk-socket')[i])}),'Remove '+x.name))
    }else{
      hit.append(el('i','','＋'),el('span','','Add a skill'));label(hit,'Add a skill to slot '+(i+1));row.append(hit)
    }
    return row
  }
  function displaySlots(){
    dress();
    tabs.loadout.lastElementChild.textContent=equipped.length+'/3';
    rack.replaceChildren();rack.hidden=mode==='loadout'||mode==='growth';
    if(rack.hidden)return;
    const slots=div('sk-slots');slots.setAttribute('aria-label','Loadout');
    for(let i=0;i<3;i++)slots.append(socket(equipped[i],i,false));
    const matching=equipped.length?compare(tree,equipped).coverage:null;
    const go=button('','sk-to-loadout',()=>switchTo('loadout',true));
    go.append(el('b','',matching?'View loadout →':'Explore builds →'),el('small','',
      matching?how(matching.all,'project')+' with '+(equipped.length===1?'this skill':'all '+equipped.length):how(tree.builds.length,'combination')));
    rack.append(slots,go)
  }

  const cardReader=/* SKILL_CARD */null;
  const openCard=cardReader({tree,sky,compare,card,areaBy,subjectOf,el,tag,div,button,how,
    fmt,readSet:()=>equipped,openWork,openSkill,navigate,sync,send,groupFor,brief});
  if(initial.card&&!invalid){
    requestAnimationFrame(()=>{
      if(!openCard(initial.card,null,initial.face))note.append(body('This project does not list every equipped skill. Choose a match from the loadout.','sk-invalid'))
    })
  }
  const connect=/* SKILL_PATHS */null;
  const paths=connect({tree,lookup,projectBy,areaBy,nodeFor,subjectOf,groupFor,compare,ring:sky.ring,navigate,fmt,
    div,el,button,tag,label,symbol,how,pressed,send,openSkill,openWork,sync,hasSet:()=>equipped.length>0,
    load:ids=>{
      equipped=ids;skill=lookup.get(ids[0]);remembered.set(skill.chakra,skill.id);
      c=groupFor(skill.chakra);goToView('loadout',true,true);focus(panel.querySelector('.sk-socket'))
    }});
  function traceButton(id,key){
    return button('Skill paths  ↗','sk-text sk-trace',()=>paths.open(id,key))
  }
  if(!initial.card&&(initial.via||initial.pair)){
    if(!paths.valid(initial.skill,initial.via,initial.pair)){
      if(!invalid)note.append(body('This skill path has no matching project. Choose a different skill or project.','sk-invalid'))
    }else requestAnimationFrame(()=>paths.resume(initial))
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
        const type=mode==='growth'?(!x.first||x.first.slice(0,7)>months[dateIndex].month?'quiet':months[dateIndex].added.includes(x.id)?'focus':'bright'):equipped.includes(x.id)?'gear':mode==='skills'&&skill.id===x.id?'focus':role!=='all'?(amount(x)?'bright':'quiet'):x.conversations>1?'bright':'quiet';
        const end=type==='gear'||type==='focus'?132:type==='bright'?122:117;
        marks[type]+='M'+pie(theta,111)+'L'+pie(theta,end)
      }
      i+=1.35
    }
    for(const [key,d] of Object.entries(marks))if(d)ticks.append(svg('path',{d,'class':'sk-'+key}));
    if(mode!=='work'&&mode!=='activity')skyRing.append(ticks);
    if(mode==='activity'){
      const metric=edition.actions[activity],step=2*Math.PI/groups.length;
      const high=Math.max(1,...groups.map(g=>sizeOf(metric.areas[g.term])));
      for(const [j,g] of groups.entries()){
        const n=sizeOf(metric.areas[g.term]),r=106+50*Math.sqrt(n/high),angle=step*j;
        const arc=(distance)=>'M'+pie(angle-step*.39,distance)+'A'+distance+' '+distance+' 0 0 1 '+pie(angle+step*.39,distance);
        const ray=arc(r)+'L'+pie(angle+step*.39,100)+'A100 100 0 0 0 '+pie(angle-step*.39,100)+'Z';
        const on=!scopeArea||g.term===c.term;
        skyRing.append(svg('path',{d:arc(102),fill:'none',stroke:g.tone,opacity:.4}));
        if(n)skyRing.append(svg('path',{d:ray,fill:g.tone,opacity:on?.2:.055}),
          svg('path',{d:arc(r),stroke:g.tone,fill:'none','stroke-width':on?3:1,opacity:on?1:.45}))
      }
    }
    if(mode==='growth'){
      const m=months[dateIndex],high=Math.max(...Object.values(months.at(-1).byArea),1);
      const vertices=groups.map((g,j)=>{
        const theta=j*2*Math.PI/7,qty=m.byArea[g.term];
        return pie(theta,104+qty/high*56)
      });
      skyRing.append(svg('path',{d:'M'+vertices.join('L')+'Z','class':'sk-web'}))
    }
    const points=[];
    for(const [j,g] of groups.entries()){
      const b=dial.querySelector('[data-chakra="'+g.id+'"]'),a=areaBy(g.term);
      const equippedHere=set.filter(x=>x.chakra===g.term);
      label(b,g.term+' · '+how(a.personal,'skill')+' · '+how(g.total,'node')+(equippedHere.length?' · '+equippedHere.length+' equipped':''));
      const state=b.querySelector('span');
      if(mode==='growth'){
        state.dataset.count=months[dateIndex].byArea[g.term];
        b.dataset.firsts=months[dateIndex].byArea[g.term];
        label(b,g.term+' · '+how(Number(b.dataset.firsts),'skill')+' through '+months[dateIndex].month)
      }else{
        delete b.dataset.firsts;
        if(mode==='activity'){
          const n=sizeOf(edition.actions[activity].areas[g.term]);
          state.dataset.count=count(n);
          label(b,g.term+' · '+how(n,'input')+' for '+activity);
          pressed(b,scopeArea&&c.term===g.term)
        }else if(mode==='work')state.dataset.count=g.total;
        else state.dataset.count=numberOf(g.term)
      }
      if(equippedHere.length&&mode!=='growth'&&mode!=='activity'){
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
    const center=el('b','',c.term),stat=el('small','',mode==='work'?how(c.total,'node'):how(numberOf(c.term),edition?'pair':'skill'));
    if(mode==='growth'){
      center.textContent=count(months[dateIndex].through);stat.textContent='dated skills'
    }
    gem.replaceChildren(center,stat);
    if(mode==='activity'){
      const rec=edition.actions[activity];
      center.textContent=count(sizeOf(scopeArea?rec.areas[c.term]:rec));
      stat.textContent=cap(activity)+(role==='all'?' inputs':' · '+scopeName());
      gem.prepend(glyph(activity))
    }else if(mode!=='work'){
      const avatar=el('img','sk-avatar');avatar.src=sky.portrait;avatar.alt='';
      gem.prepend(avatar)
    }
    let caption=stage.querySelector('.sk-caption');
    if(!caption){caption=div('sk-caption');stage.append(caption)}
    caption.replaceChildren();
    if(mode==='activity'){
      const n=sizeOf(edition.actions[activity].areas.general);
      caption.append(tag((scopeArea?c.term:'All areas')+'  ·  '+(role==='all'?'All roles':cap(edition.roles[role]))));
      if(!scopeArea&&n)caption.append(body(how(n,'input')+' without a subject'));
      if(scopeArea)caption.append(button('All areas ↗','sk-text',()=>changeActivity(activity,role,false,'area')));
      else caption.append(body('Choose a Chakra to narrow the subjects.'))
    }else if(mode==='growth'){
      if(role!=='all')caption.append(tag('First appearance · All roles'));
      caption.append(tag(monthName(months[dateIndex].month)+'  ·  '+c.term+'  '+months[dateIndex].byArea[c.term]))
    }else if(mode==='work'){
      if(edition)caption.append(tag('Project timeline · All roles'));
      caption.append(button('Browse all '+count(totals.projects)+' projects ↗','sk-text',()=>find('work')))
    }else{
      const ringTip=el('span','',role!=='all'?how(numberOf(c.term),'pair')+' with '+edition.roles[role]+' inputs in '+c.term:count(area.recurring)+' of '+how(numberOf(c.term),edition?'pair':'skill')+' recur across conversations');
      const key=el('i','');key.setAttribute('aria-hidden','true');
      caption.append(div('sk-ratio',key,ringTip));
      if(mode==='skills'){
        caption.append(button('Compare '+c.term+' skills  ↗','sk-text sk-compare',()=>openGrid(c.term)));
        if(paths.available(skill.id))caption.append(traceButton(skill.id))
      }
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

  // A branch comparison is also a second, direct path to every personal
  // action. Its figures are independent observations, never additive.
  const projectCounts=new Map();
  for(const p of tree.work){
    for(const l of p.leading||[])projectCounts.set(l.id,(projectCounts.get(l.id)||0)+1)
  }
  const grid=el('dialog','sk-matrix');
  grid.setAttribute('aria-labelledby','sk-matrix-title');
  document.body.append(grid);
  const nameOfGrid=el('h3','');nameOfGrid.id='sk-matrix-title';
  const navigation=label(div('sk-groups'),'Choose a Chakra');navigation.setAttribute('role','group');
  const by=label(el('select','sk-filter'),'Count by');
  for(const [id,txt] of [['conversations','Conversations'],['exchanges',edition?'Inputs':'Exchanges'],['projects','Linked projects']])by.add(new Option(txt,id));
  const actionFilter=label(el('select','sk-filter'),'Compare an action');
  actionFilter.add(new Option('All actions',''));
  for(const id of actions)actionFilter.add(new Option(cap(id),id));
  const tableWrap=div('sk-table-wrap'),reading=div('sk-measure'),guide=body('');
  reading.setAttribute('role','status');
  const introGrid=div('sk-grid-title',div('',tag('Compare skills'),nameOfGrid),button('Close  ×','sk-text',()=>grid.close()));
  grid.append(introGrid,navigation,div('sk-metadata',guide,div('sk-menus',actionFilter,by)),tableWrap,reading);
  let territory=c.term;
  function openGrid(term){
    territory=term;actionFilter.value='';
    if(role!=='all')by.value='exchanges';
    drawGrid();grid.showModal();focus(navigation.querySelector('[aria-pressed=true]'))
  }
  function drawGrid(){
    const a=areaBy(territory),cluster=topics(territory);
    nameOfGrid.textContent=territory+'  ·  '+how(a.personal,'skill');
    grid.style.setProperty('--accent',a.color);
    navigation.replaceChildren();
    const links=by.value==='projects';
    by.options[0].textContent=role==='all'?'Conversations':'Conversations (all roles)';
    if(edition)by.options[1].textContent=cap(unit())+'s';
    guide.textContent=links?'Counts show projects linked to each skill. An open circle means no listed match.':
      'Choose a number to open the skill. Gold marks link to project evidence. One '+(by.value==='exchanges'?input:'conversation')+' can cover several skills.';
    for(const group of tree.areas){
      const b=button('','sk-cluster',()=>{
        territory=group.name;actionFilter.value='';drawGrid();
        focus(navigation.querySelector('[aria-pressed=true]'));send('picked',{id:groupFor(group.name).start})
      });
      b.style.setProperty('--hue',group.color);label(b,group.name+' · '+how(group.personal,'skill'));
      b.append(symbol(group.id),el('span','',group.name));navigation.append(pressed(b,territory===group.name))
    }
    const table=el('table','sk-comparison');label(table,territory+' skills by '+by.value);
    const head=table.createTHead().insertRow(),corner=el('th','','Subject');
    head.append(corner);
    const verbs=actions.filter(x=>!actionFilter.value||x===actionFilter.value);
    for(const act of verbs){
      const cell=el('th','');cell.scope='col';
      cell.append(glyph(act),el('span','',cap(act)));head.append(cell)
    }
    const rows=table.createTBody(),cells=[],all=[];
    for(const topic of cluster){
      const row=rows.insertRow(),subject=el('th','');subject.scope='row';
      subject.append(el('span','',topic.name));
      row.append(subject);
      const items=[];
      for(const act of verbs){
        const skillId=topic.id+'.'+act,match=lookup.get(skillId),td=row.insertCell();
        if(!match){
          const empty=el('span','sk-missing','–');
          empty.title='No personal records for this combination';
          td.append(empty);items.push(null);continue
        }
        const n=projectCounts.get(match.id),qty=links?n:by.value==='exchanges'?amount(match):match[by.value];
        const text=qty==null?'○':count(qty);
        const b=button('','sk-point',()=>{grid.close();openSkill(match.id)});
        b.dataset.point=match.id;
        if(n)b.classList.add('sk-proof');
        if(match.conversations>1)b.classList.add('sk-lit');
        if(match.id===skill.id)b.classList.add('sk-current');
        b.tabIndex=-1;
        b.append(el('small','',cap(act)),el('b','',text));
        const proof=n?how(n,'linked project'):'No listed project match';
        const detail=how(match.conversations,'conversation')+' · '+how(amount(match),unit())+' · '+proof;
        label(b,match.name+'. '+detail);b.title=match.name+' · '+detail;
        const summary=()=>{
          reading.replaceChildren(glyph(match.action),div('',el('strong','',match.name),el('small','',detail)))
        };
        b.onfocus=()=>{summary();all.forEach(el=>el.tabIndex=el===b?0:-1)};b.onpointerenter=summary;
        td.append(b);items.push(b);all.push(b)
      }
      if(items.some(Boolean))cells.push(items);
      else if(actionFilter.value)row.remove()
    }
    const first=all.find(b=>b.classList.contains('sk-current'))||all[0];
    if(first){first.tabIndex=0;first.onpointerenter()}
    else reading.replaceChildren(body('There are no personal records for this action in '+territory+'. Choose another action or Chakra.'));
    table.classList.toggle('sk-limited',!!actionFilter.value);
    tableWrap.replaceChildren(table);
    tableWrap.scrollTop=0;
    table.addEventListener('keydown',e=>{
      const target=e.target.closest('button');
      const j=all.indexOf(target);
      if(j<0||e.metaKey||e.ctrlKey||e.altKey)return;
      let next=null;
      if(e.key==='ArrowLeft')next=all[(j+all.length-1)%all.length];
      else if(e.key==='ArrowRight')next=all[(j+1)%all.length];
      else if(e.key==='Home')next=all[0];
      else if(e.key==='End')next=all.at(-1);
      else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
        const row=cells.findIndex(list=>list.includes(target)),column=cells[row].indexOf(target),d=e.key==='ArrowUp'?-1:1;
        for(let i=1;i<=cells.length;i++){
          const line=cells[(row+i*d+cells.length)%cells.length];
          if(line[column]){next=line[column];break}
        }
      }else return;
      e.stopPropagation();e.preventDefault();
      focus(next);next?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
    })
  }
  by.onchange=actionFilter.onchange=drawGrid;
  function sizeOf(row){return role==='all'?row.inputs:row.roles[role]}
  function changeActivity(next,filter,scoped,target){
    activity=next;scopeArea=scoped;
    if(filter!==role){selectRole(filter);if(mode==='activity')return}
    if(mode!=='activity'){
      control.reset();goToView('activity',true);
      focus(tabs.activity);return
    }
    roleBar();paintDial();showActivity();sync();
    const selected=panel.querySelector(target==='role'?'[data-role][aria-pressed=true]':'[data-activity][aria-pressed=true]');
    focus(selected);announce.textContent=cap(activity)+' · '+how(sizeOf(edition.actions[activity]),'input')
  }
  // The public view emits a filter, never a path, ID or transcript. Selection
  // stays local to this frame until the reader copies it.
  function sourceSelection(action,filters,heading='Find original inputs'){
    const pick=turnFilter(tree,action,filters),panel=el('details','sa-recover');
    const box=label(el('input','sa-token'),'Turn finder filter for '+action);
    box.readOnly=true;box.spellcheck=false;box.value=pick.token;
    const select=()=>box.select();
    box.addEventListener('focus',select);box.addEventListener('click',select);
    panel.append(el('summary','',heading+' · '+how(pick.inputs,'input')),
      body('If you have access to Calder’s Second Brain, copy this filter and paste it in Turn finder search. It checks the collection and count before showing matching IDs.'),
      box,body('Click to select, then copy. The filter contains no messages and grants no access.','sa-note'));
    return panel
  }
  const showActivity=/* SKILL_ACTIVITY */null;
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
    const inspect=button('Find a skill  ↗','sk-text',()=>find('skills'));
    const buttons=div('sk-actions');buttons.setAttribute('role','group');label(buttons,'Choose an action for '+subject.name);
    const itemsHere=skillsAt(subject.id).sort((x,y)=>actions.indexOf(x.action)-actions.indexOf(y.action));
    const detail=div('sk-inspect');
    const keys=[];
    function chooseAction(x,manual){
      skill=x;remembered.set(c.term,x.id);roleBar();
      keys.forEach((b,i)=>{const on=x.id===itemsHere[i].id;pressed(b,on);b.tabIndex=on?0:-1});
      const stats=div('sk-stats');
      for(const [number,txt] of [[amount(x),cap(unit())],[x.conversations,'Conversation']]){
        stats.append(div('sk-stat',el('b','',count(number)),el('span','',txt+(number===1?'':'s'))))
      }
      const trail=x.first&&x.last&&x.first!==x.last?fmt(x.first)+' – '+fmt(x.last):fmt(x.first||x.last);
      const dates=div('sk-age',tag('Recorded'),el('span','',trail));
      if(x.first&&months.length){
        const jump=button('First seen ↗','sk-text sk-when',()=>{
          dateIndex=months.findIndex(m=>m.month===x.first.slice(0,7));
          period='added';allAreas=false;goToView('growth',true,true);
          focus(panel.querySelector('.sk-range'))
        });
        label(jump,'First seen in the record. See growth for '+x.name+'. '+trail);
        jump.append(el('span','',trail));
        dates.replaceChildren(jump)
      }
      stats.append(dates);
      const desc=div('sk-move',glyph(x.action),el('b','',cap(x.action)),tag(x.coverage));
      const info=label(div('sk-inside',desc,stats),'Record for '+x.name);
      if(edition){
        const total=sizeOf(edition.actions[x.action]);
        const jump=button('All '+cap(x.action)+'  ·  '+count(total)+' ↗','sk-text sa-expand',()=>changeActivity(x.action,role,false));
        label(jump,'See all '+how(total,unit())+' for '+x.action+' across every subject');
        desc.replaceChildren(glyph(x.action),el('b','',cap(x.action)),jump);
        if(role==='all')stats.firstElementChild.lastElementChild.textContent=x.inputs===1?'Input here':'Inputs here';
        else{
          stats.children[1].lastElementChild.textContent='Conversations · All roles';
          dates.title='Earliest and latest dates across all roles';
          const jump=dates.querySelector('button');
          if(jump)jump.firstChild.textContent='All roles ↗'
        }
        stats.firstElementChild.title=subject.name+' · '+cap(x.action);
        const first=withEvidence(x.id).sort((a,b)=>b.leading.find(l=>l.id===x.id).requests-a.leading.find(l=>l.id===x.id).requests)[0];
        if(first){
          const n=first.leading.find(h=>h.id===x.id).requests;
          info.append(button(first.name+' · '+how(n,unit())+' here ↗','sk-text sa-proof',()=>openWork(first.key)))
        }else if(!amount(x))info.append(body('No '+edition.roles[role]+' input in this pair. Select All to read its '+how(x.inputs,'input')+'.','sa-empty'))
      }
      const record=button('Skill record ↗','sk-text',()=>send('skillGo',{target:'record',skill:x.id,role}));
      const links=withEvidence(x.id).length;
      const linked=button(links?how(links,'project')+' ↓':'Related work ↓','sk-text',()=>{
        journal.tabIndex=-1;journal.scrollIntoView({block:'start',behavior:'instant'});focus(journal)
      });
      const foot=div('sk-ctas',equipButton(x.id),linked,record);
      if(x.evidence)foot.append(button('Use in Avatar Forge ↗','sk-text',()=>send('skillGo',{target:'forge',skill:x.id})));
      if(subject.reading)foot.append(button(how(subject.reading,'title')+' ↗','sk-text',()=>send('skillGo',{target:'reading',skill:x.id})));
      if(paths.available(x.id)){
        const b=traceButton(x.id);b.classList.add('sp-short');foot.append(b)
      }
      info.append(foot);
      detail.replaceChildren(info);
      showSkillEvidence(x);
      if(manual){
        paintDial();sync();sound();announce.textContent=x.name+', '+how(amount(x),unit())+' · '+how(x.conversations,'conversation')+(role==='all'?'':' across all roles')
      }
    }
    for(const [i,x] of itemsHere.entries()){
      const b=button('','sk-action',()=>chooseAction(x,true));
      b.append(glyph(x.action),el('b','',cap(x.action)),el('small','',count(amount(x))));
      b.dataset.ability=x.id;
      label(b,cap(x.action)+', '+how(amount(x),unit())+', '+how(x.conversations,'conversation'));
      b.title=cap(x.action)+' · '+how(amount(x),unit())+' · '+x.coverage;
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
    const compactCompare=button('Compare ↗','sk-text sk-compare-small',()=>openGrid(c.term));
    const intro=div('sk-intro',div('sk-split',brow,div('sk-tools-local',inspect,compactCompare)),choose,body(subject.purpose));
    const branch=div('sk-branch',div('sk-split',tag('Choose an action'),tag(edition?cap(unit())+'s in this subject':'Exchanges')),buttons);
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
    const score=mode==='loadout'?hits.length+'/'+equipped.length:how(hits[0].requests,unit());
    const title=div('sk-project-top',icon,div('',tag(p.area+' / '+type),el('b','',p.name)),el('span','sk-score',score));
    main.append(title);
    if(mode==='loadout'){
      if(hits.length===equipped.length)main.append(el('span','sk-desc',p.description));
      const list=div('sk-match-list');
      for(const h of hits){
        const x=lookup.get(h.id);
        const row=div('sk-match',el('span','',x.name),el('b','',how(h.requests,unit())));
        row.style.setProperty('--ink',areaBy(x.chakra).color);list.append(row)
      }
      main.append(list)
    }else if(p.description)main.append(el('span','sk-desc',p.description));
    main.append(el('span','sk-visit',p.star?'Inspect work  →':'Inspect project  →'));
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
    if(edition&&amount(x))journal.append(sourceSelection(x.action,{subject:x.subject,role},'Find original inputs for '+x.name));
    const data=withEvidence(x.id).map(p=>[p,p.leading.find(l=>l.id===x.id)]).sort((a,b)=>b[1].requests-a[1].requests||a[0].name.localeCompare(b[0].name,'en'));
    const chosen=actionsFor(tree.decisions,x);
    if(data.length){
      journal.append(leadIn('Work  /  '+x.name,how(data.length,'linked project'),
        button('All projects ↗','sk-text',()=>find('work'))),
        body(scopeName()+' · Each input names the project and includes the selected activity and subject. One input can mention several projects.'),
        recount(data,([p,h])=>projectCard(p,[h])))
    }else{
      const related=skillsAt(x.subject).filter(y=>withEvidence(y.id).length);
      const t=subjectOf(x);
      const other=div('sk-ctas');
      if(t.reading)other.append(button('Explore '+how(t.reading,'related title')+' ↗','sk-text',()=>send('skillGo',{target:'reading',skill:x.id})));
      related.forEach(y=>other.append(button('See '+how(withEvidence(y.id).length,'project')+' for '+cap(y.action)+' →','sk-text',()=>openSkill(y.id))));
      if(!related.length)other.append(button('Find skills linked to projects →','sk-text',()=>find('skills',false,'linked')));
      journal.append(leadIn('Evidence  /  '+x.name,'Explore the subject'),
        body(edition&&role!=='all'?(tree.projectRoles?'No project link matches this role. Select All to see every association.':'Project counts by role are unavailable for this edition. Select All to see unfiltered links.'):edition?'This skill appears in human inputs. None of those inputs also names a project in the directory.':'The project index lists only the leading patterns for each project. This action has a conversation record and no match in those short lists.'),other)
    }
    decisions(chosen);
    if(data.length){
      const doc=compare(tree,[x.id]);
      if(doc.companions.length){
        const pairs=div('sk-complements');
        for(const pair of doc.companions.slice(0,4)){
          const other=lookup.get(pair.id);
          const b=button('','sk-pair',()=>{
            equipped=[x.id,other.id];goToView('loadout',true,true);focus(panel.querySelector('.sk-socket'))
          });
          b.style.setProperty('--hue',areaBy(other.chakra).color);
          b.append(el('span','','＋ '+other.name),el('b','',how(pair.projects.length,'project')));pairs.append(b)
        }
        journal.append(leadIn('Skill pairs  /  '+x.name,'Skills that appear alongside this one'),
          body('Choose a second skill to start a new loadout and compare projects listing both.'),pairs)
      }
    }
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
    if(e.source!==parent||m?.type!=='atlas-poster'||m.id!==node||mode!=='work'||!image||typeof m.img!=='string'||!/^data:image\/(jpeg|webp);base64,/.test(m.img))return;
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
    if(p?.leading?.length>1)index.querySelector('.he-links').append(traceButton(p.leading[0].id,p.key));
    if(p)projectSkills(p);
    else journal.append(body('See project history for the source of this map entry.'));
    if(manual)sync()
  }
  function projectSkills(p){
    journal.replaceChildren();
    const top=leadIn('Work  /  '+p.name,p.leading?.length?how(p.leading.length,edition?'linked skill':'leading skill'):'Project evidence',
      button('All '+count(totals.projects)+' projects ↗','sk-text',()=>find('work')));
    journal.append(top);
    if(edition&&role!=='all')journal.append(body(!tree.projectRoles?'Project role counts unavailable. Select All for unfiltered links.':p.leading?.length?scopeName()+' · Skill counts below use this role. The timeline includes every mention.':'No linked skills for this role. Select All to see every project link.'));
    if(p.leading?.length){
      journal.append(body(edition?'Each count is a human input that names this project and shows the activity. Select a skill to see where else it appears.':'Open a skill to see where else it appears. The counts refer to requests naming this project. A single request can involve several skills.'));
      const list=div('sk-projects');
      for(const link of p.leading)list.append(div('sk-learn',skillRow(link.id,how(link.requests,edition?unit():'request')),equipButton(link.id)));
      const bar=div('sk-work-bar');bar.dataset.project=p.key;
      journal.append(list,bar);updateWorkBar()
    }else{
      if(role!=='all')return;
      const other=tree.families.find(f=>f.links.some(([id])=>id===p.key))?.links.map(([id])=>projectBy.get(id)).find(w=>w.leading?.length);
      if(other)journal.append(body('The original project has its own design and testing record. You can follow those decisions separately from this edition.'),
        button('See '+how(other.leading.length,'skill')+' for '+other.name+' →','sk-text',()=>openWork(other.key)));
      else journal.append(body('This entry has no direct links to a skill. Follow the project record for the work itself.'))
    }
    journal.append(button('Read the project record  ↗','sk-text',()=>navigate('record-'+p.key)));
    decisions(tree.decisions.filter(d=>d.key===p.key))
  }
  function updateWorkBar(){
    const bar=journal.querySelector('.sk-work-bar');
    if(!bar)return;
    const p=projectBy.get(bar.dataset.project),top=p.leading.slice(0,3);
    const go=button(equipped.length?'View loadout  →':'Equip '+(p.leading.length>3?'top ':'')+how(top.length,'skill')+' →','sk-primary',()=>{
      if(!equipped.length)equipped=top.map(l=>l.id);
      switchTo('loadout',true)
    });
    const line=equipped.length?equipped.length+' of 3 equipped  ·  '+how(compare(tree,equipped).coverage.all,'exact match','exact matches'):
      'Compare these skills across other projects.';
    bar.replaceChildren(tag(line),go)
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
    if(p.leading?.length>1)box.querySelector('.sk-ctas').append(traceButton(p.leading[0].id,p.key));
    panel.replaceChildren(box);projectSkills(p)
  }
  const matchedLabel=doc=>doc.coverage.all?'View matches ↓':doc.swaps.length?'See swaps ↓':'See options ↓';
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
    const browse=button('Browse '+c.term+'  ↗','sk-text',()=>find('skills',true,'',equipped.length<3));
    const hi=div('sk-split',tag('Loadout  /  '+equipped.length+' of 3'),browse);
    group.append(hi,head);
    if(role!=='all'&&!tree.projectRoles){
      group.append(body('Project links by role are unavailable for this edition. Select All to see unfiltered links.'),
        button('Show all roles','sk-primary',()=>selectRole('all')));
      panel.append(group);return
    }
    if(!equipped.length){
      group.append(body('Start with a combination found in the work. You can swap any skill or build your own.'),
        div('sk-plans',...tree.builds.map(starter)),button('Choose your own skills  →','sk-primary',()=>find('skills',false,'',true)));
      journal.append(leadIn('Matching method','What counts as a match?'),body('A match means all selected skills link to the same project. They can come from different inputs. The index links skills to '+tree.totals.projectsWithLeading+' of '+totals.projects+' projects.'))
    }else{
      const doc=compare(tree,equipped);
      const slots=div('sk-edit');
      for(let i=0;i<3;i++)slots.append(socket(equipped[i],i,true));
      const tools=div('sk-ctas',button('Download brief','sk-primary',()=>brief(markdown(doc),'Loadout')),
        button('Agent JSON ↓','sk-text',()=>brief(doc,'Loadout')),
        button('Character card','sk-text sc-open',e=>openCard(undefined,e.currentTarget)),
        button('Clear','sk-text',()=>{equipped=[];goToView('loadout',true,true);focus(panel.querySelector('.sk-plan'))}));
      group.append(body(which?.description||'Choose a skill to read its record or remove it to free a slot.'),slots,
        div('sk-outcome',el('b','',count(doc.coverage.all)),el('span','',doc.coverage.all===1?'project lists every selected skill':'projects list every selected skill'),
          button(matchedLabel(doc),'sk-text',()=>{journal.tabIndex=-1;journal.scrollIntoView({block:'start',behavior:'instant'});focus(journal)})),tools);
      const matched=doc.matches.filter(w=>w.all),rest=doc.matches.filter(w=>!w.all);
      const coverage=doc.coverage.projectsWithLeading+' of '+doc.coverage.projects+' projects have skill links.';
      const cards=w=>projectCard(projectBy.get(w.key),w.hits);
      if(matched.length){
        journal.append(leadIn('Across the portfolio',equipped.length===1?'Projects that list this skill':'Projects with all selected skills'),
          body(coverage+' Each match lists the selection in a single project. Each link can come from a different input.'),
          recount(matched,cards));
      }else{
        journal.append(leadIn('No exact match',doc.swaps.length?'What changes with one swap?':'Keep this selection'),
          body(coverage+' None list this selection. You can still save it on a character card.','sk-absent'));
        if(doc.swaps.length){
          journal.append(body('Choose a swap to see the projects that list the new combination.'));
          const changes=div('sk-complements sk-swaps');
          for(const alternative of doc.swaps){
            const {ids,remove,add,projects}=alternative;
            const next=lookup.get(add);
            const replace=button('','sk-pair sk-revise',()=>{
              equipped=ids.slice();skill=next;c=groupFor(next.chakra);
              remembered.set(next.chakra,next.id);
              goToView('loadout',true,true);
              focus(panel.querySelectorAll('.sk-socket')[equipped.indexOf(add)]);
              announce.textContent=next.name+' equipped. '+how(projects.length,'matching project')+'.'
            });
            replace.dataset.add=add;replace.dataset.remove=remove;
            replace.style.setProperty('--hue',areaBy(next.chakra).color);
            replace.append(symbol(areaBy(next.chakra).id),div('',el('small','','Replace '+lookup.get(remove).name+' with'),
              el('span','',next.name)),el('b','',how(projects.length,'project')+' →'));
            changes.append(replace)
          }
          journal.append(changes)
        }
      }
      if(equipped.length<3&&matched.length){
        if(doc.companions.length){
          const add=div('sk-complements');
          for(const {id,projects} of doc.companions.slice(0,4)){
            const n=projects.length;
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

  function monthName(value){
    return new Date(value+'-01T00:00:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})
  }
  function growthJournal(){
    const point=months[dateIndex];
    const upto=firstToLast.slice(0,point.through).reverse();
    const inChakra=ids=>ids.filter(id=>allAreas||lookup.get(id).chakra===c.term);
    const subsets={added:inChakra(point.added),through:inChakra(upto),undated:inChakra(undated)};
    const when=monthName(point.month);
    const toggle=button(allAreas?'Only '+c.term:'All Chakras','sk-text',()=>{
      allAreas=!allAreas;growthJournal();sync();focus(journal.querySelector('.sk-section button'))
    });
    const heading=leadIn('History  /  '+(allAreas?'All Chakras':c.term),when,toggle);
    const choices=label(div('sk-options sk-dates'),'Show first appearances');choices.setAttribute('role','group');
    for(const [key,txt] of [['added','This month'],['through','Through this month'],['undated','Undated']]){
      const b=button(txt+' · '+subsets[key].length,'sk-period',()=>{
        period=key;growthJournal();sync();focus(journal.querySelector('[aria-pressed=true]'))
      });
      choices.append(pressed(b,key===period))
    }
    journal.replaceChildren(heading,choices);
    const rows=subsets[period];
    if(rows.length){
      journal.append(body(period==='undated'?'These skills have no recorded input date.':
        'The date beside each skill is its first appearance. Open one to see its full history.'),
        recount(rows,id=>skillRow(id,period==='undated'?'Undated':fmt(lookup.get(id).first)),8))
    }else{
      journal.append(body(period==='undated'?'Every skill in this selection has a dated first appearance.':
        'No first appearances in this selection. Earlier skills may still have been used during this month.'))
    }
    if(period!=='undated'){
      const related=tree.decisions.filter(d=>d.date.startsWith(point.month)&&(allAreas||lookup.get(d.id)?.chakra===c.term));
      if(related.length)decisions(related)
    }
  }
  function showGrowth(){
    const root=div('sk-leaf sk-growth he-entrance');
    const date=el('h3',''),full=el('span','sk-time-total');
    const jump=button('View skills ↓','sk-text',()=>{
      journal.tabIndex=-1;journal.scrollIntoView({block:'start',behavior:'instant'});focus(journal)
    });
    const previous=label(button('‹','sk-step',()=>change(dateIndex-1,true)),'Previous month');
    const next=label(button('›','sk-step',()=>change(dateIndex+1,true)),'Next month');
    const timeline=div('sk-chart');
    const high=Math.max(1,...months.map(m=>m.added.length));
    const peak=months.findIndex(m=>m.added.length===high);
    const bins=months.map(m=>{
      const i=el('i','');i.style.setProperty('--n',(m.added.length/high*100)+'%');
      if(!m.added.length)i.classList.add('sk-empty');
      timeline.append(i);return i
    });
    timeline.setAttribute('aria-hidden','true');
    const slider=label(el('input','sk-range'),'Month in the skill record');
    slider.type='range';slider.min='0';slider.max=String(months.length-1);slider.step='1';
    slider.oninput=()=>change(+slider.value,false);
    slider.onchange=()=>{sync();sound()};
    const years=div('sk-years');
    const links=[];
    for(const year of new Set(months.map(m=>m.month.slice(0,4)))){
      const end=months.findLastIndex(m=>m.month.startsWith(year));
      const control=button(year,'sk-text',()=>change(end,true));
      control.style.flex=String(months.filter(m=>m.month.startsWith(year)).length);
      control.title='Through '+monthName(months[end].month);links.push(control);years.append(control)
    }
    const group=label(div('sk-history-list'),'Dated skills by Chakra');group.setAttribute('role','group');
    const totals=tree.areas.map(a=>{
      const b=button('','sk-stat-row',()=>{
        c=groupFor(a.name);allAreas=false;period='through';
        goToView('growth',false);focus(panel.querySelector('.sk-stat-row[aria-pressed=true]'))
      });
      const count=el('b',''),bar=el('i','');
      b.style.setProperty('--hue',a.color);
      b.append(symbol(a.id),el('span','',a.name),div('sk-track',bar),count);
      group.append(b);return {a,b,count,bar}
    });
    const which=el('small','sk-method');
    const peakLink=button('Largest increase · '+monthName(months[peak].month)+' ↗','sk-text',()=>{
      allAreas=true;period='added';change(peak,true)
    });
    const lead=div('sk-split',div('sk-clock',previous,date,next),jump);
    root.append(lead,div('sk-date-line',full),div('sk-slider',timeline,slider),years,
      div('sk-split sk-growth-key',tag('First appearances to date'),tag('Skills')),group,
      div('sk-split sk-peak',which,peakLink));
    const ceiling=Math.max(1,...Object.values(months.at(-1).byArea));
    function change(index,manual,initial=false){
      if(index<0||index>=months.length)return;
      dateIndex=index;
      const m=months[index],name=monthName(m.month);
      slider.value=String(index);slider.setAttribute('aria-valuetext',name+' · '+how(m.through,'dated skill')+', '+m.added.length+' first seen this month');
      date.textContent=name;
      full.textContent=how(m.through,'skill')+' on record  ·  '+m.added.length+' first seen this month';
      if(index===0&&previous===document.activeElement||index===months.length-1&&next===document.activeElement)focus(slider);
      previous.disabled=index===0;next.disabled=index===months.length-1;
      bins.forEach((b,i)=>{b.classList.toggle('sk-past',i<=index);b.classList.toggle('sk-now',i===index)});
      for(const b of links)pressed(b,b.textContent===m.month.slice(0,4));
      for(const {a,b,count,bar} of totals){
        const total=m.byArea[a.name];
        count.textContent=String(total);
        bar.style.setProperty('--portion',100*total/ceiling+'%');
        label(b,a.name+' · '+how(total,'skill')+' by '+name);
        pressed(b,a.name===c.term);
      }
      which.textContent=how(undated.length,'undated skill')+' kept separately';
      if(!initial){paintDial();if(period==='undated')period='added'}
      growthJournal();
      if(manual){sync();sound();announce.textContent=slider.getAttribute('aria-valuetext')}
    }
    panel.replaceChildren(root);change(dateIndex,false,true)
  }

  function enter(group,container,manual){
    c=group;panel=container;
    delete stage.dataset.record;
    if(manual)record=null;
    if(manual&&mode==='growth'){allAreas=false;period='through'}
    if(manual&&mode==='loadout')mode='skills';
    if(manual&&mode==='activity')scopeArea=true;
    if(mode==='skills')skill=lookup.get(remembered.get(c.term))||best(topics(c.term)[0]);
    stage.dataset.mode=mode;
    stage.setAttribute('aria-label','Chakra '+(mode==='skills'?'skills':mode==='work'?'work':mode));
    note.style.setProperty('--accent',c.tone);under.style.setProperty('--accent',c.tone);
    for(const [key,b] of Object.entries(tabs))pressed(b,key===mode);
    hint.textContent=mode==='activity'?'Count a message once for each activity it contains. Choose a role to see who did the work.':mode==='growth'?'First appearances cover all roles. Select a Chakra to explore its history.':mode==='skills'?'Each skill pairs an activity with a subject. Equip up to three to find projects that share them.':
      mode==='work'?'Explore '+totals.nodes+' mapped tools by Chakra or browse all '+totals.projects+' project records. The timeline includes all mentions. Skill links follow your role filter.':
      'Compare skills across projects. Select a Chakra to return to its skills with your loadout intact.';
    title.textContent=mode==='activity'?'Activity across subjects':mode==='growth'?'Skill growth':mode==='work'?'Work by Chakra':mode==='loadout'?'Skill loadout':'Calder’s skill tree';
    prompt.textContent=mode==='work'?'Search projects ↗':'Search all skills ↗';
    roleBar();paintDial();displaySlots();
    if(mode==='work'&&record){showRecord(record);return true}
    if(mode==='work')return false;
    if(mode==='activity')showActivity();else if(mode==='skills')showSkills();else if(mode==='growth')showGrowth();else showLoadout();
    if(manual){sound();sync()}
    return true
  }
  return {opening,enter,work,chosen:current=>current.rows.some(n=>n.id===node)?node:null,
    ready:nav=>{control=nav}}
}
