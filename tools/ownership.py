"""Local exceptions are evidence about a particular registration, never a remote assignment."""
import configparser
from sources import Path, digest, read, re

DEMO='hapa-build-week-demo'
LOCAL={
 'black-horizon-reference-video':('hapa-black-horizon','Captioned 56-second reference composition','DESIGN.md'),
 'build-week-demo-hyperframes':(DEMO,'July 21 narrated demo composition','director-plan.json'),
 'build-week-demo-hyperframes-under-3m':(DEMO,'Separate short demo cut','director-plan.json'),
 'hapa-build-week-hyperframes-silent-v1':(DEMO,'July 17 silent captioned cut','director-plan.json'),
 'hapa-library-viewer':(None,'Local viewer derived from cortiz2894/showcase-images. Review licensing before distribution','README.md'),
 'hapa-raon-local-inference':('hapa-raon-local-inference','Local inference deployment with independent dependencies','HANDOFF.md'),
 'hapa-world-project-home':(None,'Project planning site with its own prototype record','hapa-prototype.json'),
 'linden-memory-adapter':('hapa-second-brain','Local memory adapter. Namespace access stays with its owner','PROTOCOL.md'),
 'ltc-dao-lab':('ltc-dao-lab','Private advisory research tool','SOURCE_GUIDE.md')
}

def resolve(rows,records):
    owners={}
    for r in rows:
        if r['kind']!='registered' or r['repos']: continue
        reg=records[r['uid']]
        name=reg['id']
        if name not in LOCAL: continue
        owner,role,source=LOCAL[name]
        manifest=Path(reg['path'])
        home=manifest.parent
        git=home/'.git'
        guide=home/('SOURCE_GUIDE.md' if name=='ltc-dao-lab' else 'README.md')
        files=[manifest,guide,home/source]
        if not all(p.is_file() for p in files+[git/'config',git/'HEAD',git/'refs/heads/main']): continue
        config=configparser.RawConfigParser(strict=False)
        config.read(git/'config')
        if any(s.lower().startswith(('remote ','include')) for s in config.sections()): continue
        data=read(manifest)
        hashes={str(p):digest(p.read_bytes()) for p in files}
        if hashes[str(manifest)]!=reg['sha'] or data.get('id')!=name or data.get('owner_id')!=owner: continue
        head=(git/'refs/heads/main').read_text().strip()
        if (git/'HEAD').read_text().strip()!='ref: refs/heads/main' or not re.fullmatch('[0-9a-f]{40}',head): continue
        entry=dict(registration=name,owner=owner or name,basis='owner_id' if owner else 'local manifest id only',
                   scope=role,manifest=str(manifest),guide=str(guide),sha256=hashes,localMain=head,
                   exception='No remote in local Git config. No verified repository binding.')
        owners[r['uid']]=r['ownerSource']=entry
        r['issues']=[x for x in r['issues'] if x!='Identify owning repository or document non-repository scope']
        r['next']=' · '.join(['Local source exception. '+role+'. Confirm remote custody before code changes',*r['issues']])
        r['links'].extend([['Local source · '+entry['owner'],guide.as_uri()],['Registration · '+name,manifest.as_uri()]])
    return owners
