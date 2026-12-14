"""Fold reviewed project identities into a frozen Second Brain measurement.

The account, local works and map are separate inventories. Public registry
membership determines release coverage, never which projects a reader can find.
No implicit admission by slug, checkout name or newly observed visibility.
"""
from collections import Counter
from pathlib import Path
import hashlib
import json
import re


def insist(ok, why):
    if not ok:
        raise ValueError(why)


def catalog():
    return json.loads(Path(__file__).with_name('project-scope.json').read_bytes())['items']


def matchers(rows, report):
    # A primary name match takes precedence. Additional titles need their own
    # reviewed phrases and must use the exact same population of exchanges.
    result=[]
    for r in rows:
        if r['match'] in report['mentions']:
            continue
        insist(r.get('terms') and all(isinstance(x,str) and x.strip() for x in r['terms']),
               'missing project terms for '+r['id'])
        result.append(dict(key=r['match'],phrases=r['terms']))
    return result


def matcher_digest(names):
    return hashlib.sha256(json.dumps(names, sort_keys=True, ensure_ascii=False,
                                   separators=(',',':')).encode()).hexdigest()


def supplement(report, primary, module, connection, accepted, examples):
    names=matchers(catalog(),report)
    module.Names(primary+names)  # reject collisions before reading the owner archive
    groups=module.appearances(connection,accepted,names) if names else {}
    mentions=module.appearance_digest(accepted,groups,examples) if names else {}
    return dict(source=report['pin'],asOf=report['asOf'],matcherSHA256=matcher_digest(names),
                mentions=json.loads(json.dumps(mentions)))


def measured_projects(rows, report, extra):
    names=matchers(rows,report)
    insist(extra['source']==report['pin'] and extra['asOf']==report['asOf'],'stale project measurements')
    insist(extra.get('matcherSHA256')==matcher_digest(names) and
           {n['key'] for n in names}==extra['mentions'].keys(),'refresh additional project measurements')
    return dict(report,mentions={**extra['mentions'],**report['mentions']})


def prepare(rows, sky, account, registered):
    source=sky['nodes'] + sky['annotations'] + sky['inventory']
    by={n['id']:n for n in source}
    insist(len(source)==len(by),'ambiguous map identity')
    for k in ('id','match'):
        insist(len({r[k] for r in rows})==len(rows),'duplicate project '+k)
    repos = {x['databaseId']:x for x in account['repositories']}
    mapped = {x['repoId'] for x in rows if x['repoId'] is not None}
    insist(account['owner']=='calderwong' and len(repos)==len(account['repositories'])
           and len(mapped)==sum(x['repoId'] is not None for x in rows)
           and mapped==repos.keys(),'review account additions, transfers or duplicate IDs')
    insist(set(registered)<={x['match'] for x in rows},'review new registry entries')
    projects={p['mapId'] for p in rows if p['mapId'] and p['scope'] in ('hapa','other')}
    for r in rows:
        sid = r['mapId']
        insist(re.fullmatch('[a-z0-9][a-z0-9.-]*',r['id']), 'unsafe project key')
        insist(r['scope'] in ('hapa','other','upstream','reservation'),'unknown directory class')
        insist(not sid or sid in by and r['match']==sid,'unreviewed map link')
        n = by.get(sid,{})
        insist(n.get('category')!='board' or n.get('layer')!='child','personal record is not a project')
        insist((n.get('layer')=='capability')==(r['classification']=='Node'),'wrong project type')
        if r.get('related'):
            insist(r['related']!=sid and r['related'] in projects,'dangling companion')
        if r['repoId'] is None:
            insist(not n.get('githubId') and r['basis'] and r['scope']=='hapa' and not r['id'].isdecimal(),'local project acquired a repo')
            continue
        insist(type(r['repoId']) is int and r['repoId']>0,'invalid numeric repository ID')
        g = repos[r['repoId']]
        insist(n.get('githubId')==str(r['repoId']) and n.get('repo','').casefold()==
               ('calderwong/'+g['name']).casefold(),'review changed repository binding')
        insist(g['visibility'] in ('PUBLIC','PRIVATE') and g['visibility'].lower()==n['visibility'],
               'review changed visibility')
        insist(bool(g['defaultBranchRef'])!=(r['scope']=='reservation'),'source availability changed')
        if r['scope']=='upstream':
            insist(g['isFork'] and g['visibility']=='PUBLIC','recheck upstream source')
        if r['scope']=='reservation':
            continue
        insist(re.fullmatch('[0-9a-f]{40}',g['defaultBranchRef']['target']['oid']),'missing source pin')
        if r['match'] in registered:
            insist(registered[r['match']][1]['databaseId']==r['repoId'],'incorrect registry identity')
    insist({n['id'] for n in sky['nodes']}=={r['mapId'] for r in rows if r['classification']=='Node'},
           'missing capability')
    return by,repos


def entry(card, by, repos, pinned, chapters):
    sid=card['mapId']
    owner=by.get(sid,{})
    rid=card['repoId']
    g=repos.get(rid)
    public=g and g['visibility']=='PUBLIC'
    access='local' if not g else 'public' if public else 'private'
    if pinned:
        insist(pinned['id']==card['id'] and rid==pinned['repoId'] and public,'registry project drift')
        row=dict(pinned)
    else:
        ref=g['defaultBranchRef'] if g else None
        url='https://github.com/calderwong/'+g['name'] if public else None
        commit=ref['target']['oid'] if public else None
        stage={'private':'Source pending' if card['scope']=='hapa' else 'Source not posted',
               'local':'Local project','public':'Public source'}[access]
        row=dict(id=card['id'],name=card['name'],type=card['classification'],stage=stage,
                 source=url,demo=None,lenses=[],repoId=rid,family=owner.get('group',card['area'].lower()),
                 classification=card['classification'],desc=card['desc'],
                 repositoryCreated=g['createdAt'][:10] if g else None,
                 branch=ref['name'] if public else None,sourceDate=ref['target']['committedDate'][:10] if ref else None,
                 sourceCommit=commit,proof=url+'/commit/'+commit if url else None,
                 chapters=sorted(set(chapters+card.get('chapters',[]))),releases=[])
    row.update(projectKey=str(rid or card['id']),area=card['area'],scope=card['scope'],access=access,
               registryEntry=bool(pinned),basis=card.get('basis') or
               ('Public source revision' if public else 'Project record and repository dates'),
               releaseReview='checked' if pinned else 'unassessed')
    return row


def extend(sky, directory, published, port, metadata, apps, data, report, extra, stories, prior, clean):
    rows=catalog()
    by,repos=prepare(rows,sky,directory,published)
    measured=measured_projects(rows,report,extra)
    existing={x['id']:x for x in prior['projects']}
    seen={k:i for i,k in enumerate(existing)}
    projects=[]
    references=[]
    traces=[]
    oldapps={r['repoId']:r for r in apps['entries'] if r['repoId']}
    oldstories={r['app']:r for r in apps['entries'] if not r['repoId']}
    editions={r['mapId']:str(r['repoId'] or r['id']) for r in rows if r['mapId']}
    for card in rows:
        k=card['match']
        p=entry(card,by,repos,metadata.get(k),stories.get(k,[]))
        if card['scope'] in ('upstream','reservation'):
            references.append({f:p[f] for f in ('id','name','scope','desc','source','proof','sourceDate','access')})
            continue
        previous=existing.get(p['id'])
        if previous:
            insist(previous.get('repoId')==p['repoId'],'review reassigned identity')
        if card.get('related'):
            p['relatedKey']=editions[card['related']]
        m=clean(measured,k)
        old=oldapps.get(p['repoId']) or oldstories.pop(p['name'],None)
        if old:
            insist(all(m[key]==old[key] for key in m),'story activity mismatch')
        label=old['app'] if old else p['name']
        aliases=[label,p['name'],*card.get('also',[])]
        if card.get('alias'):
            aliases.append(card['alias'])
        if card.get('mapId') and by[card['mapId']]['layer']=='capability':
            aliases.append(by[card['mapId']]['name'])
        trace=dict(app=label,aliases=list(dict.fromkeys(aliases)),repoId=p['repoId'],projectKey=p['projectKey'],
                   directMentionTurns=m['requests']+m['replyOnly'],
                   reconciledAssociationTurns=m['requests']+m['replyOnly']+m['titleOnly'],
                   minedSkills=[x['label'] for x in m['leading']],
                   sourceCoverage='Requests' if m['requests'] else 'Replies' if m['replyOnly'] else
                       'Conversation titles' if m['titleOnly'] else 'Project records',**m)
        trace['lastReplyOnly']=measured['mentions'][k]['last'].get('reply')
        projects.append(p)
        traces.append(trace)
    insist(not oldstories,'unresolved historical entry')
    insist(existing.keys()<={r['id'] for r in projects},'review removed project')
    projects.sort(key=lambda r:seen.get(r['id'],len(seen)))
    prior_labels={r['app']:idx for idx,r in enumerate(apps['entries'])}
    traces.sort(key=lambda r:prior_labels.get(r['app'],len(prior_labels)))
    for values,field in [(traces,'app'),(traces,'projectKey'),(projects,'projectKey'),(projects,'name')]:
        insist(len({x[field].casefold() for x in values})==len(values),'duplicate '+field)
    cols=Counter(x['access'] for x in projects)
    counts=Counter(x['scope'] for x in projects)
    port.update(title='Project directory and source history',schema='hapa.project-directory/v2',
        boundary='One entry per reviewed project or distinct edition. A project can be a local tool, a shared workflow or a design in progress. Public source links appear only where available. Upstream references and empty repositories are listed separately.',
        projects=projects,supportingSources=references,
        coverage=dict(accountRepositories=len(repos),sourceOnlyRecords=len(references),
            mappedNodes=sum(r['classification']=='Node' for r in projects),projects=len(projects),
            byAccess=dict(cols),byScope=dict(counts)))
    apps.update(entries=traces,version='4.0.0',scope='One match record per project, including local work. Earlier story labels remain searchable as aliases.')
    z=data['ecosystem']
    z.update(knownProjects=len(projects),hapaProjects=counts['hapa'],otherProjects=counts['other'],
             publicProjects=cols['public'],privateProjects=cols['private'],localProjects=cols['local'],
             publicRegistryProjects=len(published),withChapters=sum(bool(p['chapters']) for p in projects),
             projectNames=dict(asked=sum(x['requests']>0 for x in traces),
                    replyOnly=sum(not x['requests'] and x['replyOnly']>0 for x in traces),
                    noText=sum(not x['requests'] and not x['replyOnly'] for x in traces)))
    data['definitions']['project']='A documented undertaking or edition. Several projects can share an app. Project names can appear in the same exchange. Count nodes separately.'
    insist(cols['public']+cols['private']+len(references)==len(repos),'account coverage')
    return port,apps,data
