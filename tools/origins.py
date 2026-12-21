"""Import the complete published Living Résumé reading edition into Constellations.

Git reads stay local. Only compare-origin with --github or --pages contacts the public source.
No code from that tree runs. The site and its deliberately dated documents remain
separate from the atlas identity graph. Paths and JSON pointers always name the
source, including where a personal snapshot differs from the current directory.
"""
import base64
import project_directory
import http.client
from contextlib import closing
from datetime import datetime, timezone
import time
import collections
import io
import gzip
import hashlib
import json
from pathlib import Path
import re
import subprocess
import unicodedata
from html.parser import HTMLParser
from urllib.parse import urlsplit, quote

ROOT = Path(__file__).resolve().parents[1]
FILE = 'Living-Resume.json'
COVER = ROOT/'tools/journeys/origins-cj.jpg'
RULES = COVER.with_name('origins.json')
REPO = 'calderwong/hapa-living-resume'
SITE = 'https://calderwong.github.io/hapa-living-resume/'
GIT = 'https://github.com/'+REPO
SOURCE_ID = 1328170781
FORMAT = 'hapa.origins.sources/1'
TAG = '<script id="hapa-records" type="application/octet-stream">'
MB = 1024**2
BUDGET = 21*MB
KEY = '<script id="atlas-data" type="application/json">'
TEXT = {'.json','.html','.md','.xml','.txt'}
MEDIA = {'.mp4','.webp','.jpg','.jpeg','.gif','.png','.svg','.webm'}
PAPER = 'index.html#calder-profile-data'
ARCH = 'hapa-architecture-timeline.json'
APPS = 'hapa-app-turn-skill-layer.json'
CAT = 'public-media-catalog.json'
CODEX = 'hapa-skill-codex.json'
PORT = 'github-portfolio.json'
LATEST = 'recent-work.json'


def require(cond, msg):
    if not cond:
        raise ValueError(msg)


def unique(pairs):
    obj = dict(pairs)
    require(len(obj)==len(pairs), 'ambiguous JSON object')
    return obj


def parse(data):
    return json.loads(data,object_pairs_hook=unique)


def encode(data):
    return json.dumps(data, ensure_ascii=False, separators=(',',':'), allow_nan=False).encode()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def git(root, *args):
    cmd = ['git','--no-optional-locks','-c','core.fsmonitor=false','-c','core.hooksPath=/dev/null',*args]
    result = subprocess.run(cmd,cwd=root,capture_output=True,timeout=15,
                            env={'PATH':'/usr/bin:/bin','GIT_TERMINAL_PROMPT':'0','GIT_NO_LAZY_FETCH':'1'})
    require(result.returncode==0,'Cannot verify source with local git '+args[0])
    return result.stdout


class Reading(HTMLParser):
    """Extract text and data islands for offline reading. Never render imported HTML."""
    def __init__(self):
        super().__init__()
        self.hidden = 0
        self.island = None
        self.data = {}
        self.lines = []
        self.links = []
        self.buf = []
        self.mark = ''
        self.pending = []

    def flush(self):
        text = ' '.join(''.join(self.pending).split())
        if text:
            self.lines.append(self.mark+text)
        self.pending.clear()
        self.mark = ''

    def handle_starttag(self,tag,attrs):
        a = dict(attrs)
        if tag in ('script','style','svg'):
            self.hidden += 1
            if tag=='script' and a.get('type','').endswith(('json','text/plain')):
                self.island = a.get('id') or a.get('type')
                self.buf = []
            return
        if self.hidden:
            return
        if tag in ('br','section','h1','h2','h3','h4','h5','p','li','div','article','tr','button','aside','summary','header','footer'):
            self.flush()
            if tag in ('h1','h2','h3','h4','h5'):
                self.mark = '#'*int(tag[1])+' '
        if tag=='a' and a.get('href'):
            self.links.append(a['href'])
        if tag=='img' and a.get('alt'):
            self.pending.append(a['alt']+' ')

    def handle_data(self,data):
        if self.island:
            self.buf.append(data)
        elif not self.hidden:
            self.pending.append(data)

    def handle_endtag(self,tag):
        if tag in ('script','style','svg'):
            if tag=='script' and self.island:
                text = ''.join(self.buf)
                require(self.island not in self.data,'duplicate embedded source')
                self.data[self.island] = text if self.island=='llms-txt' else parse(text)
                self.island = None
            self.hidden -= 1
        elif not self.hidden and tag in ('li','p','h1','h2','h3','h4','h5','div','section','button','article','td','tr'):
            self.flush()


def owner_checkout(checkout):
    root=Path(checkout).expanduser().resolve(strict=True)
    require(Path(git(root,'rev-parse','--show-toplevel').decode().strip()).resolve()==root,'use the checkout root')
    remote=git(root,'remote','get-url','origin').decode().strip().removesuffix('.git').lower()
    require(remote in (GIT.lower(),'git@github.com:'+REPO),'unexpected résumé owner')
    return root


def local_versions(root):
    def revision(ref):
        # There may be no local main or cached remote, even in a valid checkout.
        value=git(root,'for-each-ref','--format=%(objectname)',ref).decode().strip()
        return value if re.fullmatch('[0-9a-f]{40}',value) else None
    return dict(head=git(root,'rev-parse','HEAD').decode().strip(),
                main=revision('refs/heads/main'),cachedMain=revision('refs/remotes/origin/main'),
                clean=not git(root,'status','--porcelain','--untracked-files=normal'))


def public_read(connection,path,limit,deadline):
    """Fixed public host, no redirects, credentials, local payloads or automatic retries."""
    def bound():
        remaining=deadline-time.monotonic()
        require(remaining>0,'public check time limit')
        return min(12,remaining)
    connection.timeout=bound()
    if connection.sock is not None:
        connection.sock.settimeout(connection.timeout)
    connection.request('GET',path,headers={'User-Agent':'Hapa-Constellations/1',
                       'Accept-Encoding':'identity','Cache-Control':'no-cache'})
    with connection.getresponse() as r:
        expected=r.length
        require(r.status==200,'HTTP '+str(r.status))
        require(r.length is None or r.length<=limit,'oversize public response')
        chunks=[]
        count=0
        while True:
            timeout=bound()
            if connection.sock is not None:
                connection.sock.settimeout(timeout)
            block=r.read1(min(65536,limit-count+1))
            if not block:
                break
            count+=len(block)
            require(count<=limit,'oversize public response')
            chunks.append(block)
        require(expected is None or count==expected,'incomplete public response')
        return b''.join(chunks)


def published_main(deadline):
    # The two URLs depend only on the public repository, never a local pin or path.
    with closing(http.client.HTTPSConnection('api.github.com',timeout=12)) as conn:
        base='/repos/'+REPO
        owner=parse(public_read(conn,base,128*1024,deadline))
        require(owner['id']==SOURCE_ID and owner['full_name'].lower()==REPO and
                owner['private'] is False and owner['default_branch']=='main','unexpected public repository')
        ref=parse(public_read(conn,base+'/git/ref/heads/main',16*1024,deadline))
        require(ref['ref']=='refs/heads/main' and ref['object']['type']=='commit' and
                re.fullmatch('[a-f0-9]{40}',ref['object']['sha']),'unexpected GitHub ref')
        return ref['object']['sha']


def published_pages(packet,deadline):
    # Only call this with the clean tree already proven to match public main.
    site=urlsplit(SITE)
    members={name:item for name,item in packet['files'].items() if 'sha256' in item}
    result=dict(verified=None,expected=len(members),matched=0,different=[])
    with closing(http.client.HTTPSConnection(site.hostname,timeout=12)) as conn:
        for name,item in members.items():
            try:
                b=public_read(conn,site.path+quote(name),item['bytes']+64*1024,deadline)
            except (ValueError,OSError,http.client.HTTPException) as err:
                result.update(stoppedAt=name,reason=str(err) if isinstance(err,ValueError) else type(err).__name__)
                break
            if sha(b)==item['sha256']:
                result['matched']+=1
            else:
                result['different'].append(name)
        else:
            result['verified']=result['matched']==result['expected']
    if result['different']:
        result['verified']=False
    return result


def compare(s,args):
    """Read-only. Unknown remote or deployment evidence never becomes a match."""
    require(args.source or args.github or args.pages,'supply --source or --github')
    require(not args.pages or args.source,'--pages needs a clean published checkout via --source')
    anchor=s['data']['origins']['source']['revision']
    root=owner_checkout(args.source) if args.source else None
    local=local_versions(root) if root else None
    result=dict(mapResume=anchor,mapBase=s['pin'],checkout=local,githubMain=None,
                observedAt=datetime.now(timezone.utc).isoformat(timespec='seconds'),
                pages={'verified':None},mapMatchesGitHub=None,sourceAgreement=None,
                next='Request --github for the public main commit. Cached origin/main is not a live check.')
    if not (args.github or args.pages):
        return result
    deadline=time.monotonic()+75
    try:
        live=published_main(deadline)
    except (ValueError,KeyError,OSError,http.client.HTTPException,TypeError,AttributeError) as err:
        result.update(githubUnavailable=str(err) if isinstance(err,ValueError) else type(err).__name__,
                      next='Verify access to the public repository and its main branch. Keep the last checked edition.')
        return result
    result.update(githubMain=live,mapMatchesGitHub=live==anchor)
    if not local:
        result['next']='Use --source with --pages to check the local résumé and its deployed text.'
        return result
    ready=local['clean'] and all(local[key]==live for key in ('head','main','cachedMain'))
    result['sourceAgreement']=ready and anchor==live
    if not local['clean']:
        result['next']='Preserve and review local edits before reconciling with GitHub.'
    elif not ready:
        result['next']='Refresh the tracked refs on the owner lane, compare both tips, preserve unique work and reconcile on a named branch.'
    elif not args.pages:
        result['next']='Compare deployed text with --pages before importing a changed source.'
    else:
        try:
            candidate=capture(root,live)
        except (ValueError,KeyError,OSError,TypeError,subprocess.TimeoutExpired) as err:
            result['pages']['reason']=str(err) if isinstance(err,ValueError) else type(err).__name__
            result['next']='Resolve the source capture check before comparing deployed records.'
            return result
        result['pages']=published_pages(candidate,deadline)
        if result['pages']['verified'] is not True:
            result['next']='Check the deployment of this exact commit and the listed differences before refreshing.'
        elif anchor!=live:
            result['next']='Preview refresh-origin using githubMain as --revision, then review the changed links.'
        else:
            result['next']='The map, checkout and GitHub agree on the résumé revision. All deployed text matched. Keep the current edition.'
    return result


def capture(checkout, revision):
    require(re.fullmatch('[0-9a-f]{40}',revision),'use a full published commit')
    root=owner_checkout(checkout)
    for ref in ('HEAD','refs/remotes/origin/main'):
        require(git(root,'rev-parse',ref).decode().strip()==revision,'stale or unmerged Living Résumé '+ref)
    require(not git(root,'status','--porcelain','--untracked-files=normal'),'use a clean résumé checkout')
    source = dict(owner=REPO,githubId=SOURCE_ID,revision=revision,repository=GIT,site=SITE,
                  committed=git(root,'show','-s','--format=%cI',revision).decode().strip(),
                  tree=git(root,'rev-parse',revision+'^{tree}').decode().strip())
    records, files, readings = {}, {}, {}
    used = 0
    for line in git(root,'ls-tree','-rlz',revision).rstrip(b'\0').split(b'\0'):
        meta,key = line.decode().split('\t',1)
        mode,kind,blob,size = meta.split()
        p = root/key
        require(mode in ('100644','100755') and kind=='blob' and not p.is_symlink() and
                p.resolve().is_relative_to(root) and p.is_file() and len(files)<320 and
                re.fullmatch(r'[A-Za-z0-9_./ -]+',key) and '..' not in key.split('/'),'unexpected source member '+key)
        files[key] = dict(blob=blob,bytes=int(size),url=GIT+'/blob/'+revision+'/'+quote(key))
        if p.suffix not in TEXT:
            require(p.suffix in MEDIA or key in ('.gitignore','scripts/verify-discovery.mjs',
                    'scripts/assemble-profile.py','scripts/founder.css','scripts/founder.js',
                    'scripts/evidence.css','scripts/evidence.js'),
                    'classify new source type before importing '+key)
            files[key]['kind'] = 'media reference' if p.suffix in MEDIA else 'tooling reference'
            continue
        used += int(size)
        require(used<=BUDGET and p.stat().st_size==int(size),'text budget or size drift')
        b = p.read_bytes()
        require(hashlib.sha1(b'blob '+size.encode()+b'\0'+b).hexdigest()==blob,'source changed '+key)
        files[key].update(sha256=sha(b),kind='source text' if p.suffix!='.json' else 'structured data')
        raw = b.decode()
        records[key] = parse(raw) if p.suffix=='.json' else raw
        if p.suffix=='.html':
            reading = Reading()
            reading.feed(raw)
            reading.close()
            reading.flush()
            readings[key] = dict(text='\n\n'.join(reading.lines),links=reading.links)
            for name,item in reading.data.items():
                records[key+'#'+name] = item
    packet = dict(schema=FORMAT,source=source,files=files,records=records,readings=readings)
    validate(packet)
    require(len(encode(packet))<=BUDGET,'reading edition exceeds text budget')
    return packet


def validate(packet):
    src = packet['source']
    require(packet['schema']==FORMAT and src['owner']==REPO and src['githubId']==SOURCE_ID and
            src['site']==SITE and src['repository']==GIT and re.fullmatch('[0-9a-f]{40}',src['revision']),
            'unexpected source identity')
    data = packet['records']
    require({f for f,v in packet['files'].items() if 'sha256' in v} ==
            {f for f in data if '#' not in f},'missing source documents')
    require(data['hapa-node.json']['id']=='hapa-living-resume' and
            data['profile.json']['identity']['name']=='Calder Wong','unexpected profile')
    for name,array,count in ((CAT,'items','itemCount'),(CODEX,'skills','skillCount'),
                             ('hapa-node-timeline.json','entries','nodeCount'),
                             ('hapa-ecosystem-inventory.json','nodes','nodeCount'),
                             ('hapa-ecosystem-architect-projection.json','entries','entryCount')):
        obj = data[name]
        require(len(obj[array])==obj[count] and obj[count]>0,'inventory mismatch '+name)
    for name,attr in ((PAPER,'experience'),(PAPER,'portfolio'),(PAPER,'skills'),(PAPER,'roleClusters'),
                      (PORT,'projects'),('claims.json','claims'),(LATEST,'entries')):
        items = data[name][attr]
        require(items and len(items)==len({s['id'] for s in items}),'duplicate or empty '+attr)
    require(all(r.get('sources') and all(s.get('url','').startswith('https://') and
                    s.get('scope') for s in r['sources']) for r in data['claims.json']['claims']),
            'source attribution missing')
    require(all(x.get('order')==i and all(x.get(k) for k in ('name','when','why','learned','reusable','improve'))
                for i,x in enumerate(data[ARCH]['entries'],1)),'timeline order or fields changed')
    rules = parse(RULES.read_bytes())
    require(packet['files'][rules['portrait']['path']]['blob']==rules['portrait']['blob'] and
            sha(COVER.read_bytes())==rules['portrait']['preview'],'review the new character art')
    return data


def repo(url):
    if not isinstance(url,str):
        return None
    u = urlsplit(url)
    if u.scheme!='https' or u.netloc.lower()!='github.com' or not re.fullmatch('/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/?',u.path):
        return None
    return u.path.strip('/').removesuffix('.git').lower()


def guide():
    return parse(RULES.read_bytes())


def topics(data,chapters):
    """Only exact labels link records. A link makes no causal assertion."""
    graph = {}
    def node(k):
        require(isinstance(k,str) and k.strip(),'skill label missing')
        return graph.setdefault(k,dict(skills=[],apps=[],builds=[],mediaCount=0,families=[]))
    for i,skill in enumerate(data[CODEX]['skills']):
        label=skill['label']
        _,sep,suffix=label.partition(': ')
        node(suffix if sep else label)['skills'].append(i)
    for i,family in enumerate(data[PAPER]['skills']):
        node(family['top'])['families'].append(i)
    for i,app in enumerate(data[APPS]['entries']):
        for label in dict.fromkeys(app['minedSkills']):
            link=node(label.split(': ',1)[-1])
            link['apps'].append(i)
            for c in chapters:
                if i in c['apps'] and c['order'] not in link['builds']:
                    link['builds'].append(c['order'])
    for entry in data[CAT]['items']:
        for label in {s['label'] for s in entry['skills']}:
            node(label)['mediaCount']+=1
    return dict(method='Exact topic labels in items[].skills[].label and entries[].minedSkills. '
                'For a Codex action, compare the topic after the first colon and space. '
                'Indexes are zero-based except for build order. A shared topic does not establish causation.',
                source=dict(media=CAT,skills=CODEX,apps=APPS,builds=ARCH,families=PAPER),
                labels=dict(sorted(graph.items())))


def directory_bindings(data):
    """A project may be local, unrelated to a mapped node, or have source pending."""
    rows=[r for r in project_directory.catalog() if r['scope'] in ('hapa','other')]
    policy={r['id']:r for r in rows}
    projects=data[PORT]['projects']
    keys={r['projectKey'] for r in projects}
    require(len(keys)==len(projects)==len(rows)==len(policy) and
            set(policy)=={p['id'] for p in projects},'project join drift')
    by_key={}
    for p in projects:
        r=policy[p['id']]
        k=p['projectKey']
        require(k==str(r['repoId'] or r['id']) and p['repoId']==r['repoId'] and
                p['scope']==r['scope'] and p['classification']==r['classification'],
                'project identity changed')
        if r['mapId']:
            by_key[k]=r['mapId']
    require(len(by_key)==len(set(by_key.values())),'duplicate project on the map')
    return by_key


def measurements(sky,packet,by):
    """Only pair a private aggregate with the exact public edition behind it."""
    data=packet['records']
    if 'contributions.json' not in data:
        return None
    z=data['contributions.json']
    link=parse((RULES.parent/'contribution-links.json').read_bytes())
    require(z['schema']=='hapa.founder-contributions/v1' and
            link['schema']=='hapa.contribution-map/v1' and
            link['measuredUtc']==z['measuredUtc'] and link['date']==z['asOf'] and
            link['editionSHA256']==packet['files']['contributions.json']['sha256'],
            'refresh the measured activity crosswalk for this edition')
    require(len(link['byStar'])==z['ecosystem']['nodes'],'wrong activity denominator')
    for sid,m in link['byStar'].items():
        n=by.get(sid)
        require(n and n['layer']=='capability' and
                str(n.get('githubId') or '')==str(m['repository'] or ''),
                'wrong identity for activity '+sid)
        require(set(m)==set('registered repository role revision lastChange repoCreated requests replyOnly '
                            'titleOnly threads firstRequest lastRequest firstReplyOnly months patterns leading chapters'.split()),
                'unexpected activity field')
        require(m['role'] in ('public','private','local') and
                all(type(m[k]) is int and m[k]>=0 for k in ('requests','replyOnly','titleOnly','threads','patterns')) and
                all(set(q)=={'label','turns'} for q in m['leading']),'invalid measured record')
    route=directory_bindings(data)
    apps=data[APPS]['entries']
    app_index={x['projectKey']:x for x in apps}
    portfolio=data[PORT]['projects']
    scope=z['ecosystem']
    require(len(apps)==len(app_index)==len(portfolio)==scope['knownProjects'] and
            set(app_index)=={p['projectKey'] for p in portfolio} and
            all(p['repoId']==app_index[p['projectKey']]['repoId'] for p in portfolio),'project join drift')
    for field,options in [('access',('public','private','local')),('scope',('hapa','other'))]:
        require(all(sum(p[field]==k for p in portfolio)==scope[k+'Projects'] for k in options),
                'project coverage changed')
    projects={route[p['projectKey']]:p for p in portfolio if p['classification']=='Node'}
    require(projects.keys()==link['byStar'].keys(),'missing node activity')
    mapped=list(link['byStar'].values())
    groups=dict(asked=sum(m['requests']>0 for m in mapped),
                replyOnly=sum(not m['requests'] and m['replyOnly']>0 for m in mapped),
                noText=sum(not m['requests'] and not m['replyOnly'] for m in mapped))
    require(groups==z['ecosystem']['nodeNames'],'node evidence totals changed')
    require(sum(m['role']=='public' for m in mapped)==z['ecosystem']['mappedPublicNodes'],
            'mapped public project total changed')
    for sid,m in link['byStar'].items():
        p=projects[sid]
        activity=app_index[p['projectKey']]
        require(p['access']==m['role'] and str(p['repoId'] or '')==str(m['repository'] or '') and
                all(m[x]==activity[x] for x in ('requests','replyOnly','titleOnly','patterns','leading',
                      'threads','firstRequest','lastRequest','firstReplyOnly','months')),
                'project activity changed for '+sid)
    # Newly added stars can precede a subsequent corpus refresh. No invented zeros.
    return link


def presentation_source(daily=None):
    """Bind a reviewed HTML digest separately from the inert source library."""
    import pack_resume_previews as previews
    raw=previews.PACK.read_bytes()
    require(sha(raw)==guide()['presentation']['previews'],'unreviewed display assets')
    import public_state
    return (RULES.parent/'founding.js').read_text().replace('/* PREVIEW_INDEX */null',raw.decode().strip()) \
        .replace('/* LAB_CONTEXT */null',json.dumps(public_state.lab_context(),ensure_ascii=True)) \
        .replace('/* OFFLINE_DAILY */null',json.dumps(public_state.current()['daily'] if daily is None else daily,ensure_ascii=True))


def check_profile(packet):
    if 'contributions.json' not in packet['records']:
        return
    import pack_resume_previews as previews
    source=guide()['presentation']
    require(sha(packet['records']['index.html'].encode())==source['html'],
            'review the new profile HTML and pin its digest before embedding')
    data=packet['records']
    embedded=data['index.html#founder-record']
    z=data['contributions.json']
    require(embedded['contributions.json']==z,'profile counts do not match source')
    require(all(embedded[k]==data[k] for k in (PORT,APPS)),'project join drift in embedded profile')
    current=data['character-sheet.json']['sourceWindow']
    snap=data[PAPER]['profile']['snapshot']
    # Historical editions keep their own measurements, never the headline values.
    for inline,key,expected in (
        ('asOf','generatedAt',z['asOf']),
        ('aiTurns','turns',z['conversations']['totals']['exchanges']),
        ('minedSkills','skills',z['skills']['personal']),
        ('nodes','hapaNodes',z['ecosystem']['nodes']),
        ('wikiCards','wikiCards',z['cards']['wikiCards']),
        ('publicReposMapped','publicProjects',z['ecosystem']['publicProjects']),
        *((key,key,z['ecosystem'][key]) for key in
          ('knownProjects','hapaProjects','privateProjects','localProjects'))
    ):
        require(current.get(key)==snap.get(inline)==expected,'stale character sheet '+key)
    require(embedded['profile.json']==data['profile.json'] and
            embedded['character-sheet.json']==data['character-sheet.json'] and
            data['profile.json'].get('practice',{}).get('examples'),
            'review decision examples and character sheet against the original page')
    raw=previews.PACK.read_bytes()
    require(sha(raw)==source['previews'],'review offline previews')
    previews.check(parse(raw),packet['files'])


def check_disciplines(centers, skills, guide):
    """Review changed subjects at the source seam, before replacing an edition."""
    names = {a['name'] for a in centers}
    require(set(guide) == names, 'review the skill tree Chakra names in disciplines.json')
    ids, topics = set(), {}
    for name, group in guide.items():
        for item in group['subjects']:
            key, topic = item['id'], item['topic']
            require(re.fullmatch('[a-z][a-z0-9-]+', key) and key not in ids and
                    topic not in topics and item['purpose'].strip() and item['name'].strip(),
                    'review repeated or incomplete subject in disciplines.json: '+key)
            topics[topic] = name
            ids.add(key)
    incoming = {x['topic'] for x in skills}
    require(topics.keys() == incoming, 'review skill subjects in disciplines.json. Added '+
            str(sorted(incoming-topics.keys()))+' / retired '+str(sorted(topics.keys()-incoming)))
    seen, present = set(), set()
    for row in skills:
        key = row['topic'], row['action']
        require(key not in seen and re.fullmatch('[a-z]+', key[1]), 'review skill ID for '+row['label'])
        seen.add(key)
        if row['personal']:
            present.add(topics[row['topic']])
    require(present == names, 'review Chakras without personal skills: '+str(sorted(names-present)))


def binding(sky,packet,body=None):
    data = validate(packet)
    check_profile(packet)
    book = guide()
    rows = sky['nodes']+sky['annotations']+sky['inventory']
    by = {n['id']:n for n in rows}
    require(str(by['living-resume']['githubId'])==str(SOURCE_ID) and
            repo(by['living-resume']['repoLink'])==REPO,'wrong Living Résumé star')
    evidence = collections.defaultdict(list)
    seen = set()

    def add(sid,key,prop,index,why,record):
        pointer='/'+prop+'/'+str(index)
        require(sid in by and select(packet,key,pointer)==record,'invalid source link')
        ident = sid,key,prop,index
        require(ident not in seen,'repeated source link')
        seen.add(ident)
        evidence[sid].append(dict(document=key,pointer=pointer,
                                  basis=why,title=record.get('name') or record.get('title') or record.get('app') or record.get('id')))

    route=directory_bindings(data)
    unmatched = []
    for key,prop in ((PAPER,'portfolio'),(PORT,'projects'),(LATEST,'entries')):
        for i,r in enumerate(data[key][prop]):
            slug = repo(GIT.rsplit('/',1)[0]+'/'+r['repo'] if key==LATEST else r.get('source'))
            matches = [n for n in rows if slug and repo(n.get('repoLink'))==slug]
            if key==PORT and r.get('repoId'):
                # A renamed project may keep its numeric identity. A reused slug
                # cannot transfer a person's project history to another repo.
                exact = [n for n in rows if str(n.get('githubId'))==str(r['repoId'])]
                require(not any(n.get('githubId') and n not in exact for n in matches),
                        'project name reassigned to another repository')
                matches = exact
                require(any(n['id']==route.get(r['projectKey']) for n in exact),'wrong repository map identity')
            elif key==PORT:
                # Local records use an explicitly reviewed identity, never null equality.
                sid=route.get(r['projectKey'])
                require(not sid or (sid in by and not by[sid].get('githubId')),
                        'review changed local identity')
                if not sid:
                    # This is a project record without its own star, not an unresolved GitHub join.
                    continue
                matches=[by[sid]]
            live = [n for n in matches if n['layer'] in ('capability','role')]
            eligible = live or matches
            if len(eligible)==1:
                why = 'same numeric repository identity' if key==PORT and r.get('repoId') else 'same GitHub repository'
                if key==PORT and r['repoId'] is None:
                    why='reviewed local project identity'
                add(eligible[0]['id'],key,prop,i,why,r)
            else:
                unmatched.append(dict(document=key,pointer='/'+prop+'/'+str(i),reason='ambiguous' if eligible else 'no exact directory repository'))

    history = data[ARCH]['entries']
    apps = data[APPS]['entries']
    app_labels = [a['app'] for a in apps]
    require(len(set(app_labels))==len(app_labels),'duplicate application evidence')
    chapters = []
    for index,milestone in enumerate(history):
        step = book['steps'].get(milestone['name'])
        if step is None:
            unmatched.append(dict(document=ARCH,pointer='/entries/'+str(index),reason='new milestone needs review'))
            chapters.append(dict(order=index+1,name=milestone['name'],stars=[],apps=[],links=[],title=milestone['name']))
            continue
        sids = step['stars']
        related = step.get('apps',[milestone['name']] if milestone['name'] in app_labels else [])
        require(len(set(sids))==len(sids) and all(sid in by for sid in sids),'review renamed stars')
        for sid in sids:
            add(sid,ARCH,'entries',index,'reviewed historical connection',milestone)
            for label in related:
                if len(sids)>1 and len(sids)==len(related) and sids.index(sid)!=related.index(label):
                    continue
                ix = app_labels.index(label)
                add(sid,APPS,'entries',ix,'reviewed application record',apps[ix])
        chapters.append(dict(order=index+1,name=milestone['name'],stars=sids,apps=[app_labels.index(s) for s in related],
                             links=step.get('links',[]),title=step['title'],context=step['context']))
    require(set(book['steps']).issubset({x['name'] for x in history}),'review renamed build records')
    require(set(book['profiles']).issubset(s['id'] for s in data[PAPER]['experience']),'review the career connections')
    for entry in book['profiles'].values():
        require(entry[2] in book['steps'],'review linked career question')
    for sid,_,_,name,star,_ in book['paths']:
        require(sid in book['profiles'] and star in book['steps'][name]['stars'],'review project reading path')
    for order,step in enumerate(chapters,1):
        require(all(k in data for k in step['links']),'missing reading for build '+str(order))
    for example_path in book['principles'].values():
        require(all(k in book['steps'] for k in example_path['steps']),'unknown principle example')
    edition=measurements(sky,packet,by)
    if edition:
        check_disciplines(sky['centers'], data[CODEX]['skills'], parse(RULES.with_name('disciplines.json').read_text()))
        star_repo={str(r['repository']):sid for sid,r in edition['byStar'].items() if r['role']=='public'}
        for key,prop in ((APPS,'entries'),('contributions.json','decisionTrail')):
            for i,x in enumerate(data[key][prop]):
                sid=route.get(x['projectKey']) if key==APPS else star_repo.get(str(x.get('repoId')))
                if sid and (sid,key,prop,i) not in seen:
                    add(sid,key,prop,i,'same numeric repository identity' if x.get('repoId')
                        else 'reviewed local project identity',x)
        # These editorial pairings never add a star or imply a book caused a decision.
        examples=data['profile.json'].get('practice',{}).get('examples',[])
        if examples:
            choices={(x['repoId'],x['date']) for x in data['contributions.json']['decisionTrail']}
            require(len(examples)==len(choices)==len(set(x['date'] for x in examples)) and
                    {(x['repoId'],x['date']) for x in examples}==choices,'review changed decision links')
            titles={b['id']:b for b in data[CAT]['items'] if b['category']=='books'}
            pairs={(r['repoId'],m['label']) for r in apps for m in r['leading'] if m['turns']>0}
            patterns={r['label'] for r in data[CODEX]['skills'] if r['personal']>0}
            for i,x in enumerate(examples):
                b=x['book']
                require(b['id'] in titles and titles[b['id']]['title']==b['title'] and
                        (x['repoId'],x['pattern']) in pairs and x['pattern'] in patterns,
                        'check the reading and skill evidence for '+x['date'])
                sid=star_repo.get(str(x['repoId']))
                if sid:
                    add(sid,'profile.json','practice/examples',i,'same numeric repository and dated decision',x)
                else:
                    unmatched.append(dict(document='profile.json',pointer='/practice/examples/'+str(i),
                                          reason='no exact public mapping for this repository'))
    linked={ref['pointer'] for refs in evidence.values() for ref in refs if ref['document']==PORT}
    only=[p['projectKey'] for p in data[PORT]['projects'] if p['projectKey'] not in route]
    require(len(linked)+len(only)+sum(r['document']==PORT for r in unmatched)==len(data[PORT]['projects']),
            'missing map or directory project')
    extra=dict(contributions=edition,profileDigest=book['presentation']['html']) if edition else {}
    return dict(schema='hapa.origins.index/1',**extra,source=packet['source'],file=FILE,
                digest=sha(body if body is not None else encode(packet)),route='#origins',
                paths=book['paths'],profiles=book['profiles'],principles=book['principles'],chapters=chapters,
                byStar=dict(evidence),unmatched=unmatched,topics=topics(data,chapters),
                rules=book['boundaries'],portrait=book['portrait'],
                directoryOnly=only,
                counts=dict(documents=len(data),files=len(packet['files']),media=len(data[CAT]['items']),
                            skills=len(data[CODEX]['skills']),builds=len(history),projects=len(data[PORT]['projects']),
                            experience=len(data[PAPER]['experience']),claims=len(data['claims.json']['claims']),
                            history=len(data['hapa-node-timeline.json']['entries']),apps=len(apps),
                            connectedNodes=sum(n['id'] in evidence for n in sky['nodes'])))


def attach(sky,packet,body=None):
    meta = binding(sky,packet,body)
    star = next(n for n in sky['nodes'] if n['id']=='living-resume')
    star.update(guide()['star'])
    star['lookup'] = star.get('lookup','').split(' · Calder Wong · CJ Wong')[0]+' · Calder Wong · CJ Wong · resume · résumé · work history · Skill Codex · proof map'
    star.update(sourceHash=packet['source']['revision'],demoReadme=packet['files']['README.md']['blob'])
    sky['origins'] = meta
    return sky


def embedded(body):
    require(len(body)<=BUDGET,'oversize source')
    return base64.b64encode(gzip.compress(body,compresslevel=7,mtime=0)).decode()


def check_pair(page,sky,body,updating=False):
    require(len(body)<=BUDGET and page.count(TAG)==1,'missing or large reading edition')
    value = page.split(TAG,1)[1].split('</script>',1)[0]
    with gzip.GzipFile(fileobj=io.BytesIO(base64.b64decode(value,validate=True))) as gz:
        require(gz.read(BUDGET+1)==body,'the embedded reading edition differs from the packet')
    packet = parse(body)
    old=sky['origins']
    require(sha(body)==old['digest'] and old['source']==packet['source'] and packet['schema']==FORMAT,
            'source edition digest or revision mismatch')
    if not updating:
        require(old==binding(sky,packet,body),'stale source links or editorial guide')
    else:
        # A new portrait or renamed milestone can require an accompanying guide change.
        # Verify the prior snapshot using its own links. The preview checks the new guide.
        for refs in old['byStar'].values():
            for ref in refs:
                select(packet,ref['document'],ref['pointer'])
    return packet


def attach_page(page,packet,body):
    """Regenerate embedded links on either a map update or a new résumé edition."""
    from projection import serialize
    require(page.count(KEY)==1,'missing atlas')
    pre,rest = page.split(KEY)
    raw,tail = rest.split('</script>',1)
    meta = parse(raw)
    sky = attach(meta['sky'],packet,body)
    return pre+KEY+serialize(meta)+'</script>'+tail, sky


def packet_at(path):
    require(not path.is_symlink() and 0<path.stat().st_size<=BUDGET,'unexpected source file')
    raw = path.read_bytes()
    return parse(raw),raw


def select(packet,document,pointer=''):
    obj = packet['records'][document]
    for part in pointer.strip('/').split('/') if pointer else ():
        if isinstance(obj,list):
            require(part.isdecimal(),'invalid list offset')
            obj = obj[int(part)]
        else:
            obj = obj[part.replace('~1','/').replace('~0','~')]
    return obj


def star_evidence(sky,packet,sid):
    row = next((r for k in ('nodes','annotations','inventory') for r in sky[k] if r['id']==sid),None)
    require(row is not None,'unknown star')
    links = sky['origins']['byStar'].get(sid,[])
    readings=list(dict.fromkeys(k for step in sky['origins']['chapters'] if sid in step['stars'] for k in step['links']))
    activity=sky['origins'].get('contributions',{}).get('byStar',{}).get(sid)
    return dict(star=row,activity=activity,source=packet['source'],rules=sky['origins']['rules'],
                readings={k:packet['records'][k] for k in readings},
                connections=[r for r in sky['edges'] if sid in (r['source'],r['target'])],
                records=[dict(**s,record=select(packet,s['document'],s['pointer'])) for s in links],
                claims=packet['records']['claims.json']['claims'])


def inject(html, body, once, splice):
    # Keep this seam repeatable even after a contributor has added another star.
    packet = parse(body)
    html,sky = attach_page(html,packet,body)
    if TAG not in html:
        html = once(html,KEY,TAG+'</script>\n'+KEY)
        html = once(html,'<title>Hapa · Ecosystem</title>','<title>Hapa · Ecosystem</title>\n'
                    '<link rel="alternate" type="text/html" href="agent-data.html" title="Current public evidence, counts and protocol links">\n'
                    '<link rel="alternate" type="application/json" href="ecosystem.json" title="Map, origin index and project links">\n'
                    '<link rel="alternate" type="application/json" href="Living-Resume.json" title="Living Résumé records and source manifest">\n'
                    '<meta name="description" content="Explore Hapa projects and their evidence. Read agent-data.html for current figures, source cutoffs and routes that work without JavaScript.">')
        html = once(html,'<body>','<body><noscript><p><a href="agent-data.html">Read current Constellations evidence and counts without JavaScript</a></p></noscript>')
        hooks = [
            ('if(primerReader.draw(route))return;','if(primerReader.draw(route))return;if(originsReader.draw(route))return;'),
            ('function titleOf(hash){','function titleOf(hash){\n if(originsReader.owns(hash))return "Calder’s work";'),
            ('${primerReader.routes()}</aside>','${originsReader.door()}${primerReader.routes()}</aside>'),
            ('<section class="tourGuides"><p><a href="../Hapa-Constellations-Demos.html">',
             '${originsReader.door("directory")}<section class="tourGuides"><p><a href="../Hapa-Constellations-Demos.html">'),
            ("${go}${!n.repo", "${originsReader.links(n)}${go}${!n.repo"),
            ('function constellationArt(n){','function constellationArt(n){\n if(n.id==="living-resume")return originsReader.art();'),
            ('function vignette(n){','function vignette(n){\n if(n.id==="living-resume")return originsReader.caseLink();'),
            ('${primerReader.guideIntro()}${skyGuide()}', '${primerReader.guideIntro()}${originsReader.door("directory")}${skyGuide()}'),
        ]
        for old,new in hooks:
            html = once(html,old,new)
    html = splice(html,TAG,'</script>',TAG+embedded(body))
    require(len(html.encode())<=25*MB,'atlas page budget exceeded')
    return html


def css():
    thumb = base64.b64encode(COVER.read_bytes()).decode()
    return ':root{--cj-sheet:url("data:image/jpeg;base64,'+thumb+'")}'


def listing(sky):
    if 'origins' not in sky:
        return []
    o = sky['origins']
    # A pre-measurement directory must still verify against its original routes during upgrade.
    path = ('[Node evidence](index.html#origins/nodes) · [Project history](index.html#origins/resume/builds) · '
            '[Design stories](index.html#origins/builds)' if 'contributions' in o else
            '[Professional experience](index.html#origins/work) · [Build history](index.html#origins/builds)')
    if 'directoryOnly' in o:
        path = '[All projects](index.html#origins/projects) · '+path
    return ['## The work behind Hapa',
            f'[Calder Wong’s full Living Résumé](index.html#origins) · {path} · [Skill Codex](index.html#origins/skills) · '
            '[Learning library](index.html#origins/learning) · [Evidence](index.html#origins/library) · '
            '[For agents](index.html#origins/agents)',
            f'Use [the reading edition]({FILE}) with the star links in [ecosystem.json](ecosystem.json). '
            f'The résumé source is [revision {o["source"]["revision"][:10]}]({GIT}/commit/{o["source"]["revision"]}). '
            'Each source keeps its own date. The record of a project is distinct from its current status.']


def context(s,primer,packet):
    return dict(schema='hapa.origins.context/1',map=s['meta'],protocol=primer,work=packet)


def reading_brief(d,primer,ids,activity=None,packet=None):
    """The browser's compact reading contract. No access to raw records or network."""
    stars={row['id']:(row,k,i) for k in ('nodes','annotations') for i,row in enumerate(d[k])}
    require(isinstance(ids,list) and 1<=len(ids)<=7 and
            all(isinstance(x,str) and x in stars for x in ids) and len(set(ids))==len(ids),
            'Choose one to seven different node or role IDs from this map.')
    guide=json.loads(RULES.with_name('brief.json').read_text(encoding='utf-8'))
    index=d['origins']
    chakra={c['id']:c['name'] for c in d['centers']}
    reference={r['id']:(r,i) for i,r in enumerate(d['inventory']) if r['layer']=='reference'}
    def key_of(row):
        return tuple(row.get(k) for k in ('source','target','status','reference','layer','label','what'))
    explanations={}
    for text in json.loads(RULES.with_name('connections.json').read_text(encoding='utf-8')):
        signature=key_of(text)
        explanations[signature]=None if signature in explanations else text['meaning']
    here,reading=None,[]
    for title,*steps in d['readingPaths']:
        keys=[x[0] for x in steps]
        if (len(set(keys))!=len(keys) or not all(k in stars or k in reference for k in keys)
                or [k for k in keys if k in stars]!=ids):
            continue
        here=[title,*(x for x in steps if x[0] in stars)]
        for pos,k in enumerate(keys,1):
            if k in stars:
                continue
            r,i=reference[k]
            reading.append(dict(id=k,title=r['name'],layer=r['layer'],summary=r['summary'],
                                position=pos,route=r['href'],pointer=f'/inventory/{i}',stable=r['stable']))
        break

    def take(items,limit):
        return dict(total=len(items),items=items[:limit])

    def key(s):
        return quote(s,safe="-_.!~*'()")

    def one(sid,j):
        n,k,i=stars[sid]
        refs=[]
        for r in index['byStar'].get(sid,[]):
            document,pointer=r['document'],r['pointer']
            route='#origins/record/'+key(document)+('/'+key(pointer) if pointer else '')
            refs.append(dict(document=document,pointer=pointer,title=r['title'],basis=r['basis'],route=route))
        portfolio=next((i for i,r in enumerate(refs) if r['document']=='github-portfolio.json'),0)
        if portfolio:
            refs.insert(0,refs.pop(portfolio))
        others=[{k:e[k] for k in ('source','target','status','label','reference')}
                for e in d['edges'] if (e['source']==sid and e['target'] not in ids)
                or (e['target']==sid and e['source'] not in ids)]
        m=index['contributions']['byStar'].get(sid)
        if m and activity:
            m=current_star(star_evidence(d,packet,sid),activity)['activity']
        recordings=[]
        primary=n.get('primaryAction')
        active=[] if n.get('actionOwner') else [primary] if primary else n.get('clips',[])
        prior=next(iter(n.get('clips',[])),None) if primary else None
        for token in active:
            clip=d['clips'].get(token)
            rid=clip.get('appId') if clip else None
            via_role=(rid in stars and token==primary and n.get('actionFrom')==rid
                      and stars[rid][0].get('actionOwner')==sid)
            if rid==sid or via_role:
                recordings.append(dict(id=token,title=clip['name'],recordedFor=rid,
                                       classification=clip.get('classification') or None,
                                       kind=clip.get('kind') or None,sha256=clip.get('digest') or None))
        return dict(id=sid,layer=n['layer'],name=n['name'],route=n['href'],chakra=chakra[n['center']],
                    question=n['question'],summary=n['summary'],why=n['why'],readingNote=here[j+1][1] if here else None,
                    example={'kind':n['exampleKind'],**n['example']},
                    demo=dict(coverage=n.get('demoCoverage') or None,actionOwner=n.get('actionOwner') or None,
                              earlierTour=prior,recordings=recordings),
                    source=dict(file='ecosystem.json',pointer=f'/{k}/{i}',stable=n['stable'],
                                githubId=n.get('githubId') or None,
                                repository=(n.get('repoLink') or None) if n.get('visibility')=='public' else None),
                    activity=dict(requestsNamingProject=m.get('requests'),replyOnly=m.get('replyOnly'),
                                  firstNamedInRequest=m.get('firstRequest') or None,
                                  lastNamedInRequest=m.get('lastRequest') or None,
                                  sourceRevision=m.get('revision') or None,route='#origins/project/'+sid,
                                  **({f:m[f] for f in ('edition','through','document','pointer')}
                                     if activity and 'edition' in m else {})) if m else None,
                    evidence=take(refs,3),otherConnections=take(others,2))

    import learning
    example={'illustration':learning.journey(d)} if set(ids)==set(learning.MEMORY) else {}
    links=[e for e in d['edges'] if e['source'] in ids and e['target'] in ids]
    counts={}
    for edge in links:
        label=edge['status']
        counts[label]=counts.get(label,0)+1
    goal=guide['goals'].get(','.join(ids),guide['custom']) if here else guide['custom']
    handoff=dict(**goal,counts=counts,meaning={k:guide['status'].get(k,'Check this status in the source edition.') for k in counts})
    return dict(**example,schema=guide['schema'],route='#origins/agents?stars='+','.join(map(key,ids)),
                readingPath=here[0] if here else None,purpose=guide['purpose'],
                edition=dict(mapDate=d['asOf'],contributionDate=index['contributions']['date'],
                             resumeRevision=index['source']['revision'],resumeSHA256=index['digest']),
                members=[one(sid,i) for i,sid in enumerate(ids)],readingReferences=reading,
                handoff=handoff,connections=links,
                connectionNotes=[dict(pointer='/edges/'+str(i),meaning=explanations.get(key_of(e)))
                                 for i,e in enumerate(d['edges']) if e['source'] in ids and e['target'] in ids],
                principles=[dict(id=c['id'],route=c['route'],principle=c['title'],meaning=c['lead'])
                            for c in primer['chapters']],
                interpretation=index['rules'],followUp=guide['followUp'])


def current_activity(s,packet):
    """The measured input edition and the original source packet have different owners."""
    if 'checkedActivity' in s:
        return s['checkedActivity']
    import skill_activity
    path=s['root']/'Hapa-Constellations'/skill_activity.NAME
    if not path.exists() and not path.is_symlink():
        return None
    keys=[row['projectKey'] for row in packet['records'][PORT]['projects']]
    return skill_activity.load(path,keys,RULES.parent)


def activity_keys(packet):
    keys=[entry['projectKey'] for entry in packet['records'][APPS]['entries']]
    require(len(keys)==len(set(keys)),'ambiguous activity project references')
    return json.dumps(keys,separators=(',',':')).replace('<',r'\u003c')


def checked_activity(page,root,packet):
    """Keep the offline browser, agent queries and source edition inseparable."""
    a=current_activity(dict(root=root),packet)
    if 'const activityProjects=' in page:
        require('const activityProjects='+activity_keys(packet)+';' in page,
                'activity pointers differ from the source edition')
    marker='const activityEdition='
    if marker not in page and not a:
        return None  # Original map export, before the skill sheet.
    value=json.dumps(a,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    require(page.count(marker)==1 and marker+value+';' in page,
            'Skill-Activity.json differs from the embedded activity. Rebuild the presentation.')
    return a


def display_topics():
    original=json.loads(RULES.with_name('disciplines.json').read_bytes())
    new=json.loads(RULES.with_name('activity-subjects.json').read_bytes())
    return {r['id']:r['name'] for group in [*(v['subjects'] for v in original.values()),*new.values()] for r in group}


def activity_title(topic_names,key):
    subject,activity=key.split('.')
    return activity.capitalize()+' · '+topic_names[subject]


def activity_summary(a):
    m=a['measurements']
    return dict(document='Skill-Activity.json',edition=a['edition'],asOf=a['through'],snapshot=a['snapshot'],
                scope='Human text inputs, across all roles and subjects. Count each input once for each of up to three activities.',
                personal=dict(inputs=m['textInputs'],threads=m['textConversations'],sentWords=m['inputWords'],
                              replyWords=m['textReplyWords'],paired=m['textPairs'],withoutReply=m['textInputs']-m['textPairs'],
                              undated=a['allText']['undated'],otherPlacements=m['nontext']),
                skills=dict(personal=len(a['skills']),crossConversation=sum(x['conversations']>1 for x in a['skills'].values())),
                actions={k:{p:x[p] for p in ('inputs','conversations','roles')} for k,x in a['actions'].items()},
                roles=a['roles'],withinHapa=dict(mentions=a['mentions']),
                read='origins --document Skill-Activity.json --pointer /actions/research',
                basis='Subjects attach to individual activities. Requests for assistance, actions in the message and first-person reports are separate. The archived contribution and topic files retain their own dates.')


def current_star(answer,a):
    previous=answer['activity']
    links=[r for r in answer['records'] if r['document']==APPS]
    if previous is None or not links:
        return answer
    require(len(links)==1,'ambiguous project activity')
    key=links[0]['record']['projectKey']
    entry=a['projects'][key]
    titles=display_topics()
    matches=[dict(label=activity_title(titles,k),id=k,turns=v)
             for k,v in sorted(entry['links'].items(),key=lambda pair:(-pair[1],pair[0]))]
    answer['activity']=dict(previous,requests=entry['inputs'],replyOnly=entry['responseOnly'],titleOnly=None,
            threads=entry['conversations'],firstRequest=entry['first'],lastRequest=entry['last'],
            firstReplyOnly=entry['responseFirst'],lastReplyOnly=entry['responseLast'],
            patterns=len(matches),months=entry['months'],leading=matches,through=a['through'],
            document='Skill-Activity.json',pointer='/projects/'+key,edition=a['edition'])
    return answer


def activity_search(a):
    titles=display_topics()
    for k in sorted(a['actions']):
        yield ('Skill-Activity.json','/actions/'+k,k.capitalize()+' · '+a['labels'][k],
               '#origins/tree?activity='+k,a['actions'][k])
    for k in sorted(a['skills']):
        yield ('Skill-Activity.json','/skills/'+k,activity_title(titles,k),
               '#origins/skills/'+k,a['skills'][k])


def directory(sky, key, projects=None):
    """Read the requested population. Keep the portfolio and map snapshots independent."""
    labels={'public':'Public source', 'private':'Private source · access required',
            'unlinked':'No repository linked', 'local':'Local project'}
    nodes=sky['nodes']
    rows=[]
    if key=='tools':
        for n in nodes:
            access=n.get('visibility') if n.get('repo') else 'unlinked'
            linked=[n['primaryAction']] if n.get('primaryAction') else n.get('clips')
            clip=linked[0] if n.get('demoCoverage')=='action' and linked else None
            rows.append(dict(id=n['id'],name=n['name'],access=access,label=labels.get(access,'Check source access'),
                             action='recording' if clip else 'demo' if n.get('demo') else 'explanation',
                             recording=clip,route=n['href']))
    else:
        require(key=='projects' and projects is not None,'choose tools or projects')
        # The public host supersedes its own older access label only.
        host=next((n for layer in ('nodes','annotations','inventory') for n in sky[layer]
                   if n['id']=='ecosystem-flowcraft'),{})
        for p in projects:
            own=str(p.get('repoId'))==str(host.get('githubId'))=='1477367327'
            access='public' if own and host.get('visibility')=='public' else p['access']
            rows.append(dict(id=p['projectKey'],name=p['name'],access=access,label=labels.get(access,'Check source access')))
    require(len(set(row['id'] for row in rows))==len(rows),'duplicate directory identity')
    return dict(population=key,label='Explore tools' if key=='tools' else 'Project history',
                total=len(rows),rows=rows)


def result(args,s,primer):
    if getattr(args,'directory',None):
        require(not args.pointer and args.offset==0 and args.limit is None,'Use a complete directory.')
        projects=None
        if args.directory=='projects':
            projects=packet_at(s['root']/'Hapa-Constellations'/FILE)[0]['records'][PORT]['projects']
        return directory(s['data'],args.directory,projects)
    index = s['data']['origins']
    if getattr(args,'trail',None) is not None or getattr(args,'card_examples',False):
        require(not args.pointer and args.offset==0 and args.limit is None,'Paging applies to source documents.')
        if getattr(args,'card_examples',False):
            return json.loads(RULES.with_name('plates.json').read_text(encoding='utf-8'))
        packet,_ = packet_at(s['root']/'Hapa-Constellations'/FILE)
        return reading_brief(s['data'],primer,args.trail,current_activity(s,packet),packet)
    packet,_ = packet_at(s['root']/'Hapa-Constellations'/FILE)
    a=current_activity(s,packet)
    if args.query is not None:
        return search(s,primer,packet,args.query,args.offset,args.limit or 20,activity=a)
    if args.star:
        answer=star_evidence(s['data'],packet,args.star)
        return current_star(answer,a) if a else answer
    if args.topic:
        graph=index['topics']
        link=graph['labels'][args.topic]
        return dict(source=index['source'],topic=args.topic,association=link,method=graph['method'],
                    skills=[packet['records'][CODEX]['skills'][i] for i in link['skills']],
                    apps=[packet['records'][APPS]['entries'][i] for i in link['apps']],
                    builds=[packet['records'][ARCH]['entries'][i-1] for i in link['builds']],
                    media=[r['id'] for r in packet['records'][CAT]['items']
                           if any(s['label']==args.topic for s in r['skills'])])
    if args.full:
        answer=context(s,primer,packet)
        if a:
            answer.update(activity=a,activitySummary=activity_summary(a))
        return answer
    if args.document:
        doc = args.document
        target=packet
        source=index['source']
        if doc=='Skill-Activity.json' and a:
            target=dict(records={doc:a})
            source={k:a[k] for k in ('schema','edition','through','snapshot')}
        require(doc in target['records'],'unknown source')
        value = select(target,doc,args.pointer)
        if args.limit is not None:
            require(1<=args.limit<=500 and args.offset>=0 and isinstance(value,list),'give an array pointer and valid page')
            return dict(source=source,rules=index['rules'],document=doc,pointer=args.pointer,
                        total=len(value),offset=args.offset,records=value[args.offset:args.offset+args.limit])
        return dict(source=source,rules=index['rules'],document=doc,pointer=args.pointer,record=value)
    require(not args.pointer and not args.offset and not args.limit,'supply a document')
    # Start with the measured record. The index also holds the full per-node joins.
    result = {}
    if 'contributions.json' in packet['records']:
        z = packet['records']['contributions.json']
        result['contribution'] = dict(document='contributions.json',asOf=z['asOf'],
            measuredUtc=z['measuredUtc'],scope=z['scope'],personal=z['conversations']['totals'],
            withinHapa=z['withinHapa'],nodes=z['ecosystem'],skills=z['skills'],cards=z['cards'],
            learning=z['learning'],definitions=z['definitions'])
    if 'practice' in packet['records']['profile.json']:
        result['practice']=dict(document='profile.json',pointer='/practice/examples',
                                count=len(packet['records']['profile.json']['practice']['examples']),
                                basis=packet['records']['profile.json']['practice']['basis'])
    if a:
        if 'contribution' in result:
            result['archivedContribution']=result.pop('contribution')
        result['contribution']=activity_summary(a)
    return dict(**result,index=index,documents=list(packet['records']),files=packet['files'])


def searchable(s,primer,packet,activity=None):
    """Yield the same search units and addresses as the atlas, without a disk index."""
    sky = s['data']
    for group in ('nodes','annotations','inventory'):
        for i,node in enumerate(sky[group]):
            yield ('ecosystem.json','/'+group+'/'+str(i),node['name'],node['href'],node)
    for i,c in enumerate(primer['chapters']):
        yield ('hapa-primer','/chapters/'+str(i),c['title'],c['route'],c)
    for i,c in enumerate(s['meta']['contracts']):
        yield ('atlas-data','/contracts/'+str(i),c['title'],'#io/'+c['id'],c)
    for i,c in enumerate(s['meta']['charts']):
        yield ('atlas-data','/charts/'+str(i),c['d']['title'],'#flow/'+str(c['i'])+'/0',c['d'])
    for i,x in enumerate(sky['edges']):
        yield ('ecosystem.json','/edges/'+str(i),x['label'],'#star/'+x['source'],x)
    for sid,x in sky['clips'].items():
        yield ('ecosystem.json','/clips/'+sid,x['name'],'#star/'+x['appId'],x)
    if activity:
        yield from activity_search(activity)
    for key,x in packet['records'].items():
        url='#origins/record/'+quote(key,safe='')
        body=packet['readings'][key]['text'] if key in packet['readings'] else x
        if isinstance(body,dict):
            header={}
            for name,child in body.items():
                if isinstance(child,list) and any(isinstance(it,dict) for it in child):
                    for i,item in enumerate(child):
                        p='/'+name.replace('~','~0').replace('/','~1')+'/'+str(i)
                        title=next((item.get(k) for k in ('name','title','label','company','app','statement','id','family')
                                    if item.get(k)),key) if isinstance(item,dict) else key
                        yield (key,p,title,url+'/'+quote(p,safe=''),item)
                else:
                    header[name]=child
            body=header
        yield (key,'',key,url,body)


def search(s,primer,packet,query,offset,limit,activity=None):
    require(query.strip() and 1<=limit<=500 and offset>=0,'provide search terms and a valid page')
    def fold(text):
        return ''.join(c for c in unicodedata.normalize('NFKD',text) if not '\u0300'<=c<='\u036f').lower()
    words=fold(query).split()
    found=[]
    total=0
    for key,ptr,title,route,body in searchable(s,primer,packet,activity):
        text=fold(key+' '+str(title)+' '+encode(body).decode())
        if all(word in text for word in words):
            if offset<=total<offset+limit:
                found.append(dict(document=key,pointer=ptr,title=title,route=route))
            total+=1
    result=dict(source=packet['source'],rules=s['data']['origins']['rules'],query=query,offset=offset,total=total,records=found)
    if activity:
        result['activitySource']={k:activity[k] for k in ('edition','through','snapshot')}
    return result
