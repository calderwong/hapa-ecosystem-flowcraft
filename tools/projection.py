from crosswalk import *
from html import escape
from ownership import resolve
from identity import plan, promote
from procedural import attach
from urllib.parse import quote

BASE='Hapa-Constellations'
def serialize(x):
    return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')

def game_sources(c):
    game,m=c['game'],c['mimi']
    star=game/'hapa-starways/outputs/starways'
    lived=game/'hapa-lived-in-worlds/outputs'
    novel=game/'hapa-novel-to-rpg/outputs'
    def feature(mid,name,summary,path,*proof):
        require(path.is_file() and all(p.is_file() for p in proof),'missing evidence for '+name)
        return dict(id=mid,name=name,summary=summary,artifact=path.as_uri(),sources=list(map(str,proof)))
    return [
        feature('hapa-starways','Starways','Board Wild Horn and move one parcel between Worldweaver ports. The transport model tracks custody through the crossing.',star/'Starways.html',star/'hapa-node.json',m/'atlas/data/compile.mjs'),
        feature('hapa-lived-in-worlds','Lived-In Worlds','Seeded household and workplace arrangements supply the furnishings in the Living Atlas. The discovery proposal is private.',lived/'index.html',lived/'discovery.json',m/'atlas/data/compile.mjs'),
        feature('hapa-novel-to-rpg','Novel-to-RPG','Book One scenes become playable choices. The Living Atlas binds the delivery map to places and listeners. Revision 2 remains a separate candidate.',novel/'The_Unfinished_Song_Fieldbook.html',novel/'DELIVERY_MAP.json',m/'atlas/data/bind.mjs'),
        feature('hapa-mimi-and-leo','Mimi & Leo · The Living Atlas','Explore Pike Quay, teach a technique and sail across worlds in the private offline game. Browser and Mac saves remain separate.',m/'dist/index.html',m/'README.md',m/'docs/LIVING-ATLAS.md',m/'atlas/data/compile.mjs')]

def routes(s,declared,star,features):
    target=declared['hapa-mimi-and-leo']['star']
    for source,label,what,ref in [
        (star['worldweaver'],'Inhabited directory','U1 full-02 supplies the playable geography.','compile.mjs'),
        (declared['hapa-starways'],'Transport and custody','Starways supplies route and holder rules, not game party state.','compile.mjs'),
        (declared['hapa-lived-in-worlds'],'Furnished rooms','Seeded U4 placements populate the building directory.','compile.mjs'),
        (declared['hapa-novel-to-rpg'],'Story placement','Book One delivery map is bound to physical venues. No manuscript is transferred by the binding.','bind.mjs')]:
        s['edges'].append(dict(source=source['star'],target=target,label=label,what=what,layer='DATA',
             status='documented',reference='Living Atlas · atlas/data/'+ref+' · offline compiler source'))
    for r in declared.values():
        if r.get('artifact'): r['links'].append(['Open local edition',r['artifact']])

def details(r,raw):
    bits=[r['uid'],*r['boards'],*r['aliases']]
    for k in r['repos']:
        repo=raw['repos'][k]
        bits.extend([repo['full_name'],k,repo['visibility']])
    bits.extend(x['id'] for x in r.get('targets',[]))
    return ' · '.join(dict.fromkeys(bits))

def adapt(s,rows,raw):
    old={n['id']:n for n in s['nodes']}
    for r in rows:
        i=r['star']
        repos=[raw['repos'][k] for k in r['repos']]
        n=old.get(i)
        if not n:
            group=r.get('group','produce' if any(x['full_name'].endswith(('/hapa-image-forge','/hapa-puppet-pipeline')) for x in repos) else 'discover')
            n=dict(id=i,name=r['name'],kind='Staged',center=s['groups'][group]['center'],group=group,
                href='#star/'+i,summary=r['summary'],question='What is verified?',why=r['next'],
                example=dict(input=r['kind'],output=r['summary']),illustration=[],basis='Reconciliation · '+r['kind'],
                next=dict(id='worldweaver' if group=='play' else 'ecosystem-flowcraft',reason='Review the owning source'))
            if n['next']['id'] not in old: n['next']['id']=s['nodes'][0]['id']
            s['nodes'].append(n)
        if repos:
            repo=next((v for v in repos if str(v['id'])==str(n.get('githubId'))),repos[0])
            n.update(repo=repo['full_name'],githubId=str(repo['id']),visibility=repo['visibility'],
                     repoLink='https://github.com/'+repo['full_name'],branch=repo['default_branch'])
        n.update(stable=r['uid'],staged=bool(r.get('staged')),lookup=details(r,raw),
                 targets=r.get('targets',[]),receipts=r['links'],resolution=r['next'],category=r['kind'])
        r['center']=n['center']
        r['queue']='film-'+i
        r['artifact']=r.get('artifact') or n.get('demo') or n.get('repoLink') or (r.get('paths') or [None])[0]
        if r['boards']:
            n['receipts'].extend([['Board · '+b,'http://127.0.0.1:5181/?project='+quote(b)] for b in r['boards'] if raw['boards'][b]['catalogs']])
    require(len(set(n['id'] for n in s['nodes']))==len(rows),'star mapping mismatch')

def render_index(h,meta):
    sky=meta['sky']
    h=re.sub(r'(<script id="atlas-data" type="application/json">).*?</script>',lambda m:m[1]+serialize(meta)+'</script>',h,count=1,flags=re.S)
    def sub(src,dest):
        nonlocal h
        require(src in h,'renderer changed: '+src[:45])
        h=h.replace(src,dest,1)
    sub('region=c=>allStars.filter(n=>n.center===+c)','region=c=>allStars.filter(n=>!n.staged&&n.center===+c)')
    sub('groupStars=g=>allStars.filter(v=>v.group===g)','groupStars=g=>allStars.filter(v=>!v.staged&&v.group===g)')
    sub('[n.name,n.repo,n.id,n.githubId','[n.lookup,n.name,n.repo,n.id,n.githubId')
    sub('if(!mains.length)mains=', 'if(!n.staged&&!mains.length)mains=')
    sub('let fieldset=vignette(n)+suggestion(n);',"""let fieldset=(n.staged?'':vignette(n)+suggestion(n))+
     '<div class="ioLine" style="overflow-wrap:anywhere"><h4>'+esc(n.category)+(n.staged?' · staged':'')+'</h4><p>'+esc(n.lookup)+'</p>'+
     n.targets.map(t=>'<section class="demoTarget"><h4>'+esc(t.title)+' · '+esc(t.status)+'</h4><p>'+esc(t.action)+'</p><p>'+esc(t.scope)+'</p><small>'+esc(t.id)+' · '+esc(t.sourceRevision.slice(0,7))+'</small></section>').join('')+
     (n.staged?'':'<p>'+esc(n.resolution)+'</p>')+n.receipts.map(([label,url])=>offsite(url,label)).join('')+
     '<a class="jump" href="../Hapa-Constellations-Demos.html#film-'+n.id+'">Demo queue ↗</a></div>';""")
    sub('result.map(n=>\x60<article style=', 'result.map(n=>\x60<article data-uid="\x24{esc(n.stable)}" style=')
    sub("result.length+' stars · '+result.filter(x=>x.repo).length+' repository links'",
        "result.length+(result.length===1?' entry':' entries')+' · '+result.filter(x=>x.repo).length+(result.filter(x=>x.repo).length===1?' repository link':' repository links')")
    sub('n.kind===\'Repository\'&&n.visibility===f','n.visibility===f')
    sub('All stars · '+str(sum(not n['staged'] for n in sky['nodes'])), 'All entries · '+str(len(sky['nodes'])))
    sub('<option value="Repository">','<option value="Staged">Staged for owner review</option><option value="Repository">')
    h=re.sub(r'(Public Hapa|Private Hapa|Components & roles) · \d+',lambda m: {'Public Hapa':'Public repository links','Private Hapa':'Private repository links','Components & roles':'Without a repository'}[m[1]],h)
    sub('Search by purpose, name, repository, exchange or ID.', 'Search the original sky and staged records by name, alias, repository or board ID. Staged entries await placement and demo review.')
    sub('class="th directory">','class="th directory" style="overflow-wrap:anywhere">')
    sub('<section class="tourGuides">','<section class="tourGuides"><p><a href="../Hapa-Constellations-Demos.html">Open demo queue ↗</a> · <a href="../exceptions.json">Review unresolved records ↗</a></p>')
    return h

def queue(h,s,rows,films):
    next_n={n["id"]:n for n in s["nodes"]}
    stages=dict(re.findall(r'<article id="film-([^"]+)" data-stage="([^"]+)"',h))
    require(set(stages)==set(films),'mixed demo identities')
    # The owner's screening board advances independently from the delivered HTML.
    labels={'ready':'Queued','in_progress':'In progress','review':'In review','done':'Verified'}
    def update(m):
        i=m[1]
        stage=films[i]['column']
        require((stage=='done')==(stages[i]=='done'),'await owner clip and HTML alignment')
        return m[0].replace('data-stage="'+stages[i]+'"','data-stage="'+stage+'"').replace('<em>'+labels[stages[i]]+'</em>','<em>'+labels[stage]+'</em>')
    h=re.sub(r'<article id="film-([^"]+)".*?</article>',update,h,flags=re.S)
    h=h.replace('Private snapshot','Original HTML snapshot, status refreshed from screening board')
    names={i['id']:i['name'] for i in s['centers']}
    extra=[]
    for r in rows:
        i=r['star']
        uid=escape(r['uid'])
        targets=''.join('<section class="demoTarget"><h4>'+escape(t['title'])+' · '+escape(t['status'])+'</h4><p>'+escape(t['action'])+'</p><p>'+escape(t['scope'])+'</p><small style="overflow-wrap:anywhere">'+escape(t['id'])+' · '+t['sourceRevision'][:7]+'</small></section>' for t in r.get('targets',[]))
        receipt=targets+'<details><summary>Source and identity</summary><p style="overflow-wrap:anywhere">'+escape(next_n[i]['lookup'])+'</p>'+''.join('<a href="'+escape(BASE+'/index.html'+u if u.startswith('#star/') else u)+'">'+escape(a)+' ↗</a> ' for a,u in r['links'])+'</details>'
        if i in films:
            h=h.replace('<article id="film-'+i+'"','<article data-uid="'+uid+'" id="film-'+i+'"',1)
            anchor='href="Hapa-Constellations/index.html#star/'+i+'">'
            require(anchor in h,'demo link changed '+i)
            h=h.replace('<a '+anchor,receipt+'<a '+anchor,1)
            r['demo']=films[i]['column']
        else:
            r['demo']='staged'
            lane=names[r['center']]
            extra.append(f'<article data-uid="{uid}" id="film-{i}" data-stage="staged" data-lane="{lane}" data-source="Review scope" style="overflow-wrap:anywhere"><div class="strip"><small>{lane}</small><em>Staged</em></div><h3>{escape(r["name"])}</h3><h4>{escape(r["kind"])}</h4><p>{escape(r["summary"])}</p><p>{escape(r["next"])}</p>{receipt}<a href="Hapa-Constellations/index.html#star/{i}">Open the card ↗</a></article>')
    h=h.replace('</article></section>\n<p id="empty"','</article>'+''.join(extra)+'</section>\n<p id="empty"')
    h=h.replace('Every status</option>','Every status</option><option value="staged">Staged</option>').replace('Any source</option>','Any source</option><option>Review scope</option>')
    h=h.replace('d.stage!==\'done\'','!["done","staged"].includes(d.stage)')
    h=h.replace('demos verified','original demos verified').replace(' copy quests complete',' copy quests complete</span><span><strong>'+str(len(extra))+'</strong> staged for review')
    h=h.replace('Ordered by capture priority. Each star has an individual quest and a shot to look for.','The original shot list comes first. Staged entries need scope review before recording.')
    require(h.count('<article data-uid=')==len(rows),'lost films')
    return h

def build(c,raw,log):
    o=c['outputs']
    d=o/BASE
    files=[d/'index.html',d/'ecosystem.json',o/(BASE+'-Demos.html'),c['generator']/'screening/board.json',
           c['language']/'data/wikidict/source-catalog.json',c['generator']/'editorial/render.json',
           c['generator']/'screening/list-check.json',c['generator']/'screening/catalog.json']
    frozen=[f.read_bytes() for f in files]
    h=frozen[0].decode()
    s=json.loads(frozen[1])
    demo=frozen[2].decode()
    screen=json.loads(frozen[3])
    films={f['node']:f for f in screen['films']}
    require(screen['id']=='hapa-constellations-editorial' and len(films)==len(screen['films'])==screen['plans']
            and all(f['id']=='film-'+k for k,f in films.items())
            and Counter(f['column'] for f in films.values())==screen['states'],'screening contract changed')
    meta=json.loads(h.split('id="atlas-data" type="application/json">')[1].split('</script>')[0])
    require(meta['sky']==s and set(films)=={n['id'] for n in s['nodes']},'mixed atlas edition')
    log['edition']=dict(at=now(),boundary='full owner files, rechecked before promotion',
        sha256={str(f):digest(data) for f,data in zip(files,frozen)},board=screen['sha256'])
    before=dict(stars=len(s['nodes']),repos=len(set(n['githubId'] for n in s['nodes'] if n.get('repo'))),
                films=len(films),done=sum(f['column']=='done' for f in films.values()),edges=len(s['edges']))
    render,shot=map(json.loads,frozen[5:7])
    log['edition']['ownerChecks']=dict(atlas=render.get('pass') is True and render.get('html')==digest(frozen[0]),
        queue=shot.get('page')==digest(frozen[2]) and shot.get('finished')==before['done']
              and shot.get('matching')==len(films) and shot.get('links') is True and shot.get('mobile') is True,
        board=shot.get('board')==screen['sha256'])
    features=game_sources(c)
    witnesses=set(Path(p) for f in features for p in f['sources'])
    log['games']=dict(at=now(),boundary='private owner reference hashes, no content ingestion',
        sha256={str(p):digest(p.read_bytes()) for p in witnesses})
    require(digest((c['game']/'hapa-novel-to-rpg/outputs/DELIVERY_MAP.json').read_bytes()) in
            (c['mimi']/'atlas/data/bind.mjs').read_text(),'game delivery pin mismatch')
    rows,declared,star=reconcile(raw,s['nodes'],features)
    owners=resolve(rows,raw['records'])
    attach(rows,declared,star,raw,log)
    lang=star['language']
    for r in rows:
        if r.get('staged') and r.get('artifact'):
            for src in r['evidence']:
                p=Path(src)
                if p.is_absolute() and p.is_file():
                    r['links'].append(['Source · '+p.name,p.as_uri()])
        if '1494337005' in r['repos']:
            r['name']='Hapa Puppet Pipeline'
        if r['uid'].startswith('github:') and r['repos'] and raw['repos'][r['repos'][0]]['full_name'].split('/')[-1] in ('wikidict-it','wikidict-zh'):
            r['issues']=[x for x in r['issues'] if not x.startswith('Confirm relationship')]
            r['next']='Keep as a pinned Language source fork, outside runtime counts'
            r['links'].append(['Hapa Language · source catalog','https://github.com/calderwong/hapa-language/blob/main/data/wikidict/source-catalog.json'])
            r['summary']='Source fork in the Language title-alignment catalog. This is a data dependency.'

    require('1305223888' in lang['repos'],'Language identity')
    lang['links'].append(['WikiDict · pinned source catalog',files[4].as_uri()])
    for source in json.loads(frozen[4])['repositories']:
        url=source['url']
        require(url.startswith('https://github.com/'),'unexpected source host')
        lang['links'].append(['WikiDict · '+source['repository_id'],url+'/tree/'+source['commit_oid']])
    for branch,rec in log['languageChecks'].items():
        label='Main' if branch=='main' else 'Separate recovery / integration'
        checks=rec.get('checks')
        state='unknown' if checks is None else ('no check runs reported' if not checks else ', '.join(str(x[1]) for x in checks))
        if rec.get('comparison'): state+=' · '+rec['comparison']
        lang['links'].append([label+' · '+rec['sha'][:10]+' · '+state,'https://github.com/calderwong/hapa-language/tree/'+rec['sha']])
    for r in rows:
        for k in r['repos']:
            repo=raw['repos'][k]['full_name']
            if repo.split('/')[-1] in log['branches']['refs']:
                refs=log['branches']['refs'][repo.split('/')[-1]]
                for b,sha in refs.items():
                    if b.startswith('source/') and not repo.endswith('/hapa-language'):
                        r['links'].append([b+' · '+sha[:9],'https://github.com/'+repo+'/tree/'+sha])
                if not refs:
                    r['issues'].append('Branch readback unavailable')
                    r['next']+=' · Retry branch readback'
    routes(s,declared,star,features)
    adapt(s,rows,raw)
    meta['sky']=s
    index=render_index(h,meta)
    demo=queue(demo,s,rows,films)
    mappings={r['queue']:dict(stable=r['uid'],original=films.get(r['star']),targets=r.get('targets',[])) for r in rows}
    for n in s['nodes']:
        if n['id'] in films and films[n['id']]['column']=='done':
            f=films[n['id']]
            key=f['edition']['key']
            sha=f['edition']['digest']
            if s['clips'][key].get('delivery')=='relative':
                require(digest((d/'Clips'/(sha+'.mp4')).read_bytes())==sha,'linked clip hash mismatch')
            require(f['proof']['status']=='passed' and s['clips'][key]['appId']==n['id'] and key in n.get('clips',[]) and s['clips'][key]['digest']==sha and sha in demo,'completed film without evidence '+n['id'])
    counts=dict(targets=sum(len(r.get('targets',[])) for r in rows),localExceptions=len(owners),owned=log['github']['owned'],private=sum(v['visibility']=='private' for v in raw['repos'].values()),
        forks=sum(v['fork'] for v in raw['repos'].values()),archived=sum(v['archived'] for v in raw['repos'].values()),
        git=Counter(v['kind'] for v in raw['checkouts'].values()),launches=len(raw['launches']),
        serviceObservations=len(raw['instances']),unboundRegistered=sum(not r['repos'] for r in rows if r['kind']=='registered'),
        boardOnly=sum(r['kind']=='board' and not r.get('related') for r in rows),before=before,entries=len(rows),mappedStars=before['stars'],staged=len(rows)-before['stars'],
        registered=len(raw['records']),repos=len(raw['repos']),boards=log['overwatch']['count'],
        projectOnly=sum(r['kind']=='board' and not r.get('related') and raw['boards'][r['boards'][0]]['kind']=='project' for r in rows),
        avatarBoards=sum(b['kind']=='avatar' for b in raw['boards'].values()),
        unresolvedByKind=Counter(r['kind'] for r in rows if r['issues']),
        projects=log['quest']['count'],unknown=sum(bool(r['issues']) for r in rows),kinds=Counter(r['kind'] for r in rows),
        demo=Counter(r['demo'] for r in rows),edges=len(s['edges']))
    reviewed={}
    if 'identityReview' in c:
        rules=c['identityReview'].read_bytes()
        report=plan(dict(rows=rows,**raw),json.loads(rules))
        report['reviewSHA256']=digest(rules)
        selected=promote(report,report['capabilityUIDs'])
        counts['identity']=report['counts']
        require(selected['capabilityNodes']==counts['identity']['capabilityNodes'],'invalid placement count')
        reviewed['identity.json']=serialize(report)
    md=['# Hapa star directory','','[Private candidate](index.html#index) · [Demo queue](../Hapa-Constellations-Demos.html)','','Staged records await owner review. The sky retains its original placements.']
    for center in s['centers']:
        md.extend(['','## '+center['name']+' · '+center['chakra'],''])
        for r in rows:
            if r['center']==center['id']:
                md.append('- ['+escape(r['name'])+'](index.html#star/'+r['star']+') · '+r['kind']+' · '+r['uid']+' · '+r['next'])
    require(len(s['centers'])==7 and len(mappings)==len(rows),'projection cardinality')
    require(all(f.read_bytes()==data for f,data in zip(files,frozen)),'owner files advanced during projection')
    out={**reviewed,BASE+'/index.html':index, BASE+'-Demos.html':demo, BASE+'/ecosystem.json':serialize(s),
        BASE+'/Directory.md':'\n'.join(md), 'crosswalk.json':serialize(dict(counts=counts,inputs=log,rows=rows,**raw)),
        'owners.json':serialize(owners),'queue.json':serialize(mappings),'exceptions.json':serialize([r for r in rows if r['issues']])}
    links={BASE+'/'+x.name:x for x in d.iterdir() if BASE+'/'+x.name not in out and x.name in ('Clips','Flows','Flowcraft','System.flowcraft.html','README.md','interfaces.json','handoffs.json','THIRD_PARTY_NOTICES.txt','West-pier-fiction.json')}
    links[BASE+'-Quests.html']=o/(BASE+'-Quests.html')
    return {k:v.encode() for k,v in out.items()},links,counts
