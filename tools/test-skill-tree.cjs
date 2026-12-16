// Run with Node. No server, writes, downloads, mocks of real outcomes or external services.
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readTree,compare}=require('./skill-tree.cjs');
const {model}=require('./journeys/talents.js');
const areas=require('./journeys/disciplines.json');
const tree=readTree(),sky=require('../Hapa-Constellations/ecosystem.json');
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
