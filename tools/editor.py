"""Select a pair for private reading only. Never write into generator outputs."""
import argparse, base64, fcntl, json, os, re, sys
from pathlib import Path
from sources import read, require, digest

INDEX='Hapa-Constellations/index.html'
DEMOS='Hapa-Constellations-Demos.html'

def verify_films(target):
    atlas=target/'Hapa-Constellations'
    sky=read(atlas/'ecosystem.json')
    page=(target/INDEX).read_text()
    marker='const mediaReels='
    require(marker in page,'missing owner reels')
    reels=json.JSONDecoder().raw_decode(page.split(marker,1)[1])[0]
    count=0
    for item in read(target/'queue.json').values():
        film=item.get('original') or {}
        if film.get('column')!='done': continue
        key=film['edition']['key']
        clip=sky['clips'][key]
        require(film['proof']['status']=='passed' and clip['appId']==film['node']
                and clip['digest']==film['edition']['digest'],'film proof changed '+key)
        for field,section,suffix in [('digest','assets','.mp4'),('posterDigest','poster','.jpg')]:
            sha=clip[field]
            require(re.fullmatch('[a-f0-9]{64}',sha),'invalid media hash')
            if clip.get('delivery')=='relative':
                data=(atlas/'Clips'/(sha+suffix)).read_bytes()
            else:
                data=base64.b64decode(reels[section][key],validate=True)
            require(digest(data)==sha,'changed '+section+' for '+key)
        count+=1
    return count

def select(config,action,key,expected):
    root=config.resolve().parent
    require(root.stat().st_mode & 0o077 == 0 and not any((p/'.git').exists() for p in [root,*root.parents]),'private directory required')
    original=Path(read(config)['outputs']).resolve(strict=True)
    link=root/'editor'
    with (root/'run.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        require(link.is_symlink() or not link.exists(),'editor path occupied')
        prior=os.readlink(link) if link.is_symlink() else ''
        previous='original' if prior==str(original) else (prior or 'unset')
        require(expected==previous,'editor selection changed')
        require(previous in ('unset','original') or re.fullmatch('[0-9a-f]{20}',previous),'foreign selector')
        verified=None
        if action=='restore':
            target=original
            ready=False
        else:
            state=read(root/'status.json')
            require(state['status']=='RECONCILED' and re.fullmatch('[0-9a-f]{20}',key)
                    and state['candidate']==key and os.readlink(root/'current')==key,'refresh candidate first')
            target=root/key
            require(not target.is_symlink(),'expected pinned candidate')
            files=state['hashes']
            require({INDEX,DEMOS,'queue.json','crosswalk.json'}<=files.keys(),'missing projection hashes')
            for rel,sha in files.items():
                require(digest((target/rel).read_bytes())==sha,'projection changed '+rel)
            verified=verify_films(target)
            require(verified==state['counts']['before']['done'],'finished film count changed')
            edition=state['inputs']['edition']
            for src,sha in edition['sha256'].items():
                require(digest(Path(src).read_bytes())==sha,'editor inputs advanced. Refresh after shotlist-check')
            require({(original/INDEX).resolve(),(original/DEMOS).resolve()}<={Path(x).resolve() for x in edition['sha256']},'different editor root')
            checks=edition['ownerChecks']
            ready=all(checks.get(x) is True for x in ('atlas','queue','board'))
            if action=='select':
                require(ready,'preview only. Wait for matching editorial and shot list receipts')
        require(all((target/x).is_file() for x in (INDEX,DEMOS)),'missing delivery')
        if action!='check':
            temp=root/'editor.pending'
            require(not temp.exists() and not temp.is_symlink(),'inspect interrupted selection')
            temp.symlink_to(original if target==original else key)
            temp.replace(link)
        return dict(action=action,previous=previous,target=str(target),ownerChecksAligned=ready,verifiedFilms=verified,
                    index=str(link/INDEX)+'#index',demos=str(link/DEMOS))

if __name__=='__main__':
    os.umask(0o077)
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('config',type=Path)
    parser.add_argument('action',choices=['check','preview','select','restore'])
    parser.add_argument('--candidate',default='')
    parser.add_argument('--expected',required=True,help='unset, original, or previous private candidate ID')
    args=parser.parse_args()
    try:
        print(json.dumps(select(args.config,args.action,args.candidate,args.expected)))
    except (KeyError,ValueError,OSError) as exc:
        print(json.dumps(dict(action=args.action,held=str(exc))))
        sys.exit(2)
