// Offline checks. A test aggregate can be substituted before installing an edition.
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const lib=require('./journeys/talents.js'),profile=require('./journeys/skill-edition.js');
const groups=require('./journeys/disciplines.json'),extra=require('./journeys/activity-subjects.json');
const sky=require('../Hapa-Constellations/ecosystem.json');
const {records}=require('../Hapa-Constellations/Living-Resume.json');
const source=process.env.SKILL_ACTIVITY_FIXTURE||path.join(__dirname,'..','Hapa-Constellations','Skill-Activity.json');
if(!fs.existsSync(source)){
  test('A current aggregate is required for current counts',{skip:'No Skill-Activity.json installed'},()=>{});
}else{
  const a=JSON.parse(fs.readFileSync(source,'utf8'));
  const build=x=>lib.model(sky,records,groups,x,extra);
  const tree=build(a),m=a.measurements;
  test('The independent display block reproduces the entire reviewed tree and current activity',()=>{
    const dir=path.join(__dirname,'..','Hapa-Constellations');
    const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
    const {sheet}=JSON.parse(html.match(/const sheetBlocks=(.*);/)[1]);
    const css=fs.readFileSync(path.join(dir,'Blocks',sheet.block+'.css'),'utf8');
    const payload=Buffer.from([...css.matchAll(/--b\d+:"([^"]+)"/g)].map(x=>x[1]).join(''),'base64');
    const projection=JSON.parse(require('node:zlib').gunzipSync(payload));
    const roles=require('./journeys/project-roles.json');
    const projected=lib.model(sky,projection.records,groups,a,extra,roles);
    assert.deepEqual(projected,lib.model(sky,records,groups,a,extra,roles));
    const current=profile(projection.records,projected);
    assert.deepEqual(current['contributions.json'].conversations,profile(records,tree)['contributions.json'].conversations);
    const adapt=html.slice(html.indexOf('function refreshSkillView('),html.indexOf('let byActiveStar'));
    const layout=require('node:vm').runInNewContext('('+adapt+')')(projection.layout);
    for(const [,code] of layout.matchAll(/<script>([\s\S]*?)<\/script>/g))new (require('node:vm').Script)(code);
  });
  test('Map filters preserve the exact edition, denominator and scope',()=>{
    const token=(k,r,g,t,p,n)=>['hpt1',k,r,g,t,p,n,a.edition].join(':');
    for(const [k,x] of Object.entries(a.actions)){
      for(const role of ['all','q','d','r']){
        const measure=row=>role==='all'?row.inputs:row.roles[role];
        const pick=lib.turnFilter(tree,k,{role});
        assert.equal(pick.token,token(k,role,'all','all','all',measure(x)));
        for(const [name,rec] of Object.entries(x.areas))
          assert.equal(lib.turnFilter(tree,k,{role,area:name}).token,token(k,role,name,'all','all',measure(rec)));
        if(x.followedBy)for(const [dest,link] of Object.entries(x.followedBy[role].activities)){
          assert.equal(lib.turnFilter(tree,k,{role,then:dest}).token,token(k,role,'all','all','then-'+dest,link.inputs));
          assert.equal(lib.turnFilter(tree,k,{role,then:dest,sameSubject:true}).inputs,link.sameSubject)
        }
      }
      for(const [other,n] of Object.entries(x.also))assert.equal(lib.turnFilter(tree,k,{also:other}).inputs,n)
    }
    for(const [id,x] of Object.entries(a.skills)){
      const [subject,k]=id.split('.');
      assert.equal(lib.turnFilter(tree,k,{subject}).token,token(k,'all','all',subject,'all',x.inputs))
    }
    for(const bad of [{subject:'unknown'}, {area:'Unknown'}, {role:'x'}, {then:'unknown'},
       {role:'d',also:'build'}, {sameSubject:true}, {subject:'math',area:'Mind'}, {message:'x'}])
      assert.throws(()=>lib.turnFilter(tree,'research',bad))
  });
  const before=JSON.stringify(records['contributions.json']);
  const view=profile(records,tree);
  const sum=(list,name)=>list.reduce((n,v)=>n+v[name],0);
  test('Human inputs, replies and time buckets all name the same scope',()=>{
    const c=view['contributions.json'],t=c.conversations.totals;
    assert.equal(tree.schema,'hapa.skill-tree/2');
    assert.equal(m.textInputs+m.nontext,m.placements);
    assert.equal(tree.totals.inputs,t.exchanges);
    assert.equal(m.textInputs,t.exchanges);
    assert.equal(t.withoutReply,m.textInputs-m.textPairs);
    assert.equal(t.dated+t.undated,m.textInputs);
    assert.equal(t.undated,a.allText.undated);
    assert.equal(t.replyMessages,m.textReplyParts??null);
    for(const key of ['exchanges','sentWords','replyWords','paired']){
      for(const level of ['channels','years','months'])assert.equal(sum(Object.values(c.conversations[level]),key),t[key]);
      assert.equal(sum(c.calendar,key),t[key])
    }
    for(const [year,x] of Object.entries(a.years)){
      assert.equal(x.inputs,c.conversations.years[year].exchanges);
      assert.equal(x.conversations,c.conversations.years[year].threads)
    }
    assert.equal(JSON.stringify(records['contributions.json']),before)
  });
  test('Compare all activities on one input, separately from following a path',()=>{
    for(const [left,b] of Object.entries(a.actions)){
      for(const [right,c] of Object.entries(a.actions)){
        if(left===right)continue;
        const x=lib.activityPair(tree,left,right);
        assert.equal(x.sameInput,b.also[right]||0);
        if(b.bySource){
          for(const series of [x.channels,x.mentions]){
            assert.equal(sum(series,'left'),b.inputs);
            assert.equal(sum(series,'right'),c.inputs);
            assert.equal(sum(series,'inputs'),m.textInputs)
          }
        }
        assert.equal(x.either,x.leftOnly+x.rightOnly+x.sameInput);
        assert.equal(x.left.inputs,x.leftOnly+x.sameInput);
        assert.ok(x.either<=m.textInputs);
        for(const [field,total] of [['left',b.inputs],['right',c.inputs],['inputs',m.textInputs]]){
          assert.equal(x.months.reduce((n,z)=>n+(z[field]??0),0)+(x.undated[field]??0),total)
        }
      }
    }
    for(const key of ['build','constructor','foo'])assert.throws(()=>lib.activityPair(tree,'build',key));
    const gap={months:{'2026-01':1},inputs:1,undated:0,also:{}};
    const {months}=lib.activityPair({activity:{actions:{a:gap,b:gap},measurements:{textInputs:3},
      calendar:[{month:'2026-01',inputs:2},{month:'2026-03',inputs:1}]}},'a','b');
    assert.deepEqual(months[1],{month:'2026-02',inputs:null,left:null,right:null});
    assert.deepEqual(months[2],{month:'2026-03',inputs:1,left:0,right:0})
  });
  test('Each skill retains a direct route and sub-counts on all three roles',()=>{
    assert.equal(tree.totals.personal,Object.keys(a.skills).length);
    assert.equal(tree.subjects.length,Object.keys(a.subjects).length);
    assert.equal(tree.areas.length,7);
    assert.equal(Object.keys(a.actions).length,12);
    const ids=new Set(tree.skills.map(s=>s.id));
    assert.equal(ids.size,tree.skills.length);
    assert.equal(a.active.inputs+a.context.inputs,m.textInputs);
    assert.equal(a.tagsPerInput.reduce((n,x,i)=>n+i*x,0),sum(Object.values(a.actions),'inputs'));
    for(const [key,row] of Object.entries(a.actions)){
      const piece=lib.activity(tree,key);
      assert.equal(piece.edition,a.edition);
      assert.equal(piece.definition,row);
      const known=Object.values(row.areas).filter(x=>x!==row.areas.general);
      assert.equal(sum(piece.subjects,'inputs')+row.unspecified,row.inputs);
      assert.equal(sum(known,'inputs'),sum(piece.subjects,'inputs'));
      for(const r of ['q','d','r']){
        assert.equal(row.roles[r],sum(Object.values(row.areas).map(x=>x.roles),r));
        assert.equal(row.roles[r],sum(Object.values(row.kinds).map(x=>x.roles),r));
        assert.equal(row.roles[r],sum(piece.subjects.map(x=>x.roles),r)+row.areas.general.roles[r])
      }
      for(const x of piece.subjects){
        assert.equal(x.open,'#origins/tree?skill='+x.id);
        assert.equal(x.record,'#origins/skills/'+x.id);
        assert.equal(x.inputs,a.skills[x.id].inputs);
        assert.equal(x.inputs,Object.values(x.roles).reduce((m,n)=>m+n,0));
        assert.equal(x.inputs,Object.values(x.kinds).reduce((m,n)=>m+n,0))
      }
    }
    assert.throws(()=>lib.activity(tree,'constructor'),/Unknown activity/);
    const legacy=records[tree.documents.skills].skills;
    for(const [i,x] of legacy.entries())assert.equal(tree.skills[i].label,x.label);
    for(const x of tree.skills.filter(s=>!s.evidence))assert.equal(x.exchanges,0)
  });
  test('Project evidence joins by stable key and excludes response-only mentions',()=>{
    const layer=view[tree.documents.matches];
    assert.equal(layer.entries.length,tree.work.length);
    const mapped=tree.work.filter(w=>w.star);
    assert.equal(new Set(mapped.map(w=>w.star)).size,tree.totals.nodes);
    for(const [i,w] of tree.work.entries()){
      const p=a.projects[w.key],x=layer.entries[i];
      assert.equal(x.projectKey,w.key);
      assert.equal(x.requests,p.inputs);
      assert.equal(x.replyOnly,p.responseOnly);
      assert.equal(x.firstReplyOnly,p.responseFirst);
      assert.equal(w.first,p.first);
      assert.equal(x.leading.length,Object.keys(p.links).length);
      for(const hit of w.leading)assert.equal(hit.requests,p.links[hit.id]);
      if(!w.requests)assert.equal(x.leading.length,0)
    }
    for(const b of tree.builds){
      const matches=lib.compare(tree,b.ids);
      assert.ok(matches.matches.find(w=>w.all));
      const card=lib.card(matches);assert.ok(card.project);
      assert.deepEqual(card.skills.map(s=>s.id),b.ids)
    }
    const bad=structuredClone(a);
    delete bad.projects[tree.work[0].key];
    assert.throws(()=>build(bad),/edition/);
    assert.equal(JSON.stringify(records['contributions.json']),before)
  })
}

test('Role filters use exact project links, preserve empty pairs and leave the edition intact',()=>{
  const {readTree,filterTree,compare,evidence}=require('./skill-tree.cjs');
  const tree=readTree();
  if(!tree.activity)return;
  const all=evidence(tree,{role:'all'}),seen=tree.skills.filter(s=>s.inputs);
  assert.equal(all.matchedPairs,seen.length);
  for(const role of ['q','d','r']){
    const t=filterTree(tree,role);
    assert.equal(t.evidenceScope.skillPairs,seen.filter(x=>x.evidence.roles[role]>0).length);
    for(const w of t.work){
      const src=tree.work.find(p=>p.key===w.key);
      for(const link of w.leading){
        const h=src.leading.find(i=>i.id===link.id);
        assert.equal(link.requests,h.roles[role]);
        assert(link.requests>0&&link.requests<=h.requests);
      }
      assert.equal(w.leading.length,src.leading.filter(h=>h.roles?.[role]>0).length);
    }
  }
  for(const query of [{role:'x'},{subject:'a'},{activity:'constructor'},{area:'World'},{project:'missing'}])
    assert.throws(()=>evidence(tree,query));
  const none=structuredClone(tree);none.projectRoles=false;
  for(const p of none.work)for(const link of p.leading)delete link.roles;
  assert.equal(evidence(none,{role:'d',skill:'identity.research'}).projects,null);
  assert.equal(compare(filterTree(none,'d'),['experience.decide']).coverage.all,null);
  if(tree.activity.edition.startsWith('f2327c45b7d1')){
    assert.equal(evidence(tree,{role:'d'}).matchedPairs,217);
    assert.equal(evidence(tree,{role:'d',activity:'research'}).selectedInputs,72);
    assert.equal(evidence(tree,{role:'q',skill:'identity.research'}).selectedInputs,96);
    const x=evidence(tree,{role:'d',skill:'experience.decide'});
    assert.deepEqual([x.selectedInputs,x.allInputs,x.projects.length],[62,88,3]);
    assert.equal(evidence(tree,{activity:'research'}).allInputs,5097);
  }
});
