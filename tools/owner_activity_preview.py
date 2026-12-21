"""Build the real downloadable map with a private, coherent human-activity edition.

Only the existing aggregate schema, derived project-role counts and validated
daily figures reach the renderer. This command has no publication mode.
"""
import argparse
import ctypes
import hashlib
import json
import os
from pathlib import Path
import tempfile

import atlas
import delivery
import journeys
import origins
import portable
import project_roles
import public_state
from publish_resume_metrics import validate as validate_metrics
import skill_activity

SITE=atlas.ROOT/atlas.BASE
MB=1024**2
check=atlas.check


def private(folder):
    check(folder.is_absolute() and folder.resolve(strict=True)==folder and folder.is_dir() and
          folder.stat().st_uid==os.getuid() and not folder.stat().st_mode&0o077 and
          all(not (p/'.git').exists() for p in (folder,*folder.parents)),
          'Use a private owner directory outside Git')


def owner_sources(owner,metrics):
    private(owner)
    private(metrics.parent)
    pin=owner/'current-skills.private.json'
    head=atlas.parse(atlas.reads(pin,32768))
    eid=head['edition']
    index=project_roles.pinned(owner,eid)
    keys=[p['projectKey'] for p in atlas.parse(atlas.reads(SITE/origins.FILE,origins.BUDGET))
          ['records'][origins.PORT]['projects']]
    path=owner/('skills-'+eid[:18]+'.private.aggregate.json')
    activity=skill_activity.load(path,keys,journeys.ART)
    check(activity['edition']==eid,'mismatched activity selection')
    roles=project_roles.aggregate(activity,index)
    del index
    check(atlas.parse(atlas.reads(pin,32768))==head,'the owner changed during preparation')
    daily=validate_metrics(atlas.parse(atlas.reads(metrics,8192)))
    overrides={skill_activity.NAME:json.dumps(activity,ensure_ascii=False,separators=(',',':')).encode(),
               'Resume-Metrics.json':daily}
    state=public_state.current(SITE,overrides)
    return dict(activity=activity,roles=roles,daily=state['daily']),overrides,state,head


def render(snapshot,overrides):
    original=delivery.expand((SITE/'index.html').read_text(),SITE)
    full=journeys.render(original,snapshot=snapshot)
    # Python gzip implementations may encode different OS header bytes.
    # Compare decompressed records with the approved packet on both sides,
    # then retain even the archived compression envelope verbatim.
    profile=atlas.reads(SITE/origins.FILE,origins.BUDGET)
    sky=atlas.parse(atlas.reads(SITE/'ecosystem.json',4*MB))
    for html in (original,full):
        origins.check_pair(html,sky,profile)
    preserved=original.split(origins.TAG)[1].split('</script>')[0]
    full=journeys.splice(full,origins.TAG,'</script>',origins.TAG+preserved)
    # The original source packet, verified map, primer and shell are immutable.
    for marker in (origins.KEY,origins.TAG,journeys.PRIMER_TAG,'<script id="shell" type="text/plain">'):
        check(original.count(marker)==1 and full.count(marker)==1 and
              original.split(marker)[1].split('</script>')[0]==full.split(marker)[1].split('</script>')[0],
              'unexpected source change in presentation')
    portable.guard(full)
    check(len(full.encode())<=25*MB,'offline page size')
    page,members=delivery.split(full)
    files=dict(overrides)
    files['index.html']=page.encode()
    files['agent-data.html']=public_state.render_lab_context(public_state.render_agent_page(SITE,overrides))
    for name,body in delivery.changes(SITE,members):
        files[name]=body
    return files


def clone(source,target):
    """Keep the reviewed bundled media in shared APFS blocks with independent inodes."""
    libc=ctypes.CDLL(None,use_errno=True)
    if not getattr(libc,'clonefile',None):
        raise ValueError('An APFS clone-capable volume is required for the private offline bundle')
    fn=libc.clonefile
    fn.argtypes=[ctypes.c_char_p,ctypes.c_char_p,ctypes.c_uint]
    fn.restype=ctypes.c_int
    if fn(os.fsencode(source),os.fsencode(target),1)!=0:
        raise OSError(ctypes.get_errno(),'Could not reuse the existing display asset on this volume')
    check(source.stat().st_size==target.stat().st_size and not target.samefile(source),'clone mismatch')


def verify(root,snapshot,state):
    site=root/atlas.BASE
    read=atlas.read_edition(root)
    check(read['checkedActivity']==snapshot['activity'],'incorrect activity revision')
    check(public_state.current(site)==state and (site/'agent-data.html').read_bytes()==
          public_state.render_lab_context(public_state.render_agent_page(site)),'agent state drift')
    check((site/origins.FILE).read_bytes()==(SITE/origins.FILE).read_bytes() and
          (site/'ecosystem.json').read_bytes()==(SITE/'ecosystem.json').read_bytes(),
          'changed historical profile or sky')
    html=delivery.expand((site/'index.html').read_text(),site)
    for marker,key in (('const projectData=','roles'),('const offlineDaily=','daily')):
        check(html.count(marker)==1,'ambiguous '+key)
        value,_=json.JSONDecoder().raw_decode(html.split(marker,1)[1])
        check(value==snapshot[key],'incorrect linked '+key)
    check(atlas.parse((root/project_roles.NAME).read_bytes())==snapshot['roles'],'wrong project counts')
    return dict(edition=state['activity']['edition'],profilePreserved=True,state=state,
                pageSha256=hashlib.sha256((site/'index.html').read_bytes()).hexdigest(),
                projectRoleLinks=sum(map(len,snapshot['roles']['projects'].values())))


def build(owner,metrics,out):
    private(out.parent)
    check(not out.is_symlink() and out.name not in ('.','..') and out.resolve()==out,'invalid destination')
    snapshot,overrides,state,head=owner_sources(owner,metrics)
    if out.exists():
        private(out)
        return verify(out,snapshot,state)
    files=render(snapshot,overrides)
    source=[p for p in SITE.rglob('*') if p.relative_to(SITE).as_posix() not in files]
    source.extend(atlas.ROOT/name for name in (atlas.PROOF,atlas.Demos))
    check(all(not p.is_symlink() and (p.is_file() or p.is_dir()) for p in source),'untrusted bundle member')
    roles=atlas.compact(snapshot['roles'])
    added=sum(map(len,files.values()))+len(roles)
    check(added<=76*MB and added+sum(p.stat().st_size for p in source if p.is_file())<=128*MB,
          'private preview size limit')
    with tempfile.TemporaryDirectory(dir=out.parent,prefix='.activity-') as temp:
        tmp=Path(temp)/'edition'
        for p in source:
            if p.is_dir():
                continue
            target=tmp/p.relative_to(atlas.ROOT)
            target.parent.mkdir(parents=True,exist_ok=True)
            clone(p,target)
        for name,body in files.items():
            p=tmp/atlas.BASE/name
            p.parent.mkdir(parents=True,exist_ok=True)
            with p.open('xb') as f:
                f.write(body)
        (tmp/project_roles.NAME).write_bytes(roles)
        result=verify(tmp,snapshot,state)
        check(head==atlas.parse(atlas.reads(owner/'current-skills.private.json',32768)) and
              not out.exists() and not out.is_symlink(),'selection or target changed before delivery')
        tmp.rename(out)
    return dict(result,generatedBytes=added)


if __name__=='__main__':
    os.umask(0o077)
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--owner',type=Path,required=True)
    p.add_argument('--metrics',type=Path,required=True)
    p.add_argument('--out',type=Path,required=True)
    a=p.parse_args()
    print(json.dumps(build(a.owner,a.metrics,a.out),ensure_ascii=True,sort_keys=True))
