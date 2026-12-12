"""Build an owner-private candidate from one frozen set of live observations."""
from sources import *
import fcntl, sys, tempfile, signal

def collect(c,log):
    repos=github(log)
    remote_declarations(repos,log)
    records,discovery=registry(c['db'],log)
    boards_live=boards(c['kanban'],log)
    manifests,checkouts=workspaces(c['roots'],records,log)
    launch=read(c['launch'])['nodes']
    instances=read(c['instances'])['nodes']
    log['deployment']=dict(at=now(),boundary='complete launch definitions and saved service observations, no health probes',
        paths=[str(c['launch']),str(c['instances'])],launches=len(launch),observations=len(instances))
    refs={}
    for name in ['hapa-language','hapa-image-forge','hapa-puppet-pipeline','hapa-raw-library-intelligence']:
        try:
            branches=[]
            for page in range(1,21):
                part=gh(f'repos/calderwong/{name}/branches?per_page=100&page={page}')
                branches.extend(part)
                if len(part)<100: break
            else: raise ValueError('branch ceiling')
            refs[name]={b['name']:b['commit']['sha'] for b in branches}
        except Exception:
            refs[name]={}
    log['branches']=dict(at=now(),boundary='100/page through short page, unknown on failure',refs=refs)
    info={}
    for branch,sha in refs['hapa-language'].items():
        if branch=='main' or re.search('recover|reconcil|rescue',branch):
            try:
                batch=gh('repos/calderwong/hapa-language/commits/'+sha+'/check-runs?per_page=100')
                info[branch]=dict(sha=sha,total=batch['total_count'],checks=[(a['name'],a['conclusion']) for a in batch['check_runs']])
            except Exception:
                info[branch]=dict(sha=sha,checks=None)
    for name,entry in info.items():
        if name=='main': continue
        try:
            cmp=gh('repos/calderwong/hapa-language/compare/'+info['main']['sha']+'...'+entry['sha'])
            entry['comparison']=str(cmp['ahead_by'])+' ahead, '+str(cmp['behind_by'])+' behind main'
        except Exception:
            entry['comparison']='compare unavailable'
    log['languageChecks']=info
    for key,co in checkouts.items():
        co['repoIds']=[k for k,v in repos.items() if v['full_name'].lower() in {n.lower() for n in co['repos']}]
        co['manifestIds']=[m['id'] for m in manifests if str(Path(m['path']).parent)==key]
        if not co['repoIds']:
            co['next']='Check remote custody or confirm local reference'
        elif not co['manifestIds']:
            co['next']='Resolve repository role before treating as a node'
    return dict(repos=repos,records=records,discovery=discovery,boards=boards_live,manifests=manifests,
                checkouts=checkouts,launches={key:{k:v.get(k) for k in ('canonical_id','source_manifest','aliases')} for key,v in launch.items()},instances=[{k:v for k,v in i.items() if k in
                ('node_id','instance_id','service_type','display_name','updated_at','last_seen')} for i in instances])

def atomic(path,data):
    tmp=path.with_suffix('.pending')
    tmp.write_text(json.dumps(data,ensure_ascii=False,indent=1))
    tmp.replace(path)

def run(config,project=None):
    os.umask(0o077)
    root=config.resolve().parent
    require(root.stat().st_mode & 0o077 == 0,'use owner-only directory')
    require(not any((p/'.git').exists() for p in [root,*root.parents]),'private output must be outside Git')
    lock=(root/'run.lock').open('a')
    fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    log={'started':now()}
    status=root/'status.json'
    atomic(status,dict(status='PARTIAL',reason='pending or interrupted',inputs=log))
    try:
        c={k:[Path(x) for x in v] if k=='roots' else Path(v) for k,v in read(config).items()}
        raw=collect(c,log)
        if project is None:
            from projection import build as project
        files,links,counts=project(c,raw,log)
        previous=root/'current/queue.json'
        if previous.is_file():
            current=json.loads(files['queue.json'])
            for legacy,item in read(previous).items():
                film=item.get('original') or {}
                if film.get('column')=='done':
                    fresh=current.get(legacy,{}).get('original') or {}
                    require(fresh.get('column')=='done','owner verification needed for retired film '+legacy)
                    if fresh.get('edition')!=film.get('edition') or current[legacy]['stable']!=item['stable']:
                        current[legacy]['prior']={k:item[k] for k in ('stable','original')}
                    elif item.get('prior'):
                        current[legacy]['prior']=item['prior']
            files['queue.json']=json.dumps(current,ensure_ascii=False).encode()
        hashes={name:digest(data) for name,data in files.items()}
        key=digest(b''.join(data for data in files.values()))[:20]
        used=sum(p.lstat().st_size for p in root.rglob('*') if not p.is_symlink())
        require(used+sum(map(len,files.values()))+2**20<128*2**20,'128 MiB candidate budget, review retained candidates')
        final=root/key
        if not final.exists():
            stage=Path(tempfile.mkdtemp(dir=root,prefix='.building-'))
            for rel,data in files.items():
                path=stage/rel
                path.parent.mkdir(exist_ok=True,parents=True)
                path.write_bytes(data)
                require(path.read_bytes()==data,'candidate readback')
            for rel,target in links.items():
                require(target.exists(),'missing linked asset '+rel)
                (stage/rel).symlink_to(target)
            stage.rename(final)
        tip=root/'current.pending'
        if tip.is_symlink(): tip.unlink()
        tip.symlink_to(key)
        tip.replace(root/'current')
        state=dict(status='RECONCILED',at=now(),candidate=key,hashes=hashes,counts=counts,inputs=log)
        atomic(status,state)
        print(json.dumps({k:v for k,v in state.items() if k!='inputs'}))
        return 0
    except Exception as e:
        state=dict(status='PARTIAL',at=now(),error=type(e).__name__,reason=str(e)[:350],inputs=log)
        atomic(status,state)
        print(json.dumps({k:v for k,v in state.items() if k!='inputs'}))
        return 2
    finally:
        lock.close()

if __name__=='__main__':
    def expired(*args): raise TimeoutError('collection lease elapsed')
    signal.signal(signal.SIGALRM,expired)
    signal.alarm(210)
    sys.exit(run(Path(sys.argv[1])))
