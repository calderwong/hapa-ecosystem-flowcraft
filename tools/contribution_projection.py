"""Join the reviewed résumé edition to the measured Second Brain and the node map.

Everything is local. This command stages text in a private directory outside
Git. The six public-facing JSON records require review before adoption. The
companion map and native joins stay separate. No personal messages, source
paths, actor IDs or thread identifiers are emitted to either reader.
"""
import argparse
from collections import Counter
import datetime as dt
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

SCHEMA='hapa.founder-contributions/v1'
PORT='github-portfolio.json'
APPS='hapa-app-turn-skill-layer.json'
SKILLS='hapa-skill-codex.json'
KB='knowledge-dashboard.json'
SUMMARY='hapa-productivity-metrics.json'
TOTAL='contributions.json'
REPO='https://github.com/calderwong/'
PROGRAMS={
 'harness':('hapa-harness','Hapa Harness','Avatar execution',['agent-platform','devtools']),
 'dreamer':('hapa-dreamer','Hapa Dreamer','Memory review',['agent-platform','evals']),
 'writers-room':('hapa-writers-room','Hapa Writers’ Room','Writing studio',['agent-platform','devtools'])}
BETTER_NAMES={
 'hapa':'Hapa Node Space','cardappprototype':'CardAppPrototype','second-brain':'Second Brain · earlier interface',
 'second-brain-node':'Hapa Second Brain','proto0.00.00.7-visualizer':'Hapa Proto Visualizer',
 'prototype-demos':'Prototype Gallery','node-atlas':'Hapa Node Atlas','dev-proto':'Hapa Dev Proto',
 'wutw-public-hapa-proto':'Worlds Upon the Wind · Hapa fork','verseus-prototype':'Hapa Versus',
 'living-resume':'Hapa Living Résumé','overwatch':'Overwatch · operations','mtplx':'MTPLX'}
# Editorial explanations for public records which are not independent stars.
DESCRIPTIONS={
 'awesome':'A public directory that groups Hapa projects by purpose and points to their source.',
 'prototype-demos':'Open the original front ends of five apps and explore them with example data in a browser.',
 'overwatch':'An operations guide, task inbox and index of instructions for coordinating Hapa projects.',
 'worldbuilding-wiki':'Interlinked Markdown pages that define characters, places, rules and their sources.',
 'subscriber-app':'An early sketch of what a subscriber would see. It has no account service behind it.',
 'second-brain':'An earlier local interface for the same memory system. The current Second Brain node holds the active implementation.',
 'llada-node':'An experiment with generating text locally on a Mac using LLaDA and MLX.',
 'mtplx':'Experiments on Apple Silicon with predicting several next tokens at a time to speed up text generation.',
 'lito':'An experiment in connecting a 3D asset to the picture used to produce it.',
 'spec-scaffold':'A starter layout for keeping a technical specification, its protocol and its tests together.',
 'overcard':'Shared rules for representing a hand, a deck and the placement of Cards across different games.',
 'proto0.00.00.7-visualizer':'An early visualization prototype kept so later versions can be compared with the original experiment.',
 'scratchpad':'A collection of small experiments kept separately from the apps they might inform.',
 'wutw-public-hapa-proto':'An exploratory Hapa fork of the CC0 game Worlds Upon the Wind. Its source identifies the upstream project.'}


def require(cond,label):
    if not cond:
        raise ValueError(label)


def read(path):
    return json.loads(path.read_bytes())


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def write(path,data):
    b=(json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode()
    require(not re.search(rb'(/Users/|/Volumes/|/home/|file://|https?://(?:localhost|127\.0\.0\.1)|Sentinel_|-----BEGIN |chatgpt\.com/c/)',b),'private locator')
    require(len(b)<1500000,'unexpected record size')
    f=path.with_suffix('.stage')
    require(not f.is_symlink(),'unsafe target')
    f.write_bytes(b)
    f.chmod(0o600)
    f.replace(path)


def keyed(rows,k):
    values={str(row[k]):row for row in rows}
    require(len(values)==len(rows) and not {'None',''}&values.keys(),'ambiguous key '+k)
    return values


def subset(o,*fields):
    return {f:o[f] for f in fields}


def crosswalk(sky,public,account):
    repos=keyed(account['repositories'],'databaseId')
    by_slug=keyed([dict(x,canonical=x['name'].casefold()) for x in repos.values()],'canonical')
    all_items=sky['nodes']+sky['annotations']+sky['inventory']
    keyed(all_items,'id')
    grouped={}
    for v in all_items:
        if v.get('githubId'):
            grouped.setdefault(str(v['githubId']),[]).append(v)
    result={}
    for entry in public['nodes']:
        repo=entry['repo']
        require(repo.startswith('calderwong/') and len(repo.split('/'))==2,'owner')
        rec=by_slug[repo.split('/')[1].casefold()]
        rid=str(rec['databaseId'])
        require(rec['visibility']=='PUBLIC' and entry['url']=='https://github.com/'+repo,'unverified public source')
        exact=[n for n in grouped.get(rid,[]) if n.get('repo','').casefold()==repo.casefold()]
        require(len(exact)==1,'review repository binding for '+repo)
        star=exact[0]
        require(star['id'] not in result and star['visibility']=='public','repeated or private binding')
        result[star['id']]=(entry,rec,star)
    require(len(result)==public['publicationStatus']['publishedRepos'],'public denominator')
    return result


def role_name(layer):
    return {'capability':'Node','reference':'Reference','alias':'Related edition',
            'role':'Shared resource','hold':'Experiment'}[layer]


def skill_set(report,day):
    skills=report['skills']
    pats=report['patterns']
    require(len(pats)==skills['clusters']==len(set(p['label'] for p in pats.values())),'skill labels')
    import_rows=[]
    for p in sorted(pats.values(),key=lambda i:(-i['personal'],-i['turns'],i['label'])):
        row=subset(p,'label','family','action','turns','cards','examples','repeatedAsks','firstSeen','lastUpdated',
                   'personal','personalThreads','firstPersonal','lastPersonal')
        require(row['personal']<=row['turns'] and row['personalThreads']<=row['personal'],'skill overcount')
        verb,topic=row['label'].split(': ',1)
        require(verb.lower()==row['action'] and len(topic)<100,'review new skill')
        row.update(refreshedAt=day,topic=topic,description=f"{verb} work involving {topic}.",
                   evidenceStory=f"{row['personal']:,} personal exchanges across {row['personalThreads']:,} conversations. The wider archive links {row['turns']:,} turns.",
                   evidenceClass='Second Brain turn pattern')
        import_rows.append(row)
    require(sum(x['examples'] for x in import_rows)==skills['examples'],'skill reconciliation')
    return dict(name='Hapa Skill Codex',version='3.0.0',updated=day,
                source='Second Brain turn-skill clusters joined to their examples and primary conversation records.',
                boundary='This edition contains aggregate associations. Multiple patterns can link to the same exchange.',
                interpretation='A pattern pairs an action with a subject. The personal column counts Calder’s exchanges. The archive column also includes supporting activity.',
                skillCount=len(import_rows),families=dict(Counter(p['family'].replace(' ','_') for p in pats.values())),
                skills=import_rows)


def clean_mentions(report,key):
    rec=report['mentions'][key]
    t=rec['counts']
    require(t['person']+t['reply']==t['direct'] and t['direct']+t['context']==t['linked'],'overlap')
    require(sum(rec['byMonth'].values())==t['person'],'monthly coverage')
    return dict(requests=t['person'],replyOnly=t['reply'],titleOnly=t['context'],threads=t['personalThreads'],
                firstRequest=rec['first'].get('person'),lastRequest=rec['last'].get('person'),
                firstReplyOnly=rec['first'].get('reply'),months=rec['byMonth'],patterns=rec['clusters'],
                leading=[dict(label=report['patterns'][k]['label'],turns=n) for k,n in rec['leading']])


def link_projects(published,report,portfolio,story_links,releases,day,registry,blob):
    updated=[]
    metadata={}
    old=keyed([dict(x,slug=urlsplit(x['source']).path.rstrip('/').split('/')[-1].casefold())
               for x in portfolio['projects']],'slug')
    for key,(node,account,star) in published.items():
        rid=str(account['databaseId'])
        target=account['defaultBranchRef']
        ref=target['target']
        under=releases[rid]
        require(re.fullmatch('[0-9a-f]{40}',ref['oid']) and ref['oid']==under['head'],'stale version for '+key)
        source=node['url']
        before=old.pop(account['name'].casefold(),None)
        if before:
            row=subset(before,'id','name','type','stage','source','demo','lenses')
        else:
            slug,name,kind,lenses=PROGRAMS[key]
            row=dict(id=slug,name=name,type=kind,lenses=lenses,stage='Public source',source=source,demo=source)
        if key in BETTER_NAMES:
            row['name']=BETTER_NAMES[key]
        elif row['name'].lower().startswith('hapa-'):
            row['name']='Hapa '+star['name'].removeprefix('Hapa ')
        require(star['layer']=='capability' or key in DESCRIPTIONS,'missing description')
        row.update(source=source,repoId=account['databaseId'],family=node['family'],
                   classification=role_name(star['layer']),desc=DESCRIPTIONS.get(key) or star['summary'],
                   repositoryCreated=account['createdAt'][:10],branch=target['name'],sourceDate=ref['committedDate'][:10],
                   sourceCommit=ref['oid'],proof=source+'/commit/'+ref['oid'],chapters=story_links.get(key,[]),
                   releases=[dict(url=t['url'],at=t['publishedAt'][:10],tag=t['tagName'],
                                  prerelease=t['isPrerelease'],commit=(t['tagCommit'] or {}).get('oid'))
                             for t in under['releases'] if not t['isDraft']])
        for link in (row['source'],row['demo'],row['proof']):
            require(not link or urlsplit(link).hostname in ('github.com','calderwong.github.io'),'check link')
        updated.append(row)
        metadata[key]=row
    require(not old,'unaccounted historical projects')
    keyed(updated,'id')
    port=dict(title='Hapa public projects and their source history',asOf=day,
              boundary='One entry per public project. The dates mark repository creation and the observed source revision. Each release has its own date. An earlier conversation or local build may predate the repository.',
              registry=dict(asOf=registry['auditedAt'],count=len(updated),blob=blob,
                            url=REPO+'hapa-awesome/blob/main/data/nodes.json'),projects=updated)
    return port,metadata


def historical_links(guide,arch,published,old):
    orders=keyed(arch['entries'],'order')
    steps=guide['steps']
    links={}
    labels={}
    for s in orders.values():
        step=steps[s['name']]
        stars=step['stars']
        apps=step.get('apps',[s['name']] if s['name'] in {a['app'] for a in old['entries']} else [])
        for n,k in enumerate(stars):
            links.setdefault(k,set()).add(s['order'])
            if len(apps)==len(stars):
                labels[k]=apps[n]
        for rec in s.get('sourceLinks',[]):
            for k,(repo,_,_) in published.items():
                if rec['url'].casefold().startswith(repo['url'].casefold()+'/'):
                    links.setdefault(k,set()).add(s['order'])
    return {k:sorted(v) for k,v in links.items()},labels


def apps_layer(projects,old,cues,report,day):
    prior={k:v for k,v in cues.items()}
    require(set(prior.values()).issubset({a['app'] for a in old['entries']}),'verify prior application links')
    records=[]
    for k in list(prior)+[k for k in projects if k not in prior]:
        p=projects.get(k)
        m=clean_mentions(report,k)
        prior_name=prior.get(k)
        label=prior_name or p['name']
        aliases=[label]
        if p and label!=p['name']:
            aliases.append(p['name'])
        row=dict(app=label,aliases=aliases,repoId=p['repoId'] if p else None,
                 directMentionTurns=m['requests']+m['replyOnly'],
                 reconciledAssociationTurns=m['requests']+m['replyOnly']+m['titleOnly'],
                 minedSkills=[x['label'] for x in m['leading']],
                 sourceCoverage='Requests' if m['requests'] else 'Replies' if m['replyOnly'] else
                    'Conversation titles' if m['titleOnly'] else 'Project records',**m)
        records.append(row)
    keyed(records,'app')
    return dict(name='Hapa applications, turns and work patterns',updated=day,version='3.0.0',
                source='Second Brain archive, matched within the primary exchange set.',
                scope='All public projects plus the separately documented historical projects in the build stories.',
                interpretation='A name can occur in more than one project. A repository can have source evidence without a name match. No count assigns authorship of a build.',
                method={'requests':'Distinct personal inputs matching a reviewed name or phrase.',
                    'replyOnly':'Exchange where only the reply used that name.',
                    'titleOnly':'Related title when neither message matched.',
                    'directMentionTurns':'Requests plus reply-only matches.',
                    'reconciledAssociationTurns':'Union of all three groups within this project.',
                    'minedSkills':'Leading patterns linked to requests that mention the project, by distinct turn count.'},
                entries=records)


def package(sky,report,baseline,public,metadata,archive,acts,anchors,day,miner,source_at):
    p=report['conversations']
    s=report['skills']
    a=report['archive']['totals']
    t=p['totals']
    raw=report['patterns'].values()
    catalog=acts['results']['search']['checks']['card_index']['counts']
    require(acts['source']==report['pin'] and set(acts['results'])=={
        'search','skills','routing','lineage','timeline','measures'},'refresh unfinished')
    require(s['exampleTurns']==s['turnResultLinks']==a['exchanges']==a['turnCards'],'card coverage')
    require(s['personalTurnCards']==s['personalExampleTurns']==t['exchanges'],'personal coverage')
    require(t['exchanges']==sum(x['exchanges'] for x in report['cells']),'calendar drift')
    require(set(baseline['byStar'])==set(keyed(sky['nodes'],'id')),'map drift')
    require(s['cardTypes']['hapa_card']==catalog['files']+catalog['older_paths_retained'],'card ledger drift')
    require(sum(1 for x in raw if x['personal']>0)==s['personalClusters'],'skill denominator')
    require(t['exchanges']==a['exchanges']-a['otherPairs'],'actor drift')
    roles=Counter(v['role'] for v in baseline['byStar'].values())
    require(sum(roles.values())==sky['coverage']['verifiedUniqueNodesShown'],'node coverage')
    require(sum(x['classification']=='Node' for x in metadata.values())==roles['public'],'node visibility')
    episodes=[]
    for x in anchors:
        require(x['evidence'] and x['id'] in metadata and len(x['date'])==10,'unverified story')
        episodes.append(dict(**subset(x,'date','title','detail'),repoId=metadata[x['id']]['repoId']))
    baseline_count=len(baseline['byStar'])
    learned=report['learning']['totals']
    sketches=baseline['lexicon']
    return dict(schema=SCHEMA,asOf=day,measuredUtc=report['asOf'],name='Calder Wong',humanContributors=1,
        scope='Calder’s founding record, before a second human contributor. Includes earlier conversations across subjects. Human count comes from Calder.',
        conversations=p,calendar=report['cells'],archive=a,
        withinHapa=dict(method='One exchange per match, in order of precedence. Requests contain the word Hapa or a reviewed name for a mapped node. A name is a text match, not a count of work hours. General research and unnamed projects can fall outside the match.',
            requests=sketches['identifiedText'],replyOnly=sketches['repliesOnly'],titleOnly=sketches['titlesOnly'],other=sketches['other'],
            wordHapa=sketches['wordHapa']['totals'],nodeName=sketches['namedMapNodes']['totals']),
        cards=dict(turnCards=a['turnCards'],personalTurnCards=s['personalTurnCards'],wikiCards=catalog['files'],
                   retainedPaths=catalog['older_paths_retained'],indexed=s['indexedCards'],
                   skillCards=s['cardTypes']['hapa_skill_card'],protocolCards=s['cardTypes']['hapa_protocol_card'],
                   wisdomSelection=s['wisdom']),
        skills=dict(archive=s['clusters'],repeatedAcrossArchive=s['clustersWithRepeat'],personal=s['personalClusters'],
                    repeatPersonal=sum(x['personal']>=2 for x in raw),crossConversation=sum(x['personalThreads']>=2 for x in raw),
                    examples=s['examples'],personalExamples=sum(x['personal'] for x in raw),
                    masterSkills=s['namedSkills'],nodeSkills=s['nodeSkills'],nodeSkillModes=s['nodeSkillModes'],
                    skillLinks=s['turnLearningLinks'],bridges=s['capabilityBridges']),
        ecosystem=dict(nodes=baseline_count,roles=len(sky['annotations']),otherRecords=len(sky['inventory']),
                       registrations=s['registrations'],registeredNodes=baseline['registeredLayer']['capability'],
                       registeredByType=baseline['registeredLayer'],indexRecords=s['nodeRecords'],indexTypes=s['nodeTypes'],
                       publicProjects=len(public),mappedPublicNodes=roles['public'],chapters=len(archive['entries']),
                       withChapters=sum(bool(p['chapters']) for p in metadata.values()),
                       nodeNames=baseline['cohorts']['map']['categories'],projectNames=baseline['cohorts']['repos']['categories']),
        learning=report['learning'],decisionTrail=episodes,
        sources=dict(secondBrain=REPO+'hapa-second-brain-node/tree/'+miner,
                     publicRegistry=REPO+'hapa-awesome/blob/main/data/nodes.json',
                     publicDirectoryAsOf=sky['asOf'],repoCheckUtc=source_at,methods='./docs/COUNTS.md',
                     details=['./hapa-app-turn-skill-layer.json','./github-portfolio.json','./hapa-architecture-timeline.json',
                              './knowledge-dashboard.json','./hapa-skill-codex.json']),
        definitions={
            'exchange':'One recorded input on Calder’s side paired with visible AI text. Several replies to the same input count once. Supplied text can include pasted work or a selected suggestion.',
            'dates':'UTC, using the original message time where available. NotebookLM, Windsurf, browser captures and other records with only conversation dates stay undated.',
            'words':'Words in supplied text and visible replies, including code. Receiving text does not show how much was read. The extra inputs without replies are counted separately.',
            'skill':'An action and a subject grouped by the Second Brain miner. A pattern can describe several turns. A turn can illustrate multiple patterns.',
            'node':'One distinct capability with app or source evidence, including local services. Shared concepts, avatars, boards and aliases have their own records.',
            'card':'One Turn Card represents a stored exchange. The wiki library, protocol records and selected wisdom summaries have their own scopes. Keep their counts separate.',
            'learning':f"Recorded watch, reading and listening activity covers {learned['uniqueItems']:,} distinct items. Transcript words measure text available for watched titles. Modeled words include some of the same material."})


def metrics_projection(data,report):
    a=data['archive']
    s=report['skills']
    t=data['conversations']['totals']
    return dict(name='Hapa activity measures',version='3.0.0',readAt=data['asOf'],source='./contributions.json',
         metrics=dict(pairedHapaTurns=a['exchanges'],threads=a['threadsWithTurns'],turnCards=a['turnCards'],
             turnSkillClusters=s['clusters'],turnSkillExamples=s['examples'],hapaNodes=data['ecosystem']['nodes'],nodeIndexRecords=s['nodeRecords'],
             nodeSkills=s['nodeSkills'],capabilityBridges=s['capabilityBridges'],turnResultLinks=s['turnResultLinks'],
             promptCharacters=a['promptCharacters'],responseCharacters=a['responseCharacters'],
             promptWords=a['promptWords'],responseWords=a['responseWords'],personalExchanges=t['exchanges'],
             personalSentWords=t['sentWords'],personalReplyWords=t['replyWords'],verifiedMapNodes=data['ecosystem']['nodes']),
         interpretation=['Archive totals include supporting activity. Personal counts follow source placement and speaker evidence.',
                         'hapaNodes and verifiedMapNodes count distinct capabilities. nodeIndexRecords includes proposed and related work.',
                         'Result links in this run connect turns to their cards. A build requires separate evidence.'],
         sourceBoundary='Aggregate counts from Second Brain, with no original messages or local locations.')


def build(a):
    require(a.batch.exists() and a.batch.stat().st_mode & 0o077==0 and not a.batch.is_symlink(),
            'use the private run folder')
    require(not any((p/'.git').exists() for p in [a.batch,*a.batch.parents]),'run folder outside Git')
    dst=a.batch/'projection'
    dst.mkdir(mode=0o700,exist_ok=True)
    require(dst.resolve()==dst and dst.stat().st_mode&0o077==0,'private output only')
    sky=read(a.map/'ecosystem.json')
    report=read(a.batch/'refreshed.private.json')
    baseline=read(a.batch/'baseline.private.json')
    public=read(a.batch/'registered-public.json')
    directory=read(a.batch/'github.private.json')
    releases=read(a.batch/'releases.private.json')
    derived=read(a.batch/'derived.receipt.json')
    anchors=read(a.batch/'anchors.private.json')
    require(baseline['measured']==report['asOf'],'outdated joins')
    require(re.fullmatch('[0-9a-f]{40}',a.miner),'use pinned reader')
    require(dt.date.fromisoformat(a.date).isoformat()==a.date,'invalid local cutoff')
    prior=lambda name:read(a.resume/name)
    published=crosswalk(sky,public,directory)
    arch=prior('hapa-architecture-timeline.json')
    old=prior(APPS)
    stories,labels=historical_links(read(Path(__file__).parent/'journeys'/'origins.json'),arch,published,old)
    port,metadata=link_projects(published,report,prior(PORT),stories,releases,a.date,public,
                              sky['sources']['publicDirectoryBlob'])
    apps=apps_layer(metadata,old,labels,report,a.date)
    data=package(sky,report,baseline,published,metadata,arch,derived,anchors,a.date,a.miner,directory['at'])
    sk=skill_set(report,a.date)
    kb=prior(KB)
    catalog=kb.get('catalogEdition') or subset(kb,'generatedAt','totals','media','topics','wordCountMethod','skillLinkMethod')
    measured=report['learning']
    totals=measured['totals']
    kb=dict(name='Second Brain learning record',title='Second Brain learning record',version='3.0.0',
            generatedAt=report['asOf'],boundary='Counts of registered watches, reads and listens. The original public catalog remains searchable as a separate edition.',
            wordCountMethod='Each linked YouTube transcript counted once per watched title. Modeled volumes mix transcript, time and text estimates. Topics overlap.',
            skillLinkMethod='The skill and topic share a watched, read or listened item in the index.',
            totals=dict(items=totals['uniqueItems'],**totals),channels=measured['channels'],
            topics=sorted(report['topics'],key=lambda x:-x['items']),catalogEdition=catalog)
    doc={TOTAL:data,SKILLS:sk,APPS:apps,PORT:port,KB:kb,SUMMARY:metrics_projection(data,report)}
    for name,payload in doc.items():
        write(dst/name,payload)
    require(all(i['id'] in baseline['byStar'] for i in sky['nodes']),'unreviewed capability')
    links={}
    for n in sky['nodes']:
        k=n['id']
        entry=baseline['byStar'][k]
        require(str(entry.get('repository') or '')==str(n.get('githubId') or ''),'stale repo binding')
        if entry['role']=='public':
            require(metadata[k]['repoId']==int(n['githubId']),'public role drift')
        links[k]=dict(**subset(entry,'registered','repository','role'),
                      **{f:entry.get(f) for f in ('revision','lastChange','repoCreated')},
                      **clean_mentions(report,k),chapters=stories.get(k,[]))
    write(dst/'contribution-links.json',dict(schema='hapa.contribution-map/v1',date=a.date,publicSource=TOTAL,
        measuredUtc=report['asOf'],editionSHA256=digest((dst/TOTAL).read_bytes()),byStar=links))
    print(json.dumps(dict(measured=report['asOf'],projects=len(metadata),nodes=len(links),patterns=sk['skillCount'],
          traces=len(apps['entries']),chapters=data['ecosystem']['withChapters'],
          trail=len(data['decisionTrail']),inputs=data['conversations']['totals']['exchanges'])))


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    for name in ('batch','map','resume'):
        ap.add_argument('--'+name,type=Path,required=True)
    ap.add_argument('--date',required=True)
    ap.add_argument('--miner',required=True)
    build(ap.parse_args())
