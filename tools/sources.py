"""Owner inputs. Keep only discovery metadata. Never run workspace code."""
from pathlib import Path
from datetime import datetime, timezone
import hashlib, json, os, re, sqlite3, subprocess, urllib.request

def now():
    return datetime.now(timezone.utc).isoformat()

def digest(data):
    return hashlib.sha256(data).hexdigest()

def require(ok, reason):
    if not ok:
        raise ValueError(reason)

def read(path):
    return json.loads(path.read_bytes())

def gh(route):
    env = {k:os.environ[k] for k in ('HOME','PATH','GH_CONFIG_DIR','GH_TOKEN','GITHUB_TOKEN') if k in os.environ}
    env.update(GH_PROMPT_DISABLED='1', GH_NO_UPDATE_NOTIFIER='1', GH_HOST='github.com')
    return json.loads(subprocess.check_output(['gh','api',route], env=env, timeout=30,
                                             stderr=subprocess.DEVNULL))

def github(log):
    user = gh('user')
    require(user['login']=='calderwong','unexpected GitHub principal')
    result = {}
    pages = []
    log['github'] = dict(at=now(), principal=user['login'], scope='all affiliations, public/private/internal',
                         pages=pages, order='full_name asc', perPage=100)
    for page in range(1,101):
        rows = gh(f'user/repos?visibility=all&sort=full_name&direction=asc&per_page=100&page={page}')
        require(isinstance(rows,list),'bad GitHub page')
        pages.append(dict(page=page, count=len(rows), first=rows[0]['id'] if rows else None,
                          last=rows[-1]['id'] if rows else None, at=now()))
        for row in rows:
            k = str(row['id'])
            require(k not in result,'overlap across GitHub pages')
            result[k] = {key:row[key] for key in ('id','full_name','fork','archived','visibility','default_branch','description','pushed_at')}
        if len(rows)<100:
            break
    else:
        raise ValueError('GitHub page ceiling')
    owned = [r for r in result.values() if r['full_name'].startswith(user['login']+'/')]
    require(sum(r['visibility']=='public' for r in owned)==user['public_repos'],'public scope mismatch')
    private = sum(r['visibility']=='private' for r in owned)
    require(private and private==user.get('owned_private_repos',private),'private scope missing')
    require(result.get('1477367327',{}).get('visibility')=='private','private owner unavailable')
    log['github'].update(count=len(result),owned=len(owned),end='short page')
    return result

def registry(path, log):
    with sqlite3.connect(path.as_uri()+'?mode=ro',uri=True,timeout=6) as db:
        db.row_factory = sqlite3.Row
        db.execute('PRAGMA query_only=ON')
        db.execute('BEGIN')
        rows = list(db.execute("""select declared_node_id,revision,digest,record_json,created_at
            from node_registration_revisions as a where revision =
            (select max(revision) from node_registration_revisions where declared_node_id=a.declared_node_id)
            order by declared_node_id"""))
        discovery = [dict(i) for i in db.execute('select node_id,node_type,label,source_path,updated_at from hapa_nodes order by node_id')]
    db.close()
    records = {}
    for raw in rows:
        rec = json.loads(raw['record_json'])
        s = rec['source']
        require(raw['declared_node_id']==rec['nodeId'] and rec['derivedNodeId'] not in records,'registry collision')
        records[rec['derivedNodeId']] = dict(id=rec['nodeId'], name=s['label'], path=s['manifestPath'],
             sha=s['manifestSha256'], revision=raw['revision'], digest=raw['digest'], wiki=s['relativePath'],
             date=raw['created_at'], aliases=s['manifest'].get('aliases',[]))
    require(records and discovery,'empty registry')
    log['nexus'] = dict(at=now(),source=str(path), registered=len(records),discovery=len(discovery),
                        boundary='SQLite read transaction, all latest declared IDs and all hapa_nodes, no LIMIT')
    return records,discovery

def boards(root,log):
    data = {}
    for name,port,paths in [('quest',8768,[root/'config/projects']),('overwatch',5181,[root/'config/projects',root/'data/avatar-boards'])]:
        url = f'http://127.0.0.1:{port}/v1/projects'
        with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(url,timeout=35) as f:
            response = json.load(f)
        require(response['ok'] and set(response)=={'ok','projects'},'catalog contract changed')
        rows = response['projects']
        ids = {p['id'] for p in rows}
        files = {f.stem for d in paths for f in d.glob('*.json')}
        require(ids and len(rows)==len(ids) and ids==files,name+' incomplete vs live config')
        log[name] = dict(at=now(),url=url,count=len(ids),boundary='one unpaged response matched to all config IDs')
        for p in rows:
            info = data.setdefault(p['id'],dict(name=p['name'],active=p['active'],catalogs=[]))
            info['catalogs'].append(name)
            info['kind'] = (p.get('subject') or {}).get('kind','project')
            if name=='quest':
                info['events']=p['event_log_path']
                info['config']=p['config_path']
    dirs = {d.name for d in (root/'data').iterdir() if (d/'events.ndjson').is_file()}
    log['events']=dict(count=len(dirs),at=now(),boundary='all direct event directories',
                       unconfigured=sorted(dirs-set(data)),withoutLog=sorted(set(data)-dirs))
    for k in dirs-set(data):
        data[k]=dict(name=k,kind='events only',active=None,catalogs=[])
    return data

def checkout(path):
    marker=path/'.git'
    folder=marker
    if marker.is_file():
        folder=(path/marker.read_text().split('gitdir: ',1)[-1].strip()).resolve()
    common=folder
    if (folder/'commondir').is_file():
        common=(folder/(folder/'commondir').read_text().strip()).resolve()
    info=dict(root=str(path),kind='pointer' if marker.is_file() else 'clone',common=str(common),repos=[])
    if (folder/'HEAD').exists():
        info['ref']=(folder/'HEAD').read_text().strip()
    config=common/'config'
    if config.is_file():
        for name in re.findall(r'(?im)^\s*url\s*=\s*(?:https://|git@|ssh://git@)github\.com[/:]([\w.-]+/[\w.-]+)',config.read_text(errors='replace')):
            info['repos'].append(name.removesuffix('.git'))
    return info

SKIP=set('node_modules .venv venv __pycache__ Library .git .cache .build .swiftpm Pods target .next .gradle DerivedData .Trash .venv311 .venv312 __pycache__ Logs logs Temp TempCache cache Cache caches Caches media Media assets Assets images Images frames Frames clips Clips Artifacts textures Textures previews thumbnails captures renders .objects objects blobs shards chunks models weights snapshots'.split())

def workspaces(roots,records,log):
    # Scan even ignored working manifests. Never descend symlink targets or media bundles.
    files = {Path(r['path']) for r in records.values()}
    checkouts = {}
    count = 0
    def fail(e):
        raise e
    for root in roots:
        require(root.is_dir(), 'missing workspace '+str(root))
        for base,dirs,names in os.walk(root,onerror=fail):
            p=Path(base)
            count+=1
            require(count<500000,'workspace admission bound')
            if '.git' in dirs or '.git' in names:
                checkouts[base]=checkout(p)
            if 'hapa-node.json' in names:
                files.add(p/'hapa-node.json')
            depth=len(p.relative_to(root).parts)
            limit=3 if root.name in ('Desktop','worktrees') else 5
            dirs[:]=[d for d in dirs if depth<limit and d not in SKIP and not d.endswith(('.app','.photoslibrary','.bundle'))
                     and not re.fullmatch('[0-9a-fA-F]{2}|[0-9a-fA-F]{12,}',d)]
    manifests=[]
    errors=[]
    for f in sorted(files):
        try:
            require(f.stat().st_size<=1024*1024,'oversize manifest')
            b=f.read_bytes()
            m=json.loads(b)
            if m.get('contract')=='hapa.protocol-index/v1':
                log.setdefault('protocolIndexes',[]).append(str(f))
                continue
            mid=m.get('id') or m.get('canonical_id') or m.get('node_id') or m.get('node_type')
            require(isinstance(mid,str) and mid,'no declared ID')
            board=f.parent/'.hapa/board.json'
            binding=read(board).get('project',{}).get('id') if board.is_file() else None
            if (f.parent/'.git').exists():
                checkouts.setdefault(str(f.parent),checkout(f.parent))
            manifests.append(dict(id=mid,path=str(f),name=m.get('name') or m.get('display_name') or mid,
                kind=m.get('kind','manifest'),sha=digest(b),board=binding,
                **{k:m[k] for k in ('type','recordType','node_type','entity_type','artifactType') if isinstance(m.get(k),str)},
                **{k:True for k in ('avatar_id','persona_id','profile_id','character_sheet_id','videoOf','derivativeOf','instance_id') if m.get(k)},
                aliases=m.get('aliases',[]),role=str(m.get('intention') or m.get('description') or '')[:350]))
        except (OSError,ValueError,AttributeError) as e:
            errors.append(dict(path=str(f),error=type(e).__name__,next='Resolve native manifest or previous workspace path'))
    log['workspaces']=dict(at=now(),roots=list(map(str,roots)),boundary='registered paths plus directory depth 0..3 Desktop/worktrees, 0..5 Codex, exclude hash buckets, no symlinks or app bundles',
        skip=sorted(SKIP),directories=count,manifests=len(manifests),checkouts=len(checkouts),exceptions=errors)
    require(manifests,'working manifests unavailable')
    return manifests,checkouts

def remote_declarations(repos,log):
    """Batch source identity witnesses. Failure of a ref never erases a repository."""
    items=list(repos.items())
    batches=[]
    for start in range(0,len(items),20):
        group=items[start:start+20]
        fields=[]
        for k,v in group:
            owner,name=v['full_name'].split('/')
            fields.append('r'+k+':repository(owner:'+json.dumps(owner)+',name:'+json.dumps(name)+'){databaseId object(expression:"HEAD:hapa-node.json"){... on Blob{oid text}}}')
        env={k:os.environ[k] for k in ('HOME','PATH','GH_CONFIG_DIR','GH_TOKEN','GITHUB_TOKEN') if k in os.environ}
        env.update(GH_PROMPT_DISABLED='1',GH_NO_UPDATE_NOTIFIER='1',GH_HOST='github.com')
        response=subprocess.run(['gh','api','graphql','-f','query=query{'+ ' '.join(fields)+'}'],
                                capture_output=True,timeout=30,env=env)
        data=json.loads(response.stdout)['data']
        require(data and not response.returncode,'GitHub identity batch unavailable')
        batches.append(dict(at=now(),offset=start,count=len(group)))
        for k,v in group:
            result=data['r'+k]
            require(str(result['databaseId'])==k,'GitHub numeric identity changed')
            blob=result['object']
            v['manifest']=None
            if blob:
                try:
                    m=json.loads(blob['text'])
                    v['manifest']=dict(id=m.get('id') or m.get('node_id') or m.get('canonical_id'),oid=blob['oid'])
                except (ValueError,TypeError,KeyError,AttributeError):
                    v['manifest']=dict(id=None,error='unreadable manifest')
    log['remoteIdentity']=dict(boundary='HEAD:hapa-node.json in batches of 20, no code execution',batches=batches)
