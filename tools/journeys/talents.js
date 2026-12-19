// The same transformation runs in the build tools, the reader and the offline API.
// Only aggregates supplied by the pinned résumé enter the sheet. An editorial
// discipline groups topics. It never lends a project's evidence to another one.
const atlasTalents=(()=>{
  'use strict';
  const disciplines=/* SKILL_DISCIPLINES */null;
  const extraSubjects=/* SKILL_SUBJECTS */null;
  const activityEdition=/* SKILL_EVIDENCE */null;
  const activityProjects=/* ACTIVITY_KEYS */null;
  // The sky can read current counts before anyone opens the full résumé.
  // Match the exact pointer in the source edition. A name never joins records.
  function snapshot(sky,id){
    const original=sky.origins.contributions.byStar[id];
    if(!original||!activityEdition)return original;
    const refs=sky.origins.byStar[id]?.filter(x=>x.document===sourceNames.matches)||[];
    if(refs.length!==1||!/^\/entries\/\d+$/.test(refs[0].pointer))return;
    const key=activityProjects[Number(refs[0].pointer.split('/')[2])],now=activityEdition.projects[key];
    if(!now)return;
    return {requests:now.inputs,replyOnly:now.responseOnly,firstRequest:now.first,lastRequest:now.last,
      months:now.months,revision:original.revision,edition:activityEdition.edition,through:activityEdition.through,
      document:'Skill-Activity.json',pointer:'/projects/'+key}
  }
  const projectData=/* PROJECT_ROLES */null;
  const sourceNames={
    skills:'hapa-skill-codex.json',projects:'github-portfolio.json',matches:'hapa-app-turn-skill-layer.json',
    choices:'profile.json',shelf:'public-media-catalog.json'
  };
  const builds=[
    {name:'Design an Avatar interface',ids:['experience.build','layout.build','runtime.build'],
      description:'Compare projects that pair interface design and small-screen layout with running the tool locally.'},
    {name:'Connect a knowledge base',ids:['graphs.build','interfaces.build','schema.build'],
      description:'Look for a project that models relationships, defines data fields and makes them available to other apps.'},
    {name:'Turn lore into Cards',ids:['lore.build','wiki.build','wisdom.build'],
      description:'Find where worldbuilding and wiki editing meet the work of condensing a source into a Card.'},
    {name:'Test a playable world',ids:['games.build','tests.build','browser.build'],
      description:'Find game work that also has records for repeatable tests and visual checks.'}
  ];
  const families=[
    {name:'Papa’s Island',links:[
      ['papas-island','Original project'],['1477846889','Playable game'],['1478207410','Art revisions']
    ]}
  ];
  function chronology(skills,areas,updated){
    const recorded=skills.filter(x=>x.exchanges);
    const dates=recorded.filter(x=>x.first).sort((a,b)=>a.first.localeCompare(b.first)||a.id.localeCompare(b.id,'en'));
    const undated=recorded.filter(x=>!x.first).map(x=>x.id);
    const monthIndex=date=>Number(date.slice(0,4))*12+Number(date.slice(5,7))-1;
    const start=dates.length?monthIndex(dates[0].first):0,end=dates.length?monthIndex(updated):-1;
    if(!Number.isInteger(start)||!Number.isInteger(end)||end-start>=1200||dates.some(x=>!/^\d{4}-\d{2}-\d{2}$/.test(x.first)||x.first>updated))
      throw Error('Skill tree · check the dates in the source edition');
    const months=[],byArea=Object.fromEntries(areas.map(a=>[a.name,0]));
    let at=0;
    for(let t=start;t<=end;t++){
      const month=Math.floor(t/12)+'-'+String(1+t%12).padStart(2,'0'),added=[];
      while(at<dates.length&&dates[at].first.slice(0,7)===month){
        const s=dates[at++];added.push(s.id);byArea[s.chakra]++
      }
      months.push({month,through:at,byArea:{...byArea},added})
    }
    if(at!==dates.length)throw Error('Skill tree · unresolved first appearance');
    return {basis:'First dated personal record for each action and subject, through the selected month. A first appearance is not the date someone learned a skill.',
      undated,months}
  }
  function model(field,records,groups=disciplines,evidence=activityEdition,extra=extraSubjects,projectProof=projectData){
    const projectRoles=evidence&&projectProof?.edition===evidence.edition?projectProof.projects:null;
    if(projectRoles&&projectProof.schema!=='hapa.project-skill-roles/1')throw Error('Wrong project evidence');
    const raw=records[sourceNames.skills], layers=records[sourceNames.matches].entries;
    const projects=records[sourceNames.projects].projects;
    const choices=records[sourceNames.choices].practice.examples;
    const catalog=records[sourceNames.shelf];
    const projected=!!catalog.readingCounts;
    if(projected&&!evidence)throw Error('Missing activity edition');
    const need=(ok,msg)=>{if(!ok)throw Error('Skill tree · '+msg)};
    const index=(rows,key)=>{
      const keys=new Map();
      rows.forEach((row,i)=>{
        const id=row[key];
        need(id!=null&&!keys.has(id),'missing or repeated '+key);
        keys.set(id,i)
      });
      return keys
    };
    const byProject=index(projects,'projectKey'),byEntry=index(layers,'projectKey');
    const labels=index(raw.skills,'label');
    const byTopic=new Map();
    const areas=field.centers.map(({name,id,color})=>{
      const group=groups[name];
      need(group?.subjects?.length,'missing Chakra '+name);
      const rows=evidence?[...group.subjects,...extra[name]]:group.subjects;
      rows.forEach(t=>{
        need(!byTopic.has(t.topic)&&/^[a-z][a-z0-9-]+$/.test(t.id),'ambiguous subject '+t.id);
        byTopic.set(t.topic,{...t,chakra:name,reading:0})
      });
      return {name,id,color,purpose:group.purpose}
    });
    const subjects=[...byTopic.values()];
    index(subjects,'id');
    if(projected){
      for(const t of subjects)t.reading=catalog.readingCounts[t.topic]??0
    }else for(const obj of catalog.items){
      for(const t of new Set((obj.skills||[]).map(x=>x.label))){
        if(byTopic.has(t))byTopic.get(t).reading++
      }
    }
    const skills=raw.skills.map((x,i)=>{
      const t=byTopic.get(x.topic);
      need(t,'unmapped topic '+x.topic);
      need(/^[a-z]+$/.test(x.action),'invalid action');
      // The compact sheet has only the stable dictionary and dated comparisons.
      // All personal fields are set in the evidence join below.
      need(Number.isSafeInteger(x.turns)&&x.turns>=0,'missing turns');
      if(!projected){
        for(const k of ['personal','personalThreads'])need(Number.isSafeInteger(x[k])&&x[k]>=0,'missing '+k);
        need(x.personal>=x.personalThreads&&x.turns>=x.personal,'inconsistent coverage')
      }
      return {id:t.id+'.'+x.action,inspect:x.personal?'#origins/tree?skill='+t.id+'.'+x.action:'#origins/skills/'+(i+1),subject:t.id,chakra:t.chakra,action:x.action,label:x.label,
        name:x.action[0].toUpperCase()+x.action.slice(1)+' · '+t.name,
        exchanges:x.personal,conversations:x.personalThreads,archive:x.turns,
        coverage:x.personalThreads>1?'across conversations':x.personal>1?'repeated in one conversation':
          x.personal?'one exchange':'archive only',first:x.firstPersonal||null,last:x.lastPersonal||null,
        pointer:'/skills/'+i,route:'#origins/skills/'+(i+1)}
    });
    const ids=index(skills,'id');
    const starFor=new Map();
    for(const n of field.nodes.filter(n=>!n.staged&&n.layer==='capability')){
      const refs=field.origins.byStar[n.id]?.filter(v=>v.document===sourceNames.matches)||[];
      if(!refs.length)continue;
      need(refs.length===1&&/^\/entries\/\d+$/.test(refs[0].pointer),'ambiguous map match '+n.id);
      const j=Number(refs[0].pointer.split('/')[2]),key=layers[j]?.projectKey;
      need(key&&!starFor.has(key)&&byProject.has(key),'ambiguous node key '+n.id);
      starFor.set(key,{id:n.id,name:n.name,center:n.center})
    }
    const work=projects.map((p,i)=>{
      const key=p.projectKey,j=byEntry.get(key),entry=layers[j],star=starFor.get(key);
      need(/^[a-z0-9-]+$/.test(key),'invalid project key');
      if(entry)need((p.repoId??null)===(entry.repoId??null),'project identity mismatch '+key);
      const leading=entry?.leading?.map(l=>{
        const skill=skills[labels.get(l.label)];
        need(skill?.exchanges>0&&Number.isSafeInteger(l.turns)&&l.turns>0&&l.turns<=entry.requests,'unresolved leading pattern '+l.label);
        return {id:skill.id,requests:l.turns}
      })??null;
      if(leading)index(leading,'id');
      return {key,repoId:p.repoId??null,name:p.name,description:p.desc,area:p.area,star:star?.id||null,
        requests:entry?.requests??null,replies:entry?.replyOnly??null,patterns:entry?.patterns??null,leading,
        route:star?'#origins/project/'+star.id:'#origins/resume/record-'+key,
        record:'/projects/'+i,association:entry?'/entries/'+j:null}
    });
    need(layers.every(x=>byProject.has(x.projectKey)),'unpaired project evidence');
    const decisions=choices.map((d,i)=>{
      const skill=skills[labels.get(d.pattern)],matches=work.filter(p=>p.repoId&&p.repoId===d.repoId);
      need(!!skill,'unresolved decision pattern');
      return {date:d.date,id:skill.id,title:d.title,example:d.example,book:d.book?.short||null,
        key:matches.length===1?matches[0].key:null,pointer:'/practice/examples/'+i,
        route:'#origins/resume/practice-'+d.date}
    });
    const asOf=evidence?.through||raw.updated;
    if(evidence){
      need(evidence.schema==='hapa.skill-activity/2'&&Object.keys(evidence.projects).length===projects.length,'wrong evidence edition');
      const topics=new Map(subjects.map(t=>[t.id,t]));
      need(topics.size===Object.keys(evidence.subjects).length&&subjects.every(t=>
        evidence.subjects[t.id]?.topic===t.topic&&evidence.subjects[t.id]?.area===t.chakra),'different subject dictionary');
      // Keep numeric links into the original card file. New subjects are keyed by
      // stable IDs, so a change in ranking cannot move a saved selection.
      for(const id of Object.keys(evidence.skills).sort()){
        const [subject,action]=id.split('.'),t=topics.get(subject),data=evidence.skills[id];
        need(id===subject+'.'+action&&t&&Object.hasOwn(evidence.actions,action)&&data.inputs>0&&
          data.inputs<=evidence.actions[action].inputs&&data.inputs<=evidence.subjects[subject].inputs,'bad skill '+id);
        if(!ids.has(id)){
          const label=action[0].toUpperCase()+action.slice(1);
          ids.set(id,skills.length);
          skills.push({id,subject,chakra:t.chakra,action,name:label+' · '+t.name,
            label:label+' · '+t.topic,archive:null,pointer:null,route:'#origins/skills/'+id})
        }
      }
      for(const s of skills){
        const d=evidence.skills[s.id];
        s.inputs=s.exchanges=d?.inputs??0;
        s.conversations=d?.conversations??0;
        s.first=d?.first??null;s.last=d?.last??null;
        s.coverage=s.conversations>1?'across conversations':s.inputs>1?'repeated in one conversation':
          s.inputs?'one input':'archive only';
        s.inspect=d?'#origins/tree?skill='+s.id:s.route;
        if(d){
          s.path='/skills/'+s.id;
          s.evidence=d;
          s.archiveRoute=s.pointer?s.route:null;
          s.route='#origins/skills/'+s.id
        }
      }
      for(const w of work){
        const d=evidence.projects[w.key];
        need(d&&Number.isSafeInteger(d.inputs),'no project evidence '+w.key);
        w.requests=d.inputs;w.replies=d.responseOnly;w.responseFirst=d.responseFirst;w.responseLast=d.responseLast;
        w.months=d.months;w.first=d.first;w.last=d.last;w.undated=d.undated;
        w.leading=Object.entries(d.links).map(([id,n])=>{
          need(n>0&&n<=Math.min(d.inputs,evidence.skills[id]?.inputs),'invalid project activity');
          const roles=projectRoles?.[w.key]?.[id];
          if(projectRoles)need(roles&&Object.keys(roles).length===3&&['q','d','r'].every(k=>Number.isSafeInteger(roles[k])&&roles[k]>=0&&roles[k]<=evidence.skills[id].roles[k])&&
            roles.d+roles.q+roles.r===n,'unmatched project roles');
          return roles?{id,requests:n,roles}:{id,requests:n}
        }).sort((a,b)=>b.requests-a.requests||a.id.localeCompare(b.id,'en'));
        w.patterns=w.leading.length;w.archiveAssociation=w.association;w.association='/projects/'+w.key
      }
    }
    for(const t of subjects){
      const list=skills.filter(s=>s.subject===t.id);
      if(evidence){
        t.inputs=evidence.subjects[t.id].inputs;
        t.conversations=evidence.subjects[t.id].conversations
      }else need(list.length,'empty subject '+t.id);
      t.personal=list.filter(x=>x.exchanges).length;
      t.recurring=list.filter(x=>x.conversations>1).length;
      t.linked=list.filter(x=>work.some(w=>w.leading?.some(l=>l.id===x.id))).length;
      t.decisions=decisions.filter(x=>list.some(l=>l.id===x.id)).length
    }
    for(const a of areas){
      const list=subjects.filter(t=>t.chakra===a.name);
      a.personal=list.reduce((n,t)=>n+t.personal,0);a.recurring=list.reduce((n,t)=>n+t.recurring,0);
      a.subjects=list.filter(t=>t.personal).length;
      a.nodes=field.nodes.filter(n=>!n.staged&&n.layer==='capability'&&n.center===a.id).length;
      const group=skills.filter(s=>s.chakra===a.name&&s.exchanges);
      const projectSets=new Map(group.map(x=>[x.id,work.filter(w=>w.leading?.some(l=>l.id===x.id)).map(w=>w.key)]));
      a.projects=new Set([...projectSets.values()].flat()).size;
      a.featured={};
      for(const measure of ['conversations','projects','first']){
        const value=x=>measure==='projects'?projectSets.get(x.id).length:x[measure];
        const eligible=group.filter(value);
        eligible.sort((x,y)=>value(x)===value(y)?x.id.localeCompare(y.id,'en'):value(x)>value(y)?-1:1);
        const winner=eligible[0];
        a.featured[measure]=winner?{id:winner.id,value:value(winner),tied:eligible.filter(x=>value(x)===value(winner)).map(x=>x.id)}:null
      }
    }
    const totals={personal:skills.filter(s=>s.exchanges).length,recurring:skills.filter(s=>s.conversations>1).length,
      archiveOnly:skills.filter(s=>!s.exchanges).length,subjects:subjects.filter(t=>t.personal).length,
      projects:work.length,projectsWithLeading:work.filter(x=>x.leading?.length).length,
      projectLinks:work.reduce((n,w)=>n+(w.leading?.length||0),0),nodes:starFor.size,decisions:decisions.length};
    if(evidence)Object.assign(totals,{inputs:evidence.measurements.textInputs,paired:evidence.measurements.textPairs,
      conversations:evidence.measurements.textConversations,active:evidence.active.inputs,context:evidence.context.inputs});
    const presets=builds.filter(b=>b.ids.every(id=>ids.has(id)&&skills[ids.get(id)].exchanges)&&work.some(w=>b.ids.every(id=>w.leading?.some(l=>l.id===id))));
    if(evidence&&presets.length<4){
      // Replace retired combinations only with selections from actual project inputs.
      const used=new Set(presets.flatMap(b=>b.ids));
      const ranked=work.filter(w=>w.leading.length>=3).sort((a,b)=>b.requests-a.requests||a.key.localeCompare(b.key,'en'));
      for(const w of ranked){
        const picked=[],topics=new Set(),actions=new Set();
        for(let i=0;i<3&&picked.length<3;i++){
          for(const {id} of w.leading){
            const s=skills[ids.get(id)];
            if(topics.has(s.subject)||(!i&&used.has(id))||(i<2&&actions.has(s.action)))continue;
            picked.push(s);topics.add(s.subject);actions.add(s.action);
            if(picked.length===3)break
          }
        }
        if(picked.length!==3||actions.size<2||picked.every(s=>used.has(s.id)))continue;
        presets.push({name:w.name,ids:picked.map(s=>s.id),
          description:'Compare '+picked.map(s=>s.action).join(', ')+' in human inputs that name '+w.name+'.'});
        picked.forEach(s=>used.add(s.id));
        if(presets.length===4)break
      }
    }
    return {schema:evidence?'hapa.skill-tree/2':'hapa.skill-tree/1',source:field.origins.source,asOf,totals,
      ...(evidence?{activity:evidence,projectRoles:!!projectRoles,documents:{...sourceNames,activity:'Skill-Activity.json'}}:{documents:sourceNames}),
      rules:evidence?[
        'Count one human text input once in each applicable activity. A turn has up to three tags. Totals for different activities can overlap.',
        'The activity spans every subject. A skill is one activity within one subject. An unidentified subject contributes only to the broader activity.',
        'Asked means the person sought help. Demonstrated means the action is visible in their wording. Reported means they described what they did.',
        'The dates show recorded inputs. Undated work contributes to counts and stays outside the timeline.',
        'A project link requires both a human mention of the project and the activity on the same input. Several links to a project can come from different inputs.',
        'The reading catalog and curated examples provide context. Counts alone cannot establish proficiency, authorship or a completed result.'
      ]:[
        'A skill combines a subject with an action in Calder’s exchanges. The same exchange can involve several skills.',
        'Chakras group subjects by purpose. A project belongs to its own area and can use skills from many areas.',
        'The dates are the first and latest recorded personal occurrences. The archive also includes supporting activity.',
        'Projects report leading patterns in requests that mention them. Each count is for one pattern in one project.',
        'A match means the patterns appear in the same project record. They may come from different requests. Other patterns may be present.',
        'Frequency and reading associations cannot establish proficiency, authorship, completion or influence.'
      ],areas,subjects,skills,work,decisions,growth:chronology(skills,areas,asOf),
      builds:presets,
      families:families.filter(f=>f.links.every(([k])=>byProject.has(k)))}
  }
  // Portable, deterministic. This exact function also runs inside the isolated frame.
  // Run unchanged in the browser, the sandboxed character sheet and the CLI.
  // Keep dates and conversation totals in their published all-role scope.
  function filterTree(source,role='all'){
    if(role==='all')return source;
    if(!source.activity||!['q','d','r'].includes(role))throw Error('Unknown role or missing edition');
    const skills=source.skills.map(x=>x.evidence?{...x,selectedInputs:x.evidence.roles[role],
      inspect:x.inspect+'&role='+role}:x);
    const covered=skills.filter(s=>s.selectedInputs>0);
    const work=source.work.map(w=>({...w,leading:w.leading.filter(h=>h.roles?.[role]>0)
      .map(h=>({id:h.id,requests:h.roles[role],of:h.requests})).sort((a,b)=>b.requests-a.requests||a.id.localeCompare(b.id,'en'))}));
    const description={q:'Calder asked for help.',d:'The action is visible in Calder’s words.',r:'Calder described an earlier action.'}[role];
    const evidenceScope={role,name:source.activity.roles[role],description,edition:source.activity.edition,
      skillPairs:covered.length,allPairs:source.totals.personal,projectCounts:source.projectRoles?'same input':'unavailable'};
    const totals={...source.totals,projectsWithLeading:source.projectRoles?work.filter(w=>w.leading.length).length:null};
    return {...source,evidenceScope,skills,work,totals,rules:[
      'Role: '+evidenceScope.name+'. '+description+' Selected inputs and project links follow this role. Conversation counts, dates and project totals cover all roles.',
      ...source.rules]}
  }
  function evidence(source,options={}){
    const a=source.activity;
    if(!a||!options||typeof options!=='object'||Array.isArray(options)||
        Object.keys(options).some(k=>!['role','activity','area','skill','project'].includes(k)))throw Error('Unsupported evidence query');
    const {role='all',activity:action,area,skill,project}=options;
    const keys=['activity','skill','project'].filter(k=>Object.hasOwn(options,k));
    if(keys.some(k=>typeof options[k]!=='string'||!options[k])||keys.length>1||
       (Object.hasOwn(options,'area')&&(!action||!source.areas.some(g=>g.name===area))))throw Error('Choose one activity, skill or project');
    const t=filterTree(source,role);
    const end=role==='all'?'':'&role='+role;
    const n=x=>role==='all'?x.inputs:x.roles[role];
    const base={schema:'hapa.skill-evidence/1',edition:a.edition,through:a.through,role,name:a.roles[role]||'All activity',
      projectCounts:t.projectRoles||role==='all'?'same input':'unavailable',rules:t.rules};
    const row=x=>({id:x.id,name:x.name,area:x.chakra,selectedInputs:n(x.evidence),allInputs:x.inputs,
      roles:x.evidence.roles,route:x.inspect});
    const ids=t.skills.filter(x=>x.evidence);
    if(action){
      const pick=turnFilter(source,action,{role,area:area||'all'}),r=a.actions[action],part=area?r.areas[area]:r;
      return {...base,activity:action,area:area||'all',selectedInputs:pick.inputs,allInputs:part.inputs,roles:part.roles,
        turnFilter:pick,route:'#origins/tree?activity='+action+end+(area?'&area='+area:''),
        subjects:ids.filter(s=>s.action===action&&(!area||area===s.chakra)&&n(s.evidence)>0).map(row)
          .sort((x,y)=>y.selectedInputs-x.selectedInputs||x.name.localeCompare(y.name,'en'))}
    }
    if(skill){
      const x=ids.find(s=>s.id===skill);if(!x)throw Error('Unknown skill');
      const doc=compare(t,[skill]);
      return {...base,...row(x),turnFilter:turnFilter(t,x.action,{role,subject:x.subject}),
        projects:base.projectCounts==='unavailable'?null:doc.matches.map(w=>({key:w.key,name:w.name,inputs:w.hits[0].requests,route:w.inspect})),
        decisions:doc.decisions}
    }
    if(project){
      const w=t.work.find(p=>p.key===project);if(!w)throw Error('Unknown project');
      return {...base,project,nameOfProject:w.name,allInputs:w.requests,
        links:base.projectCounts==='unavailable'?null:w.leading.map(h=>({id:h.id,inputs:h.requests,route:'#origins/tree?skill='+h.id+end})),
        route:'#origins/tree?project='+encodeURIComponent(project)+end}
    }
    return {...base,allPairs:ids.length,matchedPairs:ids.filter(s=>n(s.evidence)>0).length,
      skills:ids.filter(s=>n(s.evidence)>0).map(row)}
  }
  function compare(tree,selection){
    const scope=tree.evidenceScope,tail=scope?'&role='+scope.role:'';
    if(!Array.isArray(selection)||!selection.length||selection.length>3||new Set(selection).size!==selection.length)
      throw Error('Choose one to three different personal skills.');
    const skills=selection.map(id=>{
      const x=tree.skills.find(x=>x.id===id&&x.exchanges);
      if(!x)throw Error('Unknown personal skill.');
      return x
    });
    const matches=[];
    for(const w of tree.work){
      const hits=w.leading?.filter(s=>selection.includes(s.id))||[];
      if(hits.length)matches.push({key:w.key,repoId:w.repoId,name:w.name,description:w.description,area:w.area,star:w.star,route:w.route,
        inspect:'#origins/tree?'+(w.star?'node='+w.star:'project='+w.key)+tail,requests:w.requests,minimumRequests:Math.min(...hits.map(l=>l.requests)),
        record:w.record,association:w.association,hits,all:hits.length===selection.length})
    }
    matches.sort((a,b)=>b.hits.length-a.hits.length||b.minimumRequests-a.minimumRequests||
      a.name.localeCompare(b.name,'en')||a.key.localeCompare(b.key,'en'));
    const decisions=tree.decisions.filter(d=>selection.includes(d.id));
    const others=new Map();
    if(selection.length<3){
      for(const p of matches.filter(x=>x.all)){
        for(const item of tree.work.find(w=>w.key===p.key).leading){
          if(selection.includes(item.id))continue;
          if(!others.has(item.id))others.set(item.id,[]);
          others.get(item.id).push(p.key)
        }
      }
    }
    const companions=[...others].map(([id,keys])=>({id,projects:keys,
      inspect:selection.length===1?'#origins/tree?skill='+selection[0]+'&via='+keys[0]+'&pair='+id:
        '#origins/tree?set='+[...selection,id].join(',')})).sort((a,b)=>
      b.projects.length-a.projects.length||a.id.localeCompare(b.id,'en'));
    // Offer a single, optional edit per occupied slot. Keep every other ID.
    // This is a way to find examples, never a claim of equivalent abilities.
    const swaps=[];
    if(selection.length>1&&!matches.some(p=>p.all)){
      for(const remove of selection){
        const choices=new Map();
        for(const p of matches){
          if(p.hits.length!==selection.length-1||p.hits.some(x=>x.id===remove))continue;
          for(const {id} of tree.work.find(w=>w.key===p.key).leading){
            if(selection.includes(id))continue;
            if(!choices.has(id))choices.set(id,[]);
            choices.get(id).push(p.key)
          }
        }
        const best=[...choices].sort(([a,x],[b,y])=>y.length-x.length||a.localeCompare(b,'en'))[0];
        if(!best)continue;
        const [add,projects]=best;
        const ids=selection.map(id=>id===remove?add:id);
        swaps.push({remove,add,projects,ids,inspect:'#origins/tree?set='+ids.join(',')+tail})
      }
    }
    if(scope)for(const c of companions)c.inspect+=tail;
    return {schema:'hapa.skill-loadout/1',...(scope?{evidenceScope:scope}:{}),asOf:tree.asOf,source:tree.source,documents:tree.documents,rules:tree.rules,
      preset:tree.builds.find(b=>b.ids.length===skills.length&&b.ids.every(id=>selection.includes(id)))||null,
      ordering:'Most selected skills matched, then highest minimum input count among the matched skills, then name and project key.',
      route:'#origins/tree?set='+selection.join(',')+tail,skills,subjects:tree.subjects.filter(t=>skills.some(x=>x.subject===t.id)),
      coverage:{projects:tree.work.length,projectsWithLeading:tree.totals.projectsWithLeading,
        all:scope?.projectCounts==='unavailable'?null:matches.filter(x=>x.all).length,
        some:scope?.projectCounts==='unavailable'?null:matches.filter(x=>!x.all).length},matches,decisions,companions,swaps}
  }
  function card(model,key){
    const exact=model.matches.filter(w=>w.all);
    const project=key===undefined?exact[0]:exact.find(w=>w.key===key);
    if(!project&&(exact.length||(key!==undefined&&key!=='none')))throw Error('The featured project must list the full selection.');
    const route=model.route+'&card='+(project?.key||'none');
    return {schema:'hapa.skill-card/1',...(model.evidenceScope?{evidenceScope:model.evidenceScope}:{}),record:'Calder Wong',asOf:model.asOf,source:model.source,
      route,reverse:route+'&face=work',skills:model.skills,subjects:model.subjects,
      decisions:project?model.decisions.filter(d=>d.key===project.key):[],
      project:project||null,documents:model.documents,coverage:model.coverage,rules:model.rules}
  }
  // A compact retrieval step for an unfamiliar agent. No raw text or owner links.
  function activity(tree,key){
    const a=tree.activity;
    if(!a)throw Error('No current activity edition installed');
    if(key==null)return a;
    if(typeof key!=='string'||!Object.hasOwn(a.actions,key))throw Error('Unknown activity');
    return {action:key,label:a.labels[key],definition:a.actions[key],roles:a.roles,measurements:a.measurements,
      codes:Object.fromEntries(Object.entries(a.codes).filter(([,v])=>v[0]===key)),
      subjects:tree.skills.filter(s=>s.inputs&&s.action===key).sort((p,q)=>q.inputs-p.inputs||
        p.id.localeCompare(q.id,'en')).map(s=>({id:s.id,subject:s.subject,name:s.name,chakra:s.chakra,
        ...s.evidence,path:s.path,open:s.inspect,record:s.route})),
      edition:a.edition,through:a.through,snapshot:a.snapshot,rules:tree.rules}
  }
  // Serialize this same pure function into the isolated résumé.
  function activityPair(tree,left,right){
    const a=tree.activity;
    if(!a)throw Error('No current activity edition installed');
    if(left===right||![left,right].every(k=>typeof k==='string'&&Object.hasOwn(a.actions,k)))
      throw Error('Choose two different activities');
    const p=a.actions[left],q=a.actions[right],both=p.also[right]??0,union=p.inputs+q.inputs-both;
    const totals=new Map();
    for(const row of a.calendar)totals.set(row.month,(totals.get(row.month)||0)+row.inputs);
    if(both!==(q.also[left]??0)||both>Math.min(p.inputs,q.inputs)||union>a.measurements.textInputs)
      throw Error('Inconsistent activity counts');
    const part=key=>{
      const inputs=totals.get(key)||0;
      const x=key==='undated'?p.undated:p.months[key]||0;
      const y=key==='undated'?q.undated:q.months[key]||0;
      if(x>inputs||y>inputs)throw Error('Check the source month');
      return {month:key,inputs:inputs||null,left:inputs?x:null,right:inputs?y:null}
    };
    const dates=[...totals.keys()].filter(k=>k!=='undated').sort(),months=[];
    const number=k=>Number(k.slice(0,4))*12+Number(k.slice(5))-1;
    if(dates.length){
      const start=number(dates[0]),end=number(dates.at(-1));
      if(!Number.isInteger(end-start)||end-start<0||end-start>=1200)throw Error('Check the calendar range');
      for(let i=start;i<=end;i++)months.push(part(Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0')))
    }
    const summary=(key,item)=>({key,inputs:item.inputs,conversations:item.conversations,
      roles:item.roles,undated:item.undated,open:'#origins/tree?activity='+key});
    const breakdown=(part,field)=>Object.entries(a[part]).map(([key,base])=>{
      const n=x=>Object.values(x.bySource[part][key]).reduce((u,v)=>u+v,0);
      return {key,inputs:base.inputs,left:n(p),right:n(q),find:['find',field,key]}
    });
    return {schema:'hapa.activity-comparison/1',edition:a.edition,through:a.through,
      ...(p.bySource&&q.bySource?{channels:breakdown('channels','--harness'),mentions:breakdown('mentions','--mention')}:{}),
      allTextInputs:a.measurements.textInputs,left:summary(left,p),right:summary(right,q),
      sameInput:both,either:union,leftOnly:p.inputs-both,rightOnly:q.inputs-both,
      months,undated:part('undated'),
      basis:'All roles and subjects. Count each activity once per human text input. A missing month has no observed denominator. Only the full period has an intersection count.',
      findSameInput:['find','--family',left,'--also',right]}
  }
  // A filter contains public facets and a count only. The private reader
  // verifies both its local edition and the matches before revealing any IDs.
  function turnFilter(tree,action,options={}){
    const a=tree.activity;
    if(!a||!(/^[0-9a-f]{64}$/.test(a.edition)))throw Error('A current edition is required');
    const key=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]*$/.test(x)&&Object.hasOwn(a.actions,x);
    if(!key(action)||!options||typeof options!=='object'||Array.isArray(options)||
       Object.keys(options).some(k=>!['role','area','subject','then','sameSubject','also'].includes(k)))
      throw Error('Unknown activity or option');
    const {role='all',area='all',subject='all',then='',sameSubject=false,also=''}=options;
    if(!['all','q','d','r'].includes(role)||typeof sameSubject!=='boolean'||
       [then,also].some(k=>k!==''&&!key(k))||(sameSubject&&!then)||(then&&also)||
       (also&&(role!=='all'||action===also))||(then||also)&&(area!=='all'||subject!=='all')||
       (area!=='all'&&subject!=='all')||typeof area!=='string'||typeof subject!=='string'||
       (area!=='all'&&!Object.hasOwn(a.actions[action].areas,area))||
       (subject!=='all'&&!Object.hasOwn(a.subjects,subject)))throw Error('Unsupported filter combination');
    const record=a.actions[action];
    let n,relation='all';
    if(then){
      const next=record.followedBy?.[role];
      if(!next)throw Error('This edition has no follow-up data');
      relation=(sameSubject?'same-':'then-')+then;
      n=next.activities[then]?.[sameSubject?'sameSubject':'inputs']??0
    }else if(also){
      relation='also-'+also;n=record.also[also]??0
    }else{
      const part=subject!=='all'?a.skills[subject+'.'+action]:area!=='all'?record.areas[area]:record;
      n=part?(role==='all'?part.inputs:part.roles[role]):0
    }
    if(!Number.isSafeInteger(n)||n<0||n>record.inputs)throw Error('Missing or inconsistent activity count');
    const token=['hpt1',action,role,area,subject,relation,n,a.edition].join(':');
    return {token,inputs:n,edition:a.edition,ownerCommand:['find','--selection',token]}
  }
  return {model,compare,card,activity,activityPair,turnFilter,filterTree,evidence,snapshot}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=atlasTalents;
