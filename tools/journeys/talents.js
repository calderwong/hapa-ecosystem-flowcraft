// The same transformation runs in the build tools, the reader and the offline API.
// Only aggregates supplied by the pinned résumé enter the sheet. An editorial
// discipline groups topics. It never lends a project's evidence to another one.
const atlasTalents=(()=>{
  'use strict';
  const disciplines=/* SKILL_DISCIPLINES */null;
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
    return {basis:'First dated personal exchange for each action and subject, through the selected month. A first appearance is not the date someone learned a skill.',
      undated,months}
  }
  function model(field,records,groups=disciplines){
    const raw=records[sourceNames.skills], layers=records[sourceNames.matches].entries;
    const projects=records[sourceNames.projects].projects;
    const choices=records[sourceNames.choices].practice.examples;
    const catalog=records[sourceNames.shelf].items;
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
      group.subjects.forEach(t=>{
        need(!byTopic.has(t.topic)&&/^[a-z][a-z0-9-]+$/.test(t.id),'ambiguous subject '+t.id);
        byTopic.set(t.topic,{...t,chakra:name,reading:0})
      });
      return {name,id,color,purpose:group.purpose}
    });
    const subjects=[...byTopic.values()];
    index(subjects,'id');
    for(const obj of catalog){
      for(const t of new Set((obj.skills||[]).map(x=>x.label))){
        if(byTopic.has(t))byTopic.get(t).reading++
      }
    }
    const skills=raw.skills.map((x,i)=>{
      const t=byTopic.get(x.topic);
      need(t,'unmapped topic '+x.topic);
      need(/^[a-z]+$/.test(x.action),'invalid action');
      for(const k of ['personal','personalThreads','turns'])need(Number.isSafeInteger(x[k])&&x[k]>=0,'missing '+k);
      need(x.personal>=x.personalThreads&&x.turns>=x.personal,'inconsistent coverage');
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
    for(const t of subjects){
      const list=skills.filter(s=>s.subject===t.id);
      need(list.length,'empty subject '+t.id);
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
    return {schema:'hapa.skill-tree/1',source:field.origins.source,asOf:raw.updated,documents:sourceNames,totals,
      rules:[
        'A skill combines a subject with an action in Calder’s exchanges. The same exchange can involve several skills.',
        'Chakras group subjects by purpose. A project belongs to its own area and can use skills from many areas.',
        'The dates are the first and latest recorded personal occurrences. The archive also includes supporting activity.',
        'Projects report leading patterns in requests that mention them. Each count is for one pattern in one project.',
        'A match means the patterns appear in the same project record. They may come from different requests. Other patterns may be present.',
        'Frequency and reading associations cannot establish proficiency, authorship, completion or influence.'
      ],areas,subjects,skills,work,decisions,growth:chronology(skills,areas,raw.updated),
      builds:builds.filter(b=>b.ids.every(id=>ids.has(id)&&skills[ids.get(id)].exchanges)&&work.some(w=>b.ids.every(id=>w.leading?.some(l=>l.id===id)))),
      families:families.filter(f=>f.links.every(([k])=>byProject.has(k)))}
  }
  // Portable, deterministic. This exact function also runs inside the isolated frame.
  function compare(tree,selection){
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
        inspect:'#origins/tree?'+(w.star?'node='+w.star:'project='+w.key),requests:w.requests,minimumRequests:Math.min(...hits.map(l=>l.requests)),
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
        swaps.push({remove,add,projects,ids,inspect:'#origins/tree?set='+ids.join(',')})
      }
    }
    return {schema:'hapa.skill-loadout/1',asOf:tree.asOf,source:tree.source,documents:tree.documents,rules:tree.rules,
      preset:tree.builds.find(b=>b.ids.length===skills.length&&b.ids.every(id=>selection.includes(id)))||null,
      ordering:'Most selected skills matched, then highest minimum request count among the matched skills, then name and project key.',
      route:'#origins/tree?set='+selection.join(','),skills,subjects:tree.subjects.filter(t=>skills.some(x=>x.subject===t.id)),
      coverage:{projects:tree.work.length,projectsWithLeading:tree.totals.projectsWithLeading,
        all:matches.filter(x=>x.all).length,some:matches.filter(x=>!x.all).length},matches,decisions,companions,swaps}
  }
  function card(model,key){
    const exact=model.matches.filter(w=>w.all);
    const project=key===undefined?exact[0]:exact.find(w=>w.key===key);
    if(!project&&(exact.length||(key!==undefined&&key!=='none')))throw Error('The featured project must list the full selection.');
    const route=model.route+'&card='+(project?.key||'none');
    return {schema:'hapa.skill-card/1',record:'Calder Wong',asOf:model.asOf,source:model.source,
      route,reverse:route+'&face=work',skills:model.skills,subjects:model.subjects,
      decisions:project?model.decisions.filter(d=>d.key===project.key):[],
      project:project||null,documents:model.documents,coverage:model.coverage,rules:model.rules}
  }
  return {model,compare,card}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=atlasTalents;
