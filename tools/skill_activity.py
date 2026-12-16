"""Admit one complete count edition. Arbitrary strings, IDs and excerpts are out of scope."""
from datetime import date
import json
from pathlib import Path
import re

ROOT=Path(__file__).resolve().parents[1]
NAME='Skill-Activity.json'
AGGREGATE='hapa.skill-activity/2'
MEASURE=set(('placements textInputs nontext inputWords textReplyWords visibleReplyWords textPairs '
             'referencePairs dated withReadings withFullReading overlappingPasses intervals '
             'replyParts finalParts commentaryParts conversations textConversations pairedConversations hasCard').split())
METRIC=set('inputs conversations paired undated first last'.split())
DEPTH=set('readings cards complete'.split())
TAG=set('roles bothReads'.split())
BUCKET=set('inputs conversations paired inputWords replyWords'.split())
SUBTYPES=set('kinds areas months also unspecified'.split())
ROLE=set('qdr')
HARNESSES=set('chatgpt codex pi notebooklm grok hermes bionic windsurf'.split())
LINKS=set('interpretedInputs focalInputs attachedNotes chaptersSaved chaptersLinked volumesSaved volumesLinked libraryInputs'.split())
LANES={'sol','sol61','luna','ornith','volume','chapter'}
STATES={'linked','partial','nonterminal','no-visible-text','open'}


def need(ok):
    if not ok:
        raise ValueError('Skill activity contains an unknown field or an inconsistent count')


def obj(x,allowed=None):
    need(type(x)==dict and (allowed is None or set(x)==set(allowed)))
    return x


def count(value):
    need(type(value)==int and 0<=value<=10**11)
    return value


def day(x):
    need(type(x)==str and len(x)==10 and date.fromisoformat(x).isoformat()==x)


def year(x):
    need(x=='undated' or re.fullmatch(r'[1-9]\d{3}',x))


def month(x):
    if x!='undated':
        day(x+'-01')


def sums(x,fields=None):
    return sum(count(q) for q in obj(x,fields).values())


def collect(rows,k):
    return sum(count(r[k]) for r in rows)


def metric(x,*,extra=(),deep=True,tag=False):
    obj(x,METRIC|set(extra)|(DEPTH if deep else set())|(TAG if tag else set()))
    n=count(x['inputs'])
    need(count(x['conversations'])<=n and count(x['paired'])<=n and count(x['undated'])<=n)
    need(bool(x['conversations'])==bool(n))
    if x['undated']==n:
        need(x['first'] is None and x['last'] is None)
    else:
        day(x['first'])
        day(x['last'])
        need(x['first']<=x['last'])
    if deep:
        need(count(x['complete'])<=x['paired'] and count(x['readings'])<=n and count(x['cards'])<=n)
    if tag:
        need(sums(x['roles'],ROLE)==n and count(x['bothReads'])<=n)


def split(parent,children):
    for key in ('inputs','paired','undated','readings','cards','complete'):
        need(parent[key]==collect(children,key))
    for role in ROLE:
        need(parent['roles'][role]==sum(r['roles'][role] for r in children))


def progression(node,actions,records,linked):
    # A start maps to any number of distinct next activities. Role buckets
    # partition starts for one activity, even when the source path branches.
    groups=obj(node['followedBy'],ROLE|{'all'})
    names=set()
    for role,g in groups.items():
        obj(g,{'steps','withNext','activities'})
        size=node['inputs'] if role=='all' else node['roles'][role]
        need(count(g['steps'])==5 and count(g['withNext'])<=min(size,linked))
        for dest,stats in obj(g['activities']).items():
            names.add(dest)
            need(dest in actions)
            obj(stats,{'inputs','conversations','sameSubject'})
            need(0<count(stats['inputs'])<=g['withNext'])
            need(count(stats['sameSubject'])<=stats['inputs'])
            need(0<count(stats['conversations'])<=min(stats['inputs'],node['conversations'],
                                                      records[dest]['conversations']))
    total=groups['all']
    need(names==set(total['activities']))
    need(total['withNext']==sum(groups[r]['withNext'] for r in ROLE))
    for name,s in total['activities'].items():
        subsets=[groups[r]['activities'].get(name,{}) for r in ROLE]
        for key in ('inputs','sameSubject'):
            need(s[key]==sum(part.get(key,0) for part in subsets))
        counts=[part.get('conversations',0) for part in subsets]
        need(max(counts)<=s['conversations']<=sum(counts))


def validate(a,project_keys,art):
    vocab=json.loads((art/'activity-vocabulary.json').read_text())
    groups=json.loads((art/'disciplines.json').read_text())
    for area,rows in json.loads((art/'activity-subjects.json').read_text()).items():
        groups[area]['subjects'].extend(rows)
    topics={s['id']:(s['topic'],area) for area,g in groups.items() for s in g['subjects']}
    actions=set(vocab['labels'])
    obj(a,'schema edition through snapshot measurements linked lanes allText active context calendar '
        'channels mentions contextTypes tagsPerInput responses years actions labels codes roles '
        'subjects areas skills projects'.split())
    need(a['schema']==AGGREGATE and re.fullmatch('[a-f0-9]{64}',a['edition']))
    for k in ('through','snapshot'):
        day(a[k])
    for k in vocab:
        need(a[k]==vocab[k])
    m=a['measurements']
    tracked='roleRead' in m
    sums(m,MEASURE|({'linkedPrevious','roleRead','textIntervals','textReplyParts'} if tracked else set()))
    if tracked:
        need(m['roleRead']==m['textInputs'] and m['linkedPrevious']<=m['placements'])
    need(m['textInputs']+m['nontext']==m['placements'] and m['textPairs']<=m['textInputs'])
    need(m['referencePairs']<=m['nontext'] and m['textReplyWords']<=m['visibleReplyWords'])
    need(m['intervals']<=m['dated']<=m['placements'])
    need(m['finalParts']+m['commentaryParts']<=m['replyParts'])
    need(m['withFullReading']<=m['withReadings']<=m['placements'])
    need(m['pairedConversations']<=m['textConversations']<=m['conversations']<=m['placements'])
    need(set(obj(a['linked']))<=LINKS)
    sums(a['linked'])
    sums(a['lanes'],LANES)
    n=m['textInputs']
    for k in ('allText','active','context'):
        metric(a[k])
    need(n==a['allText']['inputs']==a['active']['inputs']+a['context']['inputs'])
    n_dated=n-a['allText']['undated']
    need(n_dated<=m['dated']<=n_dated+m['nontext'])
    if tracked:
        need(m['textIntervals']<=n_dated and 0<=m['intervals']-m['textIntervals']<=m['dated']-n_dated)
        need(m['textPairs']<=m['textReplyParts'] and m['textReplyParts']+m['referencePairs']<=m['replyParts'])
    need(a['allText']['conversations']==m['textConversations'] and a['allText']['paired']==m['textPairs'])
    need(sums(a['responses'],STATES)==n)
    need(n-m['textPairs']==a['responses']['open']+a['responses']['no-visible-text'])
    hist=a['tagsPerInput']
    need(type(hist)==list and len(hist)==4 and sum(map(count,hist))==n)
    need(hist[0]==a['context']['inputs']==sums(a['contextTypes'],{k for k,v in vocab['codes'].items() if v[0] not in actions}))
    channels=obj(a['channels'])
    need(set(channels)<=HARNESSES)
    mentions=obj(a['mentions'],{'inputs','responses','other'})
    seen=set()
    for b in a['calendar']:
        obj(b,BUCKET|{'month','harness'})
        month(b['month'])
        key=b['month'],b['harness']
        need(b['harness'] in channels and key not in seen)
        seen.add(key)
        for k in BUCKET:
            count(b[k])
    for part in (channels,mentions):
        for b in part.values():
            sums(b,BUCKET)
            need(b['paired']<=b['inputs'] and b['conversations']<=b['inputs'])
    for k,v in (('inputs',n),('paired',m['textPairs']),('inputWords',m['inputWords']),('replyWords',m['textReplyWords'])):
        need(collect(a['calendar'],k)==collect(channels.values(),k)==collect(mentions.values(),k)==v)
        for h,row in channels.items():
            need(collect([x for x in a['calendar'] if x['harness']==h],k)==row[k])
    for k,r in obj(a['years']).items():
        year(k)
        metric(r)
    need(collect(a['years'].values(),'inputs')==n)
    for area,r in obj(a['areas'],groups).items():
        metric(r)
    for k,b in obj(a['subjects'],topics).items():
        metric(b,deep=False,extra={'topic','area'})
        need((b['topic'],b['area'])==topics[k])
    for k,s in obj(a['skills']).items():
        topic,action=k.split('.')
        need(topic in topics and action in actions)
        metric(s,tag=True,extra={'kinds'})
        need(0<s['inputs']<=a['subjects'][topic]['inputs'])
        need(sums(s['kinds'])==s['inputs'] and all(vocab['codes'][c][0]==action for c in s['kinds']))
    available={}
    for b in a['calendar']:
        k=b['month']
        available[k]=available.get(k,0)+b['inputs']
    need(available.get('undated',0)==a['allText']['undated'])
    splits=any('bySource' in x for x in obj(a['actions'],actions).values())
    for f,x in a['actions'].items():
        metric(x,tag=True,extra=SUBTYPES|({'followedBy'} if tracked else set())|({'bySource'} if splits else set()))
        if splits:
            d=obj(x['bySource'],{'channels','mentions'})
            for part,totals in (('channels',channels),('mentions',mentions)):
                for k,b in obj(d[part],set(totals)).items():
                    need(sums(b,ROLE)<=totals[k]['inputs'])
                for role in ROLE:
                    need(sum(b[role] for b in d[part].values())==x['roles'][role])
        if tracked:
            progression(x,actions,a['actions'],m['linkedPrevious'])
        need(x['inputs']<=a['active']['inputs'])
        kinds={k for k,v in vocab['codes'].items() if v[0]==f}
        for part in (obj(x['kinds'],kinds),obj(x['areas'],set(groups)|{'general'})):
            for v in part.values():
                metric(v,tag=True)
            split(x,part.values())
        need(count(x['unspecified'])==x['areas']['general']['inputs'])
        for area in groups:
            hits=[p for k,p in a['skills'].items() if k.endswith('.'+f) and topics[k.split('.')[0]][1]==area]
            split(x['areas'][area],hits)
        need(sums(x['months'])==x['inputs']-x['undated'])
        for key in x['months']:
            month(key)
            need(key!='undated' and key in available and x['months'][key]<=available[key])
        for other in actions-{f}:
            need(x['inputs']+a['actions'][other]['inputs']-x['also'].get(other,0)<=n)
        for other,value in obj(x['also']).items():
            need(other in actions-{f} and count(value)<=x['inputs'] and a['actions'][other]['also'][f]==value)
    need(collect(a['actions'].values(),'inputs')==sum(i*v for i,v in enumerate(hist)))
    for k,b in obj(a['projects'],set(project_keys)).items():
        metric(b,deep=False,extra={'links','responseOnly','months','responseFirst','responseLast','responseUndated'})
        unseen=count(b['responseUndated'])
        need(unseen<=count(b['responseOnly']))
        if b['responseOnly']>unseen:
            day(b['responseFirst'])
            day(b['responseLast'])
            need(b['responseFirst']<=b['responseLast']<=a['through'])
        else:
            need(b['responseFirst'] is None and b['responseLast'] is None)
        need(count(b['responseOnly'])+b['inputs']<=n)
        need(sums(b['months'])==b['inputs'] and b['months'].get('undated',0)==b['undated'])
        for month_key in b['months']:
            month(month_key)
        for skill,value in obj(b['links']).items():
            need(skill in a['skills'] and 0<count(value)<=min(b['inputs'],a['skills'][skill]['inputs']))
    return a


def load(path,keys,art):
    if path.is_symlink() or path.stat().st_size>1536*1024:
        raise ValueError('Use a bounded aggregate from the reviewed owner reader')
    def single(pairs):
        result=dict(pairs)
        need(len(result)==len(pairs))
        return result
    return validate(json.loads(path.read_bytes(),object_pairs_hook=single),keys,art)
