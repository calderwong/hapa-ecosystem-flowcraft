'use strict';
const {test,before}=require('node:test'),assert=require('node:assert/strict');
const {readTree}=require('./skill-tree.cjs'),{turnFilter}=require('./journeys/talents.js');
const S=require('./journeys/chakra-source.js'),{load}=require('./selves.cjs');
const sky=require('../Hapa-Constellations/ecosystem.json'),packet=require('../Hapa-Constellations/Living-Resume.json'),
  primer=require('./journeys/primer.json'),tree=readTree();
let cat;before(async()=>{cat=await load()});
test('Each published star has one home and one identity. Child evidence remains separate',()=>{
  const {coverage:x,selves}=cat;
  assert.deepEqual(selves.map(s=>s.id).sort(),['creation','execution','mind','self','soul','voice','world']);
  for(const field of ['avatar','namespace','color','center'])assert.equal(new Set(selves.map(s=>s[field])).size,7);
  const stars=selves.flatMap(h=>cat.view(h.id).filter(r=>r.kind==='node'));
  assert.equal(stars.length,sky.nodes.length);
  assert.deepEqual(new Set(stars.map(n=>n.id)),new Set(sky.nodes.map(n=>'node:'+n.id)));
  assert.equal(x.counts.role,sky.annotations.length);
  assert.equal(x.inventory,sky.inventory.length);
  assert.equal(x.counts.exchange,sky.edges.length);
  assert.equal(x.counts.media+x.unlinkedMedia.length,Object.keys(sky.clips).length);
  assert.equal(x.counts.milestone+x.unlinkedMilestones.length,sky.origins.chapters.length);
  assert.ok(cat.view('world').some(row=>row.id==='media:mana'));
});
test('Each activity, project, exact catalog match and decision has a resolvable source',()=>{
  const {counts:n,outsideProjects,unlinkedReadings,readingTotal}=cat.coverage;
  assert.equal(n.project+outsideProjects.length,tree.work.length);
  assert.equal(n.skill,tree.totals.personal);
  assert.equal(n.subject,tree.subjects.length);
  assert.equal(n.archive,tree.totals.archiveOnly);
  assert.equal(n.practice,tree.totals.projectLinks);
  assert.equal(n.reading+unlinkedReadings,readingTotal);
  assert.equal(n.decision,tree.decisions.length);
  const seen=new Set();
  for(const h of cat.selves){
    const rows=cat.view(h.id);
    assert.equal(h.records,rows.length);
    assert.equal(h.inputs,tree.activity.areas[h.name].inputs);
    assert.deepEqual(h.counts,S.totals(rows));
    for(const row of rows){
      assert.ok(row.homes.includes(h.id));
      if(seen.has(row.id))continue;
      seen.add(row.id);
      for(const p of row.refs)assert.equal(typeof p.pointer,'string');
      if(row.turn){
        const [,action,,area,subject,,n,rev]=row.turn.split(':');
        assert.equal(rev,tree.activity.edition);
        assert.equal(+n,turnFilter(tree,action,{subject,area}).inputs)
      }
    }
  }
  assert.equal(seen.size,cat.coverage.records);
  assert.equal(cat.coverage.rawPrivateTurns,null)
});
test('A pointer binds to the exact source and Chakra. No implicit neighbor',()=>{
  const query={who:'soul',id:'node:second-brain-node',atRevision:cat.revision};
  const p=cat.resolve(query);assert.equal(p.records[0].value.id,'second-brain-node');
  assert.equal(p.records[0].value.center,7);
  p.row.name='changed';
  assert.notEqual(cat.resolve(query).row.name,'changed');
  for(const change of [{who:'creation'},{who:'__proto__'},{atRevision:'old'},{id:'node:missing'}])
    assert.throws(()=>cat.resolve({...query,...change}));
  assert.throws(()=>S.at({},'/toString'));
  assert.equal(S.at({'a/b':{'~':true}},'/a~1b/~0'),true);
});
test('Wrong edition, duplicate identity, missing data and broken joins fail closed',async()=>{
  for(const change of [{tree:{...tree,projectRoles:false}},{tree:{...tree,activity:null}},
       {packet:{...packet,source:{revision:'old'}}},{sky:{...sky,nodes:[...sky.nodes,sky.nodes[0]]}},
       {sky:{...sky,edges:[{source:'unregistered',target:'harness'}]}}]){
    await assert.rejects(S.collect({sky,tree,packet,primer,turnFilter,...change}))
  }
});
test('Identical inputs reproduce IDs. Changing a source or prompt-relevant detail changes the seal',async()=>{
  const copy=await S.collect({sky,tree,packet,primer,turnFilter});
  assert.equal(copy.revision,cat.revision);
  const changed={...sky,nodes:sky.nodes.map((n,i)=>i?n:{...n,why:n.why+' Change.'})};
  const fresh=await S.collect({sky:changed,tree,packet,primer,turnFilter});
  assert.notEqual(fresh.revision,cat.revision);
  assert.equal(fresh.selves[0].avatar,cat.selves[0].avatar)
});
