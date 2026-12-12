"""Private editorial targets. Each attaches to a stable source, never a completed film."""
import base64
from sources import Path, digest, gh, now, read, require

LIBRARY='calderwong/hapa-demo-library'
DOC='docs/DEC11_PROCEDURAL_DEMO_TARGETS.md'
REV='9a850e42dd3a55bd6970bab11b6e27e280a476f7'
WW='calderwong/hapa-worldweaver'
BRANCH='integration/connected-universe-2026-12-11'
CONNECTED='31de6fab8ef2364f9c9941cf19855ea38278f783'
TARGETS={
 'hapa-mana-arts':('1edfb426ea54c03cb218f14504ae55fde7eefb95',[
 ('mana-arts.cast-directional-sprite','Aim and export an ability',
 'Cast Tell Light at 3 MP, then Echo Striker at 4 MP at 144.4623°. Replay the 25 / 11 / 11 hits. Switch between all three cameras without changing the bearing. Export transparent sheets and the recipe. Check angle and timing across views.',
 'Offline ability art. Card Mana supplies measurements. Character Sprite is a separate tool. The existing directions study covers only part of this target.')]),
 'black-horizon-fleet':('40e59bbec6156e27546e8eefc0c08512d471c589',[
 ('fleet.commission-brief','Commission three ships',
 'Use “ring garden survey” and seed Updraft. Compare the three silhouettes with the order and revision receipt.',
 'Three.js Fleet Yard. Keep the Unity star and Blender pipeline separate. Check mesh rights before distribution.'),
 ('fleet.derive-sprite-kit','Make a sprite kit from the same hull',
 'Inspect Wild Horn, its deck and route. Export the kit and match its digest to the same hull.',
 'Private export review. Check rights before sharing.')]),
 'local-worldweaver':(CONNECTED,[
 ('worldweaver.regenerate-pinned-universe','Regenerate a populated universe',
 'Show 4 worlds, 24 continents and 96 nations. Repeat the seed and compare digests and coverage. Protect one named crossing, change the seed and compare it with the changed roads. Inspect a generated receiving door.',
 'GC-WW01–09. The full-02 evidence predates the private connected-road checkpoint. Playable border verification is pending.')]),
 'hapa-lived-in-worlds':('93dd477826e8232f2ed05c71d569520cceed155b',[
 ('lived-in-worlds.explain-placement','Follow one furnishing through two views',
 'Find the tuning reed on the lit worktable in the Pike Quay archivist’s room. Compare its anchor and source receipt in floor plan and cutaway. Contrast another role or seed.',
 'GC-U4. The frozen plan covers 41,819 rooms and 510,395 placements. Reach and pickup remain unproven across the population.')]),
 'hapa-starways':('9ca19210608ba64f65d5049629def10bc6030cb2',[
 ('starways.cross-with-parcel','Carry a parcel between worlds',
 'Board Wild Horn at Pike Quay, pick up the parcel and choose Fernis. Disembark at Reed Cross. Reload and match the parcel ID and holder.',
 'GC-U3. Prior offline evidence covers one walkable ship with eight rooms.')]),
 'hapa-mimi-and-leo':('312df0705cd8c051bd2f6e06cf84ec6e4e6b5a9c',[
 ('living-atlas.learn-and-use-reed','Open the echo gate',
 'Learn the tuning reed, equip it and use it at the gate. Reload and verify the same companion and quest state.',
 'Authored mechanic in generated places. Private campaign and character permissions still apply.')])
}

def pin(raw,log):
    for k,name in [('1494428292',LIBRARY),('1480048716',WW)]:
        repo=raw['repos'][k]
        require(repo['visibility']=='private' and repo['full_name']==name,'procedural source identity changed')
    data=gh('repos/'+LIBRARY+'/contents/'+DOC+'?ref='+REV)
    brief=base64.b64decode(data['content'])
    require(digest(brief)=='efc31f0e27f8d95cebf06953a2bf140c19e7e8921c651f0bea90bfaa922126b2','target brief mismatch')
    require(all(a.encode() in brief for _,targets in TARGETS.values() for a,*_ in targets),'review target IDs')
    try:
        observed=gh('repos/'+WW+'/branches/'+BRANCH.replace('/','%2F'))['commit']['sha']
    except Exception:
        observed=None
    log['procedural']=dict(at=now(),boundary='Pinned private action brief and connected branch, no recording',
        brief='https://github.com/'+LIBRARY+'/blob/'+REV+'/'+DOC,sha256=digest(brief),branch=BRANCH,observed=observed)

def attach(rows,declared,star,raw,log):
    pin(raw,log)
    info=log['procedural']
    for mid,(rev,targets) in TARGETS.items():
        r=declared[mid]
        r['targets']=[dict(id=a,title=t,action=how,scope=scope,sourceRevision=rev,
                          source=info['brief'],status='not recorded') for a,t,how,scope in targets]
        r['links'].append(['Private action brief · '+REV[:7],info['brief']])
        r['evidence'].append(info['brief'])
        if mid=='local-worldweaver':
            require(star['worldweaver'] is r and '1480048716' in r['repos'],'Worldweaver binding changed')
            r['name']='Worldweaver'
            r['links'].append(['Private '+BRANCH+' · '+rev[:7],'https://github.com/'+WW+'/tree/'+rev])
            if info['observed']!=rev:
                r['issues'].append('Check current integration head against pinned Worldweaver revision')
                r['next']+=' · '+r['issues'][-1]
            continue
        sources=r.get('paths') or r['evidence']
        home=Path(sources[0]).parent
        git=home/'.git'
        ref=(git/'HEAD').read_text().strip()
        actual=(git/ref[5:]).read_text().strip() if ref.startswith('ref: refs/heads/') and '..' not in ref else ref
        r['observedHead']=actual
        if actual!=rev:
            r['issues'].append('Compare local build with target source '+rev[:7])
            r['next']+=' · '+r['issues'][-1]
        if mid not in ('hapa-mana-arts','black-horizon-fleet'): continue
        mana=mid=='hapa-mana-arts'
        bid='hapa-app-hapa-mana-arts' if mana else 'hapa-black-horizon-mvp'
        require(bid in raw['boards'] and read(home/'hapa-node.json')['id']==mid,'lost native source '+mid)
        if mana:
            require(read(home/'hapa-node.json')['board']==bid,'Mana Arts board moved')
        r['boards']=sorted(set([*r['boards'],bid]))
        r['evidence'].extend([str(home/'hapa-node.json'),str(home/'README.md')])
        r.update(name='Mana Arts' if mana else 'Black Horizon · Fleet Yard',group='produce',artifact=(home/'index.html').as_uri(),
            summary='Turn a measured card into a directional ability, replay it in the practice duel and export its effects.' if mana else
            'Generate a fleet from a brief and carry the chosen ship into a sprite kit.')
        require((home/'index.html').is_file(),'missing offline edition '+mid)
        r['issues']=[x for x in r['issues'] if not x.startswith('Locate board')]
        r['next']=' · '.join(r['issues']) or 'Review the private action with the owner'
        for caption,path in ([('Aim and replay','docs/AIM.md'),('Card Mana inputs','docs/INTEGRATION.md'),
                ('Directional receipt','docs/aim-duel.json'),('Export receipt','docs/aim-exports.json')] if mana else
                [('Fleet Yard','README.md'),('Sprite kit','SPRITES.md')]):
            require((home/path).is_file(),'missing source '+path)
            r['links'].append([caption,(home/path).as_uri()])
        if mana:
            r['links'].extend([['Card Mana · Avatar Builder','#star/avatar-builder'],['Renderer · Luminati','#star/lumina-hapa']])
            require('avatar-builder' in star and 'lumina-hapa' in star,'missing input or renderer')
        for b in rows:
            if b['uid']=='board:'+bid:
                b['related']=r['uid']
                b['next']='Review the wider project scope. Fleet Yard is one documented extension.'
                b['links'].append(['Fleet Yard','#star/'+r['star']])
