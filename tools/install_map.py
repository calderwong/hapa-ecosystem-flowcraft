"""Local single-writer cutover. Link immutable files and replace only verified inputs."""
import argparse
import fcntl
from zipfile import ZipFile, ZIP_DEFLATED
from map_view import Path, BASE, Demos, os, read, save, check, sha, hashlib

archive=BASE+'-Private.zip'
guide=BASE+'-Quests.html'
queue='demo-roster.private.json'

def archive_budget(config):
    """Require an explicit incremental allocation for a larger private preview set."""
    mib=config.get('archiveMiB',36)
    check(type(mib) is int and 0<mib<=48,'invalid archive allocation')
    return mib*1024**2

def replace(src,dst,expected):
    check(sha(src)==expected,'changed source '+str(src.name))
    tmp=dst.with_name('.'+dst.name+'.install')
    if not tmp.exists(): os.link(src,tmp)
    check(sha(tmp)==expected,'pending link mismatch')
    tmp.replace(dst)
    check(sha(dst)==expected,'destination mismatch')

def cut(root,restore):
    cfg=read(root/'inputs.json')
    out=Path(cfg['out'])
    back=root/'rollback'
    stage=root/'staged'
    prior=cfg['rollback'].copy()
    prior[queue]=cfg['rosterSha']
    live_queue=root.parent/'screening'/queue
    def old(k):
        return Path(cfg['roster']) if k==queue else back/k
    def dest(k):
        return live_queue if k==queue else out/k
    for k,h in prior.items():
        check(sha(old(k))==h,'rollback unavailable '+k)
    intent=root/'replace.private.json'
    entry=BASE+'/index.html'
    if not intent.exists():
        check(not restore,'no cutover')
        for k,h in prior.items():
            if k!='board.json': check(sha(dest(k))==h,'input moved '+k)
        check(sha(root.parent/'screening'/'board.json')==prior['board.json'],'board drift')
        result=read(root/'visual.json')
        check(result['html']==sha(stage/entry),'need fresh browser receipt')
        files=sorted([f.relative_to(stage).as_posix() for f in (stage/BASE).rglob('*') if f.is_file()])+[Demos]
        source=BASE+'/Living-Resume.json'
        if source in files:
            from atlas import read_edition
            read_edition(stage)  # check the digest and all record links before installation
        check(sum((stage/f).stat().st_size for f in files if f!=source and prior.get(f)!=sha(stage/f))<=31*1024**2,'staging budget')
        assets={f:sha(stage/f) for f in files}
        limit=archive_budget(cfg)
        with ZipFile(stage/archive,'w',ZIP_DEFLATED,compresslevel=6) as z:
            for k in files:
                z.write(stage/k,k)
                check(z.fp.tell()<limit,'archive budget')
            z.write(back/guide,guide)
        check((stage/archive).stat().st_size<limit,'archive budget')
        with ZipFile(stage/archive) as z:
            check(set(z.namelist())==set(files)|{guide},'archive coverage')
            for k,h in {**assets,guide:prior[guide]}.items():
                check(hashlib.sha256(z.read(k)).hexdigest()==h,'archive member '+k)
        assets[archive]=sha(stage/archive)
        assets[queue]=sha(stage/queue)
        changes={k:h for k,h in assets.items() if prior.get(k)!=h}
        check(all(k in prior or k==source or k.startswith(BASE+'/Clips/') for k in changes),'unexpected addition')
        save(intent,dict(changes=changes,assets=assets,prior=prior))
    job=read(intent)
    check(job['prior']==prior,'wrong rollback edition')
    changes=job['changes']
    first_packet=BASE+'/Living-Resume.json'
    for k,h in job['assets'].items():
        dst=dest(k)
        if k==first_packet and k not in prior:
            # A restore to a pre-reader edition must also restore its membership.
            # Never detach a separate owner file, even with identical content.
            src=stage/k
            check(not src.is_symlink() and src.is_file() and sha(src)==h,'missing staged reading edition')
            check(not dst.is_symlink() and (not dst.exists() or dst.samefile(src)),
                  'unowned reading edition')
        check((sha(dst) if dst.is_file() else None) in (h,prior.get(k)),'newer owner data '+k)
    order=sorted(changes,key=lambda k:0 if '/Clips/' in k else 2 if k==entry else 1)
    if restore: order=order[::-1]
    for k in order:
        if restore and k not in prior:
            if k==first_packet and dest(k).exists():
                # Remove only our own installed hard link. Preserve the staged record.
                src=stage/k
                check(not dest(k).is_symlink() and dest(k).samefile(src) and
                      src.stat().st_nlink>=2 and sha(src)==changes[k], 'changed reading edition')
                dest(k).unlink()
            continue  # leave unreferenced clips under existing custody
        h=prior[k] if restore else changes[k]
        if dest(k).is_file() and sha(dest(k))==h: continue
        replace(old(k) if restore else stage/k,dest(k),h)
    state=dict(restore=restore,html=sha(out/entry),archive=sha(out/archive),queue=sha(live_queue),
               coverage=read(out/BASE/'ecosystem.json').get('coverage'),ledger=sha(intent))
    save(root/('restored.json' if restore else 'delivered.json'),state)
    print(state)

if __name__=='__main__':
    os.umask(0o077)
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('root',type=Path)
    p.add_argument('--restore',action='store_true')
    args=p.parse_args()
    with (args.root/'.writer.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        cut(args.root.resolve(),args.restore)
