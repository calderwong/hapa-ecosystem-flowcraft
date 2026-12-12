"""Private editorial decisions. Inventory, display roles and capability counts have separate denominators."""
import argparse
from collections import Counter, defaultdict
from sources import Path, digest, json, read, re, require

CHILD_TYPES={
    'avatar','avatar-profile','avatar-instance','persona','profile','character','character-sheet',
    'character-sheet-record','persona-board','avatar-board','profile-record','instance','deployment',
    'video','media','media-derivative','demo-video','clip','film','recording','design','demo','asset'
}
CATEGORIES={'capability','role','child','alias','hold','reference','inventory','workstream'}

def normal(value):
    return re.sub('[^a-z0-9]+','-',str(value).lower()).strip('-')

def typed_child(r,source):
    kinds={normal(obj.get(key,'')) for obj in [r,*source] for key in
           ('kind','type','recordType','node_type','entity_type','artifactType')}
    if kinds & CHILD_TYPES or kinds & {'character-sheet-profile','character-sheet-instance','avatar-persona','demo-cut','video-derivative','app-video'} or any(k.endswith(('-profile','-instance','-recording','-video-cut')) for k in kinds):
        return 'Typed profile, instance or media evidence'
    if any(obj.get(k) for obj in [r,*source] for k in
           ('avatar_id','persona_id','profile_id','character_sheet_id','videoOf','derivativeOf','instance_id')):
        return 'Profile, instance or derivative pointer'
    return None

def plan(data,review):
    rows=data['rows']
    require(len({r['uid'] for r in rows})==len(rows)==len({r['star'] for r in rows}),'nonunique record or visual key')
    manifests={m['path']:m for m in data.get('manifests',[])}
    decisions=[]
    seen=defaultdict(set)
    for r in rows:
        uid=r['uid']
        rule=review.get(uid,{})
        kind=r['kind']
        sources=[manifests[p] for p in r.get('paths',[]) if p in manifests]
        sources+= [data['records'][uid]] if uid in data.get('records',{}) else []
        claims={r.get('declared')} | {m.get('id') for m in sources}
        for repo in r['repos']:
            manifest=data['repos'][repo].get('manifest')
            if manifest:
                sources.append(manifest)
                claims.add(manifest.get('id'))
        avatar=any(data['boards'][b]['kind']=='avatar' for b in r['boards'])
        hard=typed_child(r,sources)
        current={(m.get('path'),m.get('sha')) for m in sources if m.get('path') and m.get('sha')}
        reviewed=rule.get('manifestHashes')
        drift=reviewed is None or sorted(set(x[1] for x in current))!=sorted(reviewed)
        category=rule.get('category','hold')
        reason=rule.get('reason','Unreviewed identity. Establish a distinct owner action first.')
        family=rule.get('family')
        if kind=='board':
            category='child' if avatar else 'inventory'
            reason='Persona board' if avatar else 'Project evidence only'
        elif hard or (avatar and not (r['repos'] or r.get('paths'))):
            category='child'
            reason=hard or 'Persona board alone cannot identify an app'
        elif kind in ('role','service observation','launch definition','discovery','reference','fork','archive','checkout candidate'):
            if kind=='role': category='role'
            elif category not in ('child','alias','hold','reference','inventory'): category='inventory'
        elif rule.get('parent') and category=='capability':
            category,reason='alias','Resolve the existing parent before claiming another capability.'
        elif kind not in ('registered','repository','candidate','workstream'):
            category,reason='hold','Unreviewed record type'
        elif rule and (drift or rule.get('star')!=r['star'] or sorted(r['repos'])!=rule.get('repos')
                       or rule.get('declared')!=r.get('declared') or rule.get('kind')!=kind):
            category,reason='hold','Owner binding changed. Recheck this source.'
        if category=='capability' and not (r['repos'] or current or (kind=='workstream' and r.get('evidence'))):
            category,reason='hold','Missing source evidence'
        require(category in CATEGORIES,'unknown disposition')
        if category=='capability':
            require(family and rule.get('reason') and rule.get('source'),'missing capability review '+uid)
            require(kind in ('registered','repository','candidate','workstream'),'invalid capability type')
            for key in (['family:'+normal(family)]+['manifest:'+normal(x) for x in claims if x]
                        +['repo:'+str(x) for x in r['repos']]):
                seen[key].add(uid)
        decisions.append(dict(uid=uid,star=r['star'],name=r['name'],category=category,family=family,
            reason=reason,evidence=rule.get('source'),parent=rule.get('parent'),legacy=not r.get('staged',False),
            queue=r.get('queue'),repos=r['repos'],boards=r['boards'],claims=sorted(x for x in claims if x)))
    collisions={k:sorted(ids) for k,ids in seen.items() if len(ids)>1}
    conflicted={uid for ids in collisions.values() for uid in ids}
    for d in decisions:
        if d['uid'] in conflicted:
            d.update(category='hold',reason='Competing capability claims. Choose one source before promotion.')
    eligible=[d for d in decisions if d['category']=='capability']
    legacy=Counter(d['category'] for d in decisions if d['legacy'])
    staged=Counter(d['category'] for d in decisions if not d['legacy'])
    counts=dict(inventoryRecords=len(rows),registrationRecords=len(data.get('records',{})),
        legacyPlacements=sum(legacy.values()),legacy=legacy,staged=staged,
        capabilityNodes=len(eligible),ecosystemRoles=legacy['role']+staged['role'],
        otherInventory=len(rows)-len(eligible)-legacy['role']-staged['role'])
    return dict(counts=counts,collisions=collisions,decisions=decisions,
                capabilityUIDs=[d['uid'] for d in eligible],missingReview=sorted(set(review)-{d['uid'] for d in decisions}))

def promote(report,uids):
    require(isinstance(uids,list) and all(isinstance(x,str) for x in uids),'expected a list of inventory UIDs')
    require(len(uids)==len(set(uids)),'duplicate placement')
    selected=set(uids)
    denied=selected-set(report['capabilityUIDs'])
    require(not denied,'non-capability or unresolved placement '+', '.join(sorted(denied)))
    entries=[d for d in report['decisions'] if d['uid'] in selected]
    require(len(entries)==len({normal(d['family']) for d in entries})==len(uids),'duplicate logical capability')
    return dict(capabilityNodes=len(entries),placements=entries)

if __name__=='__main__':
    import os
    os.umask(0o077)
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('crosswalk',type=Path)
    parser.add_argument('review',type=Path)
    parser.add_argument('--selection',type=Path,help='Complete proposed list of capability UIDs')
    args=parser.parse_args()
    snapshot=args.crosswalk.read_bytes()
    rules=args.review.read_bytes()
    data=json.loads(snapshot)
    require(data.get('status')!='PARTIAL','partial inventory')
    report=plan(data,json.loads(rules))
    report['sha256']=dict(crosswalk=digest(snapshot),review=digest(rules))
    if args.selection:
        report['selection']=promote(report,read(args.selection))
    print(json.dumps(report,ensure_ascii=False,indent=1))
