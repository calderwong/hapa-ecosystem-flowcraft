// Run with Node. No server, writes, downloads, mocks of real outcomes or external services.
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readTree,compare}=require('./skill-tree.cjs');
const {model}=require('./journeys/talents.js');
const areas=require('./journeys/disciplines.json');
// Frozen profile contract. Current human activity is exercised separately.
const tree=readTree(undefined,{legacy:true}),sky=require('../Hapa-Constellations/ecosystem.json');
const {records}=require('../Hapa-Constellations/Living-Resume.json');
const source=records[tree.documents.skills].skills;
const entries=records[tree.documents.matches].entries;
const original=records['contributions.json'].skills;
test('Each subject has one home. Personal activity and the wider archive stay separate.',()=>{
  assert.equal(tree.areas.length,7);
  assert.equal(tree.subjects.length,new Set(source.map(x=>x.topic)).size);
  assert.equal(tree.totals.personal,original.personal);
  assert.equal(tree.totals.recurring,original.crossConversation);
  assert.equal(tree.totals.personal+tree.totals.archiveOnly,original.archive);
  assert.equal(tree.areas.reduce((n,a)=>n+a.personal,0),original.personal);
  for(const [i,x] of tree.skills.entries()){
    assert.equal(x.label,source[i].label);
    assert.equal(x.exchanges,source[i].personal);
    assert.equal(x.conversations,source[i].personalThreads);
    assert.equal(x.first,source[i].firstPersonal||null);
    assert.equal(x.last,source[i].lastPersonal||null);
    assert.equal(x.pointer,'/skills/'+i);
    assert.equal(x.route,'#origins/skills/'+(i+1));
    assert(tree.subjects.some(t=>t.id===x.subject&&t.chakra===x.chakra&&t.topic===source[i].topic))
  }
});
test('Project joins use keys and existing map pointers, independent of order, status or title',()=>{
  assert.equal(tree.totals.nodes,sky.nodes.filter(s=>!s.staged&&s.layer==='capability').length);
  const ids=new Map(tree.skills.map(x=>[x.id,x.label]));
  const book=records[tree.documents.projects];
  assert.equal(tree.work.length,book.projects.length);
  assert.equal(tree.totals.projectLinks,entries.reduce((n,w)=>n+w.leading.length,0));
  for(const w of tree.work){
    const e=entries.find(x=>x.projectKey===w.key);
    assert.equal(w.requests,e.requests);assert.equal(w.replies,e.replyOnly);
    assert.deepEqual(w.leading.map(x=>({label:ids.get(x.id),turns:x.requests})),e.leading);
    if(w.star)assert(sky.origins.byStar[w.star].some(r=>r.document===tree.documents.matches&&r.pointer===w.association))
  }
  const shuffled=model(sky,{...records,[tree.documents.projects]:{...book,projects:book.projects.slice().reverse()}},areas);
  for(const w of shuffled.work){
    const expected=tree.work.find(p=>p.key===w.key);
    assert.equal(w.star,expected.star);assert.deepEqual(w.leading,expected.leading)
  }
  const game=tree.work.find(p=>p.key==='1477846889');
  assert.equal(game.star,'papas-island-godot');
  const island=tree.work.find(p=>p.key==='papas-island');
  assert.notEqual(island.key,game.key);
  assert.notStrictEqual(game.leading,island.leading);
  assert(!game.leading.length||game.requests>0)
});
test('Every personal skill can start a loadout. A partial match stays partial.',()=>{
  for(const x of tree.skills){
    if(!x.exchanges){assert.throws(()=>compare(tree,[x.id]));continue}
    const doc=compare(tree,[x.id]);
    assert.equal(doc.coverage.all,entries.filter(w=>w.leading.some(l=>l.label===x.label)).length);
    assert.equal(doc.coverage.some,0)
  }
  assert.equal(tree.builds.length,4);
  for(const {ids} of tree.builds){
    const doc=compare(tree,ids);
    assert(doc.coverage.all>0);
    assert.equal(doc.coverage.all+doc.coverage.some,doc.matches.length);
    assert.deepEqual(doc.matches.map(w=>w.key),compare(tree,ids.slice().reverse()).matches.map(w=>w.key));
    for(const p of doc.matches){
      const w=tree.work.find(w=>w.key===p.key);
      assert.deepEqual(p.hits,w.leading.filter(l=>ids.includes(l.id)));
      assert.equal(p.all,p.hits.length===ids.length)
    }
  }
  const bad=[[],null,'constructor',['constructor'],['games.build','games.build'],[...tree.builds[0].ids,'games.build']];
  for(const list of bad)assert.throws(()=>compare(tree,list));
  assert.equal(compare(tree,['games.build','graphs.build']).coverage.all,0)
});
test('Reject ambiguous joins, missing counts and unknown labels instead of guessing',()=>{
  const t=tree.documents.skills,doc=records[t];
  const variant=change=>({...records,[t]:{...doc,skills:[{...doc.skills[0],...change},...doc.skills.slice(1)]}});
  assert.throws(()=>model(sky,variant({topic:'A new topic'}),areas),/unmapped/);
  assert.throws(()=>model(sky,variant({personal:null}),areas),/missing/);
  assert.throws(()=>model(sky,variant({label:doc.skills[1].label}),areas),/repeated/);
  const check=structuredClone(areas);check.Soul.subjects.push(check.Mind.subjects[0]);
  assert.throws(()=>model(sky,records,check),/ambiguous/);
  const p=tree.documents.matches;
  const withEntries=entries=>({...records,[p]:{...records[p],entries}});
  assert.throws(()=>model(sky,withEntries(entries.concat(entries[0])),areas),/repeated/);
  assert.throws(()=>model(sky,withEntries([{...entries[0],repoId:-7},...entries.slice(1)]),areas),/identity/);
  assert.throws(()=>model(sky,withEntries([{...entries[0],leading:[{label:'Unknown',turns:1}]},...entries.slice(1)]),areas),/unresolved/)
});

test('Monthly first appearances preserve gaps and undated skills without counting one skill twice',()=>{
  const {months,undated}=tree.growth,seen=new Set(undated);
  assert.equal(undated.length,source.filter(x=>x.personal&&!x.firstPersonal).length);
  let previous=0;
  for(const m of months){
    const rows=source.filter(x=>x.personal&&x.firstPersonal&&x.firstPersonal.slice(0,7)<=m.month);
    assert.equal(m.through,rows.length);
    assert.equal(m.added.length,m.through-previous);
    for(const id of m.added){
      assert(!seen.has(id));
      assert.equal(tree.skills.find(x=>x.id===id).first.slice(0,7),m.month);
      seen.add(id)
    }
    for(const a of tree.areas)assert.equal(m.byArea[a.name],tree.skills.filter(x=>x.exchanges&&x.chakra===a.name&&x.first&&x.first.slice(0,7)<=m.month).length);
    assert.equal(m.through,Object.values(m.byArea).reduce((x,y)=>x+y,0));
    previous=m.through
  }
  assert.equal(seen.size,tree.totals.personal);
  assert.equal(months.at(-1).month,tree.asOf.slice(0,7))
});

test('Skill combinations give repeatable rankings and preserve each contributing project',()=>{
  for(const s of tree.skills.filter(s=>s.exchanges)){
    const one=compare(tree,[s.id]);
    assert.equal(one.preset,null);
    const others=new Set(one.matches.flatMap(w=>tree.work.find(p=>p.key===w.key).leading.map(l=>l.id)));
    others.delete(s.id);
    assert.deepEqual(others,new Set(one.companions.map(x=>x.id)));
    for(const candidate of one.companions){
      const pair=compare(tree,[s.id,candidate.id]);
      assert.deepEqual(new Set(candidate.projects),new Set(pair.matches.filter(w=>w.all).map(w=>w.key)));
      for(let i=1;i<pair.matches.length;i++){
        const a=pair.matches[i-1],b=pair.matches[i];
        assert(a.hits.length>b.hits.length||(a.hits.length===b.hits.length&&a.minimumRequests>=b.minimumRequests))
      }
    }
  }
  for(const preset of tree.builds){
    const doc=compare(tree,preset.ids);
    assert.deepEqual(doc.preset,preset);
    assert.equal(doc.companions.length,0)
  }
});

test('Character sheet preserves the exact leaders, dates and ties for all seven Chakras',()=>{
  let ties=0;
  for(const area of tree.areas){
    const members=tree.skills.filter(x=>x.chakra===area.name&&x.exchanges);
    for(const key of ['conversations','projects','first']){
      const scores=members.map(x=>{
        const row=source.find(s=>s.label===x.label);
        return [x.id,key==='projects'?entries.filter(w=>w.leading.some(l=>l.label===row.label)).length:
          key==='first'?row.firstPersonal:row.personalThreads]
      }).filter(([,v])=>v);
      const max=scores.reduce((m,[,v])=>m===null||v>m?v:m,null);
      const ids=scores.filter(([,n])=>n===max).map(([id])=>id).sort((a,b)=>a.localeCompare(b,'en'));
      assert.deepEqual(area.featured[key],ids.length?{id:ids[0],value:max,tied:ids}:null);
      if(ids.length>1)ties++;
    }
  }
  if(tree.source.revision==='b711f665ad212d7a717c8488324484846e5b8bca')assert(ties>0)
});

test('A Card binds only a matching project. Related routes always name a shared project.',()=>{
  const {card}=require('./skill-tree.cjs');
  for(const s of tree.skills){
    if(!s.exchanges){assert.equal(s.inspect,s.route);continue}
    const single=compare(tree,[s.id]),pick=card(single);
    assert.equal(pick.project?.key,single.matches[0]?.key);
    assert.equal(pick.project?.hits[0]?.id,single.matches.length?s.id:undefined);
    for(const pair of single.companions){
      const route=new URLSearchParams(pair.inspect.split('?')[1]);
      assert.equal(route.get('skill'),s.id);
      assert.equal(route.get('pair'),pair.id);
      assert.equal(route.get('via'),pair.projects[0]);
      assert(tree.work.some(w=>w.key===route.get('via')&&[s.id,pair.id].every(id=>w.leading.some(h=>h.id===id))))
    }
  }
  for(const b of tree.builds){
    const doc=compare(tree,b.ids);
    const selected=card(doc);
    assert.deepEqual(selected.project,doc.matches[0]);
    for(const p of doc.matches){
      if(p.all)assert.deepEqual(card(doc,p.key).project,p);
      else assert.throws(()=>card(doc,p.key),/full selection/)
    }
    assert.throws(()=>card(doc,'none'),/full selection/)
  }
  const empty=compare(tree,['games.build','graphs.build']);
  assert.equal(card(empty,'none').project,null);
  assert.throws(()=>card(empty,'1305251097'),/full selection/)
});

test('Project face uses the actual request denominator, and decisions require both project and skill',()=>{
  const {card}=require('./skill-tree.cjs');
  let projects=new Set(),links=0;
  for(const w of tree.work){
    if(!w.leading?.length)continue;
    const layer=entries.find(x=>x.projectKey===w.key);
    for(const hit of w.leading){
      const packet=card(compare(tree,[hit.id]),w.key);
      assert.equal(packet.project.requests,layer.requests);
      assert(packet.project.requests>=hit.requests&&hit.requests>0);
      assert.equal(packet.reverse,packet.route+'&face=work');
      assert.deepEqual(packet.decisions,tree.decisions.filter(d=>d.key===w.key&&d.id===hit.id));
      projects.add(w.key);links++
    }
  }
  assert.equal(projects.size,tree.totals.projectsWithLeading);assert.equal(links,tree.totals.projectLinks);
  const showing=card(compare(tree,['experience.build','layout.build','runtime.build']),'1305251097');
  const one=card(compare(tree,['experience.build']),'1305251097');
  assert.equal(showing.decisions[0].id,'layout.build');
  assert.deepEqual(one.decisions,[]);
  assert.deepEqual(card(compare(tree,['graphs.build','games.build'])).decisions,[])
});

test('A suggested swap changes one slot, preserves order and lists every exact example for the revision',()=>{
  const has=(p,id)=>p.leading?.some(h=>h.id===id);
  const linked=new Set(tree.work.flatMap(w=>w.leading?.map(h=>h.id)||[]));
  let checked=0;
  for(const id of linked)for(const other of linked){
    if(id===other)continue;
    const original=[id,other],plan=compare(tree,original);
    if(plan.coverage.all){assert.deepEqual(plan.swaps,[]);continue}
    for(const edit of plan.swaps){
      assert.deepEqual(edit.ids,original.map(s=>s===edit.remove?edit.add:s));
      assert(!original.includes(edit.add));
      assert.equal(edit.inspect,'#origins/tree?set='+edit.ids.join(','));
      const expected=tree.work.filter(p=>edit.ids.every(s=>has(p,s)));
      assert(expected.length>0);
      assert.deepEqual(new Set(edit.projects),new Set(expected.map(w=>w.key)));
      checked++
    }
  }
  assert(checked>0);
  const example=compare(tree,['games.build','graphs.build']);
  assert.deepEqual(example.swaps.map(x=>[x.add,x.projects.length]),[['interfaces.build',27],['browser.build',1]]);
  const triple=compare(tree,['games.build','tests.build','graphs.build']);
  assert(triple.swaps.length>0);
  for(const edit of triple.swaps){
    assert.equal(edit.ids.filter((id,i)=>id!==triple.skills[i].id).length,1);
    assert.equal(compare(tree,edit.ids).coverage.all,edit.projects.length)
  }
  assert.deepEqual(compare(tree,['graphs.build']).swaps,[])
});
