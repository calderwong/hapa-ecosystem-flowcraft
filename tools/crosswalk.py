from sources import *
from collections import defaultdict,Counter

# Declared identifiers and owner-confirmed repository renames. Never join by display name.
BINDINGS={'hapa-node-space':'hapa','hapa-language-node':'hapa-language',
          'hapa-raw-library-intelligence':'hapa-raw-library-intelligence',
          'hapa-image-forge':'hapa-image-forge','hapa-ecosystem-flowcraft':'hapa-ecosystem-flowcraft',
          'hapa-worldbuilding-wiki':'hapa-worldbuilding-wiki','hapa-worldweaver':'hapa-worldweaver'}
GAME='hapa-app-hapa-game-convergence'

def row(uid,name,kind):
    return dict(uid=uid,name=name,kind=kind,aliases=[],boards=[],repos=[],evidence=[],links=[],issues=[])

def reconcile(raw,stars,features=()):
    records=raw['records']
    repos=raw['repos']
    lookup={r['full_name'].lower():k for k,r in repos.items()}
    result={}
    declared={}
    byRepo=defaultdict(list)
    def add(r):
        require(r['uid'] not in result,'duplicate stable row '+r['uid'])
        result[r['uid']]=r
        return r
    def bind(r,k,why):
        if k and k not in r['repos']:
            r['repos'].append(k)
            byRepo[k].append(r)
            r['evidence'].append(why)
    for uid,rec in records.items():
        r=add(row(uid,rec['name'],'registered'))
        declared[rec['id']]=r
        r.update(declared=rec['id'],aliases=list(rec['aliases'] or []),evidence=[rec['wiki'],rec['path']])
    for m in raw['manifests']:
        mid=m['id']
        r=declared.get(mid)
        if not r:
            r=add(row('manifest:'+mid,m['name'],'candidate'))
            declared[mid]=r
            r['issues'].append('Confirm native registration or identify the owning capability')
        r.setdefault('paths',[]).append(m['path'])
        r['aliases'].append(mid)
        if r['kind']=='registered' and records[r['uid']]['path']==m['path']:
            r['aliases'].append(Path(m['path']).parent.name)
        if m['name']!=r['name']: r['aliases'].append(m['name'])
        r['aliases'].extend(m['aliases'] if isinstance(m['aliases'],list) else [])
        if m['role']: r.setdefault('summary',m['role'])
        if m['board'] and m['board'] in raw['boards']: r['boards'].append(m['board'])
        co=raw['checkouts'].get(str(Path(m['path']).parent),{})
        targets={lookup[t.lower()] for t in co.get('repos',[]) if t.lower() in lookup}
        if r['uid'] in records and records[r['uid']]['path']==m['path']:
            if records[r['uid']]['sha']!=m['sha']: r['issues'].append('Review working manifest drift against registered revision')
            if len(targets)==1 and mid not in BINDINGS:
                bind(r,next(iter(targets)),'Registered root GitHub remote')
            elif len(targets)>1:
                r['issues'].append('Select canonical remote among '+', '.join(sorted(targets)))
        elif r['kind']=='candidate' and len(targets)==1:
            bind(r,next(iter(targets)),'Working manifest at checkout root, registration pending')
    remote=defaultdict(list)
    for k,v in repos.items():
        identity=(v.get('manifest') or {}).get('id')
        if identity and not v['fork'] and v['full_name'].startswith('calderwong/'):
            remote[identity].append(k)
    for mid,r in declared.items():
        if len(remote[mid])==1 and not r['repos'] and mid not in BINDINGS:
            bind(r,remote[mid][0],'GitHub source declaration '+mid)
        if len(remote[mid])>1 or (remote[mid] and r['repos'] and set(remote[mid])!=set(r['repos'])):
            r['issues'].append('Check competing manifest claims '+', '.join(remote[mid]))
        if mid in BINDINGS:
            bind(r,lookup.get('calderwong/'+BINDINGS[mid]),'Owner binding '+mid)
        if r['kind']=='registered' and records[r['uid']]['path'] not in r.get('paths',[]):
            r['issues'].append('Resolve registered manifest location or changed declaration')
        r['aliases']=sorted(set(x for x in r['aliases'] if isinstance(x,str)))
    for key,v in raw.get('launches',{}).items():
        mid=v.get('canonical_id') or key
        r=declared.get(mid)
        if not r:
            r=add(row('launch:'+key,key,'launch definition'))
            r['issues'].append('Resolve launcher ownership before counting a deployment')
        r.setdefault('launchIds',[]).append(key)
        r['aliases'].extend([key]+[a for a in v.get('aliases') or [] if isinstance(a,str)])
    for i,instance in enumerate(raw.get('instances',[])):
        mid=instance['node_id']
        r=declared.get(mid)
        if not r:
            r=add(row('observation:'+mid+'-'+str(i),mid,'service observation'))
            r['issues'].append('Confirm deployment owner and instance ID')
        r.setdefault('observations',[]).append(instance)
    featureRoots={str(Path(f['sources'][0]).parent):f['id'] for f in features}
    # Unbound Git candidates belong to a common Git directory, not to each pointer.
    groups=defaultdict(list)
    for co in raw['checkouts'].values():
        groups[co['common']].append(co)
    for common,copies in groups.items():
        if any(co.get('manifestIds') or co.get('repoIds') for co in copies): continue
        owner=next((featureRoots[co['root']] for co in copies if co['root'] in featureRoots),None)
        if owner:
            for co in copies: co['workstream']=owner
            continue
        labels=[Path(co['root']).name for co in copies]
        if not any('hapa' in label.lower() or (Path(co['root'])/'.hapa/board.json').is_file()
                   for label,co in zip(labels,copies)): continue
        r=add(row('checkout:'+digest(common.encode())[:20],labels[0],'checkout candidate'))
        r['aliases']=labels
        r['evidence']=[co['root'] for co in copies]
        r['issues'].append('Verify local Git ownership and upstream status before treating as a node')
    for d in raw['discovery']:
        if d['node_id'] in result: continue
        r=add(row(d['node_id'],d['label'],'reference' if d['node_type'] in ('node_map','proposed_node') else 'discovery'))
        r['evidence']=[d['source_path'] or d['node_type']]
        r['issues'].append('Check '+d['node_type']+' projection for archive or alias before registration')
    for feature in features:
        mid=feature['id']
        r=declared.get(mid) or add(row('work:'+mid,feature['name'],'workstream'))
        r.update(kind='workstream' if r['kind']!='registered' else 'registered',name=feature['name'],
                 summary=feature['summary'],artifact=feature['artifact'],group='play')
        r['issues']=[x for x in r['issues'] if not x.startswith('Confirm native')]
        r['evidence'].extend(feature['sources'])
        r['evidence'].extend(co['root'] for co in raw['checkouts'].values() if co.get('workstream')==mid)
        r['aliases'].append(mid)
        if GAME in raw['boards']: r['boards'].append(GAME)
        declared[mid]=r
    byStar={}
    for n in stars:
        k=str(n.get('githubId') or '')
        mid=n.get('atlasKey')
        r=declared.get(mid)
        if k:
            if k in repos and r and (not r['repos'] or k in r['repos']):
                bind(r,k,'Existing atlas key and numeric GitHub ID')
            elif len(byRepo[k])==1: r=byRepo[k][0]
            else: r=None
        if not r or r.get('star'):
            r=add(row('github:'+k if k and k in repos else 'role:'+n['id'],n['name'],'repository' if k else 'role'))
            if k in repos: bind(r,k,'Existing directory numeric ID')
            elif k: r['issues'].append('Recover historical GitHub identity '+k)
        r['star']=n['id']
        r['aliases'].append(n['name'])
        r['evidence'].append('Original atlas #star/'+n['id'])
        byStar[n['id']]=r
    for k,v in repos.items():
        if byRepo[k]: continue
        name=v['full_name'].split('/')[1]
        kind='archive' if v['archived'] else 'fork' if v['fork'] else 'repository'
        r=add(row('github:'+k,name,kind))
        bind(r,k,'Authenticated GitHub inventory')
        if not name.lower().startswith('hapa-'):
            r['issues'].append('Confirm relationship or mark account-only reference')
        if v.get('description'): r['summary']=v['description']
    for mid,r in declared.items():
        if not r['repos']:
            k=lookup.get('calderwong/'+mid.lower())
            if k:
                r['issues'].append('Verify candidate GitHub ID '+k+' by source binding')
            elif r['kind']!='workstream': r['issues'].append('Identify owning repository or document non-repository scope')
    # An explicit config binding wins. The Quest Keeper project key is a projection.
    for bid,b in raw['boards'].items():
        mapped=[r for r in result.values() if bid in r['boards']]
        if mapped: continue
        key=bid.removeprefix('hapa-app-')
        target=declared.get(key)
        if not target:
            k=lookup.get('calderwong/'+key)
            if k and len(byRepo[k])==1: target=byRepo[k][0]
        if target:
            target['boards'].append(bid)
            target['evidence'].append('Quest key projection '+bid)
        else:
            r=add(row('board:'+bid,b['name'],'board'))
            r['boards']=[bid]
            r['issues'].append('Review '+b['kind']+' board scope independently of application identity')
    for r in result.values():
        r['boards']=sorted(set(r['boards']))
        if not r['boards'] and r['kind'] in ('registered','candidate','repository'):
            r['issues'].append('Locate board binding or confirm shared board')
        r['aliases']=sorted(set(r['aliases']))
        if not r.get('star'):
            r['star']='ref-'+digest(r['uid'].encode())[:16]
            r['staged']=True
        if not r.get('summary'):
            r['summary']=r['name']+' · '+r['kind']+' evidence'
        r['next']=' · '.join(r['issues']) or ('Review placement and demo scope with owner' if r.get('staged') else 'Preserve existing editorial evidence')
    require(set(repos)=={k for r in result.values() for k in r['repos']},'lost GitHub identity')
    require(set(raw['boards'])=={i for r in result.values() for i in r['boards']},'lost project')
    return list(result.values()),declared,byStar
