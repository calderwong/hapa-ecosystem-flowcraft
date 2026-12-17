// One projection for the local CLI, offline map and optional owner connector.
// Rebuild from the authoritative readers. Nothing in this file grants access.
const ChakraSource=(()=>{
  'use strict';
  const skyFile='ecosystem.json',activityFile='Skill-Activity.json',primerFile='primer.json';
  const selfIds=['','world','creation','self','execution','voice','mind','soul'];
  const schema='hapa.chakra-source/1';
  const bytes=value=>new TextEncoder().encode(value).byteLength;
  const insist=(ok,message)=>{if(!ok)throw Error(message)};
  const compare=(a,b)=>a<b?-1:a>b?1:0;
  const unique=values=>[...new Set(values)];
  const escape=x=>String(x).replaceAll('~','~0').replaceAll('/','~1');
  const ref=(doc,pointer)=>({doc,pointer});
  const json=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
    Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
  async function sha(string){
    const buf=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(string));
    return [...new Uint8Array(buf)].map(x=>x.toString(16).padStart(2,'0')).join('');
  }
  function at(root,path){
    insist(typeof path==='string'&&(!path||path.startsWith('/')),'Invalid evidence path');
    if(!path)return root;
    return path.slice(1).split('/').reduce((v,p)=>{
      const k=p.replaceAll('~1','/').replaceAll('~0','~');
      insist(v!==null&&typeof v==='object'&&Object.hasOwn(v,k),'Missing evidence at '+path);
      return v[k]
    },root)
  }
  function by(rows,field){
    const out=new Map();
    for(const row of rows){
      const key=row[field];
      insist(key!=null&&key!==''&&!out.has(key),'Missing or repeated '+field+' '+key);
      out.set(key,row)
    }
    return out
  }
  function totals(rows){
    const n={};
    for(const r of rows)n[r.kind]=(n[r.kind]||0)+1;
    return n
  }
  // Short trigger cues are explicitly editorial, not new source claims.
  const guides={
    soul:['Witness','Find a memory and check who witnessed the event.','remember recall source revision promise provenance truth history'],
    mind:['Architect','Connect a character’s identity, appearance and behavior.','appearance personality design persona avatar identity'],
    voice:['Envoy','Check who can hear a message and how it reaches them.','listen speech conversation communication audio audience'],
    execution:['Conductor','Select a tool and verify what it actually ran.','orchestrate harness launch services task progress run'],
    self:['Wayfarer','Choose how an NPC responds from its own point of view.','role character instance dialogue npc relationship choice'],
    creation:['Artisan','Turn an idea into a reusable artifact with its sources.','story draw generate song music art compose media card'],
    world:['Navigator','Trace a move through the rules and resulting world state.','rules encounter game engine play scene simulation']
  };
  function identity(center){
    const slug=selfIds[center.id];
    insist(slug&&slug===center.name.toLowerCase()&&/^#[\dA-F]{6}$/i.test(center.color),'Invalid Chakra identity');
    const [title,purpose,cues]=guides[slug],avatar='hapa-chakra-'+slug;
    return {schema:'hapa.chakra-self/1',id:slug,avatar,namespace:'avatar:'+avatar,center:center.id,
      name:center.name,title,purpose,color:center.color,owner:center.owner,remit:center.role,
      input:center.input,output:center.output,limit:center.limit,anchors:[...center.anchor],cues}
  }
  function choose(catalog,who){
    const s=catalog.selves.find(x=>x.id===who);
    insist(s,'Unknown Chakra Self');
    return s
  }
  async function collect({sky,packet,tree,primer,turnFilter}){
    const a=tree.activity,docs=tree.documents,records=packet.records;
    insist(a?.schema==='hapa.skill-activity/2'&&/^[0-9a-f]{64}$/.test(a.edition)&&tree.projectRoles,
      'Current activity, project roles and owner edition required');
    insist(sky.origins.source.revision===packet.source.revision&&tree.source.revision===packet.source.revision,
      'The map and résumé revisions differ');
    const selves=sky.centers.map(identity),cs=by(selves,'center'),names=by(selves,'name');
    insist(cs.size===7&&names.size===7,'Need all seven distinct Chakras');
    const sources={...records,[skyFile]:sky,[activityFile]:a,[primerFile]:primer};
    const read=p=>at(Object.hasOwn(sources,p.doc)?sources[p.doc]:null,p.pointer);
    const center=id=>{insist(cs.has(id),'Unknown map placement');return cs.get(id).id};
    const area=name=>{insist(names.has(name),'Unknown skill placement');return names.get(name).id};
    const rows=[],ids=new Set(),slots=Object.fromEntries(selves.map(s=>[s.id,[]]));
    function add(kind,key,areas,name,line,refs,more={}){
      const id=kind+':'+key,homes=unique(areas).sort();
      insist(!ids.has(id)&&key!==''&&name&&typeof line==='string'&&refs.length&&homes.length,'Unresolved or duplicate '+id);
      ids.add(id);
      const pointers=unique(refs.map(p=>JSON.stringify([p.doc,p.pointer]))).map(s=>ref(...JSON.parse(s)));
      for(const p of pointers)insist(typeof read(p)!=='undefined','Broken evidence '+id);
      const row={id,kind,homes,name,line,refs:pointers,...more};
      rows.push(row);
      for(const h of homes){insist(Object.hasOwn(slots,h),'Invalid placement');slots[h].push(row)}
      return row
    }
    const all=selves.map(s=>s.id), facts=tree.work, skills=by(tree.skills,'id'),projects=by(facts,'key');
    const starRows=[...sky.nodes,...sky.annotations,...sky.inventory],stars=by(starRows,'id');
    const allRefs=(refs=[])=>refs.map(r=>ref(r.document,r.pointer));
    const star=id=>{insist(stars.has(id),'Unknown endpoint '+id);return stars.get(id)};
    for(const id of Object.keys(sky.origins.byStar))star(id);
    for(const s of selves){
      const section=a.areas[s.name],home=tree.areas.find(x=>x.name===s.name);
      insist(section&&home&&home.color===s.color&&section.inputs>=0&&s.anchors.every(k=>stars.has(k)),'Incomplete '+s.name);
      add('chakra',s.id,[s.id],s.name,s.remit+' '+s.limit,[ref(skyFile,'/centers/'+sky.centers.findIndex(x=>x.id===s.center)),
        ref(activityFile,'/areas/'+s.name),ref(skyFile,'/houses/'+s.center)],
        {terms:s.cues,route:'#cluster/'+s.center,detail:home.purpose+' '+section.inputs+' tagged human inputs across '+section.conversations+' conversations.'});
      for(const [key,value] of Object.entries(a.actions)){
        if(!Object.hasOwn(value.areas,s.name))continue;
        const t=turnFilter(tree,key,{area:s.name}),q=value.areas[s.name];
        insist(t.inputs===q.inputs,'Activity total mismatch');
        add('activity',s.id+'.'+key,[s.id],s.name+' · '+key,
          q.inputs+' tagged human inputs. '+roles(q.roles),[ref(activityFile,'/actions/'+key+'/areas/'+s.name)],
          {turn:t.token,route:'#origins/tree?activity='+key,terms:key+' '+a.labels[key]})
      }
    }
    function roles(v){return v?'Asked '+v.q+', demonstrated '+v.d+', reported '+v.r+'.':'Roles unavailable.'}
    for(const [key,g] of Object.entries(sky.groups)){
      add('group',key,[center(g.center)],g.title,g.input+' → '+g.output+'. '+g.guard,
        [ref(skyFile,'/groups/'+escape(key))],{terms:g.name+' '+g.question,route:'#cluster/'+g.center})
    }
    for(const [i,c] of primer.chapters.entries()){
      add('principle',c.id,all,c.name,c.lead,[ref(primerFile,'/chapters/'+i)],
        {detail:[c.why,c.how].filter(x=>typeof x==='string').join(' '),route:c.route})
    }
    const citedClips=new Set(),clips=new Map();
    for(const [collection,kind] of [['nodes','node'],['annotations','role'],['inventory','reference']]){
      for(const [i,n] of sky[collection].entries()){
        const h=center(n.center),paths=[ref(skyFile,'/'+collection+'/'+i),...allRefs(sky.origins.byStar[n.id])];
        if(kind==='reference')continue; // An inventory locator is never itself a specialist capability.
        insist(kind!=='node'||(n.layer==='capability'&&!n.staged),'Non-node masquerading as capability');
        const summary=kind==='node'?n.summary:'Concept or role. '+n.summary;
        add(kind,n.id,[h],n.name,summary,paths,{route:n.href,detail:n.why,terms:[n.id,n.group,n.question,
          ...(n.aliases||[]).filter(x=>typeof x==='string')].filter(Boolean).join(' ')});
        for(const key of n.clips||[]){
          const c=sky.clips[key];insist(c,'Unknown clip '+key);
          if(!clips.has(key))clips.set(key,{nodes:[],areas:[]});
          clips.get(key).areas.push(h);clips.get(key).nodes.push(n.id);citedClips.add(key)
        }
      }
    }
    for(const [key,c] of Object.entries(sky.clips)){
      if(!c.appId)continue;
      const app=star(c.appId);
      if(clips.has(key))insist(clips.get(key).nodes.includes(c.appId),'Mismatched media owner');
      else clips.set(key,{nodes:[app.id],areas:[center(app.center)]});
      citedClips.add(key)
    }
    for(const [key,m] of clips){
      const c=sky.clips[key];
      add('media',key,m.areas,c.name,c.description||c.name,[ref(skyFile,'/clips/'+escape(key))],
        {route:star(m.nodes[0]).href,terms:m.nodes.join(' '),detail:(c.kind||'Media')+'. A recording is evidence only of the action shown.'})
    }
    for(const [i,r] of sky.edges.entries()){
      const u=star(r.source),v=star(r.target);
      const detail=[r.layer,r.reference].filter(Boolean).join(' · ');
      add('exchange',i,[center(u.center),center(v.center)],u.name+' → '+v.name,
        '['+r.status+'] '+r.what,[ref(skyFile,'/edges/'+i)],
        {detail,status:r.status,terms:[r.label,r.source,r.target].join(' '),route:u.href})
    }
    const subjects=by(tree.subjects,'topic'),readingCounts=new Map(),media=records[docs.shelf].items;
    const catalogIds=new Set(),outside=[];
    for(const [i,o] of media.entries()){
      insist(o.id&&!catalogIds.has(o.id),'Missing or repeated reading id');catalogIds.add(o.id);
      const matches=unique((o.skills||[]).map(x=>x.label));
      if(!matches.length)continue;
      const topics=matches.map(k=>{insist(subjects.has(k),'Unknown reading label');readingCounts.set(k,(readingCounts.get(k)||0)+1);return subjects.get(k)});
      add('reading',o.id,topics.map(x=>area(x.chakra)),o.title,
        [o.kind,o.creator,...matches].filter(Boolean).join(' · '),[ref(docs.shelf,'/items/'+i)],
        {terms:topics.map(x=>x.name).join(' '),route:'#origins/record/'+docs.shelf+'/'+encodeURIComponent('/items/'+i)})
    }
    for(const s of tree.subjects){
      insist((readingCounts.get(s.topic)||0)===s.reading,'Reading join changed');
      add('subject',s.id,[area(s.chakra)],s.name,s.purpose,[ref(activityFile,'/subjects/'+escape(s.id))],
        {terms:s.topic,detail:s.reading+' linked catalog entries. This association does not establish mastery.'})
    }
    for(const s of skills.values()){
      const anchors=[],isCurrent=!!s.evidence;
      if(s.pointer)anchors.push(ref(docs.skills,s.pointer));
      if(isCurrent)anchors.unshift(ref(activityFile,s.path));
      const match=isCurrent?turnFilter(tree,s.action,{subject:s.subject}):null;
      insist(!isCurrent||match.inputs===s.inputs,'Skill source count differs');
      add(isCurrent?'skill':'archive',s.id,[area(s.chakra)],s.name,isCurrent?
        s.inputs+' tagged inputs across '+s.conversations+' conversations. '+roles(s.evidence.roles):
        'Earlier catalog only. No matching personal skill record in this edition.',anchors,
        {terms:s.label,route:s.inspect,...(match?{turn:match.token}:{}),
          detail:isCurrent?[s.first,s.last].filter(Boolean).join(' – '):'Historical reference'})
    }
    const history=new Map();
    for(const [id,items] of Object.entries(sky.origins.byStar)){
      const p=items.filter(x=>x.document===docs.projects);
      if(p.length===1){
        const key=read(ref(docs.projects,p[0].pointer)).projectKey;
        if(!history.has(key))history.set(key,[]);
        history.get(key).push(...allRefs(items))
      }
    }
    for(const w of facts){
      if(w.area==='Other'){
        insist(!w.star&&!w.leading.length,'Unplaced project has evidence requiring review');
        outside.push(w.key);continue
      }
      const primary=area(w.area),linked=w.leading.map(l=>area(skills.get(l.id)?.chakra)),homes=[primary,...linked];
      if(w.star)homes.push(center(star(w.star).center));
      const refs=[ref(docs.projects,w.record),ref(activityFile,w.association)];
      if(w.archiveAssociation)refs.push(ref(docs.matches,w.archiveAssociation));
      refs.push(...(history.get(w.key)||[]));
      const project=read(refs[0]);
      insist(project.projectKey===w.key&&w.requests===read(refs[1]).inputs,'Project identity or totals mismatch');
      add('project',w.key,homes,w.name,w.description||project.type||w.name,refs,{route:w.route,primary,
        terms:[w.key,w.star,w.area].join(' '),
        detail:w.requests+' human inputs named this project. '+w.replies+' matches only in responses. Source '+(project.sourceDate||'undated')+'.'});
      for(const l of w.leading){
        const s=skills.get(l.id);
        insist(s?.evidence&&l.roles,'Missing project skill evidence');
        add('practice',w.key+'.'+l.id,[primary,area(s.chakra)],w.name+' · '+s.name,
          l.requests+' shared inputs. '+roles(l.roles),[ref(activityFile,w.association+'/links/'+escape(s.id)),
          ref(activityFile,s.path),refs[0]],{terms:s.label,route:s.inspect+'&via='+w.key})
      }
    }
    for(const [i,d] of tree.decisions.entries()){
      const s=skills.get(d.id),w=projects.get(d.key);
      const homes=[area(s?.chakra)];
      if(w&&w.area!=='Other')homes.push(area(w.area));
      add('decision',i,homes,d.title,d.example,[ref(docs.choices,d.pointer)],{route:d.route,terms:[s.name,w?.name].join(' '),
        detail:'Dated account · '+d.date+(d.book?' · related reading '+d.book:'')})
    }
    for(const [i,c] of sky.origins.chapters.entries()){
      const homes=c.stars.map(id=>center(star(id).center));
      if(!homes.length)continue;
      add('milestone',c.order,homes,c.title,c.context||c.name,[ref(skyFile,'/origins/chapters/'+i),
        ...c.links.map(d=>ref(d,''))],{terms:c.name,route:star(c.stars[0]).href})
    }
    const counts=totals(rows),coverage={
      records:rows.length,counts,inventory:sky.inventory.length,redirects:Object.keys(sky.redirects).length,
      mappedProjects:tree.work.filter(w=>w.star).length,projectTotal:tree.work.length,
      outsideProjects:outside,readingTotal:media.length,unlinkedReadings:media.length-(counts.reading||0),
      unlinkedMedia:Object.keys(sky.clips).filter(k=>!citedClips.has(k)),
      unlinkedMilestones:sky.origins.chapters.filter(c=>!c.stars.length).map(c=>c.order),
      inputs:tree.totals.inputs,taggedInputs:tree.totals.active,contextInputs:tree.totals.context,
      pairedInputs:tree.totals.paired,rawPrivateTurns:null,
      note:'One record may support multiple Selves. Activity counts overlap. Personal inputs are tagged by action and subject. The reading catalog records associations, not completion. Inventory, aliases and earlier evidence never increase node counts.'
    };
    insist(counts.node===sky.nodes.length&&counts.skill===Object.keys(a.skills).length&&
      counts.project+outside.length===tree.work.length&&counts.exchange===sky.edges.length&&
      counts.practice===tree.totals.projectLinks,'Source accounting mismatch');
    const foundation={mapDate:sky.asOf,activitySnapshot:a.snapshot,through:a.through,activity:a.edition,
      profile:packet.source.revision,profileSHA:sky.origins.digest,principles:primer.edition};
    // Bind data and selection semantics. Readers compare this revision even for a single ID lookup.
    const digests=await Promise.all([sky,a,primer,rows].map(s=>sha(json(s))));
    const edition={...foundation,mapSHA:digests[0],activitySHA:digests[1],primerSHA:digests[2],recordsSHA:digests[3]};
    const revision=await sha(json({schema,edition,selves,coverage}));
    const directory=new Map(rows.map(row=>[row.id,row]));
    const profiles=selves.map(s=>{
      const inside=slots[s.id],n=totals(inside),link=tree.areas.find(x=>x.id===s.center),act=a.areas[s.name];
      insist(link.nodes===n.node&&link.personal===n.skill,'Area accounting mismatch');
      return {...s,revision,records:inside.length,counts:n,primaryProjects:inside.filter(r=>r.primary===s.id).length,
        projectsWithTaggedSkills:link.projects,inputs:act.inputs,conversations:act.conversations,paired:act.paired,
        ownerRoute:{node:'hapa-second-brain',scope:'own namespace',commands:['mount','context','lookup'],
          requires:'A matching local binding, current owner revision and explicit audience.'}}
    });
    function resolve(request){
      const {who,id,atRevision}=request;
      insist(typeof who==='string'&&Object.hasOwn(slots,who)&&typeof id==='string','Invalid Self or source id');
      insist(atRevision===revision,'Stale or missing source revision');
      const row=directory.get(id);
      insist(row?.homes.includes(who),'Unavailable in this Self');
      return structuredClone({self:who,revision,row,records:row.refs.map(p=>({...p,value:read(p)}))})
    }
    return {schema,revision,edition,coverage,selves:profiles,resolve,view(who){
      insist(Object.hasOwn(slots,who),'Unknown Chakra Self');return slots[who]
    }}
  }
  function summary(c){return {schema:c.schema,revision:c.revision,edition:c.edition,coverage:c.coverage,selves:c.selves}}
  function ownerPlan(c){
    return {schema:'hapa.chakra-registration/1',revision:c.revision,edition:c.edition,
      identities:c.selves.map(s=>({...s,projects:c.view(s.id).filter(x=>x.kind==='project'&&x.primary===s.id)
        .map(x=>x.id.slice('project:'.length)),find:c.view(s.id).filter(x=>x.kind==='activity')
        .map(x=>x.turn),subjects:c.view(s.id).filter(x=>x.kind==='subject').map(x=>x.id.slice('subject:'.length))}))}
  }
  return {collect,summary,choose,identity,ownerPlan,compare,bytes,sha,json,insist,totals,at}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraSource;
