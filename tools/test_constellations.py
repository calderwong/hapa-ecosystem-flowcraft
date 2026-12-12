"""Offline identity, surface and preservation regressions."""
import json,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import constellations as cli
from crosswalk import reconcile
from projection import adapt,queue
from sources import github, digest
from identity import plan, promote
from editor import select, INDEX, DEMOS
from ownership import resolve
from procedural import TARGETS, pin, LIBRARY, WW

def repo(i,name):
    return dict(id=i,full_name='calderwong/'+name,visibility='private',default_branch='main',
                description='Source',fork=False,archived=False,pushed_at='fixture')

class Inventory(unittest.TestCase):
    def test_join(self):
        new=repo(7,'hapa-new')
        old=repo(8,'another-name')
        old['manifest']={'id':'original'}
        data=dict(records={'stable:'+k:dict(id=k,name=k,path='/'+k+'/hapa-node.json',aliases=['alternate'],
                  sha='1',wiki=k) for k in ['original','nexus-only']},repos={'7':new,'8':old},
                  boards={'project-only':dict(name='Unresolved',kind='project',catalogs=['quest'])},
                  discovery=[],checkouts={},manifests=[dict(id='original',name='Renamed',aliases=['Old'],kind='node',
                  role='',path='/original/hapa-node.json',sha='1',board=None)])
        sky=dict(nodes=[dict(id='original-card',name='Original',githubId='8',center=4,group='discover')],
                 groups={'discover':dict(center=4)},centers=[dict(id=4,name='Execution')])
        rows,declared,stars=reconcile(data,sky['nodes'])
        self.assertEqual({r['uid'] for r in rows},{'github:7','stable:original','stable:nexus-only','board:project-only'})
        self.assertIs(stars['original-card'],declared['original'])
        self.assertIn('Old',declared['original']['aliases'])
        adapt(sky,rows,data)
        self.assertEqual(len(sky['nodes']),4)
        self.assertTrue(any(n.get('githubId')=='7' and n['visibility']=='private' for n in sky['nodes']))
        template='<article id="film-original-card" data-stage="ready"><em>Queued</em><a href="Hapa-Constellations/index.html#star/original-card">Open the card</a></article></section>\n<p id="empty"'
        page=queue(template,sky,rows,{'original-card':dict(column='in_progress')})
        self.assertIn('In progress',page)
        for n in sky['nodes']:
            self.assertIn('data-uid="'+n['stable']+'"',page)
            self.assertIn('id="film-'+n['id']+'"',page)

    def test_workstream_git_alias(self):
        co=dict(root='/game/outputs',common='/game/outputs/.git',repos=[])
        raw=dict(records={},repos={},boards={},discovery=[],manifests=[],checkouts={co['root']:co})
        rows,_,_=reconcile(raw,[],[dict(id='hapa-rooms',name='Rooms',summary='A room',artifact='room.html',sources=['/game/outputs/discovery.json'])])
        self.assertEqual(len(rows),1)
        self.assertEqual(co['workstream'],'hapa-rooms')
        self.assertIn(co['root'],rows[0]['evidence'])

    def test_pagination(self):
        first=[repo(i,'hapa-test-'+str(i)) for i in range(100)]
        last=repo(1477367327,'hapa-ecosystem-flowcraft')
        with patch('sources.gh',side_effect=[dict(login='calderwong',public_repos=0),first,[last]]):
            log={}
            self.assertEqual(len(github(log)),101)
            self.assertEqual([p['count'] for p in log['github']['pages']],[100,1])

    def test_promotion_types(self):
        rows=[]; review={}; manifests=[]
        for i,kind in enumerate(['desktop-app','avatar-profile','design','avatar-instance','character-sheet-record','video','persona']):
            uid='node'+str(i)
            row=dict(uid=uid,star=uid,declared=uid,name='Avatar Builder' if i==0 else kind,kind='registered',
                     paths=[uid],repos=[str(i)],boards=[])
            rows.append(row)
            review[uid]=dict(star=uid,declared=uid,kind='registered',repos=[str(i)],category='capability',
                             reason='owner',source='fixture',family=uid,manifestHashes=[])
            manifests.append(dict(path=uid,id=uid,kind=kind))
        rows.append(dict(uid='personal',name='Avatar',star='person',kind='board',repos=[],boards=['p']))
        review['personal']=dict(category='capability')
        data=dict(rows=rows,manifests=manifests,boards={'p':dict(kind='avatar')},
                  repos={str(i):{} for i in range(7)},records={r['uid']:{} for r in rows[:-1]})
        report=plan(data,review)
        self.assertEqual(report['counts']['registrationRecords'],7)
        self.assertEqual(report['counts']['capabilityNodes'],1)
        self.assertEqual(promote(report,['node0'])['placements'][0]['name'],'Avatar Builder')
        for r in rows[1:]:
            with self.assertRaises(ValueError): promote(report,[r['uid']])
        with self.assertRaises(ValueError): promote(report,['node0','node0'])
        manifests[1]['kind']='desktop-app'
        review['node1']['family']='node0'
        self.assertEqual(plan(data,review)['counts']['capabilityNodes'],0)
        review['node1']['family']='other'
        manifests[1]['id']='node0'
        self.assertEqual(plan(data,review)['counts']['capabilityNodes'],0)
        manifests[1]['id']='node1'
        review['node1']['parent']='node0'
        self.assertEqual(plan(data,review)['capabilityUIDs'],['node0'])
        review['node1'].pop('parent')
        review['node1']['manifestHashes']=['changed']
        self.assertEqual(plan(data,review)['capabilityUIDs'],['node0'])
        del review['node1']
        self.assertEqual(plan(data,review)['capabilityUIDs'],['node0'])

    def test_target_pins(self):
        import base64
        actions=[t[0] for rev,targets in TARGETS.values() for t in targets]
        self.assertEqual(len(set(actions)),len(actions))
        self.assertIn('mana-arts.cast-directional-sprite',actions)
        raw={'repos':{k:dict(full_name=name,visibility='private') for k,name in [('1494428292',LIBRARY),('1480048716',WW)]}}
        with patch('procedural.gh',return_value={'content':base64.b64encode(b'changed')}):
            with self.assertRaisesRegex(ValueError,'brief mismatch'): pin(raw,{})
        raw['repos']['1480048716']['visibility']='public'
        with self.assertRaisesRegex(ValueError,'identity changed'): pin(raw,{})

    def test_local_source(self):
        with tempfile.TemporaryDirectory() as tmp:
            home=Path(tmp)
            path=home/'hapa-node.json'
            path.write_text('{"id":"hapa-library-viewer"}')
            (home/'README.md').write_text('guide')
            git=home/'.git'
            (git/'refs/heads').mkdir(parents=True)
            (git/'refs/heads/main').write_text('d'*40)
            (git/'HEAD').write_text('ref: refs/heads/main')
            (git/'config').write_text('[core]')
            records={'n':dict(id='hapa-library-viewer',path=str(path),sha=digest(path.read_bytes()))}
            r=dict(uid='n',kind='registered',repos=[],issues=['Locate board'],links=[])
            self.assertIn('n',resolve([r],records))
            self.assertEqual(r['repos'],[])
            self.assertEqual(r['issues'],['Locate board'])
            (git/'config').write_text('[remote "origin"]')
            self.assertFalse(resolve([r],records))

    def test_editor(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            key='d'*20
            src=root/'source'
            cfg=root/'inputs.json'
            cfg.write_text(json.dumps(dict(outputs=str(src))))
            files={}
            fixture={INDEX:'const mediaReels={};','queue.json':'{}','Hapa-Constellations/ecosystem.json':'{}'}
            for parent in [src,root/key]:
                for name in [*fixture,DEMOS,'crosswalk.json']:
                    p=parent/name
                    p.parent.mkdir(parents=True,exist_ok=True)
                    p.write_text(fixture.get(name,name))
                    files[name]=digest(p.read_bytes())
            (root/'current').symlink_to(key)
            checks=dict(atlas=True,queue=True,board=False)
            edition=dict(sha256={str(src/n):files[n] for n in (INDEX,DEMOS)},ownerChecks=checks)
            state=dict(status='RECONCILED',candidate=key,hashes=files,counts=dict(before=dict(done=0)),inputs=dict(edition=edition))
            def save(): (root/'status.json').write_text(json.dumps(state))
            save()
            self.assertFalse(select(cfg,'preview',key,'unset')['ownerChecksAligned'])
            with self.assertRaisesRegex(ValueError,'preview only'): select(cfg,'select',key,key)
            select(cfg,'restore','',key)
            with self.assertRaisesRegex(ValueError,'selection changed'): select(cfg,'select',key,key)
            self.assertEqual((root/'editor').resolve(),src.resolve())
            checks['board']=True
            save()
            self.assertTrue(select(cfg,'select',key,'original')['ownerChecksAligned'])
            (src/DEMOS).write_text('new')
            with self.assertRaisesRegex(ValueError,'advanced'): select(cfg,'select',key,key)
            state['status']='PARTIAL'
            save()
            with self.assertRaisesRegex(ValueError,'refresh'): select(cfg,'preview',key,key)
            select(cfg,'restore','',key)
            self.assertEqual((root/'editor'/DEMOS).read_text(),'new')

    def test_outage(self):
        with tempfile.TemporaryDirectory() as root:
            root=Path(root)
            cfg=root/'inputs.json'
            cfg.write_text('{}')
            def project(*args):return {'queue.json':b'{}','crosswalk.json':b'original'},{},{}
            with patch.object(cli,'collect',return_value={}):
                self.assertEqual(cli.run(cfg,project),0)
            tip=(root/'current').resolve()
            with patch.object(cli,'collect',side_effect=ConnectionError('unavailable')):
                for _ in range(2):
                    self.assertEqual(cli.run(cfg,project),2)
                    self.assertEqual(json.loads((root/'status.json').read_bytes())['status'],'PARTIAL')
                    self.assertEqual((root/'current').resolve(),tip)
                    self.assertEqual((tip/'crosswalk.json').read_bytes(),b'original')

if __name__=='__main__':
    unittest.main()
